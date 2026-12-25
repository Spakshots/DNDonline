import {bellNoteSamples} from './tavern-bells.js';
import {blizzardSamples,BLIZZARD_SECONDS} from './weather-audio.js';
import {battleSceneSamples} from './battle-scene-audio.js';
import {combatFxSamples} from './combat-audio.js';
import {enemyDefeatSamples} from './battle-defeat-audio.js';
import {victoryFanfareSamples} from './victory-fanfare.js';
import {gearSoundSamples} from './gear-audio.js';
import {LOCALE_SOUND_SPECS,localeSamples,snowStepSamples} from './locale-audio.js';
import {animalRecording} from './animal-recordings.js';
import {companionVoiceChoice} from './companion-voices.js';
import {gullCallSamples,nextGullCall} from './gull-calls.js';
import {landmarkSamples,WATER_SOUND_VARIANTS} from './landmark-audio.js';
import {nextLavaPop} from './lava-pop-plan.js';
import {nextSailFlap} from './sail-flap-plan.js';
let context,ambientNode=null,ambientGain=null,ambientKind='off',ambientVol=0, muted = localStorage.getItem('pixel-sound') === 'off';
const landmarkLayers=new Map(),localeLayers=new Map();
// Reusing recent procedural ambience avoids re-running long sample synthesis
// on every doorway crossing. Active sources still fade and stop normally.
const localeBuffers=new Map(),LOCALE_BUFFER_LIMIT=5;
function localeBuffer(kind,c){const previous=localeBuffers.get(kind);if(previous){localeBuffers.delete(kind);localeBuffers.set(kind,previous);return {buffer:previous,reused:true}}
 const rate=16000,samples=localeSamples(kind,rate),buffer=c.createBuffer(1,samples.length,rate);buffer.getChannelData(0).set(samples);localeBuffers.set(kind,buffer);while(localeBuffers.size>LOCALE_BUFFER_LIMIT)localeBuffers.delete(localeBuffers.keys().next().value);return {buffer,reused:false};
}
export const MASTER_VOLUME_MAX=400;
export const SOUND_CHANNELS=Object.freeze([
 Object.freeze({id:'ambient',label:'Ambient sound'}),
 Object.freeze({id:'ui',label:'Button & menu sounds'}),
 Object.freeze({id:'gameplay',label:'Gameplay effects'}),
 Object.freeze({id:'dice',label:'Dice rolls'}),
 Object.freeze({id:'companions',label:'Companion sounds'})
]);
const channelVolumes=new Map(SOUND_CHANNELS.map(({id})=>[id,100])),channelNodes=new Map();
let master=null,masterVolume=300;
// Settings memory is per browser. A previously saved master value stays intact.
for(const {id} of SOUND_CHANNELS)try{const saved=localStorage.getItem('dndonline.sound.'+id);if(saved!==null&&Number.isFinite(Number(saved)))channelVolumes.set(id,Math.max(0,Math.min(100,Math.round(Number(saved)))))}catch{}
export function getSoundChannelVolume(id){return channelVolumes.get(id)??100}
export function setSoundChannelVolume(id,value){
 if(!channelVolumes.has(id)||!Number.isFinite(value))return getSoundChannelVolume(id);
 const level=Math.max(0,Math.min(100,Math.round(value)));channelVolumes.set(id,level);
 try{localStorage.setItem('dndonline.sound.'+id,String(level))}catch{}
 const node=channelNodes.get(id);
 if(node&&context){if(node.gain.setTargetAtTime)node.gain.setTargetAtTime(level/100,context.currentTime,.10);else node.gain.value=level/100}
 return level;
}
export function audioCategory(kind){
 if(['click','choose','error','chat'].includes(kind))return 'ui';
 if(kind.startsWith('dice-')||kind.startsWith('maim-'))return 'dice';
 if(kind==='transport-camel'||kind==='transport-sled')return 'companions';
 return 'gameplay';
}
// All dice share the same audio clock. Overlapping rolls still display their
// results but share a single audible roll, including both advantage faces.
// Reserve the full cue up front so late reveal/ruling callbacks cannot restart it.
let diceAudioUntil=0;
const diceCue={
 'dice-roll':{land:'dice-land',delay:.72,end:.80},
 'dice-suspense':{land:'dice-grand-land',delay:2.50,end:3.13},
 'maim-build':{land:'maim-land',delay:3.80,end:4.60},
 'dice-land':{end:.08},
 'dice-grand-land':{end:.65},
 'maim-land':{end:.82}
};
try{const saved=localStorage.getItem('dndonline.master-volume');if(saved!==null&&Number.isFinite(Number(saved)))masterVolume=Math.max(0,Math.min(MASTER_VOLUME_MAX,Math.round(Number(saved))))}catch{}
export function getMasterVolume(){return masterVolume}
function updateMaster(){if(!master||!context)return;const target=muted?0:masterVolume/100;if(master.gain.setTargetAtTime)master.gain.setTargetAtTime(target,context.currentTime,.10);else master.gain.value=target}
export function setMasterVolume(value){if(!Number.isFinite(value))return masterVolume;masterVolume=Math.max(0,Math.min(MASTER_VOLUME_MAX,Math.round(value)));try{localStorage.setItem('dndonline.master-volume',String(masterVolume))}catch{}updateMaster();return masterVolume}
function masterOutput(c){
 if(!master){
  master=c.createGain();master.gain.value=muted?0:masterVolume/100;
  // Protect against clipping from multiple simultaneous full-volume effects.
  const limiter=c.createDynamicsCompressor?.();
  if(limiter){limiter.threshold.value=-1;limiter.knee.value=0;limiter.ratio.value=20;limiter.attack.value=.003;limiter.release.value=.14;master.connect(limiter);limiter.connect(c.destination)}
  else master.connect(c.destination);
 }
 return master;
}
function categoryOutput(c,id){
 const out=masterOutput(c);let bus=channelNodes.get(id);
 if(!bus){bus=c.createGain();bus.gain.value=getSoundChannelVolume(id)/100;bus.connect(out);channelNodes.set(id,bus)}
 return bus;
}

