import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {TOWN_LOCALE_LAYERS,localClimate,DEFAULT_ENVIRONMENT} from '../shared/environment.js';
import {REGIONS,zoneInfo} from '../shared/map.js';
import {TOWN_SOUND_SPECS,townSamples} from '../client/src/town-audio.js';
import {LOCALE_SOUND_SPECS,localeSamples} from '../client/src/locale-audio.js';
const known=Object.keys(REGIONS),now=Date.UTC(2026,11,23,5);
assert.equal(known.length,Object.keys(TOWN_LOCALE_LAYERS).length);
assert.equal(known.length,new Set(Object.values(TOWN_LOCALE_LAYERS)).size);
const rand=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const hash=x=>createHash('sha256').update(new Uint8Array(x.buffer)).digest('hex');
const rms=(a,start=0,end=a.length)=>{let sq=0;for(let i=start;i<end;i++)sq+=a[i]*a[i];return Math.sqrt(sq/(end-start))};
const peaks=[];
for(const id of known){
 const z=REGIONS[id],name=TOWN_LOCALE_LAYERS[id],auto=localClimate(DEFAULT_ENVIRONMENT,z,now);
 assert(LOCALE_SOUND_SPECS[name]);assert.deepEqual(auto.localeLayers,z.biome==='coast'?[name,'gulls']:[name]);
 assert.equal(auto.volume,DEFAULT_ENVIRONMENT.volume);
 assert.equal(localClimate({...DEFAULT_ENVIRONMENT,ambient:'off'},z,now).ambient,'off');
 for(const manual of ['off','ocean','forest','rain','city','wind'])assert.deepEqual(localClimate({...DEFAULT_ENVIRONMENT,ambient:manual},z,now).localeLayers,[],'manual ambience override '+id);
 assert.deepEqual(localClimate(DEFAULT_ENVIRONMENT,z,now,true).localeLayers,[],'sheltered '+id);
 const spec=TOWN_SOUND_SPECS[name],rate=8000,a=localeSamples(name,rate,rand(29));
 const b=townSamples(name,rate,rand(29)),c=townSamples(name,rate,rand(31));
 assert.equal(a.length,rate*spec[0]);
 assert(a.every(x=>Number.isFinite(x)&&Math.abs(x)<=.68));
 assert.equal(Math.abs(a[0]),0);assert.equal(Math.abs(a[a.length-1]),0);
 const q=rms(a),peak=a.reduce((p,x)=>Math.max(p,Math.abs(x)),0);
 assert(q>.009&&q<.065,name+' quiet but audible baseline');
 assert(peak>.06&&peak<.68,name+' local event transients');
 assert(q*spec[2]<.0045&&peak*spec[2]<.035,name+' conservative aggregate level');
 const envelopes=Array.from({length:spec[0]},(_,i)=>rms(a,i*rate,(i+1)*rate));
 assert(Math.max(...envelopes)>Math.min(...envelopes)*2,name+' quiet gaps and local events');
 assert.equal(hash(a),hash(b));assert.notEqual(hash(a),hash(c),'varied on re-entry '+name);
 // Normalize sampled RMS envelopes to avoid relying on a different duration
 // alone when asserting local sound identities.
 peaks.push(envelopes.filter((_,i)=>i%3===0).slice(0,12).map(x=>Math.round(x/q*10)).join(','));
}
assert.equal(new Set(peaks).size,known.length);
assert.deepEqual(localClimate(DEFAULT_ENVIRONMENT,zoneInfo('ferry:gullrock'),now).localeLayers,['ship']);
assert.deepEqual(localClimate(DEFAULT_ENVIRONMENT,zoneInfo('trail:11:2'),now).localeLayers,['frost']);
assert.deepEqual(localClimate(DEFAULT_ENVIRONMENT,{id:'custom-market',biome:'desert',settlement:'city'},now).localeLayers,['city']);
console.log('PASS: '+known.length+' different settlement event mixes; finite, quiet, tapered, seed-stable/nonidentical on re-entry, no DM override or ferry/gull regression.');

