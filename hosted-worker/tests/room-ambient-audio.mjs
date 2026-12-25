import assert from 'node:assert/strict';
import {worldLocations,zoneInfo} from '../shared/map.js';import {localClimate,DEFAULT_ENVIRONMENT,interiorAmbientLayer} from '../shared/environment.js';
import {ROOM_SOUND_SPECS,roomSamples} from '../client/src/room-audio.js';import {LOCALE_SOUND_SPECS,localeSamples} from '../client/src/locale-audio.js';
let seed=83;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const found=new Set();let rooms=0,lookouts=0;for(const {id} of worldLocations()){const z=zoneInfo(id);if(z.biome!=='interior')continue;rooms++;const c=localClimate(DEFAULT_ENVIRONMENT,z);assert(c.indoor&&c.weather==='clear'&&c.ambient==='off'&&c.volume<DEFAULT_ENVIRONMENT.volume);assert.equal(c.localeLayers.length,1,id);const layer=c.localeLayers[0];if(layer.startsWith('lookout-'))lookouts++;else {assert.equal(interiorAmbientLayer(z),layer);assert(ROOM_SOUND_SPECS[layer]);found.add(layer);}for(const ambiance of ['off','wind','ocean','cave'])assert.deepEqual(localClimate({...DEFAULT_ENVIRONMENT,ambient:ambiance},z).localeLayers,[]);}
assert.equal(lookouts,6);assert.deepEqual(localClimate(DEFAULT_ENVIRONMENT,zoneInfo('story:emberhaven:0:belfry')).localeLayers,['lookout-harbor']);assert.equal(found.size,Object.keys(ROOM_SOUND_SPECS).length);assert.equal(interiorAmbientLayer(zoneInfo('interior:emberhaven:0')),'room-sanctuary');assert.equal(interiorAmbientLayer(zoneInfo('interior:frostfall:1')),'room-forge');assert.equal(interiorAmbientLayer(zoneInfo('interior:district:crown-arcade:3')),'room-bellcourt');assert.equal(interiorAmbientLayer(zoneInfo('story:sunstone:4:cistern')),'room-cistern');
const fingerprints=new Set();for(const [kind,[seconds,cutoff,gain]] of Object.entries(ROOM_SOUND_SPECS)){assert.equal(LOCALE_SOUND_SPECS[kind],ROOM_SOUND_SPECS[kind]);assert(cutoff<=1750&&gain<=.13);seed=83;const a=localeSamples(kind,8000,random);assert.equal(a.length,seconds*8000);assert(a.every(v=>Number.isFinite(v)&&Math.abs(v)<=.65));assert.equal(Math.abs(a[0]),0);assert(Math.abs(a.at(-1))<.003);let rms=0,peak=0,delta=0;for(let i=0;i<a.length;i++){rms+=a[i]**2;peak=Math.max(peak,Math.abs(a[i]));if(i)delta+=(a[i]-a[i-1])**2}rms=Math.sqrt(rms/a.length);delta=Math.sqrt(delta/a.length);assert(rms>.003&&rms<.13,kind+' RMS '+rms);assert(peak<.6);assert(delta<.09,kind+' texture too sharp');seed=83;const b=roomSamples(kind,8000,random);assert.deepEqual(a,b);fingerprints.add([seconds,rms.toFixed(4),delta.toFixed(4)].join(':'));console.log(kind,'quiet RMS',rms.toFixed(4),'peak',peak.toFixed(3));}
assert.equal(fingerprints.size,found.size);console.log('PASS: '+rooms+' room profiles, '+found.size+' distinct quiet inanimate indoor loops, '+lookouts+' preserved lookout layers, automatic/DM overrides intact.');
const nodes=[],gains=[],timers=[],param=()=>({value:0,target:0,setTargetAtTime(v){this.target=v}}),node=()=>({connect(){}});
class AudioContext{
 constructor(){this.currentTime=100;this.sampleRate=8000;this.destination={};this.state='running'}
 createBuffer(_,n){const a=new Float32Array(n);return {getChannelData:()=>a,length:n}}
 createBufferSource(){const n={...node(),loop:false,start(){},stop(){this.stopped=true},playbackRate:param()};nodes.push(n);return n}
 createGain(){const n={...node(),gain:param()};gains.push(n);return n}
 createBiquadFilter(){return {...node(),frequency:param()}}
}
globalThis.localStorage={getItem:()=>null,setItem(){}};globalThis.window={AudioContext};globalThis.setTimeout=fn=>{timers.push(fn);return timers.length};
const {ambientSound,ambientLocaleSound,toggleMuted}=await import('../client/src/audio.js');
const apply=(id,e=DEFAULT_ENVIRONMENT)=>{const c=localClimate(e,zoneInfo(id));ambientSound(c.ambient,c.volume);ambientLocaleSound(c.localeLayers,c.volume)};
apply('interior:emberhaven:0');const chapel=nodes.at(-1);assert(chapel.loop);const n=nodes.length;for(let i=0;i<8;i++)apply('interior:emberhaven:0');assert.equal(nodes.length,n);
apply('interior:frostfall:1');const smithy=nodes.at(-1);assert(smithy.loop&&smithy!==chapel);assert.equal(nodes.length,n+1);timers.splice(0).forEach(fn=>fn());assert(chapel.stopped&&!smithy.stopped);
toggleMuted();assert(gains.some(g=>g.gain.target===0));apply('interior:frostfall:1',{...DEFAULT_ENVIRONMENT,ambient:'off'});timers.splice(0).forEach(fn=>fn());assert(smithy.stopped);assert.equal(nodes.length,n+1);
console.log('PASS one live room loop; repeat polls reuse it, crossing fades earlier source, mute and DM off work.');

const scenicRooms={
 'story:frostfall:3:upper':'room-snow',
 'story:sunstone:5:upper':'room-desert',
 'story:verdant:7:upper':'room-woodland'
};
for(const [id,layer] of Object.entries(scenicRooms)){
 const zone=zoneInfo(id),c=localClimate(DEFAULT_ENVIRONMENT,zone);assert.deepEqual(c.localeLayers,[layer]);assert(c.indoor&&c.ambient==='off'&&c.volume<DEFAULT_ENVIRONMENT.volume);
 assert.deepEqual(localClimate({...DEFAULT_ENVIRONMENT,ambient:'off'},zone).localeLayers,[]);
}
console.log('PASS Frostfall Watchtower, Sunstone Scribe Balcony and Verdant Canopy Loft use distinct existing sheltered biome audio, with no new sound material or DM override change.');
toggleMuted();
let previous=null;
for(const id of Object.keys(scenicRooms)){
 const before=nodes.length;apply(id);const current=nodes.at(-1);assert.equal(nodes.length,before+1);assert(current.loop&&!current.stopped);
 timers.splice(0).forEach(fn=>fn());if(previous)assert(previous.stopped);
 const settled=nodes.length;apply(id);assert.equal(nodes.length,settled);previous=current;
}
apply('story:verdant:7:upper',{...DEFAULT_ENVIRONMENT,ambient:'off'});timers.splice(0).forEach(fn=>fn());assert(previous.stopped);
console.log('PASS: actual audio mixer transitions across existing lookout room layers, no stacking; Off still stops the layer.');
