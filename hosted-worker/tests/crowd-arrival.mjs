import assert from 'node:assert/strict';
import {worldLocations,canStand,interactions,closestInteraction} from '../shared/map.js';
import {NPC_SPACING,populationFor,npcPosition,initialCrowdPositions,planConductMotion,talkToNpc} from '../shared/population.js';
import {newCharacter} from '../shared/rules.js';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),now=1700000000000;let pairs=0,overlaps=0,gates=0,avoid=0,talks=0;
for(const z of worldLocations()){
 const ns=populationFor(z.id).npcs;
 for(let s=0;s<120;s++){
  const actors=ns.map(n=>({id:n.id,...npcPosition(n,now+s*250),fixed:!!n.resident})),positions=initialCrowdPositions(z.id,actors);
  for(let i=0;i<actors.length;i++)for(let j=0;j<i;j++){
   pairs++;if(distance(actors[i],actors[j])<NPC_SPACING)overlaps++;
   const a=positions.get(actors[i].id),b=positions.get(actors[j].id);assert(canStand(a.x,a.y,z.id));assert(canStand(b.x,b.y,z.id));assert(distance(a,b)>=NPC_SPACING-1e-4,z.id+' overlapping initial visual actors');
  }
  // No relocation when a point already has room; fixed actors retain priority.
  const reverse=initialCrowdPositions(z.id,[...actors].reverse());for(const [id,pos] of positions)assert.deepEqual(reverse.get(id),pos);
 }
 for(const n of ns){
  const p=npcPosition(n,now),who={...newCharacter('Fighter'),zone:z.id,x:p.x,y:p.y,bigotTaxUntil:now+120000};
  assert(talkToNpc(who,n.id,now).shunned);talks++;
  if(!n.resident)for(let t=0;t<3;t++)for(const [dx,dy] of [[10,0],[-10,0],[0,10],[0,-10]]){
   const at=now+t*2372,pos=npcPosition(n,at),speaker={x:pos.x+dx,y:pos.y+dy};if(!canStand(speaker.x,speaker.y,z.id))continue;
   const route=planConductMotion(z.id,n,pos,speaker,at,'avoid');assert(route,z.id+' stuck avoider');assert(route.segments.every(s=>canStand(s.b.x,s.b.y,z.id)));avoid++;
  }
 }
 for(const q of interactions(z.id)){
  if(q.direction&&!q.auto)continue;gates++;
  const dir=q.direction||(q.id==='exit'?'south':'north'),[dx,dy]=({north:[0,-1],south:[0,1],east:[1,0],west:[-1,0]})[dir];let reachable=false;
  for(let lateral=-10;lateral<=10&&!reachable;lateral+=2){
   let ok=true;for(let r=20;r>=10;r--){const x=q.x-dx*r+dy*lateral,y=q.y-dy*r+dx*lateral;if(!canStand(x,y,z.id)||r<=11&&closestInteraction(z.id,x,y)?.id!==q.id){ok=false;break}}
   if(ok)reachable=true;
  }
  assert(reachable,z.id+' inaccessible automatic entrance '+q.id);
 }
}
assert(overlaps>100);assert(gates>=250);assert(avoid>700);assert(talks>100);
console.log('PASS: '+overlaps+' original close patrol crossings corrected across '+pairs+' sampled NPC-pairs; '+avoid+' avoidance routes, '+talks+' NPC interactions and '+gates+' automatic gate approach lanes valid.');
