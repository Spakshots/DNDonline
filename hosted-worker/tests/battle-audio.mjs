import assert from 'node:assert/strict';
import {battleAudioSpec,battleFootstep} from '../client/src/battle-audio.js';
import {localeSamples,LOCALE_SOUND_SPECS} from '../client/src/locale-audio.js';
assert.deepEqual(battleAudioSpec('snow',{ambient:'auto',weather:'auto',volume:40}),{kind:'blizzard',layers:['frost'],volume:40});
assert.deepEqual(battleAudioSpec('storm',{ambient:'auto',weather:'auto',volume:40}),{kind:'wind',layers:['battle-thunder'],volume:40});
assert.deepEqual(battleAudioSpec('coast',{ambient:'off',weather:'storm',volume:20}),{kind:'off',layers:[],volume:20});
assert.equal(battleAudioSpec('cave',{ambient:'auto',weather:'blizzard'}).kind,'cave');
assert.equal(battleAudioSpec('forest',{ambient:'auto',weather:'storm'}).kind,'rain');
assert.equal(battleAudioSpec('ruins',{ambient:'ocean',weather:'storm'}).kind,'ocean');
assert.equal(battleFootstep('snow'),'step-snow');assert.equal(battleFootstep('desert'),'step-sand');assert.equal(battleFootstep('swamp'),'step-mud');assert.equal(battleFootstep('cave'),'step-stone');assert.equal(battleFootstep('forest'),'step-grass');
const samples=new Map();
for(const kind of ['battle-thunder','battle-ruins','battle-fen','battle-forest']){
 let rand=1;const a=localeSamples(kind,8000,()=>((rand=Math.imul(rand,1664525)+1013904223|0)>>>0)/4294967296);
 assert.equal(a.length,LOCALE_SOUND_SPECS[kind][0]*8000);assert(a.every(n=>Number.isFinite(n)&&Math.abs(n)<=.9));assert(Math.abs(a[0])===0);assert(Math.abs(a.at(-1))<.01);assert(a.some(n=>Math.abs(n)>.025));samples.set(kind,a)
}
assert.notEqual(samples.get('battle-thunder').length,samples.get('battle-ruins').length);
const gains=[],nodes=[],timers=[];
const param=()=>({value:0,target:0,setTargetAtTime(v){this.target=v}}),base=()=>({connect(){}});
class AudioContext{constructor(){this.sampleRate=8000;this.currentTime=0;this.destination={}}
 createBuffer(_,n){const v=new Float32Array(n);return {getChannelData:()=>v}}
 createBufferSource(){const v={...base(),start(){},stop(){this.stopped=true},loop:false};nodes.push(v);return v}
 createGain(){const v={...base(),gain:param()};gains.push(v);return v}
 createBiquadFilter(){return {...base(),frequency:param()}}
}
globalThis.localStorage={getItem:()=>null,setItem(){}};globalThis.window={AudioContext};
globalThis.setTimeout=fn=>{timers.push(fn);return timers.length};
const {ambientSound,ambientLocaleSound,setBattleAmbience,toggleMuted}=await import('../client/src/audio.js');
ambientSound('forest',35);ambientLocaleSound(['city'],35);assert.equal(nodes.length,2);
const storm=battleAudioSpec('storm',{ambient:'auto',weather:'auto',volume:60});
setBattleAmbience(storm);assert.equal(nodes.length,4);setBattleAmbience(storm);assert.equal(nodes.length,4);
ambientSound('ocean',35);ambientLocaleSound(['gulls'],35);assert.equal(nodes.length,4);
timers.splice(0).forEach(fn=>fn());assert(nodes[0].stopped&&nodes[1].stopped);
toggleMuted();setBattleAmbience(battleAudioSpec('snow',{ambient:'off',volume:20}));timers.splice(0).forEach(fn=>fn());assert(nodes[2].stopped&&nodes[3].stopped);
setBattleAmbience(null);assert.equal(nodes.length,6);setBattleAmbience(null);assert.equal(nodes.length,6);assert(nodes[4].loop&&!nodes[5].loop,'gulls are independently scheduled one-shots');
console.log('PASS: distinct arena ambience and footsteps, manual environment precedence, no overlap/recreation on repeated board and overworld updates, mute and restoration, four tapered original sound layers.');
// Every named generated setting keeps its own sound identity, even under
// shared weather; explicit DM ambience remains the only override.
const terrains=['forest','jungle','desert','swamp','snow','cave','coast','city','ruins','storm'];
assert.equal(new Set(terrains.map(k=>JSON.stringify(battleAudioSpec(k,{ambient:'auto',weather:'auto'})))).size,10);
assert.equal(new Set(terrains.map(k=>JSON.stringify(battleAudioSpec(k,{ambient:'auto',weather:'rain'})))).size,10);
assert.deepEqual(battleAudioSpec('cave',{ambient:'auto',weather:'storm'}).layers,['battle-crystal']);
assert.deepEqual(battleAudioSpec('map',{ambient:'auto'},'cave').layers,['battle-crystal']);
for(const kind of ['battle-crystal','battle-desert','battle-jungle','battle-city']){
 const snd=localeSamples(kind,8000,()=>.63);assert.equal(snd.length,8000*LOCALE_SOUND_SPECS[kind][0]);
 assert(snd.every(x=>Number.isFinite(x)&&Math.abs(x)<=.9));assert(Math.abs(snd.at(-1))<.01);assert(snd.some(x=>Math.abs(x)>.05));assert.equal(snd[0],0)
}
console.log('PASS all ten arena ambience identities are distinct in default and rain conditions; Crystal Deep has original echoing mineral resonance; uploaded map follows location biome.');