// Exercise the real ambience lifecycle with a minimal fake WebAudio backend.
// Repeated polling cannot append loops or restart the authentic gull schedule.
// The two coast towns can share ocean + gulls while swapping their own layer.
const gains=[],nodes=[],timers=[];
const param=()=>({value:0,target:0,setTargetAtTime(v){this.target=v}});
const node=()=>({connect(){}});
class AudioContext{
 constructor(){this.currentTime=100;this.sampleRate=8000;this.destination={};this.state='running'}
 createBuffer(_,n){const a=new Float32Array(n);return {getChannelData:()=>a,length:n}}
 createBufferSource(){const n={...node(),loop:false,start(t){this.when=t},stop(){this.stopped=true},playbackRate:param()};nodes.push(n);return n}
 createGain(){const n={...node(),gain:param()};gains.push(n);return n}
 createBiquadFilter(){return {...node(),frequency:param()}}
}
globalThis.localStorage={getItem:()=>null,setItem(){}};globalThis.window={AudioContext};
globalThis.setTimeout=fn=>{timers.push(fn);return timers.length};
const {ambientSound,ambientLocaleSound,toggleMuted,setMasterVolume}=await import('../client/src/audio.js');
function apply(id,settings=DEFAULT_ENVIRONMENT){const c=localClimate(settings,zoneInfo(id),now);ambientSound(c.ambient,c.volume);ambientLocaleSound(c.localeLayers,c.volume);return c}
apply('emberhaven');assert.equal(nodes.length,3);
const [ocean,harbor,gull]=nodes;assert(ocean.loop&&harbor.loop&&!gull.loop);
const nodeCount=nodes.length;for(let i=0;i<10;i++)apply('emberhaven');
assert.equal(nodes.length,nodeCount,'unchanged polling should not duplicate sources');
apply('emberhaven',{...DEFAULT_ENVIRONMENT,volume:65});assert.equal(nodes.length,nodeCount);
apply('gullrock');assert.equal(nodes.length,4);const island=nodes[3];assert(island.loop);
timers.splice(0).forEach(fn=>fn());assert(harbor.stopped&&!ocean.stopped&&!gull.stopped);
for(let i=0;i<10;i++)apply('gullrock');assert.equal(nodes.length,4,'unchanged island polls');
apply('gullrock',{...DEFAULT_ENVIRONMENT,ambient:'off'});
assert.equal(nodes.length,4);timers.splice(0).forEach(fn=>fn());assert(ocean.stopped&&gull.stopped&&island.stopped);
apply('highspire');assert.equal(nodes.length,6);const capital=nodes[5];assert(capital.loop);
const master=gains[1];toggleMuted();assert.equal(master.gain.target,0);
toggleMuted();setMasterVolume(125);assert.equal(master.gain.target,1.25);
apply('highspire',{...DEFAULT_ENVIRONMENT,ambient:'forest'});assert.equal(nodes.length,6);timers.splice(0).forEach(fn=>fn());assert(capital.stopped&&!nodes[4].stopped,'manual override stops local layer but not same biome base');
console.log('PASS: active one local loop per town, coastline layer swap preserves single gull scheduler, volume/poll/DM mute and off lifecycle.');

// Juniper's authentic wood pigeon clip replaces its former shrill oscillator
// whistles. Pine routes use soft wind/foliage, without synthesized insect tones.
const {animalRecording}=await import('../client/src/animal-recordings.js');
const pigeon=animalRecording('woodpigeon',8000);
assert(pigeon.length>8000*11&&pigeon.length<8000*12);
assert(rms(pigeon)>.08&&rms(pigeon)<.3);
assert.equal(localClimate(DEFAULT_ENVIRONMENT,zoneInfo('juniper'),now).ambient,'forest-soft');
assert.equal(localClimate(DEFAULT_ENVIRONMENT,zoneInfo('trail:6'),now).ambient,'forest-soft');
assert.equal(localClimate({...DEFAULT_ENVIRONMENT,ambient:'forest'},zoneInfo('juniper'),now).ambient,'forest');
assert(TOWN_SOUND_SPECS['town-juniper'][1]<1200);
console.log('PASS: real field-recorded wood pigeon, quieter low-pass forest ambience in Juniper and its trail; manual override preserved.');
const blackbird=animalRecording('blackbird',8000),frog=animalRecording('commonfrog',8000);
assert.equal(blackbird.length,8000*16);assert.equal(frog.length,8000*15);
assert(rms(blackbird)>.04&&rms(blackbird)<.2&&rms(frog)>.08&&rms(frog)<.3);
assert(TOWN_SOUND_SPECS['town-verdant'][1]<2500&&TOWN_SOUND_SPECS['town-moonfen'][1]<1800);
console.log('PASS authentic blackbird and common frog recordings, softly mixed forest and marsh soundscape.');
