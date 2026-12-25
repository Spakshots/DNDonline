import assert from 'node:assert/strict';
import {wildlifeGait,ambientWildlife,encounterWildlife,NATURALIST_SPECIES,WILD_ANIMALS} from '../shared/wildlife.js';
import {TRAILS,canStand} from '../shared/map.js';
const kinds=new Set([...Object.keys(NATURALIST_SPECIES),...Object.keys(WILD_ANIMALS)]);
const profiles=new Set();
for(const kind of kinds){
 assert.equal(wildlifeGait(kind,0),0);assert.equal(wildlifeGait(kind,1),1);
 let prev=0,lo=Infinity,hi=0;const samples=[];
 for(let i=1;i<=400;i++){const q=wildlifeGait(kind,i/400),speed=(q-prev)*400;assert(q>=prev&&q<=1);assert(speed>.50&&speed<1.50);lo=Math.min(lo,speed);hi=Math.max(hi,speed);samples.push(q);prev=q}
 assert(hi-lo>.40,kind+' has no meaningful variation');profiles.add(JSON.stringify(samples));
}
assert.equal(profiles.size,kinds.size);
let sightings=0,pauses=0;
for(const zone of Object.values(TRAILS))for(const fn of [ambientWildlife,encounterWildlife]){
 let prev=null;
 for(let t=100000;t<260000;t+=125){
  const a=fn(zone.id,t);if(!a){prev=null;continue}
  assert(canStand(a.x,a.y,zone.id));assert.deepEqual(fn(zone.id,t),a);sightings++;
  if(a.id===prev?.id){const d=Math.hypot(a.x-prev.x,a.y-prev.y);assert(d<=6,'no jump');
   if(!a.moving&&!prev.moving){assert.equal(d,0);pauses++}
  }prev=a;
 }
}
assert(sightings>10000&&pauses>1000);
console.log('PASS '+kinds.size+' distinctive bounded real-time gait profiles, '+sightings+' collision-safe deterministic sightings, '+pauses+' stationary intervals unchanged.');
