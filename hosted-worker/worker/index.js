// Cloudflare Worker ESM campaign entry point. Public assets remain gated; no third-party
// login, remote DB, tunnel, or runtime Node process required. All secrets are bindings.
import {ASSETS} from './assets.js';
import {freshRealm,realmEvent,snapshot,privateProfile,roster} from './realm.js';

const encoder=new TextEncoder();
const ttl=24*60*60*1000;
const noCache={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'};
const json=(body,status=200,headers={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8',...noCache,...headers}});
const hex=x=>Array.from(x,v=>v.toString(16).padStart(2,'0')).join('');
const rand=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
const digest=async v=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',typeof v==='string'?encoder.encode(v):v)));
async function secretEquals(text,secret){if(typeof text!=='string'||typeof secret!=='string'||text.length>512||!secret)return false;const [a,b]=await Promise.all([digest(text),digest(secret)]);let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0}
function sameOrigin(req){return req.headers.get('origin')===new URL(req.url).origin}
function portalAllowed(req,env){
 const origin=req.headers.get('origin');if(!origin)return false;
 return sameOrigin(req)||(env.PORTAL_ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean).includes(origin)
}
const redirect=(to,cookie)=>new Response(null,{status:303,headers:{Location:to,...noCache,...(cookie?{'Set-Cookie':cookie}:{})}});
const cookie=(token,maxAge)=>'dnd_session='+token+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+maxAge;
async function body(req,limit){
 const len=Number(req.headers.get('content-length')||0);if(len>limit)throw new Error('payload-too-large');
 const reader=req.body?.getReader();if(!reader)return '';
 const decoder=new TextDecoder();let n=0,s='';while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>limit){await reader.cancel();throw new Error('payload-too-large')}s+=decoder.decode(value,{stream:true})}return s+decoder.decode()
}
function gateHTML(note=''){return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DNDonline · Private campaign</title><style>*{box-sizing:border-box}body{margin:0;color:#f1dfb0;font:16px ui-monospace,monospace;background:radial-gradient(ellipse at 50% 25%,#284a3f,#0e211e 70%);min-height:100svh;display:grid;place-items:center}main{width:min(420px,calc(100% - 32px));padding:30px;border:1px solid #63846a;border-radius:12px;background:#183129;box-shadow:0 18px 80px #0c1713}h1{font-size:34px;margin:0 0 17px}p{line-height:1.5;color:#c8c4aa}form{display:grid;gap:12px}input,button{font:inherit;padding:13px;border-radius:6px}input{border:1px solid #63846a;background:#10231c;color:#f7e6be}button{background:#ddbd75;border:0;color:#14251c;font-weight:bold;cursor:pointer}.note{color:#f4a888}</style></head><body><main><p>THE COASTAL REALM</p><h1>DNDonline</h1><p>This campaign is invite-only. Enter the campaign password to join your friends.</p>'+(note?'<p class="note">'+note+'</p>':'')+'<form method="post" action="/enter"><label for="password">Campaign password</label><input id="password" type="password" name="password" maxlength="512" required autofocus autocomplete="current-password"><button type="submit">Enter the realm</button></form></main></body></html>'}
function gate(note,status=200){return new Response(gateHTML(note),{status,headers:{'Content-Type':'text/html; charset=utf-8',...noCache,'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"}})}
async function auth(req,env){
 const m=/(?:^|;\s*)dnd_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.get('cookie')||'');if(!m)return null;
 const tokenHash=await digest(m[1]);return await env.DB.prepare('SELECT token_hash,client_id,expires_at,last_seen,dm FROM dnd_sessions WHERE token_hash=? AND expires_at>?').bind(tokenHash,Date.now()).first();
}
async function rateAllowed(req,env,kind,limit,globalLimit){
 const bucket=Math.floor(Date.now()/60000),ip=req.headers.get('cf-connecting-ip')||'unknown';
 const per=await digest(kind+'|'+ip+'|'+(env.DM_PASSWORD||env.DND_INVITE_PASSWORD));
 async function bump(k){const r=await env.DB.prepare('INSERT INTO dnd_limits(key,bucket,count) VALUES(?,?,1) ON CONFLICT(key,bucket) DO UPDATE SET count=count+1 RETURNING count').bind(k,bucket).first();return Number(r?.count||0)}
 const n=await bump(per),global=await bump(kind+'|global');
 if(Math.random()<.05)await env.DB.prepare('DELETE FROM dnd_limits WHERE bucket<?').bind(bucket-5).run();
 return n<=limit&&global<=globalLimit
}
async function enter(req,env,existing){
 if(req.method==='GET')return existing?redirect('/'):gate();
 if(req.method!=='POST')return gate('Method not allowed.',405);
 if(!portalAllowed(req,env))return gate('Open the campaign in its own browser tab and try again.',403);
 if(!await rateAllowed(req,env,'invite',10,80))return gate('Too many attempts. Wait a minute and try again.',429);
 let input;try{input=new URLSearchParams(await body(req,4096)).get('password')}catch{return gate('Invalid password.',400)}
 if(!await secretEquals(input,env.DND_INVITE_PASSWORD))return gate('Incorrect campaign password.',401);
 if(existing)return redirect('/');
 const token=rand(32),id=rand(16),now=Date.now(),hash=await digest(token);
 await env.DB.prepare('INSERT INTO dnd_sessions(token_hash,client_id,expires_at,last_seen,dm) VALUES(?,?,?,?,0)').bind(hash,id,now+ttl,now).run();
 return redirect('/',cookie(token,ttl/1000));
}
async function touch(env,session){
 const now=Date.now();if(now-session.last_seen<8000)return;
 await env.DB.prepare('UPDATE dnd_sessions SET last_seen=? WHERE token_hash=? AND last_seen<?').bind(now,session.token_hash,now-8000).run();
 session.last_seen=now;
}
async function liveIDs(env,id){
 const r=await env.DB.prepare('SELECT client_id FROM dnd_sessions WHERE expires_at>? AND last_seen>? LIMIT 150').bind(Date.now(),Date.now()-35000).all();
 return new Set([id,...r.results.map(x=>x.client_id)])
}
async function readState(env){
 let row=await env.DB.prepare('SELECT version,payload FROM dnd_state WHERE id=1').first();
 if(!row){await env.DB.prepare('INSERT OR IGNORE INTO dnd_state(id,version,payload) VALUES(1,0,?)').bind(JSON.stringify(freshRealm())).run();row=await env.DB.prepare('SELECT version,payload FROM dnd_state WHERE id=1').first()}
 return {version:Number(row.version),s:JSON.parse(row.payload)}
}
function receiptAck(s,id,r,live){
 if(r.event==='join')return {id,players:roster(s,id,live)};
 const out={...r.ack};if(r.profile)out.profile=privateProfile(s.players[id]);if(r.player)out.player=privateProfile(s.players[id]);return out
}
function remember(s,id,rid,event,ack){
 const {profile,player,players,...safe}=ack;
 const list=s.receipts[id]||[];
 list.push({rid,event,ack:safe,profile:!!profile,player:!!player});
 s.receipts[id]=list.slice(-12);
}
async function transact(env,session,event,data,mapId,live,rid){
 const id=session.client_id,stable=event!=='move'&&event!=='board-walk';
 for(let i=0;i<8;i++){
  const {s,version}=await readState(env);
  const receipt=stable&&s.receipts[id]?.find(r=>r.rid===rid);
  if(receipt)return {s,version,ack:receipt.event===event?receiptAck(s,id,receipt,live):{error:'Request identifier already used'}};
  const result=realmEvent(s,session,event,data,mapId,live);
  if(!result.changed&&!(event==='roll-check'&&!result.ack.error))return {s,version,ack:result.ack};
  if(stable)remember(s,id,rid,event,result.ack);
  // Keep amplification bounded below the D1 single-row limit (map bytes are in R2).
  const encoded=JSON.stringify(s);if(encoded.length>1200000){const previous=await readState(env);return {...previous,ack:{error:'Campaign storage limit reached'}}}
  const r=await env.DB.prepare('UPDATE dnd_state SET version=version+1,payload=? WHERE id=1 AND version=?').bind(encoded,version).run();
  if(Number(r.meta?.changes)===1)return {s,version:version+1,ack:result.ack};
  await new Promise(res=>setTimeout(res,8+i*6+Math.floor(Math.random()*9)));
 }
 return null;
}
function bytesFromBase64(s){const raw=atob(s),a=new Uint8Array(raw.length);for(let i=0;i<a.length;i++)a[i]=raw.charCodeAt(i);return a}
function dimensions(b,mime){
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength);
 if(mime==='png'&&b.length>=24&&hex(b.subarray(0,8))==='89504e470d0a1a0a'&&String.fromCharCode(...b.subarray(12,16))==='IHDR')return [v.getUint32(16),v.getUint32(20)];
 if(mime==='jpeg'&&b[0]===255&&b[1]===216){for(let i=2;i<b.length-9;){if(b[i++]!==255)return null;while(b[i]===255)i++;const m=b[i++];if(m===216||m===1||m>=208&&m<=215)continue;if(m===217||m===218||i+2>=b.length)break;const len=v.getUint16(i);if(len<2||i+len>b.length)break;if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(m)&&len>=8)return [v.getUint16(i+5),v.getUint16(i+3)];i+=len}}
 if(mime==='webp'&&b.length>=30&&String.fromCharCode(...b.subarray(0,4))==='RIFF'&&String.fromCharCode(...b.subarray(8,12))==='WEBP'){
  const tag=String.fromCharCode(...b.subarray(12,16));
  if(tag==='VP8X')return [1+b[24]+b[25]*256+b[26]*65536,1+b[27]+b[28]*256+b[29]*65536];
  if(tag==='VP8L'&&b[20]===47){const n=v.getUint32(21,true);return [(n&16383)+1,((n>>>14)&16383)+1]}
  if(tag==='VP8 '&&b[23]===157&&b[24]===1&&b[25]===42)return [v.getUint16(26,true)&16383,v.getUint16(28,true)&16383]
 }
 return null;
}
async function storeMap(env,value){
 if(value===null)return null;
 if(typeof value!=='string'||value.length>2100000)return undefined;
 const m=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);if(!m)return undefined;
 let bytes;try{bytes=bytesFromBase64(m[2])}catch{return undefined}
 if(bytes.length<16||bytes.length>1500000)return undefined;
 const wh=dimensions(bytes,m[1]);if(!wh||wh.some(x=>!Number.isInteger(x)||x<=0||x>2048)||wh[0]*wh[1]>4200000)return undefined;
 if(!env.BUCKET)return undefined;
 const id=await digest(bytes);
 await env.BUCKET.put('maps/'+id,bytes,{httpMetadata:{contentType:'image/'+m[1]}});
 return id
}
async function poll(req,env,session,url){
 const raw=Number(url.searchParams.get('since')||0),since=Number.isSafeInteger(raw)&&raw>=0?raw:0;
 await touch(env,session);const [state,live]=await Promise.all([readState(env),liveIDs(env,session.client_id)]);
 return json(snapshot(state.s,session,live,since,state.version))
}
const validEvent=/^[a-z-]{2,30}$/;
async function action(req,env,session){
 if(req.method!=='POST')return json({error:'Method not allowed'},405);
 if(!sameOrigin(req))return json({error:'Invalid request origin'},403);
 let v;try{v=JSON.parse(await body(req,2300000))}catch{return json({error:'Invalid request or oversized payload'},400)}
 if(!v||typeof v.event!=='string'||!validEvent.test(v.event)||typeof v.rid!=='string'||!/^[a-zA-Z0-9_-]{12,80}$/.test(v.rid))return json({error:'Invalid event'},400);
 const since=Number.isSafeInteger(v.since)&&v.since>=0?v.since:0,id=session.client_id,event=v.event,d=v.data;
 await touch(env,session);const live=await liveIDs(env,id);
 if(event==='dm-auth'){
  let ack;
  if(!env.DM_PASSWORD)ack={error:'Dungeon master access is not configured.'};
  else if(!await rateAllowed(req,env,'dm',5,40))ack={error:'Too many password attempts. Wait a minute.'};
  else if(!await secretEquals(d?.password,env.DM_PASSWORD))ack={error:'Incorrect password'};
  else{await env.DB.prepare('UPDATE dnd_sessions SET dm=1 WHERE token_hash=? AND expires_at>?').bind(session.token_hash,Date.now()).run();session.dm=1;ack={ok:true}}
  const {s,version}=await readState(env);return json({ack,snapshot:snapshot(s,session,live,since,version)});
 }
 let mapId;
 if(event==='board-update'&&['build-map','map'].includes(d?.action)){
  if(!session.dm)return json({ack:{error:'Dungeon Master permission required'}});
  mapId=await storeMap(env,d.image);if(mapId===undefined)return json({ack:{error:'Invalid image or map storage unavailable'}});
 }
 const result=await transact(env,session,event,d,mapId,live,v.rid);
 if(!result)return json({error:'Realm is busy, retry shortly',retryable:true},409);
 return json({ack:result.ack,snapshot:snapshot(result.s,session,live,since,result.version)});
}
async function image(req,env,session,id){
 if(req.method!=='GET')return json({error:'Method not allowed'},405);
 const {s}=await readState(env);
 if(!session.dm&&!s.board.active||s.board.mapId!==id)return new Response('Not found',{status:404,headers:noCache});
 if(!env.BUCKET)return new Response('Map storage unavailable',{status:503,headers:noCache});
 const map=await env.BUCKET.get('maps/'+id);if(!map)return new Response('Not found',{status:404,headers:noCache});
 return new Response(map.body,{headers:{'Content-Type':map.httpMetadata?.contentType||'application/octet-stream',...noCache}});
}
const csp="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; media-src 'self' data: blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
function staticAsset(path,req){
 const a=ASSETS[path];if(!a)return new Response('Not found',{status:404,headers:noCache});
 let data=a.text===undefined?bytesFromBase64(a.base64):a.text;
 return new Response(req.method==='HEAD'?null:data,{headers:{'Content-Type':a.type,...noCache,...(path==='/index.html'?{'Content-Security-Policy':csp}:{})}});
}
export default {async fetch(req,env){
 try{
  const url=new URL(req.url),path=url.pathname;
  if(!env.DB||!env.DND_INVITE_PASSWORD)return path.startsWith('/api/')?json({error:'Campaign not configured'},503):gate('The campaign host has not configured access yet.',503);
  const session=await auth(req,env);
  if(path==='/enter')return await enter(req,env,session);
  if(path==='/logout'&&req.method==='POST'&&sameOrigin(req)){if(session)await env.DB.prepare('DELETE FROM dnd_sessions WHERE token_hash=?').bind(session.token_hash).run();return redirect('/enter',cookie('',0))}
  if(!session){if(path.startsWith('/api/'))return json({error:'Campaign password required'},401);if(path==='/'||path==='/index.html')return gate();return new Response('Unauthorized',{status:401,headers:noCache})}
  if(path==='/api/poll'&&req.method==='GET')return await poll(req,env,session,url);
  if(path==='/api/event')return await action(req,env,session);
  if(/^\/api\/map\/[a-f0-9]{64}$/.test(path))return await image(req,env,session,path.slice(9));
  if(path.startsWith('/api/'))return json({error:'Not found'},404);
  if(req.method!=='GET'&&req.method!=='HEAD')return new Response('Method not allowed',{status:405,headers:noCache});
  return staticAsset(path==='/'?'/index.html':path,req)
 }catch(e){console.error('DNDonline request failed',e?.name||'error');return json({error:'Campaign temporarily unavailable. Try again.'},503)}
}};
