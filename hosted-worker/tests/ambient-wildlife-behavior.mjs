import assert from 'node:assert/strict';
import {TRAILS,canStand} from '../shared/map.js';
import {ambientWildlife,NATURALIST_SPECIES} from '../shared/wildlife.js';
import {paintAmbientWildlife} from '../client/src/wildlife-art.js';
const render=(p,reduced=false)=>{
 const out=[];let c,a;paintAmbientWildlife({fillStyle(color,alpha){c=color;a=alpha},fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));assert(w>0&&h>0);assert(y+h<=2);out.push([x,y,w,h,c,a])}},p,reduced);return JSON.stringify(out);
};
for(const kind of Object.keys(NATURALIST_SPECIES))for(const facing of ['left','right','up','down']){
 const p={kind,facing,frame:0,moving:false};
 assert(new Set([0,1,2,3].map(idleFrame=>render({...p,idleFrame}))).size>1,kind+' never animates while resting');
 assert.equal(new Set([0,1,2,3].map(idleFrame=>render({...p,idleFrame},true))).size,1);
}
const paused=new Set(),moving=new Set();let stationary=0,moved=0;
for(const z of Object.values(TRAILS)){
 let prev;
 for(let t=100000;t<520000;t+=100){
  const a=ambientWildlife(z.id,t);if(!a){prev=null;continue}
  assert(canStand(a.x,a.y,z.id));assert.deepEqual(a,ambientWildlife(z.id,t));assert(a.alpha>=0&&a.alpha<=1);
  if(a.moving){moving.add(a.kind);moved++}else{paused.add(a.kind);assert.equal(a.frame,0)}
  if(prev?.id===a.id){assert(Math.hypot(prev.x-a.x,prev.y-a.y)<5);if(!prev.moving&&!a.moving){assert.equal(prev.x,a.x);assert.equal(prev.y,a.y);stationary++}}
  prev=a;
 }
}
assert.deepEqual([...paused].sort(),Object.keys(NATURALIST_SPECIES).sort());
assert.deepEqual([...moving].sort(),Object.keys(NATURALIST_SPECIES).sort());
assert(stationary>200&&moved>1000);
console.log('PASS all eleven small fauna pause, perch or forage on deterministic safe routes, all idle art varies by species, reduced motion is respected, no instant jumps.');
