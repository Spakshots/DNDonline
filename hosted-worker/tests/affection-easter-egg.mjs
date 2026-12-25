import assert from 'node:assert/strict';
import {affectionateChat,planAffectionApproach,populationFor,npcPosition,motionPosition} from '../shared/population.js';
import {canStand} from '../shared/map.js';
import {freshRealm,realmEvent,snapshot} from '../worker/realm.js';
for(const phrase of ['I love you!','I really love u','Love ya','much love','sending love','You are loved','love everyone'])assert(affectionateChat(phrase),phrase);
for(const phrase of ['I love pizza','I do not love you','I hate you','Never love you','love you not','no love for you','not sending love','stop love you'])assert(!affectionateChat(phrase),phrase);
let now=Date.now(),found=null,position=null;
for(const zone of ['emberhaven','verdant','sunstone','frostfall']){
 for(const n of populationFor(zone).npcs){
  if(n.resident)continue;const pos=npcPosition(n,now);
  for(const a of [0,1,2,3,4,5]){
   const p={zone,hp:10,x:pos.x+Math.cos(a)*50,y:pos.y+Math.sin(a)*50};if(!canStand(p.x,p.y,zone))continue;
   const r=planAffectionApproach(p,[],{},now);if(r){found=r;position=p;break}
  }if(found)break;
 }if(found)break;
}
assert(found,'No safe greeting found in four towns');assert(found.plan.loop.length);assert(found.arrivalAt-now<=2900);assert(!found.plan.stationary);assert(!populationFor(position.zone).npcs.find(n=>n.id===found.npcId).resident);
for(let t=now;t<found.until+2000;t+=40){const q=motionPosition(found.plan,t);assert(canStand(q.x,q.y,position.zone));}
const end=motionPosition(found.plan,found.arrivalAt);assert(Math.hypot(end.x-position.x,end.y-position.y)>=19);assert(Math.hypot(end.x-position.x,end.y-position.y)<=37);
assert(!planAffectionApproach({...position,bigotTaxUntil:now+100000},[],{},now));assert(!planAffectionApproach({...position,ghost:true},[],{},now));assert(!planAffectionApproach({...position,hp:0},[],{},now));
const s=freshRealm(),live=new Set(['dm','a','b']),session=id=>({client_id:id,dm:id==='dm',host_id:'dm',campaign_id:'affection-qa'});const event=(id,n,d,at=now)=>realmEvent(s,session(id),n,d,null,live,at);
for(const id of live)assert(event(id,'join',{name:id,race:0,className:'Fighter'}).changed);
Object.assign(s.players.a,position);Object.assign(s.players.b,position);const old={x:s.players.a.x,y:s.players.a.y,hp:s.players.a.hp,xp:s.players.a.xp,gold:s.players.a.gold};
assert(event('a','chat','I love you!',now).changed);const e=s.events.filter(x=>x.event==='npc-affection');assert(e.some(x=>x.target==='a'));assert(e.some(x=>x.target==='b'));assert(e.every(x=>!x.data.text&&x.data.playerId==='a'));assert.deepEqual({x:s.players.a.x,y:s.players.a.y,hp:s.players.a.hp,xp:s.players.a.xp,gold:s.players.a.gold},old);
const snap=snapshot(s,session('a'),live,0,1);assert(!('_lastAffection' in snap.profile));assert(snap.board.npcMotions.some(m=>m.mode==='affection'));
assert(event('a','chat','I love you!',now+1000).changed);assert.equal(s.events.filter(x=>x.event==='npc-affection').length,e.length);
assert(event('b','chat','I do not love you',now+1000).changed);assert.equal(s.events.filter(x=>x.event==='npc-affection').length,e.length);
console.log('PASS: affectionate-chat matching, cooldown, actual safe NPC greeting route with natural patrol, nearby audience, tax/ghost exclusion, no character changes.');
