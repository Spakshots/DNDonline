// Real Request/Response handler tests against SQLite (D1-compatible SQL semantics) and an
// in-memory R2 stand-in. No secrets, network, or deployment credentials used.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {canStand,zoneInfo,interactions,TILE,COLS,ROWS} from '../shared/map.js';
import {populationFor} from '../shared/population.js';
import worker from '../dist/server/index.js';
const db=new DatabaseSync(':memory:');
db.exec(await readFile(new URL('../drizzle/0000_hosted_dnd.sql',import.meta.url),'utf8'));
class LocalStatement {
 constructor(sql,params=[]){this.sql=sql;this.params=params}
 bind(...params){return new LocalStatement(this.sql,params)}
 async first(){return db.prepare(this.sql).get(...this.params)||null}
 async all(){return {results:db.prepare(this.sql).all(...this.params)}}
 async run(){const r=db.prepare(this.sql).run(...this.params);return {meta:{changes:Number(r.changes)}}}
}
const maps=new Map(),env={DND_INVITE_PASSWORD:'local-fixture-invite',DM_PASSWORD:'local-fixture-dm',PORTAL_ORIGINS:'https://sankrillion.com',DB:{prepare:s=>new LocalStatement(s)},BUCKET:{async put(k,data,options){maps.set(k,{body:data.slice(),httpMetadata:options.httpMetadata})},async get(k){return maps.get(k)||null}}};
const origin='https://realm.example',nativeNow=Date.now;let now=nativeNow();
Date.now=()=>now;
function req(path,{method='GET',cookie,origin:from=origin,body,ip='203.0.113.1'}={}){return worker.fetch(new Request(origin+path,{method,headers:{origin:from,'cf-connecting-ip':ip,...(cookie?{cookie}:{}),...(body?{'content-type':path==='/enter'?'application/x-www-form-urlencoded':'application/json'}:{})},...(body?{body}:{} )}),env)}
async function login(ip,from=origin,pass=env.DND_INVITE_PASSWORD){return req('/enter',{method:'POST',origin:from,ip,body:new URLSearchParams({password:pass}).toString()})}
let serial=0;
async function event(cookie,event,data,rid='request-'+(++serial).toString().padStart(9,'0'),since=0){
 now+=180;const r=await req('/api/event',{method:'POST',cookie,body:JSON.stringify({event,data,rid,since})});
 assert.equal(r.status,200,JSON.stringify(await r.clone().json()));const result=await r.json();assert(result.ack);return result
}
async function poll(cookie,since=0){const r=await req('/api/poll?since='+since,{cookie});assert.equal(r.status,200);return r.json()}
function ck(r){assert.equal(r.status,303);const header=r.headers.get('set-cookie');assert.match(header,/HttpOnly; Secure; SameSite=Lax/);return header.split(';')[0]}
try{
 const home=await req('/');assert.equal(home.status,200);assert.match(await home.text(),/Campaign password/);
 assert.equal((await req('/src/main.js')).status,401);
 assert.equal((await req('/api/poll')).status,401);
 assert.equal((await login('203.0.113.1','https://evil.example')).status,403);
 assert.equal((await login('203.0.113.1',origin,'no')).status,401);
 const a=ck(await login('203.0.113.1','https://sankrillion.com')),b=ck(await login('203.0.113.2'));
 const asset=await req('/',{cookie:a});assert.equal(asset.status,200);assert.match(await asset.text(),/socket.io\/socket.io.js/);
 const js=await req('/socket.io/socket.io.js',{cookie:a});assert.equal(js.status,200);const script=await js.text();assert.match(script,/RealmConnection/);assert(!script.includes(env.DND_INVITE_PASSWORD));assert(!script.includes(env.DM_PASSWORD));
 const A=await event(a,'join',{name:'Aster',race:6}),B=await event(b,'join',{name:'Bela',race:0,className:'Wizard'});
 const aid=A.ack.id,bid=B.ack.id;assert.notEqual(aid,bid);
 assert.equal(B.ack.players.find(p=>p.id===aid).inventory,undefined);assert.equal(B.ack.players.find(p=>p.id===bid).inventory.ration,3);
 assert.equal((await poll(a)).players[0].id,bid);
 const duplicateJoin=await event(a,'join',{name:'Changed'});assert.equal(duplicateJoin.ack.players.find(p=>p.id===aid).name,'Aster');
 assert((await event(b,'board-update',{action:'active',value:true})).ack.error);
 assert((await event(a,'dm-auth',{password:'wrong'})).ack.error);
 assert.equal((await event(a,'dm-auth',{password:env.DM_PASSWORD})).ack.ok,true);
 const mapImage='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/nt0AAAAASUVORK5CYII=';
 assert((await event(a,'board-update',{action:'map',image:'data:image/png;base64,notAnImage'})).ack.error);
 const build=await event(a,'board-update',{action:'build-map',image:mapImage,buildings:[{x:.25,y:.25,x2:.35,y2:.35,label:'Market'}],blocks:[{x:.6,y:.03,x2:.7,y2:.95}],names:['Mara','Rowan'],notes:'Private plan'});
 assert.equal(build.ack.ok,true);assert.equal(build.snapshot.board.objects.length,4);assert.equal(build.snapshot.board.notes,'Private plan');assert(build.snapshot.board.objects.some(o=>o.type==='wall'&&o.auto));const url=build.snapshot.map;assert.match(url,/^\/api\/map\//);
 const closed=await poll(b);assert.equal(closed.board.objects.length,0);assert.equal(closed.board.notes,undefined);assert.equal(closed.map,null);
 assert.equal((await req(url,{cookie:b})).status,404);
 assert.equal((await req(url,{cookie:a})).headers.get('content-type'),'image/png');
 const privateId='private_test';
 await event(a,'board-update',{action:'upsert',object:{id:privateId,type:'text',x:.5,y:.4,label:'Secret',hidden:true,color:'gold'}});
 const concurrent=await Promise.all([
  event(a,'board-update',{action:'upsert',object:{id:'marker_a',type:'marker',x:.7,y:.4,label:'One'}}),
  event(a,'board-update',{action:'upsert',object:{id:'marker_b',type:'marker',x:.7,y:.6,label:'Two'}})
 ]);assert(concurrent.every(x=>x.ack.ok));
 await event(a,'board-update',{action:'active',value:true});
 const opened=await poll(b);assert(opened.board.objects.some(o=>o.id==='marker_a'));assert(opened.board.objects.some(o=>o.id==='marker_b'));assert(!opened.board.objects.some(o=>o.id===privateId));assert.equal(opened.board.notes,undefined);assert.equal(opened.map,url);assert.equal((await req(url,{cookie:b})).status,200);
 const rollid='same-roll-request-0001';const roll=await event(a,'board-roll',{sides:20,count:3,modifier:1,private:true},rollid);
 const reroll=await event(a,'board-roll',{sides:20,count:3,modifier:1,private:true},rollid);assert.equal(roll.ack.ok,true);assert.equal(reroll.snapshot.events.filter(e=>e.event==='board-roll').length,1);
 assert.equal((await poll(b)).events.filter(e=>e.event==='board-roll').length,0);
 await event(a,'board-roll',{sides:20,count:1,modifier:2,private:false});assert.equal((await poll(b)).events.filter(e=>e.event==='board-roll').length,1);
 const enter=await event(b,'board-enter',{});assert.equal(enter.ack.ok,true);
 let current=enter.snapshot.explorers.find(e=>e.id===bid);const market=enter.snapshot.board.objects.find(o=>o.label==='Market');
 async function bwalk(x,y,facing){const r=await event(b,'board-walk',{x,y,facing});assert(r.ack.ok,JSON.stringify(r.ack));current=r.snapshot.explorers.find(e=>e.id===bid)}
 async function goBoard(x,y){while(Math.abs(current.x-x)>.002){let delta=Math.max(-.04,Math.min(.04,x-current.x));await bwalk(current.x+delta,current.y,delta>0?'right':'left')}while(Math.abs(current.y-y)>.002){let delta=Math.max(-.04,Math.min(.04,y-current.y));await bwalk(current.x,current.y+delta,delta>0?'down':'up')}}
 assert((await event(b,'board-door',{id:market.id})).ack.error);
 await goBoard(.3,.39);
 const inside=await event(b,'board-door',{id:market.id});assert.equal(inside.ack.ok,true);current=inside.snapshot.explorers.find(e=>e.id===bid);assert.equal(current.inside,market.id);
 await goBoard(.5,.29);
 const npc=await event(b,'board-npc',{});assert(npc.ack.options.some(o=>o.id==='buy-ration'));
 const buyid='repeat-purchase-00001';const buy=await event(b,'board-service',{id:'buy-ration'},buyid);assert.equal(buy.ack.profile.inventory.ration,4);
 const repeat=await event(b,'board-service',{id:'buy-ration'},buyid);assert.equal(repeat.ack.profile.inventory.ration,4);
 assert.equal(repeat.snapshot.profile.gold,13);
 await event(b,'board-leave');
 // World movement, blocked teleports, actual portal and proximity-checked item claims.
 const valid=await event(a,'move',{x:330,y:248,zone:'emberhaven',facing:'right',moving:true});assert.equal(valid.ack.ok,true);
 const bad=await event(a,'move',{x:600,y:232,zone:'emberhaven',facing:'right',moving:true});assert(bad.ack.error);assert.equal(bad.ack.correction.x,330);
 assert((await event(a,'claim-loot',{id:'unknown'})).ack.error);
 assert((await event(a,'interact',{id:'gate:north'})).ack.error);
 // Travel to north gate in valid small steps; no raw teleport.
 await event(a,'move',{x:320,y:248,zone:'emberhaven',facing:'left',moving:true});
 for(let y=228;y>=68;y-=20){const m=await event(a,'move',{x:320,y,zone:'emberhaven',facing:'up',moving:true});assert(m.ack.ok,JSON.stringify(m.ack))}
 for(const [x,y,facing] of [[304,68,'left'],[304,48,'up'],[304,28,'up'],[320,26,'right']]){const m=await event(a,'move',{x,y,zone:'emberhaven',facing,moving:true});assert(m.ack.ok,JSON.stringify(m.ack))}
 const go=await event(a,'interact',{id:'gate:north'});assert.equal(go.ack.player.zone,'trail:0');assert.equal(go.ack.player.xp,50);
 // Genuine CAS conflict: simultaneous chat by both peers keeps both events.
 const two=await Promise.all([event(a,'chat','Hello from the forest'),event(b,'chat','Hello from town')]);assert(two.every(r=>r.ack.ok));const state=await poll(a);assert(state.events.some(e=>e.event==='chat'&&e.data.id===aid));assert(state.events.some(e=>e.event==='chat'&&e.data.id===bid));
 // Direct cross-origin mutation blocked even with valid auth.
 const deny=await req('/api/event',{method:'POST',origin:'https://evil.example',cookie:a,body:JSON.stringify({event:'board-update',rid:'crosssite-0001',data:{action:'clear'}})});assert.equal(deny.status,403);
 // Presence and private state remain durable across stateless Worker requests.
 assert.equal((await poll(a)).profile.zone,'trail:0');
 assert.equal((await poll(b)).profile.inventory.ration,4);
 // Closing maps hides assets even if URL is known. Gate session expires naturally.
 await event(a,'board-update',{action:'active',value:false});assert.equal((await req(url,{cookie:b})).status,404);assert.equal((await poll(b)).board.objects.length,0);
 now+=24*60*60*1000+1;assert.equal((await req('/api/poll',{cookie:a})).status,401);
 console.log('PASS: invite origin and cookie gate, distinct players, private profiles, DM auth, R2 map visibility, CAS concurrent markers/chat, private/public dice idempotency, map walk/interior/shop, server-checked collisions/travel, stale session expiry');
}finally{Date.now=nativeNow;db.close()}
