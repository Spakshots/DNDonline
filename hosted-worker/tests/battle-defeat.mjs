import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {defeatStyle,defeatDuration,defeatSound,defeatPose,drawDefeatBurst,defeatShake} from '../client/src/battle-defeat.js';
import {enemyDefeatSamples} from '../client/src/battle-defeat-audio.js';
import {readFileSync} from 'node:fs';
const presets={drake:'crash',crystal:'shatter',frostzombie:'frost',icewraith:'dissolve',guardian:'collapse',yeti:'collapse',scout:'fade',slime:'melt',crab:'shell',scorpion:'shell',spider:'shell'};
for(const [enemyPreset,style] of Object.entries(presets))assert.equal(defeatStyle({enemyPreset}),style);
assert.equal(defeatStyle({enemyPreset:'scout',boss:true}),'collapse');
function record(){let ops=[],depth=0;const c=new Proxy({},{get(_,key){return(...a)=>{assert(a.every(v=>typeof v!=='number'||Number.isFinite(v)));if(key==='save')depth++;if(key==='restore')depth--;ops.push([key,...a])}},set(_,key,v){if(key==='globalAlpha')assert(v>=0&&v<=1&&Number.isFinite(v));ops.push([key,v]);return true}});return {c,ops,depth:()=>depth}}
const signatures=new Set(),waveforms=new Set(),styles=[...new Set(Object.values(presets))];
for(const style of styles){
 const d={style,boss:true,x:.5,y:.4},dur=defeatDuration(style),r=record(),still=record(),small=record(),normal=record();
 const age=dur*.53;drawDefeatBurst(r.c,900,600,d,age,['#eaddbf','#886e61']);drawDefeatBurst(small.c,250,180,d,age);drawDefeatBurst(normal.c,900,600,{...d,boss:false},age);drawDefeatBurst(still.c,900,600,d,age,[],true);
 assert(r.ops.length>40);assert.equal(r.depth(),0);assert.equal(small.depth(),0);assert.equal(still.ops.length,0);assert(r.ops.length>normal.ops.length);signatures.add(JSON.stringify(r.ops));
 const pose=defeatPose(style,age),end=defeatPose(style,dur+1);assert(pose.alpha>=0&&pose.alpha<=1);assert(end.alpha<1);assert(Object.values(pose).every(Number.isFinite));assert.deepEqual(defeatPose(style,age,true),{alpha:.4,dy:0,angle:0,sy:1});
 for(const boss of [false,true]){
  const cue=defeatSound(style,boss),a=enemyDefeatSamples(cue,16000),b=enemyDefeatSamples(cue,16000);
  assert(a instanceof Float32Array&&a.length>4000);assert.deepEqual(a,b);assert(a.every(Number.isFinite));assert(Math.max(...a)<=.81&&Math.min(...a)>=-.81);assert(Math.abs(a[0])<.01&&Math.abs(a.at(-1))<.01);
  assert(a.some(v=>Math.abs(v)>.25));waveforms.add(createHash('sha256').update(new Uint8Array(a.buffer)).digest('hex'));
 }
}
assert.equal(signatures.size,8);assert.equal(waveforms.size,12);assert.equal(enemyDefeatSamples('dice-roll'),null);
assert.equal(defeatSound('melt',true),'enemy-boss-collapse');assert.equal(defeatSound('shell',false),'enemy-shatter');
assert(defeatPose('melt',defeatDuration('melt')+1).sy<.1);
const crash={style:'crash',boss:true};assert.notDeepEqual(defeatShake(crash,600,900,600),{x:0,y:0});assert.deepEqual(defeatShake(crash,600,900,600,true),{x:0,y:0});assert.deepEqual(defeatShake({...crash,boss:false},600,900,600),{x:0,y:0});
const audio=readFileSync(new URL('../client/src/audio.js',import.meta.url),'utf8');assert(audio.includes('enemyDefeatSamples(kind,context.sampleRate)'));assert(audio.includes("kind.startsWith('enemy-boss-')?.10:.062"));
console.log('PASS: eight unique defeat animations, boss-scaled particles and bounded shake, reduced motion, 12 deterministic distinct non-clipping defeat audio cues and no dice audio overlap.');
