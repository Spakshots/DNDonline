import assert from 'node:assert/strict';
const buffers=[],starts=[],filters=[];let oscillatorCount=0,ctx;
const node=()=>({connect(){},frequency:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}},Q:{value:0},gain:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}}});
class AudioContext{constructor(){this.sampleRate=48000;this.currentTime=0;this.state='running';this.destination={};ctx=this}
 createBuffer(ch,n){const v=new Float32Array(n);buffers.push(v);return {getChannelData:()=>v}}
 createBufferSource(){return {...node(),start(t){starts.push(t)}}}
 createBiquadFilter(){const f=node();filters.push(f);return f}
 createGain(){return node()}
 createOscillator(){oscillatorCount++;return {...node(),start(){},stop(){}}}
}
globalThis.localStorage={getItem:()=>null,setItem(){}};
globalThis.window={AudioContext};
const {sound,toggleMuted}=await import('../client/src/audio.js');
sound('dice-roll');assert.equal(buffers.length,10);assert.equal(oscillatorCount,0);assert.equal(starts.at(-1),.72);
for(const b of buffers){assert(b.every(Number.isFinite));assert(Math.max(...b.map(Math.abs))<1);let early=0,late=0;for(let n=0;n<500;n++){early+=b[n]**2;late+=b[b.length-1-n]**2}assert(early>late*40)}
assert(filters.every(f=>f.type==='lowpass'&&f.frequency.value<3000));
// A burst of separate roll events (including two-face advantage/disadvantage),
// duplicate starts and late landing callbacks must never overlap the active cue.
for(let i=0;i<25;i++){ctx.currentTime=i*.03;sound(i%2?'dice-roll':'dice-suspense');sound('dice-land')}
assert.equal(buffers.length,10);assert.equal(oscillatorCount,0);
ctx.currentTime=.81;sound('dice-suspense');assert.equal(buffers.length,24);assert(oscillatorCount>0);
const afterSuspense=buffers.length,afterOsc=oscillatorCount;
for(let i=0;i<60;i++){ctx.currentTime=.82+i*.05;sound('dice-roll');sound('dice-grand-land');sound('maim-build')}
assert.equal(buffers.length,afterSuspense);assert.equal(oscillatorCount,afterOsc);
ctx.currentTime=4;sound('maim-build');assert(oscillatorCount>afterOsc);const maimOsc=oscillatorCount;
ctx.currentTime=5;sound('dice-roll');sound('maim-land');sound('turn-ready');assert.equal(buffers.length,afterSuspense);assert.equal(oscillatorCount,maimOsc);
ctx.currentTime=8.61;sound('dice-roll');assert.equal(buffers.length,afterSuspense+10);
ctx.currentTime=9.5;const turnOsc=oscillatorCount;sound('turn-ready');assert.equal(oscillatorCount,turnOsc+2);
const n=buffers.length;toggleMuted();ctx.currentTime=10;sound('dice-roll');assert.equal(buffers.length,n);
console.log('PASS: one exclusive audible roll with integrated landing; 85 concurrent cues and delayed landing callbacks cannot overlap normal, suspense or Maim; mute works.');

const sceneKinds=['fog','quake','arcane','embers','frost','rally'];for(const kind of sceneKinds)sound('arena-cue-'+kind);assert.equal(buffers.length,n);toggleMuted();for(const kind of sceneKinds)sound('arena-cue-'+kind);assert.equal(buffers.length,n+6);assert(buffers.slice(-6).every(b=>b.length>48000&&b.every(Number.isFinite)));console.log('PASS six original arena scene cues each dispatch exactly one buffer and honor mute.');