export function isMuted(){return muted}
let companionAudioEnabled=true,activeBark=null;
try{companionAudioEnabled=localStorage.getItem('dndonline.companion-sounds')!=='off'}catch{}
export function companionSoundsEnabled(){return companionAudioEnabled}
export function toggleCompanionSounds(){companionAudioEnabled=!companionAudioEnabled;try{localStorage.setItem('dndonline.companion-sounds',companionAudioEnabled?'on':'off')}catch{}if(!companionAudioEnabled&&activeBark){try{activeBark.stop()}catch{}activeBark=null}return companionAudioEnabled}
export function companionVoice(species,distance=20){
 if(!companionAudioEnabled||muted||battleAmbient||!context||context.state==='suspended'||activeBark||!Number.isFinite(distance)||distance>110||distance<0)return false;
 const name=companionVoiceChoice(species);if(!name)return false;
 try{
  const samples=animalRecording(name,context.sampleRate);if(!samples.length)return false;
  const buffer=context.createBuffer(1,samples.length,context.sampleRate),source=context.createBufferSource(),gain=context.createGain();
  buffer.getChannelData(0).set(samples);source.buffer=buffer;
  const volume=({husky:.05,horse:.036,camel:.016,wolf:.026,fox:.018,mule:.032})[species]??.02;
  gain.gain.value=volume*Math.max(.15,1-distance/120);
  if(source.playbackRate)source.playbackRate.value=species==='husky'?.88+Math.random()*.18:['wolf','fox','mule','camel'].includes(species)?1:.95+Math.random()*.10;
  source.connect(gain);gain.connect(categoryOutput(context,'companions'));source.onended=()=>{if(activeBark===source)activeBark=null};activeBark=source;source.start();return true
 }catch{activeBark=null;return false}
}
export const companionBark=(distance=20)=>companionVoice('husky',distance);
export function toggleMuted(){muted=!muted;updateMaster();if(ambientGain&&context)ambientGain.gain.setTargetAtTime(muted?0:ambientVol,context.currentTime,.12);for(const layer of landmarkLayers.values())if(context)layer.gain.gain.setTargetAtTime(muted?0:layer.volume,context.currentTime,.14);localStorage.setItem('pixel-sound',muted?'off':'on');return muted}
// Damped solid-body impact model: short wooden knocks and resin die clicks,
// not sustained white-noise scratching. Vary resonance and impact energy per bounce.
function diceClacks(c,t,kind){
 const rolls=kind==='dice-suspense'?[[0,1],[.092,.83],[.18,.76],[.31,.64],[.46,.58],[.64,.48],[.87,.40],[1.12,.34],[1.40,.31],[1.73,.28],[2.05,.22],[2.30,.16]]:kind==='dice-roll'?[[0,1],[.048,.88],[.104,.76],[.17,.73],[.25,.54],[.34,.43],[.44,.36],[.55,.22],[.63,.14]]:kind==='dice-grand-land'?[[0,1],[.042,.28]]:[[0,.75]];
 const final=kind.includes('land');
 for(const [i,[off,energy]] of rolls.entries()){
  const dur=.055,n=Math.floor(c.sampleRate*dur),buffer=c.createBuffer(1,n,c.sampleRate),samples=buffer.getChannelData(0),pitch=.90+Math.random()*.20;
  const modes=[[196,11,.8],[392,7,.44],[715,4.5,.25],[1390,2.7,.17],[2250,1.5,.09]];
  for(let j=0;j<n;j++){
   const tm=j/c.sampleRate,attack=Math.min(1,tm/.00065);let v=0;
   for(const [hz,ms,amp] of modes){v+=amp*Math.sin(2*Math.PI*hz*pitch*tm)*Math.exp(-tm/(ms/1000))}
   // Tiny sub-millisecond transient adds contact definition without a hiss.
   v+=.045*(Math.random()*2-1)*Math.exp(-tm/.00045);
   samples[j]=v*attack*.55;
  }
  const node=c.createBufferSource(),gain=c.createGain(),filter=c.createBiquadFilter();node.buffer=buffer;filter.type='lowpass';filter.frequency.value=final?2400:2850;filter.Q.value=.52;gain.gain.value=(final?.12:.105)*energy;node.connect(filter);filter.connect(gain);gain.connect(categoryOutput(c,'dice'));node.start(t+off);
 }
}
export function sound(kind='click'){
  if(muted)return;
  try {
    context ||= new (window.AudioContext || window.webkitAudioContext)();
    if(context.state==='suspended')context.resume().catch(()=>{});
    const t=context.currentTime;
    if(kind==='turn-ready'&&t<diceAudioUntil)return;
    const cue=diceCue[kind];
    if(cue){
      if(t<diceAudioUntil)return;
      diceAudioUntil=t+cue.end;
      playSoundAt(kind,t);
      if(cue.land)playSoundAt(cue.land,t+cue.delay);
      return;
    }
    playSoundAt(kind,t);
  }catch{}
}
// The frozen lake already contains six glacial ice-settling clicks. Briefly
// replay one with the existing crunchy ice footstep for a colder, more
// textured surface. Other ice locations still retain their normal ice cue.
function playIceCreak(t,bus){
 const buffer=localeBuffers.get('frostglass-lake');if(!buffer)return;
 const points=[3.5,9.9,23.2,40.4,44.1,60.1],offset=points[Math.floor(Math.random()*points.length)]-.006,duration=.17,rate=.9+Math.random()*.2;
 const node=context.createBufferSource(),voice=context.createGain();node.buffer=buffer;
 if(node.playbackRate)node.playbackRate.value=rate;
 const gain=voice.gain;gain.value=.045;
 if(gain.setValueAtTime&&gain.linearRampToValueAtTime){gain.setValueAtTime(0,t);gain.linearRampToValueAtTime(.045,t+.007);gain.setValueAtTime(.045,t+.05);gain.linearRampToValueAtTime(0,t+duration/rate)}
 node.connect(voice);voice.connect(bus());node.start(t,offset,duration);
}
function playSoundAt(kind,t){
    const bus=()=>categoryOutput(context,audioCategory(kind));
    if(kind.startsWith('bell-note-')){const n=Number(kind.slice(10)),samples=bellNoteSamples(n,context.sampleRate);if(!samples)return;const buffer=context.createBuffer(1,samples.length,context.sampleRate),source=context.createBufferSource(),gain=context.createGain();buffer.getChannelData(0).set(samples);source.buffer=buffer;gain.gain.value=.105;source.connect(gain);gain.connect(bus());source.start(t);return;}
    // Journey boarding cues use recorded animal sounds and respect the
    // existing companion-voice preference. No repeated sound every frame.
    if(kind==='transport-camel'||kind==='transport-sled'){
      if(!companionAudioEnabled||activeBark)return;
      const name=kind==='transport-camel'?(Math.random()<.5?'camel1':'camel2'):'bark',samples=animalRecording(name,context.sampleRate);
      if(!samples.length)return;const buffer=context.createBuffer(1,samples.length,context.sampleRate),source=context.createBufferSource(),gain=context.createGain();
      buffer.getChannelData(0).set(samples);source.buffer=buffer;gain.gain.value=kind==='transport-camel'?.020:.028;source.connect(gain);gain.connect(bus());source.onended=()=>{if(activeBark===source)activeBark=null};activeBark=source;source.start(t);return;
    }
    if(kind==='battle-victory'){
      const samples=victoryFanfareSamples(context.sampleRate);if(!samples)return;
      const buffer=context.createBuffer(1,samples.length,context.sampleRate),source=context.createBufferSource(),gain=context.createGain();
      buffer.getChannelData(0).set(samples);source.buffer=buffer;gain.gain.value=.145;source.connect(gain);gain.connect(bus());source.start(t);return;
    }
    if(kind.startsWith('arena-cue-')){const samples=battleSceneSamples(kind,context.sampleRate);if(!samples)return;const buffer=context.createBuffer(1,samples.length,context.sampleRate),source=context.createBufferSource(),gain=context.createGain();buffer.getChannelData(0).set(samples);source.buffer=buffer;gain.gain.value=.16;source.connect(gain);gain.connect(bus());source.start(t);return;}
    if(kind.startsWith('equip-')||kind.startsWith('unequip-')){const removing=kind.startsWith('unequip-'),samples=gearSoundSamples(removing?kind.replace('unequip-','equip-'):kind,context.sampleRate);if(!samples.length)return;const buffer=context.createBuffer(1,samples.length,context.sampleRate),source=context.createBufferSource(),gain=context.createGain();buffer.getChannelData(0).set(samples);source.buffer=buffer;gain.gain.value=removing?.035:.16;if(removing&&context.createBiquadFilter){const soft=context.createBiquadFilter();soft.type='lowpass';soft.frequency.value=950;source.connect(soft);soft.connect(gain)}else source.connect(gain);gain.connect(bus());source.start(t);return;}
    if(kind.startsWith('dice-')){diceClacks(context,t,kind);if(kind==='dice-roll'||kind==='dice-land')return;}
    if(kind==='fish-cast'||kind==='fish-bite'||kind==='fish-catch'){const n=Math.floor(context.sampleRate*.15),buf=context.createBuffer(1,n,context.sampleRate),v=buf.getChannelData(0);let low=0;for(let i=0;i<n;i++){const q=i/n;low=.72*low+.28*(Math.random()*2-1);v[i]=low*Math.min(1,q*22)*Math.exp(-q*8)}const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();source.buffer=buf;filter.type='lowpass';filter.frequency.value=920;gain.gain.value=.055;source.connect(filter);filter.connect(gain);gain.connect(bus());source.start(t)}
    if(kind==='wildlife'){
      // A low, brief twig snap, quiet enough not to give away the creature at a distance.
      const n=Math.floor(context.sampleRate*.15),buf=context.createBuffer(1,n,context.sampleRate),v=buf.getChannelData(0);
      for(let i=0;i<n;i++){const q=i/n,attack=Math.exp(-q*38)+.5*Math.exp(-Math.abs(q-.42)*50);v[i]=(Math.random()*2-1)*attack;}
      const noise=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();noise.buffer=buf;filter.type='lowpass';filter.frequency.value=780;gain.gain.value=.018;noise.connect(filter);filter.connect(gain);gain.connect(bus());noise.start(t);return;
    }
    if(kind.startsWith('combat-fx-')){
      const samples=combatFxSamples(kind,context.sampleRate);if(!samples)return;
      const buffer=context.createBuffer(1,samples.length,context.sampleRate);buffer.getChannelData(0).set(samples);
      const source=context.createBufferSource(),gain=context.createGain();source.buffer=buffer;gain.gain.value=kind==='combat-fx-confirm'?.042:kind.includes('impact-')?.066:.054;source.connect(gain);gain.connect(bus());source.start(t);return
    }
    if(kind==='step-snow'){
      const samples=snowStepSamples(context.sampleRate),buffer=context.createBuffer(1,samples.length,context.sampleRate);buffer.getChannelData(0).set(samples);
      const source=context.createBufferSource(),lowpass=context.createBiquadFilter(),gain=context.createGain();source.buffer=buffer;lowpass.type='lowpass';lowpass.frequency.value=740;lowpass.Q.value=.55;gain.gain.value=.028;source.connect(lowpass);lowpass.connect(gain);gain.connect(bus());source.start(t);return;
    }
    if(kind.startsWith('step-')){
      const surface=kind.slice(5),spec=({grass:[1100,.025,.055],stone:[300,.032,.038],ice:[1650,.019,.085],sand:[650,.022,.075],wood:[360,.025,.07],snow:[1300,.012,.13],bridge:[260,.028,.10],dirt:[500,.023,.065],mud:[240,.02,.08]})[surface]||[900,.02,.05];
      const [hz,vol,dur]=spec,n=Math.floor(context.sampleRate*dur),buf=context.createBuffer(1,n,context.sampleRate),v=buf.getChannelData(0);
      for(let i=0;i<n;i++){const q=i/n;v[i]=(Math.random()*2-1)*Math.pow(1-q,surface==='snow'?1.5:3)*(surface==='snow'?Math.min(1,q*15):1);}
      const noise=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();noise.buffer=buf;filter.type='lowpass';filter.frequency.value=hz;gain.gain.value=surface==='ice'?vol*1.65:vol;if(surface==='ice'&&noise.playbackRate)noise.playbackRate.value=.88+Math.random()*.27;noise.connect(filter);filter.connect(gain);gain.connect(bus());noise.start(t);if(surface==='ice')playIceCreak(t,bus);if(surface==='wood'||surface==='bridge'){const o=context.createOscillator(),g=context.createGain();o.type='sine';o.frequency.setValueAtTime(surface==='bridge'?102:155,t);o.frequency.exponentialRampToValueAtTime(surface==='bridge'?67:100,t+.08);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(surface==='bridge'?.018:.012,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.10);o.connect(g);g.connect(bus());o.start(t);o.stop(t+.11)}return;
    }
    const encounterScores={
      forest:[165,220,330],jungle:[196,262,349],desert:[146,155,233],snow:[220,330,466],cave:[82,123,185],storm:[55,82,110],swamp:[110,131,175],coast:[147,196,294],city:[196,247,330],ruins:[98,147,196],map:[110,165,220]};
    if(kind.startsWith('enemy-')){
      const samples=enemyDefeatSamples(kind,context.sampleRate);if(!samples)return;
      const buffer=context.createBuffer(1,samples.length,context.sampleRate),source=context.createBufferSource(),gain=context.createGain();buffer.getChannelData(0).set(samples);source.buffer=buffer;
      gain.gain.value=kind.startsWith('enemy-boss-')?.10:.062;source.connect(gain);gain.connect(bus());source.start(t);return;
    }
    if(kind.startsWith('encounter-')){
      const fs=encounterScores[kind.slice(10)]||[110,165,220];
      for(const [i,f] of fs.entries()){const at=t+i*.14,dur=.78,o=context.createOscillator(),g=context.createGain();o.type='sine';o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(f*1.14,at+dur);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.043,at+.025);g.gain.exponentialRampToValueAtTime(.0001,at+dur);o.connect(g);g.connect(bus());o.start(at);o.stop(at+dur+.01)}
      return;
    }
    const notes={'turn-ready':[[523.25,.15,0,.023],[783.99,.30,.105,.026]],'affection':[[523.25,.14,0,.026],[659.25,.16,.09,.03],[880,.28,.18,.031]],'level-up':[[261.63,.58,0,.042],[392,.50,.13,.036],[523.25,.66,.25,.045],[659.25,.7,.39,.04],[783.99,.82,.55,.048],[1046.5,1.1,.73,.04],[1318.51,.93,.88,.025],[1567.98,.85,1.02,.022]],'scene-mystery':[[196,.38,0,.029],[293.66,.36,.12,.024],[277.18,.50,.30,.018],[392,.58,.49,.018]],'scene-danger':[[92,.32,0,.05],[138,.42,.10,.035],[110,.48,.30,.035]],'scene-victory':[[392,.20,0,.032],[523.25,.24,.11,.028],[659.25,.32,.24,.03],[783.99,.56,.38,.027]],'maim-build':[[54,.55,0,.052],[60,.60,.52,.052],[64,.65,1.07,.052],[70,.66,1.70,.054],[75,.72,2.39,.059],[83,.82,3.02,.062]],'maim-land':[[46,.73,0,.11],[69,.61,0,.065],[117,.46,.01,.06],[156,.37,.05,.041],[234,.61,.18,.041]],'fish-cast':[[350,.14,0,.021],[240,.16,.11,.027]],'fish-bite':[[660,.08,0,.036],[510,.13,.09,.025]],'fish-catch':[[440,.13,0,.035],[659,.16,.09,.035],[880,.23,.20,.04]],'camp-cook':[[330,.16,0,.025],[440,.18,.10,.025],[660,.28,.22,.03]],'npc-gasp':[[390,.09,0,.045],[730,.11,.03,.03],[1040,.13,.1,.018],[620,.08,.20,.014]],'dice-suspense':[[150,.10,0,.025],[190,.10,.13,.025],[214,.10,.26,.027],[242,.12,.42,.028],[270,.13,.60,.03],[303,.14,.82,.034],[340,.16,1.08,.036],[394,.19,1.39,.039],[440,.23,1.81,.043]],'dice-grand-land':[[92,.44,0,.063],[185,.26,0,.044],[392,.31,.04,.037],[523,.42,.09,.036],[784,.43,.16,.032]],'dice-roll':[[145,.08,0,.018],[192,.08,.11,.02],[162,.08,.22,.018],[236,.08,.35,.019]],'dice-land':[[240,.06,0,.035],[523,.18,.045,.028]],'loot-rare':[[392,.17,0,.035],[587,.22,.09,.035],[784,.34,.18,.045]],'loot-epic':[[440,.18,0,.036],[659,.21,.09,.04],[880,.26,.18,.045],[1109,.4,.28,.035]],'loot-mythic':[[330,.30,0,.032],[523,.20,.09,.036],[659,.2,.18,.038],[784,.3,.27,.04],[1047,.48,.38,.04],[1568,.52,.48,.022]],discover:[[523.25,.38,0,.035],[659.25,.36,.09,.031],[783.99,.4,.19,.03],[1046.5,.6,.31,.027],[1318.51,.54,.40,.016]],impact:[[130,.13,0,.045],[240,.08,.015,.025]],critical:[[155,.15,0,.045],[523,.10,.045,.028],[784,.18,.10,.03]],miss:[[260,.1,0,.024],[195,.12,.045,.018]],'knockdown':[[82,.12,0,.04],[120,.15,.025,.02]],'stand-up':[[180,.08,0,.025],[330,.13,.06,.025]],dash:[[360,.07,0,.027],[520,.10,.035,.024]],dodge:[[480,.10,0,.024],[660,.13,.06,.023]],click:[[420,.07,0,.035],[630,.06,.015,.021]],choose:[[540,.08,0,.024]],join:[[392,.17,0,.035],[523,.19,.08,.035],[659,.26,.16,.038]],spell:[[349,.16,0,.028],[698,.18,.06,.024]],chat:[[780,.1,0,.021],[980,.08,.04,.012]],jump:[[210,.07,0,.023],[320,.1,.025,.017]],travel:[[330,.17,0,.03],[495,.18,.07,.03],[660,.21,.14,.025]],error:[[210,.13,0,.035],[150,.18,.08,.026]]}[kind]||[];
    for(const [f,d,offset,volume] of notes){const o=context.createOscillator(),g=context.createGain();o.type='sine';o.frequency.setValueAtTime(f,t+offset);o.frequency.exponentialRampToValueAtTime(f*.87,t+offset+d);g.gain.setValueAtTime(.0001,t+offset);g.gain.exponentialRampToValueAtTime(volume,t+offset+.009);g.gain.exponentialRampToValueAtTime(.0001,t+offset+d);o.connect(g);g.connect(bus());o.start(t+offset);o.stop(t+offset+d+.01)}
}
// Procedurally generated quiet loop. All users hear the host-selected ambience
// after a local audio gesture, and retain their own mute control.
// Several nearby NPCs make short, staggered startled voices. This is original
// synthetic game audio, deliberately gentle, and uses the same mute control.
export function npcScaredVoices(count=1){
 if(muted)return;try{context ||=new (window.AudioContext||window.webkitAudioContext)();if(context.state==='suspended')context.resume().catch(()=>{});const t=context.currentTime;
 const voices=Math.min(9,Math.max(1,Math.trunc(count)||1));
 for(let i=0;i<voices;i++){const at=t+i*.075+Math.random()*.035,d=.22+Math.random()*.12,base=260+Math.random()*240,o=context.createOscillator(),h=context.createOscillator(),g=context.createGain(),f=context.createBiquadFilter();o.type='triangle';h.type='sine';o.frequency.setValueAtTime(base,at);o.frequency.exponentialRampToValueAtTime(base*1.7,at+.065);o.frequency.exponentialRampToValueAtTime(base*.72,at+d);h.frequency.setValueAtTime(base*2.1,at);h.frequency.exponentialRampToValueAtTime(base*3.4,at+.065);h.frequency.exponentialRampToValueAtTime(base*1.3,at+d);const overtone=context.createGain();overtone.gain.value=.14;h.connect(overtone);overtone.connect(g);o.connect(g);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.024/Math.sqrt(voices),at+.025);g.gain.exponentialRampToValueAtTime(.0001,at+d);f.type='lowpass';f.frequency.value=1700;g.connect(f);f.connect(categoryOutput(context,'gameplay'));o.start(at);h.start(at);o.stop(at+d+.015);h.stop(at+d+.015)}
 }catch{}
}
let worldAmbient={kind:'off',volume:35,layers:[],layerVolume:35},battleAmbient=null;
export function ambientSound(kind='off',volume=35){worldAmbient.kind=kind;worldAmbient.volume=volume;if(!battleAmbient)applyAmbientSound(kind,volume)}
export function ambientLocaleSound(kinds=[],volume=35){worldAmbient.layers=kinds.slice();worldAmbient.layerVolume=volume;if(!battleAmbient)applyAmbientLocaleSound(kinds,volume)}
export function setBattleAmbience(spec){
 if(!spec){if(!battleAmbient)return;battleAmbient=null;applyAmbientSound(worldAmbient.kind,worldAmbient.volume);applyAmbientLocaleSound(worldAmbient.layers,worldAmbient.layerVolume);return}
 const key=JSON.stringify([spec.kind,spec.layers,spec.volume]);if(battleAmbient===key)return;battleAmbient=key;applyAmbientSound(spec.kind,spec.volume);applyAmbientLocaleSound(spec.layers,spec.volume);
}
function applyAmbientSound(kind='off',volume=35){
 const specs={rain:[1600,.055],wind:[380,.036],ocean:[540,.045],forest:[940,.020],'forest-soft':[670,.020],cave:[1100,.026],blizzard:[720,.061],desert:[460,.052],swamp:[1750,.038],city:[620,.043]},spec=specs[kind];ambientVol=spec?spec[1]*Math.max(0,Math.min(100,volume))/100:0;
 try{
  if(!context){if(kind==='off')return;context=new (window.AudioContext||window.webkitAudioContext)()}
  if(ambientNode&&ambientKind!==kind){const old=ambientNode;ambientGain?.gain.setTargetAtTime(0,context.currentTime,.12);setTimeout(()=>{try{old.stop()}catch{}},500);ambientNode=null;ambientGain=null}
  if(!spec){ambientKind='off';return}
  if(!ambientNode){const rate=context.sampleRate,len=rate*(kind==='blizzard'?BLIZZARD_SECONDS:12),buffer=context.createBuffer(1,len,rate),data=buffer.getChannelData(0);let low=0;
   if(kind==='blizzard')data.set(blizzardSamples(rate));
   else for(let i=0;i<len;i++){const phase=i/len*Math.PI*2,t=i/rate,noise=Math.random()*2-1;low=.92*low+.08*noise;
    const wave=kind==='ocean'?.37+.63*(.5+.5*Math.sin(phase*2)):kind==='wind'||kind==='desert'?.45+.55*Math.sin(phase*2)**2:1;
    const drip=kind==='cave'?((t+.6)%2):0,echo=kind==='cave'&&drip<.26?Math.sin(t*2*Math.PI*680)*Math.exp(-drip*28)*.36:0;
    const bustle=kind==='city'?.045*Math.sin(t*2*Math.PI*95+4*Math.sin(phase*4))*Math.sin(phase*5)**2:0;
    data[i]=((kind==='rain'?noise:low)*wave+echo+bustle)*Math.min(1,i/(rate*.035),(len-1-i)/(rate*.035));
   }
   const node=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();node.buffer=buffer;node.loop=true;filter.type='lowpass';filter.frequency.value=spec[0];gain.gain.value=0;node.connect(filter);filter.connect(gain);gain.connect(categoryOutput(context,'ambient'));node.start();ambientNode=node;ambientGain=gain;ambientKind=kind
  }ambientGain.gain.setTargetAtTime(muted?0:ambientVol,context.currentTime,.2);
 }catch{}
}
// A one-shot voice, scheduled on Web Audio's own clock rather than a fixed
// loop. Only one future gull call exists, and leaving the coast cancels it.
function scheduleGull(layer){
 if(localeLayers.get('gulls')!==layer)return;
 const plan=nextGullCall(layer.plan),rate=16000,samples=gullCallSamples(plan.variant,rate),buffer=context.createBuffer(1,samples.length,rate);
 buffer.getChannelData(0).set(samples);
 const node=context.createBufferSource(),voice=context.createGain();
 node.buffer=buffer;if(node.playbackRate)node.playbackRate.value=plan.rate;voice.gain.value=plan.volume;
 node.connect(voice);voice.connect(layer.filter);layer.node=node;layer.plan=plan;
 node.onended=()=>{if(localeLayers.get('gulls')===layer&&layer.node===node)scheduleGull(layer)};
 node.start(context.currentTime+plan.gap);
}
// Borrow brief bubble/pop passages from the existing Cinderfall soundscape.
// Vary only playback timing, gain and rate of those original samples.
function scheduleLavaPop(layer){
 if(localeLayers.get('cinderfall-forge')!==layer||!layer.buffer)return;
 const plan=nextLavaPop(layer.popPlan),node=context.createBufferSource(),voice=context.createGain();
 const start=context.currentTime+plan.gap,duration=plan.duration/plan.rate;
 node.buffer=layer.buffer;if(node.playbackRate)node.playbackRate.value=plan.rate;
 const env=voice.gain;env.value=plan.volume;
 if(env.setValueAtTime&&env.linearRampToValueAtTime){env.setValueAtTime(0,start);env.linearRampToValueAtTime(plan.volume,start+.016);env.setValueAtTime(plan.volume,start+Math.max(.018,duration-.08));env.linearRampToValueAtTime(0,start+duration)}
 node.connect(voice);voice.connect(layer.filter);layer.pop=node;layer.popPlan=plan;
 node.onended=()=>{if(localeLayers.get('cinderfall-forge')===layer&&layer.pop===node)scheduleLavaPop(layer)};
 node.start(start,plan.offset,plan.duration);
}
// The ship bed already has three cloth-flutter passages. Replay just one
// of those original passages at a time, with a natural varying gap and
// clearer high frequencies so the sail is audible above hull and water.
function scheduleSailFlap(layer){
 if(localeLayers.get('ship')!==layer||!layer.buffer)return;
 const phase=context.currentTime-layer.startedAt+layer.offset;
 const plan=nextSailFlap(layer.flapPlan,phase),node=context.createBufferSource(),voice=context.createGain(),cloth=context.createBiquadFilter();
 const start=context.currentTime+plan.gap,duration=plan.duration/plan.rate;
 node.buffer=layer.buffer;if(node.playbackRate)node.playbackRate.value=plan.rate;
 cloth.type='highpass';cloth.frequency.value=390;if(cloth.Q)cloth.Q.value=.65;
 const env=voice.gain;env.value=plan.volume;
 if(env.setValueAtTime&&env.linearRampToValueAtTime){env.setValueAtTime(0,start);env.linearRampToValueAtTime(plan.volume,start+.06);env.setValueAtTime(plan.volume,start+duration-.13);env.linearRampToValueAtTime(0,start+duration)}
 node.connect(cloth);cloth.connect(voice);voice.connect(layer.gain);layer.flap=node;layer.flapPlan=plan;
 node.onended=()=>{
  node.disconnect?.();cloth.disconnect?.();voice.disconnect?.();
  if(localeLayers.get('ship')===layer&&layer.flap===node)scheduleSailFlap(layer)
 };
 node.start(start,plan.offset,plan.duration);
}
// Locale textures are independent of the base biome sound. Keep a single
// active layer per texture, fade during travel and route through master volume.
function applyAmbientLocaleSound(kinds=[],volume=35){
 try{
  const wanted=new Set(kinds.filter(k=>Object.hasOwn(LOCALE_SOUND_SPECS,k))),level=Math.max(0,Math.min(100,Number(volume)||0))/100;
  if(!context){if(!wanted.size)return;context=new (window.AudioContext||window.webkitAudioContext)()}
  const time=context.currentTime;
  for(const [kind,layer] of localeLayers)if(!wanted.has(kind)){
   layer.gain.gain.setTargetAtTime(0,time,.19);localeLayers.delete(kind);
   if(layer.pop){try{layer.pop.stop(time+.1)}catch{}layer.pop=null}
   if(layer.flap){try{layer.flap.stop(time+.1)}catch{}layer.flap=null}
   if(kind==='gulls'){try{layer.node?.stop(time+.25)}catch{}}else setTimeout(()=>{try{layer.node.stop()}catch{}},900)
  }
  for(const kind of wanted){
   let layer=localeLayers.get(kind);
   if(!layer&&kind==='gulls'){
    const filter=context.createBiquadFilter(),gain=context.createGain();filter.type='lowpass';filter.frequency.value=LOCALE_SOUND_SPECS.gulls[1];gain.gain.value=0;filter.connect(gain);gain.connect(categoryOutput(context,'ambient'));layer={gain,filter,node:null,plan:null};localeLayers.set(kind,layer);scheduleGull(layer);
   }
   if(!layer){
    const {buffer,reused}=localeBuffer(kind,context);
    const node=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();node.buffer=buffer;node.loop=true;filter.type='lowpass';filter.frequency.value=LOCALE_SOUND_SPECS[kind][1];gain.gain.value=0;node.connect(filter);filter.connect(gain);gain.connect(categoryOutput(context,'ambient'));
    // Return visits start at a different point in the cached loop, not the
    // same recognisable opening. Gull calls retain their own live schedule.
    const offset=reused?Math.random()*Math.max(0,LOCALE_SOUND_SPECS[kind][0]-.2):0;
    if(reused)node.start(time,offset);else node.start();
    layer={node,gain,filter,buffer,startedAt:time,offset};localeLayers.set(kind,layer);
    if(kind==='cinderfall-forge')scheduleLavaPop(layer);
    if(kind==='ship')scheduleSailFlap(layer)
   }
   layer.gain.gain.setTargetAtTime(LOCALE_SOUND_SPECS[kind][2]*level,time,.25)
  }
 }catch{}
}
// Independent proximity layers. Reuse two loops, smooth position/volume changes,
 // and honor the same user mute as the rest of the game.
