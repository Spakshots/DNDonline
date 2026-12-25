import assert from 'node:assert/strict';
import {combatStyle,talentStyle,createCombatVfx} from '../client/src/combat-vfx.js';
import {combatFxSamples} from '../client/src/combat-audio.js';
const a={id:'a',type:'token',x:.2,y:.3},t={id:'t',type:'token',x:.7,y:.4},objects=[a,t];
assert.equal(combatStyle({weapon:"Hunter's shot",damageType:'Piercing'}).key,'arrow');
assert.equal(combatStyle({weapon:'Longsword +1'}).key,'blade');assert.equal(combatStyle({weapon:'Warhammer'}).key,'blunt');
const styleTypes=['Fire','Cold','Lightning','Radiant','Necrotic','Poison','Force','Healing'];assert.equal(new Set(styleTypes.map(damageType=>combatStyle({damageType}).key)).size,8);assert.equal(talentStyle('ward').form,'shield');
let time=0,sounds=[],draws=[],reduced=false;
const c={globalAlpha:1,save(){},restore(){this.globalAlpha=1},beginPath(){},moveTo(...d){draws.push(d)},lineTo(...d){draws.push(d)},closePath(){},fill(){},stroke(){},arc(...d){draws.push(d)},fillRect(...d){draws.push(d)},setLineDash(){}};
const f=createCombatVfx({now:()=>time,sound:s=>sounds.push(s),reduced:()=>reduced});
const r={attackerId:'a',targetId:'t',weapon:'Flame bolt',damageType:'Fire',eventSeq:1,hit:true,awaitingDamage:true};
assert(f.add('board-attack-result',r,objects,{encounterId:'e'}));assert(!f.add('board-attack-result',r,objects,{encounterId:'e'}));assert.deepEqual(sounds,['combat-fx-confirm']);
assert.deepEqual(f.pose('a',objects,120,800,600,{encounterId:'e'}),{x:0,y:0});f.draw(c,objects,150,800,600,{encounterId:'e'});assert(draws.length>0);
time=800;f.draw(c,objects,time,800,600,{encounterId:'e'});assert.equal(f.count(),0);
assert(f.add('board-damage-result',{...r,eventSeq:2,awaitingDamage:false,damage:6},objects,{encounterId:'e'}));assert.equal(sounds.at(-1),'combat-fx-impact-fire');
time=1300;f.draw(c,objects,time,800,600,{encounterId:'e'});assert(f.pose('t',objects,time,800,600,{encounterId:'e'}).x!==0);
const n=draws.length;f.draw(c,[a],time,800,600,{preview:true,encounterId:'e'});assert.equal(draws.length,n);
time=1900;f.add('board-attack-result',{...r,eventSeq:3,awaitingDamage:false,private:true,hit:false},objects,{encounterId:'e',silent:true});const before=sounds.length,draw0=draws.length;f.draw(c,objects,time+200,800,600,{preview:true,encounterId:'e'});assert.equal(draws.length,draw0);assert.equal(sounds.length,before);
time=3000;f.clear();
for(const [i,type] of styleTypes.entries()){const info={...r,eventSeq:10+i,awaitingDamage:false,damageType:type};assert(f.add('board-attack-result',info,objects,{encounterId:'e'}));f.draw(c,objects,time+200,800,600,{encounterId:'e'});f.draw(c,objects,time+600,800,600,{encounterId:'e'});time+=1400}
reduced=true;assert(f.add('talent',{id:'a',targetId:'t',kind:'veil'},objects,{encounterId:'e'}));assert.deepEqual(f.pose('a',objects,time+200,800,600,{encounterId:'e'}),{x:0,y:0});f.draw(c,objects,time+200,800,600,{encounterId:'e'});assert(draws.flat().every(Number.isFinite));
const cues=['blade','arrow','blunt','fire','frost','storm','radiant','arcane','venom','shadow','healing','ward','mark','focus','evade','guard','confirm','impact-fire','impact-blade'];
const fingerprints=new Set();
for(const key of cues){const samples=combatFxSamples('combat-fx-'+key,24000);assert(samples&&samples.length>1000);assert(samples.every(Number.isFinite));assert(samples.every(v=>Math.abs(v)<.8));assert.equal(Math.abs(samples[0]),0);assert(Math.abs(samples.at(-1))<.003);fingerprints.add(samples.slice(30,60).join(','))}
assert.equal(fingerprints.size,cues.length);assert.equal(combatFxSamples('dice-roll'),null);
console.log('PASS: typed attack trajectories, guard, confirmed attack vs manually resolved damage, reduced motion, preview privacy, dedupe and 19 distinct non-dice sound waveforms.');
