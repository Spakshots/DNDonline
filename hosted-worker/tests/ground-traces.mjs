import assert from 'node:assert/strict';
import {addGroundTrace,groundTraceFrame,paintGroundTraces,MAX_GROUND_TRACES} from '../client/src/ground-traces.js';
const step={x:200,y:220,dx:1,dy:0,time:1000,left:true};
const signatures=new Set();
for(const surface of ['snow','sand','mud','dirt','ice']){
 const a=addGroundTrace([],{...step,surface}),b=addGroundTrace(a,{...step,surface,left:false,time:1280});
 assert.equal(a.length,1);assert.equal(b.length,2);assert(a[0].y<b[1].y);assert(a[0].x<step.x);
 const f=groundTraceFrame(b,1350),later=groundTraceFrame(b,2500);
 assert(f.ops.length>=3);assert(f.ops.every(q=>Object.values(q).every(Number.isFinite)&&q.alpha>0&&q.alpha<=1&&q.w>0&&q.h>0));
 signatures.add(JSON.stringify(f.ops));assert(later.ops.length<f.ops.length||later.ops.every(q=>q.alpha<.4));
 assert.deepEqual(groundTraceFrame(b,6000).alive,[]);assert.deepEqual(groundTraceFrame(b,1350,true),{alive:[],ops:[]});
 let painted=0;const kept=paintGroundTraces({fillStyle(){},fillRect(x,y,w,h){assert(x>290&&y>90);painted++}},b,1350,false,(x,y)=>({x:x*1.6,y:y*.5}));
 assert.equal(painted,f.ops.length);assert.equal(kept.length,2);
}
assert.equal(signatures.size,5);
for(const surface of ['stone','wood','grass','bridge'])assert.deepEqual(addGroundTrace([],{...step,surface}),[]);
for(const k of ['ghost','jump','reduced'])assert.deepEqual(addGroundTrace([],{...step,surface:'snow',[k]:true}),[]);
assert.deepEqual(addGroundTrace([],{...step,surface:'snow',dx:0,dy:0}),[]);
let a=[];for(let i=0;i<100;i++)a=addGroundTrace(a,{...step,surface:'snow',time:i*30});assert.equal(a.length,MAX_GROUND_TRACES);
console.log('PASS five distinct surface traces, alternating real steps, bounded expiry, projection, reduced motion, ghost/jump and hard-surface exclusion.');

// Intense storms erase tracks on exposed surfaces sooner; calm weather
// preserves the baseline. Strong wind visibly shifts only the loose puffs.
const id=(x,y)=>({x,y}),snow=addGroundTrace([],{...step,surface:'snow'}),sand=addGroundTrace([],{...step,surface:'sand'}),mud=addGroundTrace([],{...step,surface:'mud'});
for(const [history,weather,age] of [[snow,'blizzard',2200],[sand,'dust',1900],[mud,'rain',2450]]){
 const time=step.time+age,clear=groundTraceFrame(history,time,false,id,{weather:'clear',intensity:100});
 assert.equal(clear.alive.length,1);
 assert.equal(groundTraceFrame(history,time,false,id,{weather,intensity:100}).alive.length,0);
 assert.deepEqual(groundTraceFrame(history,time,false,id,{weather,intensity:0}),clear);
}
const calm=groundTraceFrame(snow,1200,false,id),wind=groundTraceFrame(snow,1200,false,id,{weather:'blizzard',intensity:100});
assert(!wind.ops.slice(2).every((q,i)=>q.x===calm.ops[i+2].x),'powder puffs drift downwind');
assert.deepEqual(groundTraceFrame(snow,1200,true,id,{weather:'blizzard',intensity:100}),{alive:[],ops:[]});
console.log('PASS weather-sensitive snow, sand, mud trail expiry and drifting powder, with calm and reduced-motion behavior unchanged.');
