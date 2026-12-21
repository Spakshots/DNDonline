// Two genuine browser-style socket facades exercised with actual Worker handlers. The VM
// substitutes fetch and DOM globals, so this tests protocol/timing, not graphical rendering.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import worker from '../dist/server/index.js';
const db=new DatabaseSync(':memory:');db.exec(await readFile(new URL('../drizzle/0000_hosted_dnd.sql',import.meta.url),'utf8'));db.exec(await readFile(new URL('../drizzle/0001_accounts_campaigns.sql',import.meta.url),'utf8'));db.exec(await readFile(new URL('../drizzle/0002_dm_development_requests.sql',import.meta.url),'utf8'));db.exec(await readFile(new URL('../drizzle/0003_dm_request_text.sql',import.meta.url),'utf8'));db.exec(await readFile(new URL('../drizzle/0004_saved_realms.sql',import.meta.url),'utf8'));db.exec(await readFile(new URL('../drizzle/0005_multi_host_realms.sql',import.meta.url),'utf8'));
const env={DND_INVITE_PASSWORD:'fixture-invite',DND_AUTH_PEPPER:'local-fixture-long-server-auth-pepper-not-production',DB:{prepare(sql){const make=params=>({sql,params,bind:(...a)=>make(a),first:async()=>db.prepare(sql).get(...params)||null,all:async()=>({results:db.prepare(sql).all(...params)}),run:async()=>({meta:{changes:Number(db.prepare(sql).run(...params).changes)}})});return make([])},async batch(stmts){db.exec('BEGIN');try{const results=stmts.map(t=>{const r=db.prepare(t.sql).run(...t.params);return {meta:{changes:Number(r.changes)}}});db.exec('COMMIT');return results}catch(e){db.exec('ROLLBACK');throw e}}}};
const origin='https://realm.example',sleep=ms=>new Promise(r=>setTimeout(r,ms)),src=await readFile(new URL('../client/socket.io/socket.io.js',import.meta.url),'utf8');
const sockets=[];
async function form(ip,path,body,cookie){return worker.fetch(new Request(origin+path,{method:'POST',headers:{origin,'cf-connecting-ip':ip,'content-type':'application/x-www-form-urlencoded',...(cookie?{cookie}:{})},body:new URLSearchParams(body).toString()}),env)}
const ck=r=>{assert.equal(r.status,303);return r.headers.get('set-cookie').split(';')[0]};
async function createAccount(ip,username){return ck(await form(ip,'/account/register',{username,password:'adapter-test-password'}))}
async function client(ip,ck){const requests=[];
 const scope={window:{},document:{hidden:false},console,performance,crypto,fetch:async(path,opts={})=>{if(opts.body){const v=JSON.parse(opts.body);requests.push(v.event)}const r=new Request(origin+path,{method:opts.method||'GET',headers:{origin,cookie:ck,'cf-connecting-ip':ip,...opts.headers},...(opts.body?{body:opts.body}:{} )});return worker.fetch(r,env)},setTimeout,clearTimeout,setInterval,clearInterval,AbortController};
 vm.runInNewContext(src,scope);const s=scope.window.io();sockets.push(s);await new Promise((res,rej)=>{const t=setTimeout(()=>rej(Error('Connect timeout')),3000);s.on('connect',()=>{clearTimeout(t);res()})});return {s,requests}
}
const cmd=(s,event,data)=>new Promise((res,rej)=>s.timeout(4000).emit(event,data,(err,r)=>err?rej(err):res(r)));
const until=async fn=>{for(let i=0;i<60;i++){if(fn())return;await sleep(50)}throw Error('Timed out waiting for peer state')};
try{
 const ac=await createAccount('203.0.113.20','AsterAdapter'),bc=await createAccount('203.0.113.21','BelaAdapter');
 assert.equal((await form('203.0.113.20','/campaign/host',{name:'Adapter campaign'},ac)).status,303);
 const host=await worker.fetch(new Request(origin+'/api/poll',{headers:{cookie:ac,origin}}),env),meta=await host.json();
 assert.equal(meta.board.dm,true);assert.equal(meta.board.campaign.role,'host');
 assert.equal((await form('203.0.113.21','/campaign/join',{code:meta.board.campaign.code},bc)).status,303);
 const a=await client('203.0.113.20',ac),b=await client('203.0.113.21',bc),peers=[],chat=[],rolls=[],boards=[];
 b.s.on('player',p=>peers.push(p));b.s.on('chat',m=>chat.push(m));b.s.on('board-roll',r=>rolls.push(r));b.s.on('board-state',r=>boards.push(r));
 const A=await cmd(a.s,'join',{name:'Aster',race:0}),B=await cmd(b.s,'join',{name:'Bela',race:1});
 assert(A.id&&B.id&&A.id!==B.id);
 for(let x=321;x<=330;x++)a.s.emit('move',{x,y:248,facing:'right',moving:true,zone:'emberhaven'});
 await until(()=>peers.some(p=>p.id===A.id&&p.x===330));assert.equal(a.requests.filter(x=>x==='move').length,1);
 // Last move is flushed ahead of a following acknowledgement-bearing command.
 a.s.emit('move',{x:340,y:248,facing:'right',moving:true,zone:'emberhaven'});
 const failed=await cmd(a.s,'interact',{id:'gate:north'});assert(failed.error);
 const relevant=a.requests.filter(x=>x==='move'||x==='interact');assert.equal(relevant.at(-2),'move');assert.equal(relevant.at(-1),'interact');
 a.s.emit('chat','Hosted multiplayer works');await until(()=>chat.some(m=>m.text==='Hosted multiplayer works'));
 assert((await cmd(b.s,'board-update',{action:'active',value:true})).error);
 assert((await cmd(a.s,'dm-auth',{})).ok);assert((await cmd(b.s,'dm-auth',{password:'not-a-password'})).error);
 assert((await cmd(a.s,'board-update',{action:'active',value:true})).ok);
 await until(()=>boards.some(b=>b.active));assert.equal(boards.at(-1).campaign.role,'player');assert.equal(boards.at(-1).campaign.code,undefined);
 assert((await cmd(a.s,'board-roll',{sides:20,count:1,modifier:0,private:false})).ok);
 await until(()=>rolls.length===1);assert(rolls[0].total>=1&&rolls[0].total<=20);
 assert((await cmd(a.s,'board-roll',{sides:20,count:1,modifier:0,private:true})).ok);await sleep(600);assert.equal(rolls.length,1);
 console.log('PASS: two campaign-linked browser-style adapters connected, coalesced movement, ordered move→interaction, peer chat, DM access/board synchronization, public/private dice');
}finally{sockets.forEach(s=>s.disconnect());await sleep(400);db.close()}
