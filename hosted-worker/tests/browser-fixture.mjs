import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import worker from '../dist/server/index.js';
const db=new DatabaseSync(':memory:');
for(const f of ['0000_hosted_dnd.sql','0001_accounts_campaigns.sql','0002_dm_development_requests.sql','0003_dm_request_text.sql','0004_saved_realms.sql','0005_multi_host_realms.sql'])db.exec(await readFile(new URL('../drizzle/'+f,import.meta.url),'utf8'));
class Stmt{constructor(sql,params=[]){this.sql=sql;this.params=params}bind(...a){return new Stmt(this.sql,a)}async first(){return db.prepare(this.sql).get(...this.params)||null}async all(){return{results:db.prepare(this.sql).all(...this.params)}}async run(){return{meta:{changes:Number(db.prepare(this.sql).run(...this.params).changes)}}}}
const maps=new Map();
const env={BUCKET:{async put(k,data,options){maps.set(k,{body:data.slice(),httpMetadata:options.httpMetadata})},async get(k){return maps.get(k)||null}},DND_INVITE_PASSWORD:'local-preview-invite',DND_AUTH_PEPPER:'local-fixture-only-high-entropy-test-pepper',DB:{prepare:s=>new Stmt(s),async batch(stmts){db.exec('BEGIN');try{const results=stmts.map(t=>({meta:{changes:Number(db.prepare(t.sql).run(...t.params).changes)}}));db.exec('COMMIT');return results}catch(e){db.exec('ROLLBACK');throw e}}}};
const port=Number(process.argv[process.argv.indexOf('--port')+1])||Number(process.env.PORT)||4173;
// Optional QA-only seed through the real Worker handlers. This memory database
// never shares accounts or state with production, and fixture credentials are disposable.
if(process.argv.includes('--seed')){
 const origin='http://127.0.0.1:'+port;
 const send=(path,{cookie,ip='203.0.113.30',data,event}={})=>worker.fetch(new Request(origin+path,{method:data?'POST':'GET',headers:{origin,'cf-connecting-ip':ip,...(cookie?{cookie}:{}),...(data?{'content-type':event?'application/json':'application/x-www-form-urlencoded'}:{})},...(data?{body:event?JSON.stringify(data):new URLSearchParams(data).toString()}:{})}),env);
 const account=async(username,ip)=>{const r=await send('/account/register',{ip,data:{username,password:'Local-fixture-1234',remember:'1'}});if(r.status!==303)throw Error('Could not seed '+username);return r.headers.get('set-cookie').split(';')[0]};
 const host=await account('QAHost','203.0.113.30');const h=await send('/campaign/host',{cookie:host,data:{name:'Quality test realm'}});if(h.status!==303)throw Error('Fixture host failed');
 const code=db.prepare('SELECT join_code AS code FROM dnd_campaigns LIMIT 1').get().code;
 const pal=await account('QAPal','203.0.113.31'),scout=await account('QAScout','203.0.113.32');
 for(const cookie of [pal,scout]){const r=await send('/campaign/join',{cookie,data:{code}});if(r.status!==303)throw Error('Fixture join failed')}
 for(const [cookie,name,race] of [[host,'QA DM',0],[pal,'QA Pal',1],[scout,'QA Scout',7]]){const r=await send('/api/event',{cookie,event:true,data:{event:'join',data:{name,race,className:'Fighter'},rid:'qa-seeded-character-'+race,since:0}});const j=await r.json();if(!j.ack?.id)throw Error('Fixture character failed: '+JSON.stringify(j.ack))}
 // Optional safe, authored fixtures to exercise possession and future world backups.
 const fixtureEvent=async(event,data,rid)=>{const r=await send('/api/event',{cookie:host,event:true,data:{event,data,rid,since:0}});const j=await r.json();if(r.status!==200||j.ack?.error)throw Error('Fixture '+event+' failed: '+JSON.stringify(j.ack));return j.ack};
 if(process.argv.includes('--actors')){
  await fixtureEvent('dm-npc',{action:'save',npc:{name:'Eira the Scout',dialogue:'Welcome to our little port.',role:'Scout',zone:'emberhaven',race:2,slot:0,stock:[],quest:null}},'qa-seed-npc-001');
  await fixtureEvent('board-update',{action:'active',value:true},'qa-seed-board-001');
  await fixtureEvent('board-update',{action:'upsert',object:{id:'qa-enemy',type:'token',x:.4,y:.4,label:'Forest scout',color:'red'}},'qa-seed-enemy-001');
 }
 if(process.argv.includes('--custom-world')){
  await fixtureEvent('dm-world-draft',{action:'save',source:'World: The Lantern Coast\nZone: Willow Harbor | coast\nDescription: A warm fishing village.\nBuilding: Gull Inn | inn\nBuilding: Silver Forge | shop\nBuilding: Moon Chapel | temple\nNPC: Eira | Traveler | The forest is beyond the old arch.\nPortal: Cypress Wilds\nZone: Cypress Wilds | jungle\nBuilding: Rangers Lodge | home\nNPC: Rowan | Scout | Watch the trail.\nPortal: Frostpeak\nZone: Frostpeak | snow\nBuilding: Frost Hall | hall\nNPC: Kara | Resident | Stay warm.'},'qa-custom-world-draft');
  if(process.argv.includes('--world-published')){const v=await fixtureEvent('dm-world-preview',{},'qa-custom-world-preview');await fixtureEvent('dm-world-publish',{confirm:'PUBLISH',revision:v.revision},'qa-custom-world-publish')}
 }
 if(process.argv.includes('--taxed')){
  const {interiorServicePoint}=await import('../shared/map.js'),zone='interior:emberhaven:3',spot=interiorServicePoint(zone);const row=db.prepare('SELECT campaign_id,payload,version FROM dnd_campaign_state LIMIT 1').get(),state=JSON.parse(row.payload);const who=Object.values(state.players).find(p=>p.name==='QA DM');Object.assign(who,spot,{zone, bigotTaxUntil:Date.now()+20*60*1000,gold:200});state.priceMultiplier=2;db.prepare('UPDATE dnd_campaign_state SET payload=?,version=? WHERE campaign_id=?').run(JSON.stringify(state),row.version+1,row.campaign_id);
 }
 // Keep the two synthetic players online for spectator/targeted trigger tests only.
 setInterval(()=>{for(const cookie of [pal,scout])send('/api/poll',{cookie}).catch(()=>{})},10000).unref();
 console.log('QA seed: QAHost, QAPal, QAScout in one local realm.');
}
createServer(async(req,res)=>{try{const headers={...req.headers},chunks=[];for await(const c of req)chunks.push(c);const r=await worker.fetch(new Request('http://'+req.headers.host+req.url,{method:req.method,headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Buffer.concat(chunks)})}),env);res.statusCode=r.status;for(const [k,v] of r.headers)res.setHeader(k,v);res.end(Buffer.from(await r.arrayBuffer()))}catch(e){res.statusCode=500;res.end('Fixture error');console.error(e.message)}}).listen(port,'0.0.0.0',()=>console.log('Fixture listening '+port));
