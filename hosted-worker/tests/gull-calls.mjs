import assert from 'node:assert/strict';
import {GULL_VARIANTS,gullCallSamples,nextGullCall} from '../client/src/gull-calls.js';
const seen=new Set(),clips=Array.from({length:GULL_VARIANTS},(_,i)=>gullCallSamples(i));
assert.equal(clips.length,3);assert.equal(new Set(clips.map(c=>c.length)).size,3);
for(const [i,c] of clips.entries()){assert(c.length>4000&&c.length<24000);assert.equal(Math.abs(c[0]),0);assert.equal(Math.abs(c.at(-1)),0);assert(c.some(x=>Math.abs(x)>.25),'audible field-recorded variant '+i);assert(c.every(x=>Number.isFinite(x)&&Math.abs(x)<=1))}
let seed=95;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
let prev=null,short=0,long=0,normal=0;const gaps=new Set();
for(let i=0;i<1000;i++){
 const p=nextGullCall(prev,rand);seen.add(p.variant);gaps.add(p.gap.toFixed(1));
 if(prev){assert.notEqual(p.variant,prev.variant);assert(p.gap>=.9&&p.gap<=38);assert(p.burst<=2);if(p.gap<4)short++;else if(p.gap>=22)long++;else normal++}
 assert(p.rate>=.94&&p.rate<=1.06);assert(p.volume>=.4&&p.volume<=.64);
 prev=p;
}
assert.equal(seen.size,3);assert(short>100&&long>100&&normal>200);assert(gaps.size>100);
const nodes=[],gains=[];
globalThis.localStorage={getItem:()=>null,setItem(){}};
const param=()=>({value:0,setTargetAtTime(v){this.value=v}});
class AudioContext{constructor(){this.sampleRate=16000;this.currentTime=100;this.destination={};this.state='running'}
 createBuffer(_,n){const data=new Float32Array(n);return {getChannelData:()=>data,length:n}}
 createBufferSource(){const n={connect(){},start(when){this.when=when},stop(){this.stopped=true;this.onended?.()},loop:false,playbackRate:param()};nodes.push(n);return n}
 createGain(){const n={connect(){},gain:param()};gains.push(n);return n}
 createBiquadFilter(){return {connect(){},frequency:param()}}
}
globalThis.window={AudioContext};
const {ambientLocaleSound}=await import('../client/src/audio.js');
ambientLocaleSound(['gulls'],35);assert.equal(nodes.length,1);const a=nodes[0];assert(a.when>=102&&a.when<=107&&!a.loop);
ambientLocaleSound(['gulls'],50);assert.equal(nodes.length,1,'poll does not restart scheduled call');
a.onended();assert.equal(nodes.length,2);const b=nodes[1];assert.notEqual(a.buffer.length,b.buffer.length);assert(!b.loop&&b.when>=100.9);
ambientLocaleSound([],35);assert(b.stopped);assert.equal(nodes.length,2,'leaving coast cancels future calls');
b.onended();assert.equal(nodes.length,2,'stale completion cannot schedule another call');
ambientLocaleSound(['gulls'],35);assert.equal(nodes.length,3,'returning to beach starts new schedule');
console.log('PASS three distinct natural caws, variable cadence and bursts, no overlap/repetition, safe locale lifecycle.');
