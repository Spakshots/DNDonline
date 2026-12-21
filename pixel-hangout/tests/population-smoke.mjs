import assert from 'node:assert/strict';
import {REGIONS,zoneInfo,canStand,interactions} from '../shared/map.js';
import {newCharacter} from '../shared/rules.js';
import {populationFor,npcPosition,nearbyPopulation,claimLoot,talkToNpc} from '../shared/population.js';
const all=[...Object.keys(REGIONS),...Object.keys(REGIONS).flatMap(z=>REGIONS[z].buildings.map(b=>'interior:'+b.id))];
for(let n=0;n<50;n++){
 let id='trail:'+n;if(!zoneInfo(id))break;
 all.push(id);
 for(let m=1;m<20;m++){let section=id+':'+m;if(!zoneInfo(section))break;all.push(section)}
}
let cacheCount=0,npcCount=0,trailCount=0,trailTravelers=0,gearCount=0;
for(const zone of all){
 const {npcs,caches}=populationFor(zone);
 if(zone.startsWith('trail:')){trailCount++;trailTravelers+=npcs.length;assert(npcs.length<=1)}else if(zone.startsWith('interior:'))assert.equal(npcs.length,1);else assert.equal(npcs.length,5);assert(caches.length,zone+' caches');
 npcCount+=npcs.length;cacheCount+=caches.length;
 for(const npc of npcs){
  assert(npc.duration>0);
  for(const segment of npc.segments)
   for(let i=0;i<=10;i++){const t=i/10,p={x:segment.a.x+(segment.b.x-segment.a.x)*t,y:segment.a.y+(segment.b.y-segment.a.y)*t};assert(canStand(p.x,p.y,zone),zone+': NPC segment collision')}
  const now=Date.now(),at=npcPosition(npc,now);
  assert.deepEqual(at,npcPosition(npc,now),'same clock gives identical shared position');
  assert(talkToNpc({...at,zone},npc.id,now).message.includes(npc.name));
  assert(talkToNpc({x:-500,y:-500,zone},npc.id,now).error);
 }
 for(const c of caches){
  assert(canStand(c.x,c.y,zone));assert(!interactions(zone).some(g=>Math.hypot(c.x-g.x,c.y-g.y)<45));
  const p={...newCharacter(),zone,x:c.x,y:c.y},b={...newCharacter(),zone,x:c.x,y:c.y};
  assert.equal(nearbyPopulation(zone,p.x,p.y,[],Date.now()).kind,'loot');
  assert(claimLoot({...p,x:-200,y:-200},c.id).error);
  assert(claimLoot({...p,zone:'NOT-A-ZONE'},c.id).error);
  const gold=p.gold,xp=p.xp,rations=p.inventory.ration,potions=p.inventory.potion;
  assert(claimLoot(p,c.id).message);assert(p.claimedLoot.includes(c.id));
  assert.equal(p.gold,gold+(c.reward.gold||0));assert.equal(p.xp,xp+(c.reward.xp||0));
  assert.equal(p.inventory.ration,rations+(c.reward.ration||0));assert.equal(p.inventory.potion,potions+(c.reward.potion||0));
  const after=structuredClone(p);assert(claimLoot(p,c.id).error);assert.deepEqual(p,after);
  assert(claimLoot(b,c.id).message,'another player can independently open the same cache');
 }
}
assert(trailTravelers/trailCount>=.2&&trailTravelers/trailCount<=.5);console.log('Trail travelers:',trailTravelers,'/',trailCount);
console.log(`PASS: ${npcCount} inhabitants, ${cacheCount} caches across ${all.length} regions; route collision, access, talk and claim checks passed.`);
