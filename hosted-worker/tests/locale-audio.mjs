import assert from 'node:assert/strict';
import {nextGullCall,gullCallSamples} from '../client/src/gull-calls.js';
import {LOCALE_SOUND_SPECS,localeSamples,snowStepSamples} from '../client/src/locale-audio.js';
const rand=()=>{let seed=12345;return()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)};
const rms=a=>Math.sqrt(a.reduce((s,v)=>s+v*v,0)/a.length);
for(const [kind,[duration]] of Object.entries(LOCALE_SOUND_SPECS)){
 const rate=16000,s=localeSamples(kind,rate,rand());
 assert.equal(s.length,rate*duration);assert(s.every(v=>Number.isFinite(v)&&Math.abs(v)<=.9));
 assert(Math.abs(s[0])<.001&&Math.abs(s.at(-1))<.001);
 assert(rms(s)>.001&&rms(s)<.3);
 console.log(kind+' loop '+duration+'s RMS '+rms(s).toFixed(3));
}
const step=snowStepSamples(48000,rand());assert.equal(step.length,9120);assert.equal(step[0],0);assert(Math.abs(step.at(-1))<.001);assert(rms(step)<.23);
const quiet=localeSamples('gulls',16000,rand()),rate=16000;
const first=nextGullCall(null,rand()),at=Math.round(first.gap*rate),length=gullCallSamples(first.variant,rate).length;
assert(rms(quiet.slice(at,at+length))>rms(quiet.slice(0,rate))*4);
console.log('PASS: sparse gull calls, smooth loop seams, distinct ship/city/frost layers and soft, tapered snow footsteps.');
