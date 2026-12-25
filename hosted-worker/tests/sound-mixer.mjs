import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const values=new Map([['dndonline.master-volume','175'],['dndonline.sound.ui','30']]);
globalThis.localStorage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
const nodes=[],gains=[],oscillators=[],limiters=[],filters=[];
const param=()=>({value:0,target:0,setTargetAtTime(v){this.value=this.target=v},setValueAtTime(v){this.value=v},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
const base=()=>({connect(dest){this.dest=dest}});
class AudioContext{
 constructor(){this.sampleRate=8000;this.currentTime=5;this.state='running';this.destination={name:'speakers'}}
 createBuffer(_,n){const samples=new Float32Array(n);return {getChannelData:()=>samples}}
 createBufferSource(){const v={...base(),playbackRate:param(),start(...args){this.started=args},stop(){this.stopped=true}};nodes.push(v);return v}
 createGain(){const v={...base(),gain:param()};gains.push(v);return v}
 createBiquadFilter(){const f={...base(),frequency:param(),Q:param()};filters.push(f);return f}
 createDynamicsCompressor(){const c={...base(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()};limiters.push(c);return c}
 createOscillator(){const o={...base(),frequency:param(),start(){},stop(){}};oscillators.push(o);return o}
}
globalThis.window={AudioContext};
const {MASTER_VOLUME_MAX,SOUND_CHANNELS,getMasterVolume,setMasterVolume,getSoundChannelVolume,setSoundChannelVolume,ambientSound,ambientLocaleSound,landmarkSound,sound,companionVoice,companionSoundsEnabled,toggleCompanionSounds,toggleMuted,audioCategory}=await import('../client/src/audio.js');
assert.equal(getMasterVolume(),175,'keep explicitly saved preference');
assert.equal(MASTER_VOLUME_MAX,400);assert.equal(getSoundChannelVolume('ui'),30);
assert.equal(SOUND_CHANNELS.length,5);
ambientSound('forest',35);
const master=gains.find(g=>g.dest===limiters[0]);assert(master);assert.equal(master.gain.value,1.75);
assert.equal(limiters[0].threshold.value,-1);assert.equal(limiters[0].ratio.value,20);assert.equal(limiters[0].dest.name,'speakers');
const ambientBus=nodes[0].dest.dest.dest;assert.equal(ambientBus.dest,master);
const routedBus=source=>{let cursor=source;while(cursor&&cursor.dest!==master)cursor=cursor.dest;return cursor};
sound('click');const ui=routedBus(oscillators.at(-1));assert.equal(ui.gain.value,.3);
sound('choose');assert.equal(routedBus(oscillators.at(-1)),ui);
sound('equip-blade');const game=routedBus(nodes.at(-1));
sound('step-ice');assert.equal(routedBus(nodes.at(-1)),game);assert(nodes.at(-1).playbackRate.value>=.88&&nodes.at(-1).playbackRate.value<=1.15);
assert(nodes.at(-1).dest.dest.gain.value>.03,'existing ice crunch no longer barely audible');
sound('dice-roll');const dice=routedBus(nodes.at(-1));
assert(companionVoice('husky',25));const pet=routedBus(nodes.at(-1));
assert.equal(new Set([ambientBus,ui,game,dice,pet]).size,5);
for(const bus of [ambientBus,ui,game,dice,pet])assert.equal(bus.dest,master);
setSoundChannelVolume('ambient',0);assert.equal(ambientBus.gain.value,0);assert.equal(ui.gain.value,.3);assert.equal(game.gain.value,1);
setSoundChannelVolume('dice',50);assert.equal(dice.gain.value,.5);assert.equal(pet.gain.value,1);assert.equal(values.get('dndonline.sound.dice'),'50');
setSoundChannelVolume('ui',150);assert.equal(ui.gain.value,1);assert.equal(getSoundChannelVolume('ui'),100);
setSoundChannelVolume('gameplay',-10);assert.equal(game.gain.value,0);assert.equal(values.get('dndonline.sound.gameplay'),'0');
setMasterVolume(999);assert.equal(master.gain.value,4);toggleMuted();assert.equal(master.gain.value,0);toggleMuted();assert.equal(master.gain.value,4);assert.equal(dice.gain.value,.5);
assert(companionSoundsEnabled());toggleCompanionSounds();assert(!companionSoundsEnabled());assert(nodes.at(-1).stopped);toggleCompanionSounds();
for(const cue of ['click','choose','error','chat'])assert.equal(audioCategory(cue),'ui');
for(const cue of ['maim-build','maim-land','dice-suspense'])assert.equal(audioCategory(cue),'dice');
assert.equal(audioCategory('fish-catch'),'gameplay');assert.equal(audioCategory('transport-camel'),'companions');
ambientLocaleSound(['cinderfall-forge'],35);
const bed=nodes.at(-2),burst=nodes.at(-1);assert(bed.loop);assert.equal(burst.buffer,bed.buffer,'existing lava burst material reused without synthesis');
assert.equal(burst.started.length,3);assert(burst.started[0]>5);assert(burst.started[1]>=2.7&&burst.started[1]<55);assert(burst.started[2]<1);assert.equal(routedBus(burst),ambientBus);
let count=nodes.length;ambientLocaleSound(['cinderfall-forge'],35);assert.equal(nodes.length,count,'only one live bubble per locale');burst.onended();assert.equal(nodes.length,count+1);const second=nodes.at(-1);assert.notEqual(second.started[1],burst.started[1]);assert.equal(second.buffer,bed.buffer);
ambientLocaleSound([],35);assert(second.stopped,'leaving the region cancels the queued pop');count=nodes.length;second.onended();assert.equal(nodes.length,count);
ambientLocaleSound(['frostglass-lake'],35);const frostyBed=nodes.at(-1);count=nodes.length;
sound('step-ice');assert.equal(nodes.length,count+2);const creak=nodes.at(-1);assert.equal(creak.buffer,frostyBed.buffer);assert.equal(creak.started.length,3);assert(creak.started[2]<=.2);assert.equal(routedBus(creak),game);
ambientLocaleSound([],35);
landmarkSound({river:{variant:'river-glacial',gain:.03,pan:0}});assert.equal(routedBus(nodes.at(-1)),ambientBus);
const html=await readFile('client/index.html','utf8'),css=await readFile('client/style.css','utf8'),main=await readFile('client/src/main.js','utf8');
assert.match(html,/id="sound-volume" type="range" min="0" max="400" step="5" value="300"/);
for(const {id} of SOUND_CHANNELS){assert(html.includes('for="sound-'+id+'"'));assert(html.includes('id="sound-'+id+'-value"'));assert(html.includes('id="sound-'+id+'" type="range" min="0" max="100"'));}assert(main.includes('value/max*100'));assert(css.includes('calc(100% - 16px) 4px no-repeat'));
console.log('PASS saved master preference, five independent live and persisted buses, common 400% master limiter/mute, routed existing UI/gameplay/dice/ice/companion/water sounds, lava replay cancel and no duplicate scheduler, accessible sliders with correct track endpoints.');
