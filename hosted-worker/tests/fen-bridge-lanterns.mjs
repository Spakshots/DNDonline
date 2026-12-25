import assert from 'node:assert/strict';
import {zoneInfo,worldLocations} from '../shared/map.js';
import {bridgePixels} from '../client/src/bridge-architecture.js';
import {fenBridgeLanternPlan,fenBridgeLanternFrame,paintFenBridgeLanterns} from '../client/src/fen-bridge-lanterns.js';
const z=zoneInfo('trail:2:2'),plan=fenBridgeLanternPlan(z),actual=bridgePixels(z,z.bridges[0]).filter(q=>q.color==='#f7dfa2');
assert.equal(plan.lights.length,4);assert.deepEqual(plan.lights.map(a=>a.core),actual);
assert(plan.lights.some(a=>a.reflection.length>0)&&plan.lights.some(a=>!a.reflection.length));
for(const v of worldLocations())if(v.id!==z.id)assert.equal(fenBridgeLanternPlan(zoneInfo(v.id)),null);
assert.equal(fenBridgeLanternFrame(plan,1234,'day').length,0);
const frame=fenBridgeLanternFrame(plan,1234,'night','clear');assert(frame.some(q=>q.kind==='reflection'));
const inside=(rects,x,y)=>rects.some(([a,b,w,h])=>Math.floor(x/16)>=a&&Math.floor(x/16)<a+w&&Math.floor(y/16)>=b&&Math.floor(y/16)<b+h);
for(const q of frame){
 assert(q.alpha>0&&q.alpha<=1);
 for(const dx of [0,q.w-1])for(const dy of [0,q.h-1]){
  if(q.kind==='reflection'){assert(inside(z.water,q.x+dx,q.y+dy));assert(!inside(z.bridges,q.x+dx,q.y+dy))}
  else assert(inside(z.bridges,q.x+dx,q.y+dy));
 }
}
assert.notDeepEqual(frame,fenBridgeLanternFrame(plan,2000,'night','clear'));
assert.deepEqual(fenBridgeLanternFrame(plan,0,'night','clear',true),fenBridgeLanternFrame(plan,9999,'night','clear',true));
assert(fenBridgeLanternFrame(plan,1234,'night','rain').every((q,i)=>q.alpha<=frame[i].alpha));
let draws=0;assert.equal(paintFenBridgeLanterns({fillStyle(){},fillRect(){draws++}},plan,1234,'night','clear',false),draws);
console.log('PASS actual four Lantern Fen bridge cores, wet-only rippling reflections on two water-side lanterns, no fake obstructions, phase/weather/reduced motion.');
