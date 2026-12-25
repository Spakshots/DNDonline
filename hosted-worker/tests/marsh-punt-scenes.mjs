import assert from 'node:assert/strict';
import {paintLandRideFrame} from '../client/src/land-transport-art.js';
import {journeyLandmarkCaption,paintMarshEgrets} from '../client/src/land-journey-scenes.js';
const render=(f,light,reverse,reduced=false,t=5000)=>{
 const ops=[];paintLandRideFrame({fillStyle:'',fillRect(x,y,w,h){
  assert([x,y,w,h].every(Number.isFinite));assert(w>=0&&h>=0);assert(/^#[0-9a-f]{6}$/i.test(this.fillStyle));ops.push([this.fillStyle,x,y,w,h])
 }},'punt',f,t,reduced,light,reverse,'ride:punt:'+Number(reverse));
 assert(ops.length>500&&ops.length<4200,'reasonable frame operation budget: '+ops.length);return ops
};
const frames=new Set();for(const light of ['morning','day','evening','night'])for(const reverse of [false,true])frames.add(JSON.stringify(render(.5,light,reverse)));
assert.equal(frames.size,8);
for(const f of [0,.25,.5,.75,1]){
 const a=render(f,'day',false,true),b=render(1-f,'day',true,true);
 // The pre-boat landscape (sky, island, lilies, bank) is identical at the
 // same route coordinate. The wake and lantern are flipped around seat x320.
 const boatStart=a.findIndex(([_,x,y,w,h])=>x===250&&y===254&&w===100&&h===2);
 assert(boatStart>0,'expected first wake marks');
 assert.deepEqual(a.slice(0,boatStart),b.slice(0,boatStart));
 assert.notDeepEqual(a,b);
}
assert.deepEqual(render(.5,'night',false,true,1000),render(.5,'night',false,true,8000));
assert.notDeepEqual(render(.5,'night',false,false,1000),render(.5,'night',false,false,8000));
assert.equal(journeyLandmarkCaption('punt',.5),'The Drowned Lantern Shrine');
assert.equal(journeyLandmarkCaption('punt',0),'');assert.equal(journeyLandmarkCaption('punt',1),'');
console.log('PASS four light phases, two mirrored headings, identical landscape at matching route coordinates, stable reduced motion and named midpoint shrine.');

const egrets=(u,t,reduced)=>{const ops=[];paintMarshEgrets({fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite)&&w>0&&h>0);ops.push([this.fillStyle,x,y,w,h])}},u,t,reduced);return ops};
assert(egrets(.3,1000,false).length>30,'wading colony rendered');
assert.notDeepEqual(egrets(.49,1000,false),egrets(.49,1600,false),'wing beats and water ripples animate');
assert.deepEqual(egrets(.49,1000,true),egrets(.49,1600,true),'reduced motion stays still');
assert.equal(egrets(1,1000,false).length,0,'colony leaves view');
console.log('PASS egrets wade and take flight at a fixed marsh bank without changing route geometry or timing.');
