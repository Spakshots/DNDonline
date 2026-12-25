import assert from 'node:assert/strict';
import {nextSailFlap} from '../client/src/sail-flap-plan.js';
import {zoneInfo} from '../shared/map.js';
import {DEFAULT_ENVIRONMENT,localClimate} from '../shared/environment.js';
const starts=[10.1,24.2,34.5];
let previous=null;
for(let phase=0;phase<37;phase+=.13)for(let draw=0;draw<1;draw+=.13){
 const p=nextSailFlap(previous,phase,()=>draw);
 assert(p.gap>=2.5&&p.gap<13);assert(p.volume>=2.1&&p.volume<3.2);assert(p.rate>=.9&&p.rate<=1.13);assert(p.offset>=0&&p.offset+p.duration<37);
 assert.equal(p.offset,starts[p.index]-.03);assert.notEqual(p.index,previous?.index);
 const a=phase+p.gap,b=a+p.duration/p.rate;
 assert(!starts.flatMap(s=>[s,s+37]).some(s=>a<s+1.3+.24-1e-6&&b>s-.24+1e-6),'avoid the bed’s original flutter');
 previous=p;
}
const climate=localClimate(DEFAULT_ENVIRONMENT,zoneInfo('ferry:gullrock'),0);
assert(climate.localeLayers.includes('ship')&&climate.ambient!=='off');
const nodes=[],gains=[],filters=[],timers=[],stored=new Map();
globalThis.localStorage={getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v)};
globalThis.setTimeout=fn=>{timers.push(fn);return timers.length};
const param=()=>({value:0,target:0,setTargetAtTime(v){this.target=this.value=v},setValueAtTime(v){this.value=v},linearRampToValueAtTime(){}});
const common=()=>({connect(dest){this.dest=dest},disconnect(){this.disconnected=true}});
let ctx;
globalThis.window={AudioContext:class{
 constructor(){this.sampleRate=8000;this.currentTime=10;this.destination={name:'speakers'};this.state='running';ctx=this}
 createBuffer(_,n){const a=new Float32Array(n);return {getChannelData:()=>a}}
 createBufferSource(){const v={...common(),playbackRate:param(),start(...a){this.args=a},stop(){this.stopped=true},loop:false};nodes.push(v);return v}
 createGain(){const v={...common(),gain:param()};gains.push(v);return v}
 createBiquadFilter(){const v={...common(),frequency:param(),Q:param()};filters.push(v);return v}
}};
const {ambientSound,ambientLocaleSound,setSoundChannelVolume,toggleMuted,setBattleAmbience}=await import('../client/src/audio.js');
ambientSound(climate.ambient,35);ambientLocaleSound(climate.localeLayers,35);
assert.equal(nodes.length,3);
const [waves,bed,flap]=nodes;assert(waves.loop&&bed.loop&&!flap.loop);
assert.equal(flap.buffer,bed.buffer,'exact existing ship buffer is reused; no new audio creation');
assert.equal(flap.args.length,3);assert(flap.args[0]>=12.5&&flap.args[0]<18);
assert(starts.some(s=>Math.abs(flap.args[1]-s+.03)<1e-6));
assert.equal(flap.args[2],1.36);assert(flap.playbackRate.value>=.9&&flap.playbackRate.value<=1.13);
const layerGain=bed.dest.dest,flapGain=flap.dest.dest,ambient=layerGain.dest,master=ambient.dest;
assert.equal(flapGain.dest,layerGain);assert.equal(waves.dest.dest.dest,ambient);
assert.equal(flap.dest.type,'highpass');assert(flap.dest.frequency.value>=300);
ambientLocaleSound(climate.localeLayers,55);assert.equal(nodes.length,3);assert.equal(layerGain.gain.target,.065*.55);
setSoundChannelVolume('ambient',25);assert.equal(ambient.gain.target,.25);
toggleMuted();assert.equal(master.gain.target,0);toggleMuted();assert.equal(master.gain.target,3);
ctx.currentTime=flap.args[0]+1.36/flap.playbackRate.value;flap.onended();
assert.equal(nodes.length,4);const second=nodes.at(-1);assert.equal(second.buffer,bed.buffer);assert(second.args[0]>ctx.currentTime+4);assert.notEqual(second.args[1],flap.args[1]);assert(flap.disconnected);
ambientLocaleSound([],55);assert(second.stopped);second.onended();assert.equal(nodes.length,4);timers.splice(0).forEach(fn=>fn());assert(bed.stopped);
assert(!waves.stopped,'local flap cancellation does not silence outdoor base water');
ambientLocaleSound(['ship'],35);const returnedBed=nodes.at(-2),returnedFlap=nodes.at(-1);assert.equal(returnedBed.buffer,bed.buffer);assert.equal(returnedFlap.buffer,bed.buffer);
setBattleAmbience({kind:'cave',layers:[],volume:40});assert(returnedFlap.stopped);const afterBattle=nodes.length;returnedFlap.onended();assert.equal(nodes.length,afterBattle,'battle transition must not schedule a new flap');
timers.splice(0).forEach(fn=>fn());assert(returnedBed.stopped);
console.log('PASS ship sail flapping replays only original audio excerpts; varied gaps, rate and strength, avoids existing flutters, same ambient/DM/mute routing, one pending flap and canceled on leaving ship or battle.');
