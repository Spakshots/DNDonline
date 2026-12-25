import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
globalThis.localStorage={getItem:()=>null};globalThis.window={};
const {projectedPatrolFrame,projectedNpcPose}=await import('../client/src/projected-npc-motion.js');
const {hikeProjectionFor,hikePoint}=await import('../client/src/hike-projection.js'),{PopulationView}=await import('../client/src/population.js');
const base=1700000000000,p=hikeProjectionFor('skywatch');
let now=base,steps=[];
for(let i=1;i<=120;i++){
 const server=base+16*i+(i%5===0?-32:i%3===0?26:0),frame=projectedPatrolFrame(now,server,16);
 steps.push(frame.now-now);now=frame.now;
}
assert(steps.every(n=>n>=13&&n<=19),'render clock slews rather than jumps or stalls on clock updates');
const poseState={};
let results=[];for(let i=0;i<32;i++)results.push(projectedNpcPose(poseState,p,0,.5,16,'down'));
assert(results.slice(5).every(v=>v.moving&&v.dir==='down'&&!v.flip));
const yieldPose=projectedNpcPose(poseState,p,0,0,16,'down');assert(yieldPose.moving,'losing one short step must not jump to idle');
for(let i=0;i<20;i++)projectedNpcPose(poseState,p,0,0,16,'down');
assert(!poseState.wasWalking&&poseState.heading.dir==='down');
for(let i=0;i<16;i++)results.push(projectedNpcPose(poseState,p,-.5,0,16,'left'));
assert(results.at(-1).moving&&results.at(-1).dir==='side'&&results.at(-1).flip);
// Exercise actual population update and collision-checked position using a
// synthetic NPC along an existing summit walkway (not a special test path).
const mockSprite={setFrame(f){this.frame=f;return this},setFlipX(v){this.flip=v;return this}},box={setPosition(x,y){this.x=x;this.y=y;return this},setDepth(v){this.depth=v;return this}};
const start={x:300,y:244},end={x:356,y:244},npc={id:'qa-npc',phase:0,duration:4000000000000,segments:[{a:start,b:end,ms:4000000000000,moving:true,dir:'right'}]};
const n={npc:{...npc,phase:0,duration:2000,segments:[{a:start,b:end,ms:2000,moving:true,dir:'right'}]},pos:{...start},sprite:mockSprite,box};
const view=Object.create(PopulationView.prototype);Object.assign(view,{scene:{hikeProjection:p,projectPoint:(x,y)=>hikePoint(p,x,y),projectDepth:(x,y)=>y},zone:'skywatch',npcs:[n],custom:[],caches:[],reactions:new Map(),motions:{},frameAt:0});
const pos=[];
for(let i=0;i<70;i++){const t=i*16+(i%7===0?24:0)-(i%5===0?16:0);view.update(t,16);pos.push([box.x,box.y]);assert(Math.hypot(box.x-hikePoint(p,n.pos.x,n.pos.y).x,box.y-hikePoint(p,n.pos.x,n.pos.y).y)<1e-8)}
const dx=pos.slice(8).map((q,i)=>q[0]-pos[i+7][0]);
assert(dx.every(n=>n>0&&n<.78), 'actual projected walkers move continuously without catch-up hops');
console.log('PASS projected render clock, velocity and direction hysteresis, continuous real PopulationView motion on summit walkway.');