export function landmarkSound(mix){
 try{
  const waterKind=WATER_SOUND_VARIANTS.includes(mix?.river?.variant)&&mix.river.variant!=='river-cascade'?mix.river.variant:'river';
  for(const kind of [...WATER_SOUND_VARIANTS,'fire']){
   const target=kind==='fire'?mix?.fire:kind==='river-cascade'?mix?.cascade:kind===waterKind?mix?.river:null;
   const volume=Math.max(0,Math.min(.05,target?.gain||0)),pan=Math.max(-.8,Math.min(.8,target?.pan||0));
   let layer=landmarkLayers.get(kind);
   if(!layer&&volume>.00025){
    context||=new (window.AudioContext||window.webkitAudioContext)();
    const samples=landmarkSamples(kind,context.sampleRate),buffer=context.createBuffer(1,samples.length,context.sampleRate);buffer.getChannelData(0).set(samples);
    const node=context.createBufferSource(),gain=context.createGain(),filter=context.createBiquadFilter(),stereo=context.createStereoPanner?.();
    node.buffer=buffer;node.loop=true;filter.type='lowpass';filter.frequency.value=kind==='fire'?2850:kind==='river-marsh'||kind==='river-oasis'?1400:kind==='river-cascade'?1850:2350;gain.gain.value=0;
    node.connect(filter);filter.connect(gain);if(stereo){gain.connect(stereo);stereo.connect(categoryOutput(context,'ambient'))}else gain.connect(categoryOutput(context,'ambient'));
    node.start();layer={node,gain,stereo,volume:0,pan:0};landmarkLayers.set(kind,layer)
   }
   if(!layer)continue;
   if(Math.abs(layer.volume-volume)>.0002||(!volume&&layer.volume)){layer.volume=volume;layer.gain.gain.setTargetAtTime(muted?0:volume,context.currentTime,.18)}
   if(layer.stereo&&Math.abs(layer.pan-pan)>.025){layer.pan=pan;layer.stereo.pan.setTargetAtTime(pan,context.currentTime,.16)}
  }
 }catch{}
}
export function installFeedback(){
  document.addEventListener('click',event=>{
    if(context?.state==='suspended')context.resume().catch(()=>{});
    const b=event.target.closest('button');if(!b||b.disabled||b.id==='sound'||b.hasAttribute('data-dir'))return;
    sound();b.classList.remove('pulse');void b.offsetWidth;b.classList.add('pulse')
  });
}

