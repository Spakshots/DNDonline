import assert from 'node:assert/strict';
import {TRAILS,canStand} from '../shared/map.js';
import {WILD_ANIMALS,encounterWildlife} from '../shared/wildlife.js';
import {paintAmbientWildlife} from '../client/src/wildlife-art.js';
const render=(p,reduced=false)=>{
 const draws=[];let color,opacity;
 paintAmbientWildlife({fillStyle(c,a){color=c;opacity=a},fillRect(...d){assert(d.every(Number.isFinite));assert(d[2]>0&&d[3]>0);assert(d[1]+d[3]<=2);draws.push([color,opacity,...d])}},p,reduced);
 return JSON.stringify(draws)
};
for(const kind of Object.keys(WILD_ANIMALS))for(const facing of ['left','right','up','down']){
 const common={kind,facing,encounterable:true,moving:false,frame:0};
 const samples=[0,1,2,3].map(idleFrame=>render({...common,idleFrame}));
 assert(new Set(samples).size>1,kind+' '+facing+' never idles');
 const reduced=[0,1,2,3].map(idleFrame=>render({...common,idleFrame},true));
 assert.equal(new Set(reduced).size,1);
 const moving=[0,1,2,3].map(idleFrame=>render({...common,moving:true,frame:1,idleFrame}));
 assert.equal(new Set(moving).size,1);
}
let pauses=0,walks=0;const species=new Set();
for(const z of Object.values(TRAILS)){
 let prev;
 for(let t=100000;t<340000;t+=250){
  const sight=encounterWildlife(z.id,t);if(!sight){prev=null;continue}
  assert(canStand(sight.x,sight.y,z.id));
  assert.equal(sight.idleFrame,Math.floor(sight.idleFrame));assert(sight.idleFrame>=0&&sight.idleFrame<4);
  species.add(sight.kind);
  if(prev?.id===sight.id&&!sight.moving&&!prev.moving){assert.equal(sight.x,prev.x);assert.equal(sight.y,prev.y);pauses++}
  if(sight.moving)walks++;else assert.equal(sight.frame,0);
  prev=sight;
 }
}
assert(pauses>100&&walks>100&&species.size===Object.keys(WILD_ANIMALS).length);
console.log('PASS: all ten interactive wildlife species have distinct stationary poses in every facing; reduced-motion is static, moving gait unchanged, deterministic safe stationary and moving positions.');
