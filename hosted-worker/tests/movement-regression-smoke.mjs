// Movement packet regressions, real collision geometry, no live realm writes.
import assert from 'node:assert/strict';
import {freshRealm,realmEvent} from '../worker/realm.js';
import {canStand} from '../shared/map.js';
const zone='emberhaven',session={client_id:'fixture',dm:true},live=new Set(['fixture']),now=1700000000000;
const step=4,near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const clear=(a,b)=>{const n=Math.max(1,Math.ceil(near(a,b)/4));for(let i=1;i<=n;i++)if(!canStand(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,zone))return false;return true};
const direct=(a,b)=>clear(a,b)||(clear(a,[b[0],a[1]])&&clear([b[0],a[1]],b))||(clear(a,[a[0],b[1]])&&clear([a[0],b[1]],b));
let found;
outer:for(let x=32;x<610;x+=12)for(let y=32;y<450;y+=12){
 const start=[x,y];if(!canStand(x,y,zone))continue;
 const queue=[{p:start,path:[]}],seen=new Set([start.join(',')]);for(let i=0;i<queue.length;i++){
  const {p,path}=queue[i];if(path.length>=5&&!direct(start,p)&&near(start,p)>10){found={start,end:p,path};break outer}
  if(path.length>=18)continue;
  for(const [dx,dy] of [[step,0],[-step,0],[0,step],[0,-step]]){
   const next=[p[0]+dx,p[1]+dy],k=next.join(',');if(seen.has(k)||!clear(p,next))continue;seen.add(k);queue.push({p:next,path:[...path,next]});
  }
 }
}
assert(found,'Find an actual walkable bent path whose endpoints cannot cross the wall in one segment');
const {start,end,path}=found;
function state(){const s=freshRealm();realmEvent(s,session,'join',{name:'Test',race:0},null,live,now);Object.assign(s.players.fixture,{x:start[0],y:start[1],zone,_moveAt:now});return s}
const packet={x:end[0],y:end[1],zone,facing:'right',moving:true};
assert(realmEvent(state(),session,'move',packet,null,live,now+1000).ack.error,'legacy endpoint-only movement falsely rejects valid turning route');
const s=state();assert(realmEvent(s,session,'move',{...packet,path},null,live,now+1000).ack.ok);assert.equal(s.players.fixture.x,end[0]);assert.equal(s.players.fixture.y,end[1]);
for(const invalid of [[],[[end[0]+1,end[1]]],Array(49).fill(end),[[999,999],end],[[null,end[1]],end]]){const s=state(),r=realmEvent(s,session,'move',{...packet,path:invalid},null,live,now+1000);assert(r.ack.error);assert.equal(s.players.fixture.x,start[0]);assert.equal(s.players.fixture.y,start[1])}
const loop=Array.from({length:48},(_,i)=>i%2?start:end);const fast=realmEvent(state(),session,'move',{...packet,x:start[0],y:start[1],path:loop},null,live,now+100);assert(fast.ack.error);
console.log('PASS: actual wall-turn route accepted without rollback; oversized, malformed, cross-wall, too-fast sequences rejected.');

// A packet sampled just before a DM teleports you within the same town can
// otherwise look like a legal short walk and pull you back to the old spot.
const jumped=state(),beforeRevision=jumped.players.fixture.travelRevision||0;
const tp=realmEvent(jumped,session,'dm-teleport',{zone,scope:'all'},null,live,now+1000);
assert(tp.ack.message);const arrival=jumped.players.fixture;
assert.equal(arrival.travelRevision,beforeRevision+1);
const adjacent=[[2,0],[-2,0],[0,2],[0,-2]].map(([dx,dy])=>[arrival.x+dx,arrival.y+dy]).find(([x,y])=>canStand(x,y,zone));
assert(adjacent);
const oldWalk={zone,x:adjacent[0],y:adjacent[1],facing:'right',moving:true,travelRevision:beforeRevision};
const oldResult=realmEvent(jumped,session,'move',oldWalk,null,live,now+1100);
assert(oldResult.ack.error);assert.equal(oldResult.ack.correction.travelRevision,beforeRevision+1);
assert.notDeepEqual([arrival.x,arrival.y],adjacent);
assert(realmEvent(jumped,session,'interact',{id:'gate:north',travelRevision:beforeRevision},null,live,now+1200).ack.error.match(/Location changed/));
assert(realmEvent(jumped,session,'move',{...oldWalk,travelRevision:beforeRevision+1},null,live,now+1300).ack.ok);
assert.deepEqual([arrival.x,arrival.y],adjacent);
console.log('PASS: same-zone teleport rejects legal-looking old movement and interaction packets; fresh movement remains valid.');

// New arrivals occupy real, separate walkable spots without moving earlier characters.
const {SPAWN,newCharacterSpawn}=await import('../shared/map.js');
const arrivals=[];
for(let i=0;i<30;i++){const next=newCharacterSpawn(arrivals);assert(canStand(next.x,next.y,next.zone));assert.equal(next.zone,SPAWN.zone);for(const old of arrivals)assert(Math.hypot(next.x-old.x,next.y-old.y)>=22);arrivals.push(next)}
assert.deepEqual(arrivals[0],SPAWN);assert.deepEqual(newCharacterSpawn([{...SPAWN,zone:'frostfall'},{...SPAWN,ghost:true}]),SPAWN);
const joined=freshRealm(),crew=new Set(['a','b','c']);
for(const id of crew){const r=realmEvent(joined,{client_id:id,dm:id==='a'},'join',{name:id,race:0},null,crew,now);assert.equal(r.ack.id,id)}
const saved=Object.fromEntries(Object.values(joined.players).map(p=>[p.id,[p.x,p.y,p.zone]]));
assert(new Set(Object.values(saved).map(p=>p.join(','))).size===3);
realmEvent(joined,{client_id:'b',dm:false},'join',{name:'changed'},null,crew,now+500);
assert.deepEqual(Object.fromEntries(Object.values(joined.players).map(p=>[p.id,[p.x,p.y,p.zone]])),saved);
console.log('PASS fresh 30-player arrival spacing, safe terrain, offline positions retained and repeat join does not move anyone.');