export function bossSound(profile,phase){
 if(muted||!profile)return;
 try{
  context ||= new (window.AudioContext||window.webkitAudioContext)();
  if(context.state==='suspended')context.resume().catch(()=>{});
  const c=context,t=c.currentTime,{key,voice,move}=profile;
  const hit=phase==='impact'||phase==='miss',intro=phase==='entrance',phaseCue=phase==='phase-wounded'||phase==='phase-desperate',desperate=phase==='phase-desperate',length=phaseCue?(desperate?1.05:.75):intro?.72:hit?.33:.28;
  const gains=c.createGain(),filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value={storm:1080,ice:850,crystal:1600,earth:670,venom:720,water:530,wind:1450,shadow:480,fire:1180,radiant:1850}[key]||790;
  filter.connect(gains);gains.connect(categoryOutput(c,'gameplay'));
  gains.gain.setValueAtTime(.0001,t);gains.gain.exponentialRampToValueAtTime(phaseCue?(desperate?.102:.077):phase==='miss'?.045:hit?.102:intro?.078:.061,t+.018);gains.gain.exponentialRampToValueAtTime(.0001,t+length);
  const tones=phaseCue?(desperate?[.75,1,1.41,2]:[1,1.33,1.66]):intro?[1,1.49,2]:move==='cast'?[1,1.19,2.38]:move==='swoop'?[1,1.83]:move==='slam'?[1,1.5,2.2]:[1,2.07];
  for(const [i,ratio] of tones.entries()){
   const o=c.createOscillator(),g=c.createGain(),at=t+i*(phaseCue?.095:intro?.046:.005);
   o.type=i===0?'triangle':key==='earth'?'sine':'triangle';g.gain.value=i===0?.71:.24/(i+1);
   const f=voice*ratio*(phaseCue?(desperate?.8:.95):hit?.88:1);
   o.frequency.setValueAtTime(f,at);
   o.frequency.exponentialRampToValueAtTime(f*(phaseCue?(key==='crystal'?1.33:.72):hit?(key==='crystal'?1.32:.56):key==='storm'?.74:1.4),t+length);
   o.connect(g);g.connect(filter);o.start(at);o.stop(t+length+.01)
  }
  if(hit&&key!=='crystal'){
   const n=Math.floor(c.sampleRate*.15),buf=c.createBuffer(1,n,c.sampleRate),data=buf.getChannelData(0);let low=0;
   for(let i=0;i<n;i++){const q=i/n;low=.75*low+.25*(Math.random()*2-1);data[i]=low*Math.exp(-q*5)*.40}
   const noise=c.createBufferSource();noise.buffer=buf;noise.connect(filter);noise.start(t)
  }
 }catch{}
}
