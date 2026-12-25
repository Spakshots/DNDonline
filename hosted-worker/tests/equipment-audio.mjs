import assert from 'node:assert/strict';
import {equipmentCue,gearSoundSamples} from '../client/src/gear-audio.js';
import {BASE_GEAR,gearInfo} from '../shared/equipment.js';
const expected={Longsword:'equip-blade',Longbow:'equip-bow','Plate Armor':'equip-armor','Leather Armor':'equip-leather',Shield:'equip-shield',Quarterstaff:'equip-wood',Warhammer:'equip-heavy'};
for(const [k,v] of Object.entries(expected))assert.equal(equipmentCue(gearInfo(k)),v);
const cues=new Set(Object.keys(BASE_GEAR).map(k=>equipmentCue(gearInfo(k))));assert.equal(cues.size,7);
const signatures=new Set();
for(const sampleRate of [22050,44100,48000])for(const cue of cues){
 const samples=gearSoundSamples(cue,sampleRate);assert(samples.length>=.2*sampleRate&&samples.length<=.5*sampleRate);assert(samples.every(Number.isFinite));assert(samples.every(x=>Math.abs(x)<=.851));assert.equal(samples[0],0);assert.equal(samples.at(-1),0);
 let energy=0;for(const x of samples)energy+=x*x;assert(energy/samples.length>1e-6);if(sampleRate===44100)signatures.add(Math.round(energy*1000));
}
assert.equal(signatures.size,7);assert.equal(gearSoundSamples('unknown').length,0);
console.log('PASS: 22 gear bases mapped to seven distinct bounded equip Foley cues; finite waveforms, softened edges, weapon/armor/shield differentiation.');
const gains=[],sources=[];
class AudioContext {
 constructor(){this.sampleRate=44100;this.currentTime=1;this.destination={};this.state='running'}
 createBuffer(_,n){const v=new Float32Array(n);return {getChannelData:()=>v}}
 createBufferSource(){const s={connect(dest){this.dest=dest},start(t){this.started=t}};sources.push(s);return s}
 createGain(){const g={connect(dest){this.dest=dest},gain:{value:0,target:0,setTargetAtTime(v){this.target=v}}};gains.push(g);return g}
}
globalThis.localStorage={getItem:()=>null,setItem(){}};globalThis.window={AudioContext};
const {sound,toggleMuted,setMasterVolume}=await import('../client/src/audio.js');
for(const cue of cues)sound(cue);
assert.equal(sources.length,7);const master=gains.find(g=>g.dest&&g.gain.value===3);assert(master);
for(const s of sources){assert(s.buffer.getChannelData(0).length>0);assert.equal(s.dest.dest.dest,master);assert.equal(s.started,1)}
toggleMuted();sound('equip-blade');assert.equal(sources.length,7);assert.equal(master.gain.target,0);toggleMuted();setMasterVolume(400);sound('equip-bow');assert.equal(sources.length,8);assert.equal(master.gain.target,4);
console.log('PASS: real audio dispatcher plays one buffer per cue, routes to master volume, respects mute and 400% maximum.');

for(const cue of cues){sound(cue.replace('equip-','unequip-'));const s=sources.at(-1);assert.equal(s.dest.gain.value,.035);assert(s.buffer.getChannelData(0).length>0)}
assert.equal(sources.length,15);console.log('PASS existing equipment samples are reused for unequip with 78% lower output gain; equip unchanged.');
