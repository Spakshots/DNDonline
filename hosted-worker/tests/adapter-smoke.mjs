// Two genuine browser-style socket facades exercised with actual Worker handlers. The VM
// substitutes fetch and DOM globals, so this tests protocol/timing, not graphical rendering.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import worker from '../dist/server/index.js';
import {populationFor,npcPosition} from '../shared/population.js';
import {worldLocations} from '../shared/map.js';
import {realmNow} from '../client/src/realm-clock.js';
import {activeFishing} from '../shared/fishing.js';
const db=new DatabaseSync(':memory:');db.exec(await readFile(new URL('../drizzle/0000_hosted_dnd.sql',import.meta.url),'utf8'));db.exec(await readFile(new URL('../drizzle/0001_accounts_campaigns.sql',import.meta.url),'utf8'));db.exec(await readFile(new URL('../drizzle/0002_dm_development_requests.sql',import.meta.url),'utf8'));db.exec(await readFile(new URL('../drizzle/0003_dm_request_text.sql',import.meta.url),'utf8'));db.exec(await readFile(new URL('../drizzle/0004_saved_realms.sql',import.meta.url),'utf8'));db.exec(await readFile(new URL('../drizzle/0005_multi_host_realms.sql',import.meta.url),'utf8'));
const env={DND_INVITE_PASSWORD:'fixture-invite',DND_AUTH_PEPPER:'local-fixture-long-server-auth-pepper-not-production',DB:{prepare(sql){const make=params=>({sql,params,bind:(...a)=>make(a),first:async()=>db.prepare(sql).get(...params)||null,all:async()=>({results:db.prepare(sql).all(...params)}),run:async()=>({meta:{changes:Number(db.prepare(sql).run(...params).changes)}})});return make([])},async batch(stmts){db.exec('BEGIN');try{const results=stmts.map(t=>{const r=db.prepare(t.sql).run(...t.params);return {meta:{changes:Number(r.changes)}}});db.exec('COMMIT');return results}catch(e){db.exec('ROLLBACK');throw e}}}};
const origin='https://realm.example',sleep=ms=>new Promise(r=>setTimeout(r,ms)),src=await readFile(new URL('../client/socket.io/socket.io.js',import.meta.url),'utf8');
const sockets=[];
async function form(ip,path,body,cookie){return worker.fetch(new Request(origin+path,{method:'POST',headers:{origin,'cf-connecting-ip':ip,'content-type':'application/x-www-form-urlencoded',...(cookie?{cookie}:{})},body:new URLSearchParams(body).toString()}),env)}
const ck=r=>{assert.equal(r.status,303);return r.headers.get('set-cookie').split(';')[0]};
async function createAccount(ip,username){return ck(await form(ip,'/account/register',{username,password:'adapter-test-password'}))}
async function client(ip,ck,skew=0){const requests=[],packets=[],network={offline:false};class DeviceDate extends Date{static now(){return Date.now()+skew}};
 const scope={window:{},document:{hidden:false},console,performance,Date:DeviceDate,crypto,fetch:async(path,opts={})=>{if(network.offline)throw Error('Simulated service interruption');if(opts.body){const v=JSON.parse(opts.body);requests.push(v.event);packets.push(v)}const r=new Request(origin+path,{method:opts.method||'GET',headers:{origin,cookie:ck,'cf-connecting-ip':ip,...opts.headers},...(opts.body?{body:opts.body}:{} )});return worker.fetch(r,env)},setTimeout,clearTimeout,setInterval,clearInterval,AbortController};
 vm.runInNewContext(src,scope);const s=scope.window.io();sockets.push(s);await new Promise((res,rej)=>{const t=setTimeout(()=>rej(Error('Connect timeout')),3000);s.on('connect',()=>{clearTimeout(t);res()})});return {s,requests,packets,network}
}
const cmd=(s,event,data)=>new Promise((res,rej)=>s.timeout(4000).emit(event,data,(err,r)=>err?rej(err):res(r)));
const until=async fn=>{for(let i=0;i<60;i++){if(fn())return;await sleep(50)}throw Error('Timed out waiting for peer state')};
try{
 const ac=await createAccount('203.0.113.20','AsterAdapter'),bc=await createAccount('203.0.113.21','BelaAdapter');
 assert.equal((await form('203.0.113.20','/campaign/host',{name:'Adapter campaign'},ac)).status,303);
 const host=await worker.fetch(new Request(origin+'/api/poll',{headers:{cookie:ac,origin}}),env),meta=await host.json();
 assert.equal(meta.board.dm,true);assert.equal(meta.board.campaign.role,'host');
 assert.equal((await form('203.0.113.21','/campaign/join',{code:meta.board.campaign.code},bc)).status,303);
 const a=await client('203.0.113.20',ac,480000),b=await client('203.0.113.21',bc,-720000),peers=[],chat=[],rolls=[],boards=[];
 b.s.on('player',p=>peers.push(p));b.s.on('chat',m=>chat.push(m));b.s.on('board-roll',r=>rolls.push(r));b.s.on('board-state',r=>boards.push(r));
 const A=await cmd(a.s,'join',{name:'Aster',race:0}),B=await cmd(b.s,'join',{name:'Bela',race:1});
 assert(A.id&&B.id&&A.id!==B.id);
 // Two clients' wall clocks disagree by twenty minutes: their shared game time
 // must nevertheless agree with the Worker and each other's actor positions.
 const now=Date.now(),clockA=realmNow(a.s),clockB=realmNow(b.s);
 assert(Math.abs(clockA-now)<500);assert(Math.abs(clockB-now)<500);assert(Math.abs(clockA-clockB)<500);
 let diverged=false;
 for(const {id:zone} of worldLocations()){for(const n of populationFor(zone).npcs){
  const truth=npcPosition(n,now),skewed=npcPosition(n,now+480000),corrected=npcPosition(n,clockA);
  if(Math.hypot(truth.x-skewed.x,truth.y-skewed.y)>25){diverged=true;assert(Math.hypot(truth.x-corrected.x,truth.y-corrected.y)<12)}
 }}
 assert(diverged,'find a real NPC patrol badly desynchronized by wrong client clock');
 const f={zone:'emberhaven',x:321,y:248,fishing:{zone:'emberhaven',originX:321,originY:248,biteAt:now+1000,expiresAt:now+12000}};
 assert(activeFishing(f,clockA));assert.equal(activeFishing(f,now+480000),null);
 const last=a.s.clockSample,offset=a.s.clockOffset,perf=performance.now();
 a.s.sampleClock(last-10000,perf-30,perf);assert.equal(a.s.clockOffset,offset);
 a.s.sampleClock(last+10000,perf-2000,perf);assert.equal(a.s.clockOffset,offset);
 const earlier=a.s.serverNow();a.s.sampleClock(last+1,performance.now(),performance.now());assert(a.s.serverNow()>=earlier);
 console.log('PASS: clients with 20-minute clock disagreement share authoritative NPC and fishing time; stale/slow samples cannot reset it.');

 for(let x=321;x<=330;x++)a.s.emit('move',{x,y:248,facing:'right',moving:true,zone:'emberhaven'});
 await until(()=>peers.some(p=>p.id===A.id&&p.x===330));assert.equal(a.requests.filter(x=>x==='move').length,1);
 const movement=a.packets.find(x=>x.event==='move').data;assert.equal(movement.path.length,10);assert.deepEqual(movement.path[0],[321,248]);assert.deepEqual(movement.path.at(-1),[330,248]);
 const stableProfile=a.s.resumeProfile,stableVersion=a.s.version;a.s.apply({id:A.id,version:stableVersion-1,seq:a.s.seq,profile:{id:A.id,x:-100,y:-100},players:[]});assert.equal(a.s.resumeProfile,stableProfile);
 const pending=new Map([['move',{event:'move',data:{zone:'emberhaven',x:999,y:999}}],['custom-world-walk',{event:'custom-world-walk',data:{zone:'other',room:null}}]]),queue=[{event:'move',data:{zone:'emberhaven'}},{event:'interact',data:{id:'gate:north'}},{event:'move',data:{zone:'other'}}],stub={pending,queue};a.s.discardPrediction.call(stub,{event:'move',data:{zone:'emberhaven'}},{x:330,y:248,zone:'emberhaven'});assert(!pending.has('move'));assert(pending.has('custom-world-walk'));assert.deepEqual(Array.from(stub.queue,x=>x.event),['interact','move']);assert.equal(stub.queue[1].data.zone,'other');
 
 // Last move is flushed ahead of a following acknowledgement-bearing command.
 a.s.emit('move',{x:340,y:248,facing:'right',moving:true,zone:'emberhaven'});
 const failed=await cmd(a.s,'interact',{id:'gate:north'});assert(failed.error);
 const relevant=a.requests.filter(x=>x==='move'||x==='interact');assert.equal(relevant.at(-2),'move');assert.equal(relevant.at(-1),'interact');

 // Private authoritative location epochs prevent movement sampled before a teleport
 // (even in the same zone) from being replayed after the scene changes.
 const rev=a.s.resumeProfile.travelRevision;
 assert((await cmd(a.s,'dm-teleport',{zone:'emberhaven',scope:'all'})).message);
 await until(()=>b.s.resumeProfile.travelRevision===rev+1);
 assert.equal(a.s.resumeProfile.travelRevision,rev+1);
 const arrival=a.s.resumeProfile;
 const stale=await worker.fetch(new Request(origin+'/api/event',{method:'POST',headers:{origin,cookie:ac,'cf-connecting-ip':'203.0.113.20','content-type':'application/json'},body:JSON.stringify({event:'move',data:{x:arrival.x,y:arrival.y,zone:arrival.zone,facing:'down',moving:false,travelRevision:rev},rid:'old-native-move-test',since:0})}),env);
 assert((await stale.json()).ack.error.match(/Location changed/));
 a.s.emit('move',{x:arrival.x,y:arrival.y,zone:arrival.zone,facing:'down',moving:false});
 await until(()=>a.packets.some(v=>v.event==='move'&&v.data.travelRevision===rev+1));
 const hold={pending:new Map([['move',{event:'move',data:{travelRevision:rev}}]]),queue:[{event:'move',data:{travelRevision:rev}},{event:'interact',data:{travelRevision:rev}},{event:'move',data:{travelRevision:rev+1}},{event:'chat',data:'preserved'}],callback(q){this.rejected=(this.rejected||[]).concat(q.event)}};
 a.s.pruneTravelCommands.call(hold,rev+1);
 assert(!hold.pending.has('move'));assert.deepEqual(Array.from(hold.queue,x=>x.event),['move','chat']);assert.deepEqual(Array.from(hold.rejected),['move','interact']);
 const offline={connected:true,pending:new Map([['move',{event:'move'}],['custom-world-walk',{event:'custom-world-walk'}]]),queue:[{event:'move'},{event:'board-walk'},{event:'custom-world-walk'},{event:'chat'}],fire(){}};
 a.s.lost.call(offline);assert(!offline.connected);assert.equal(offline.pending.size,0);assert.deepEqual(Array.from(offline.queue,x=>x.event),['chat']);assert.equal(a.s.send.call(offline,'move',{x:1,y:1}),offline);
 console.log('PASS: adapter stamps travel epochs, drops stale queued commands, discards offline movement.');
 a.s.emit('chat','Hosted multiplayer works');await until(()=>chat.some(m=>m.text==='Hosted multiplayer works'));
 assert((await cmd(b.s,'board-update',{action:'active',value:true})).error);
 assert((await cmd(a.s,'dm-auth',{})).ok);assert((await cmd(b.s,'dm-auth',{password:'not-a-password'})).error);
 assert((await cmd(a.s,'board-update',{action:'active',value:true})).ok);
 await until(()=>boards.some(b=>b.active));assert.equal(boards.at(-1).campaign.role,'player');assert.equal(boards.at(-1).campaign.code,undefined);
 assert((await cmd(a.s,'board-roll',{sides:20,count:1,modifier:0,private:false})).ok);
 await until(()=>rolls.length===1);assert(rolls[0].total>=1&&rolls[0].total<=20);
 assert((await cmd(a.s,'board-roll',{sides:20,count:1,modifier:0,private:true})).ok);await sleep(600);assert.equal(rolls.length,1);
 console.log('PASS: two campaign-linked browser-style adapters connected, coalesced movement, ordered move→interaction, peer chat, DM access/board synchronization, public/private dice');
 let recipients=null;b.s.on('gift-recipients',r=>{recipients=r});
 assert((await cmd(a.s,'dm-ghost',{enabled:true})).profile.ghost);
 await until(()=>recipients!==null&&!recipients.some(p=>p.id===A.id));
 assert((await cmd(a.s,'dm-ghost',{enabled:false})).profile.ghost===false);
 await until(()=>recipients.some(p=>p.id===A.id));
 assert(recipients.every(p=>Object.keys(p).sort().join(',')==='id,name'));
 console.log('PASS: online recipient changes propagate without broadcasting ghost identity or private data.');
 // Keep the other client online so the host's board snapshot is identical.
 // A reconnect must still republish the snapshot to UI consumers that
 // deliberately cleared themselves during disconnection. Do not replay dice.
 const events={board:0,profile:0,pending:0,roll:0,reconnect:0},order=[];
 a.s.on('board-state',r=>{events.board++;order.push('board');assert(r.dm)});
 a.s.on('profile',r=>{events.profile++;order.push('profile');assert.equal(r.id,A.id)});
 a.s.on('check-request-state',()=>events.pending++);
 a.s.on('board-roll',()=>events.roll++);
 a.s.on('realm-resume',()=>{events.reconnect++;order.push('resume')});
 const beforeReconnectSeq=a.s.seq;
 a.network.offline=true;await until(()=>!a.s.connected);
 // No player, board, or inventory changes occur during the interruption.
 Object.keys(events).forEach(k=>events[k]=0);order.length=0;
 a.network.offline=false;await until(()=>events.reconnect===1);
 assert.equal(events.board,1,'reconnect restores an unchanged board to listeners');
 assert.equal(events.profile,1,'reconnect restores unchanged profile including unresolved Maim');
 assert.equal(events.pending,1,'reconnect restores current directed check');
 assert.equal(events.roll,0,'reconnect must not replay a prior private dice roll');
 assert(events.board&&events.profile&&order.at(-1)==='resume');
 assert(a.s.seq>=beforeReconnectSeq);
 console.log('PASS: link interruption restores current role, board, profile and directed check without duplicate events.');
}finally{sockets.forEach(s=>s.disconnect());await sleep(400);db.close()}
