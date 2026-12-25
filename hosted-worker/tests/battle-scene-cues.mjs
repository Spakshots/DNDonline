import assert from 'node:assert/strict';
import {BATTLE_SCENE_CUES,battleCuePreview,battleCuePlan} from '../shared/battle-scene-cues.js';
import {createBattleSceneEffects} from '../client/src/battle-scene-effects.js';
const board={active:true,round:1,encounter:{id:'e',phase:'active',members:['a','b','ghost','dm']}};
const players={a:{id:'a',hp:4},b:{id:'b',hp:8},ghost:{ghost:true},dm:{id:'dm'},outsider:{id:'outsider'}};
const input={preset:'fog',duration:6,encounterId:'e',title:'Silent fog',message:'  Welcome to the mist. '};
const plan=battleCuePlan(board,input,players,'dm',1000,()=> 'cue');
assert.deepEqual(plan.recipients,['dm','a','b']);assert.equal(plan.cue.message,'Welcome to the mist.');assert.equal(plan.until,7000);assert.equal(board.arenaCue,undefined);
for(const data of [{...input,preset:'constructor'},{...input,duration:5},{...input,title:'a'.repeat(43)}])assert(battleCuePreview(data).error);
assert(battleCuePlan(board,{...input,encounterId:'old'},players,'dm',1000,()=> 'cue').error);
assert(battleCuePlan({...board,arenaCue:{encounterId:'e',until:7000}},input,players,'dm',6999,()=> 'cue').error);
assert(!battleCuePlan({...board,arenaCue:{encounterId:'old',until:7000}},input,players,'dm',1000,()=> 'cue').error);
assert(battleCuePlan({...board,round:0},input,players,'dm',1000,()=> 'cue').error);
let now=1200,reduce=false,sounds=[],calls=[];
const context=new Proxy({measureText:s=>({width:s.length*8})},{get(o,k){return o[k]??((...args)=>calls.push([k,...args]))}});
const effects=createBattleSceneEffects({serverNow:()=>now,reduced:()=>reduce,play:s=>sounds.push(s)});
for(const [i,preset] of Object.keys(BATTLE_SCENE_CUES).entries()){
 const r={...plan.cue,cueId:'cue'+i,preset};assert(effects.add(r,'e'));assert(!effects.add(r,'e'));assert(effects.draw(context,700,490,'e'));assert(calls.some(c=>c[0]==='fillText'&&c[1]==='Silent fog'));assert(calls.filter(c=>c[0]==='save').length===calls.filter(c=>c[0]==='restore').length);assert(!effects.draw(context,700,490,'different'));calls.length=0;
}
assert.equal(sounds.length,6);
reduce=true;assert(effects.draw(context,700,490,'e'));assert.equal(calls.filter(c=>c[0]==='fillRect').length,1);
now=7001;assert(!effects.draw(context,700,490,'e'));assert(!effects.add({...plan.cue,cueId:'expired'},'e'));assert(!effects.add({...plan.cue,cueId:'other'},'different'));
console.log('PASS arena cues: validation, host/party-only scope, stale encounter/cooldown, six themed effects, one audio per cue, reduced motion and expiry.');
import {battleSceneSamples} from '../client/src/battle-scene-audio.js';
for(const preset of Object.keys(BATTLE_SCENE_CUES)){
 const samples=battleSceneSamples(BATTLE_SCENE_CUES[preset].sound,12000);
 assert(samples.length>12000&&samples.length<20000);assert(samples.every(x=>Number.isFinite(x)&&Math.abs(x)<=.9));assert(samples.some(x=>Math.abs(x)>.05));assert(Math.abs(samples[0])<.01&&Math.abs(samples.at(-1))<.01);
}
const unique=Object.values(BATTLE_SCENE_CUES).map(v=>battleSceneSamples(v.sound,12000).slice(50,90).join(','));assert.equal(new Set(unique).size,6);
assert.equal(battleSceneSamples('arena-cue-constructor',12000),null);
now=1500;reduce=false;let quake={...plan.cue,preset:'quake',cueId:'newquake'};assert(effects.add(quake,'e'));assert(Math.abs(effects.shake('e').x)+Math.abs(effects.shake('e').y)>0);assert.deepEqual(effects.shake('other'),{x:0,y:0});reduce=true;assert.deepEqual(effects.shake('e'),{x:0,y:0});
console.log('PASS six unique original sound stingers and reduced-motion tremor.');
