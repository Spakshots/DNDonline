import assert from 'node:assert/strict';
import {drawVictoryCelebration} from '../client/src/victory-celebration.js';
import {victoryFanfareSamples} from '../client/src/victory-fanfare.js';
function record(){let ops=[],depth=0;const c=new Proxy({},{get(_,key){return(...v)=>{assert(v.every(a=>typeof a!=='number'||Number.isFinite(a)));if(key==='save')depth++;if(key==='restore')depth--;ops.push([key,...v])}},set(_,key,value){if(key==='globalAlpha')assert(value>=0&&value<=1);ops.push([key,value]);return true}});return {c,ops,depth:()=>depth}}
for(const [w,h] of [[1000,700],[280,180],[280,700]]){
 const active=record(),reduced=record(),expired=record();
 drawVictoryCelebration(active.c,w,h,1100,'Crystal trial');drawVictoryCelebration(reduced.c,w,h,1100,'Crystal trial',true);drawVictoryCelebration(expired.c,w,h,4300,'Crystal trial');
 assert.equal(active.depth(),0);assert.equal(reduced.depth(),0);assert(active.ops.length>reduced.ops.length);assert.equal(expired.ops.length,0);
 assert(active.ops.some(v=>v[0]==='fillText'&&v[1]==='VICTORY'));assert(reduced.ops.some(v=>v[0]==='fillText'&&v[1]==='Crystal trial'));
}
const a=victoryFanfareSamples(16000),b=victoryFanfareSamples(16000);
assert.equal(a.length,50400);assert.deepEqual(a,b);assert(a.every(Number.isFinite));assert(Math.max(...a)<=.79&&Math.min(...a)>=-.79);assert(Math.abs(a[0])<.001&&Math.abs(a.at(-1))<.001);assert(a.some(v=>Math.abs(v)>.5));assert.equal(victoryFanfareSamples(100),null);
console.log('PASS: legible pixel crest, mobile geometry, reduced animation, bounded original victory fanfare with silence at edges.');
