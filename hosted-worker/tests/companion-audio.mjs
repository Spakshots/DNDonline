import assert from 'node:assert/strict';
import {animalRecording} from '../client/src/animal-recordings.js';
const store=new Map(),nodes=[],gains=[];
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
const param=()=>({value:0,setTargetAtTime(v){this.value=v}});
class AudioContext{constructor(){this.sampleRate=16000;this.currentTime=1;this.destination={};this.state='running'}
 createBuffer(_,n){const data=new Float32Array(n);return {getChannelData:()=>data}}
 createBufferSource(){const n={connect(){},start(){},stop(){this.stopped=true},playbackRate:param()};nodes.push(n);return n}
 createGain(){const n={connect(){},gain:param()};gains.push(n);return n}
 createBiquadFilter(){return {connect(){},frequency:param()}}
}
globalThis.window={AudioContext};
const {ambientSound,companionBark,companionVoice,companionSoundsEnabled,toggleCompanionSounds,toggleMuted}=await import('../client/src/audio.js');
const gull=animalRecording('gull'),bark=animalRecording('bark');assert(gull.length>5*16000);assert(bark.length>4000&&bark.length<6000);assert.equal(gull[0],0);assert.equal(gull.at(-1),0);assert(gull.some(x=>x>.3));assert(bark.some(x=>x>.3));
ambientSound('ocean',45);assert(companionSoundsEnabled());assert(!companionBark(111));assert(companionBark(20));const barkNode=nodes.at(-1);assert(!companionBark(20));assert.equal(toggleCompanionSounds(),false);assert(barkNode.stopped);assert.equal(store.get('dndonline.companion-sounds'),'off');assert(!companionBark(20));assert(!nodes[0].stopped);assert(toggleCompanionSounds());assert(companionBark(30));nodes.at(-1).onended();toggleMuted();assert(!companionBark(10));toggleMuted();
console.log('PASS authentic gull/bark samples, nearby dog sound once, independent persisted companion switch, master mute.');
// Timed caravan boarding plays one genuine animal recording, not a generated
// voice; existing animal-voice toggle and mute apply.
const {sound}=await import('../client/src/audio.js');
const camel1=animalRecording('camel1'),camel2=animalRecording('camel2');
assert(camel1.length===16000*.63);assert(camel2.length===16000*.77);assert.notDeepEqual(camel1,camel2);for(const c of [camel1,camel2]){assert.equal(c[0],0);assert.equal(c.at(-1),0);assert(c.every(v=>Math.abs(v)<=.45))}
assert(camel1.some(v=>Math.abs(v)>.4)&&camel2.some(v=>Math.abs(v)>.4));
let count=nodes.length;sound('transport-camel');assert.equal(nodes.length,count+1);
sound('transport-sled');assert.equal(nodes.length,count+1,'one voice instead of overlap');
nodes.at(-1).onended();sound('transport-sled');assert.equal(nodes.length,count+2);nodes.at(-1).onended();
toggleCompanionSounds();sound('transport-camel');assert.equal(nodes.length,count+2);toggleCompanionSounds();
toggleMuted();sound('transport-sled');assert.equal(nodes.length,count+2);toggleMuted();
console.log('PASS authentic camel/sled boarding calls, one voice at a time, honors companion and master mute.');

const {companionVoiceChoice,nearbyCompanionVoice,companionVoiceDelay}=await import('../client/src/companion-voices.js');
assert.equal(companionVoiceChoice('camel',()=>0),'camel1');assert.equal(companionVoiceChoice('camel',()=>.99),'camel2');assert.equal(companionVoiceChoice('horse'),'horse');assert.equal(companionVoiceChoice('wolf',()=>0),'wolf1');assert.equal(companionVoiceChoice('wolf',()=>.99),'wolf2');
assert(!companionVoice('invalid',10));
assert(!companionVoice('horse',111));assert(companionVoice('horse',20));assert.equal(nodes.at(-1).buffer.getChannelData(0).length,animalRecording('horse').length);
assert(!companionVoice('camel',20));nodes.at(-1).onended();assert(companionVoice('camel',20));const cam=nodes.at(-1);assert([animalRecording('camel1').length,animalRecording('camel2').length].includes(cam.buffer.getChannelData(0).length));toggleCompanionSounds();assert(cam.stopped);assert(!companionVoice('horse',20));toggleCompanionSounds();
const sprite=(species,x,ownerId='a',visible=true)=>({data:{species,ownerId},g:{visible},x,y:0});
assert.deepEqual(nearbyCompanionVoice([sprite('horse',10,null),sprite('wolf',1),sprite('camel',15),sprite('husky',25,null)],{x:0,y:0}),{species:'wolf',distance:1});
assert.equal(nearbyCompanionVoice([sprite('horse',3,null),sprite('fox',1,null),sprite('husky',120),sprite('camel',2,'a',false)],{x:0,y:0}),null);
const pack=[sprite('husky',12),sprite('horse',22),sprite('mule',40)];pack.forEach((a,i)=>a.data.id='pet-'+i);
const listener={x:0,y:0};assert.equal(nearbyCompanionVoice(pack,listener,{random:()=>0}).id,'pet-0');
assert.equal(nearbyCompanionVoice(pack,listener,{previousId:'pet-0',random:()=>0}).id,'pet-1');
assert.equal(nearbyCompanionVoice(pack,listener,{previousId:'pet-0',random:()=>.99}).id,'pet-2');
assert.equal(nearbyCompanionVoice([pack[0]],listener,{previousId:'pet-0',random:()=>0}).id,'pet-0');
const randomOrder=Array.from({length:100},(_,i)=>nearbyCompanionVoice(pack,listener,{random:()=>i/100}).id);
assert(randomOrder.filter(x=>x==='pet-0').length>randomOrder.filter(x=>x==='pet-2').length);

assert.equal(companionVoiceDelay('husky',()=>0),25000);assert.equal(companionVoiceDelay('camel',()=>0),100000);assert.equal(companionVoiceDelay('horse',()=>1),90000);
for(const species of ['wolf','mule','fox']){
 const samples=animalRecording(species+'1');assert(samples.length>=8000);assert.equal(samples[0],0);assert.equal(samples.at(-1),0);assert(samples.some(v=>Math.abs(v)>.2));assert(companionVoice(species,20));const src=nodes.at(-1);assert.equal(src.playbackRate.value,1,'authentic pitch');assert(!companionVoice(species,20));src.onended();
 assert.equal(companionVoiceChoice(species,()=>.99),species+'2');
}
assert(companionVoiceDelay('wolf',()=>0)>=95000&&companionVoiceDelay('fox',()=>0)>=85000);
console.log('PASS genuine personal horse/camel/wolf/fox/mule recordings, rare natural spacing, authentic pitch, and shared audio toggle/distance/overlap protection.');
for(const species of ['wolf','mule','fox']){
 const a=animalRecording(species+'1'),b=animalRecording(species+'2');
 assert.notDeepEqual(a,b);for(const samples of [a,b]){assert.equal(samples[0],0);assert.equal(samples.at(-1),0);assert(samples.every(v=>Number.isFinite(v)&&Math.abs(v)<=.56));assert(samples.length<=160000)}
}
