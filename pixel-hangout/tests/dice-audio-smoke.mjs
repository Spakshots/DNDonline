import assert from 'node:assert/strict';
const buffers=[],starts=[],filters=[];let oscillatorCount=0;
const node=()=>({connect(){},frequency:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}},Q:{value:0},gain:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}}});
class AudioContext{constructor(){this.sampleRate=48000;this.currentTime=0;this.state='running';this.destination={}}
 createBuffer(ch,n){const v=new Float32Array(n);buffers.push(v);return {getChannelData:()=>v}}
 createBufferSource(){return {...node(),start(t){starts.push(t)}}}
 createBiquadFilter(){const f=node();filters.push(f);return f}
 createGain(){return node()}
 createOscillator(){oscillatorCount++;return {...node(),start(){},stop(){}}}
}
globalThis.localStorage={getItem:()=>null,setItem(){}};
globalThis.window={AudioContext};
const {sound,toggleMuted}=await import('../client/src/audio.js');
sound('dice-roll');assert.equal(buffers.length,9);assert.equal(oscillatorCount,0);assert(starts.at(-1)<.72);
for(const b of buffers){assert(b.every(Number.isFinite));assert(Math.max(...b.map(Math.abs))<1);let early=0,late=0;for(let n=0;n<500;n++){early+=b[n]**2;late+=b[b.length-1-n]**2}assert(early>late*40)}
assert(filters.every(f=>f.type==='lowpass'&&f.frequency.value<3000));
sound('dice-land');assert.equal(buffers.length,10);assert.equal(oscillatorCount,0);
sound('dice-suspense');assert.equal(buffers.length,22);assert(oscillatorCount>0);const n=buffers.length;toggleMuted();sound('dice-roll');assert.equal(buffers.length,n);
console.log('PASS: short damped contact sounds, low-pass filtering, no ordinary landing chime, suspense and mute.');
