import assert from 'node:assert/strict';
import {quickAttack,normalizeAbility,abilityDamageLabel,listAbilities,rollAbility,pendingDamageFormula,DAMAGE_MULTIPLIERS,abilityMultiplier} from '../shared/custom-abilities.js';
import {resolveAttack,finishAttackDamage,visiblePendingDamage} from '../shared/tabletop-tokens.js';
import {battleRollStages,diceEquation,equationText} from '../shared/dice-presentation.js';
import {freshRealm,realmEvent,snapshot} from '../worker/realm.js';
import {newCharacter} from '../shared/rules.js';
const raw={name:'Swing',ability:'STR',sides:6,damageMode:'roll',fixedDamage:7,rollMode:'normal',damageType:'Fire'};
for(const x of DAMAGE_MULTIPLIERS)assert.equal(abilityMultiplier(quickAttack({...raw,damageMultiplier:x},'valid')),x);
for(const x of [0,0.75,4,99,NaN,Infinity,null,'2',{},-1])assert.equal(quickAttack({...raw,damageMultiplier:x},'bad'),null);
const legacy=quickAttack(raw,'legacy');assert.equal(legacy.damageMultiplier,undefined);
assert.equal(quickAttack({...raw,damageMultiplier:1},'legacy').damageMultiplier,undefined);
const fixed=quickAttack({...raw,damageMode:'fixed',damageMultiplier:1.5},'fixed'),rolled=quickAttack({...raw,damageMultiplier:2},'rolled');
const bonus=normalizeAbility({...rolled,damageMultiplier:1.5,flat:1},'bonus');
assert.equal(abilityDamageLabel(fixed),'(7) × 1.5 fixed Fire');
assert.equal(abilityDamageLabel(bonus),'(1d6+1) × 1.5 Fire');
assert.equal(normalizeAbility({...bonus,type:'heal',damageType:'Healing'},'bad'),null);
const p={...newCharacter('Fighter'),id:'a',customAbilities:[fixed,rolled,bonus,legacy]};
assert.equal(rollAbility(p,'fixed',()=>{throw Error('fixed must never reroll')}).total,10);
assert.equal(rollAbility(p,'bonus',()=>4).total,7);
assert.equal(rollAbility(p,'legacy',()=>4).total,4);
const make=()=>{const a={id:'a',ownerId:'a',type:'token',label:'Hero',x:.4,y:.4,hp:10,maxHp:10},t={id:'t',type:'token',label:'Foe',x:.44,y:.44,hp:50,maxHp:50,ac:1,damageAffinities:{Fire:'resistant'}},b={active:true,round:1,turnSequence:10,activeTurn:'a',objects:[a,t],turns:[{id:'a',initiative:20},{id:'t',initiative:10}],grid:24,encounter:{phase:'active',id:'fight',strictRange:false,tokenIds:['a','t']}};return {a,t,b}};
{
 const {a,t,b}=make();const r=resolveAttack(b,a,t,'a',false,p,()=>20,'bonus',{id:'pending',availableAt:500});assert(r.awaitingDamage&&r.critical);assert.equal(t.hp,50);
 const visible=visiblePendingDamage(b,false,b.objects);assert.equal(pendingDamageFormula(visible),'(2d6+1) × 1.5');assert.equal(visible.damageMultiplier,1.5);
 assert(finishAttackDamage(b,'pending','a',false,()=>4,499).error);
 let count=0;const hit=finishAttackDamage(b,'pending','a',false,n=>{count++;assert.equal(n,6);return 4},500);
 assert.equal(count,2);assert.equal(hit.rawDamage,13);assert.equal(hit.damage,6);assert.equal(t.hp,44);assert(finishAttackDamage(b,'pending','a',false,()=>4,501).error);
 const [card]=battleRollStages('board-damage-result',hit);assert.equal(card.result,8);assert.deepEqual(card.equation,{modifier:1,total:13,multiplier:1.5});assert.equal(equationText(card.result,card.equation.modifier,card.equation.total,card.equation.multiplier),'⌊(8 + 1) × 1.5⌋ = 13');
 assert.match(card.description,/Resistance · 13 → 6/);
}
{
 const {a,t,b}=make(),r=resolveAttack(b,a,t,'a',false,p,()=>20,'fixed',{id:'pending',availableAt:500});assert.equal(r.rawDamage,10);assert.equal(r.damage,5);assert.equal(t.hp,45);assert(!b.pendingDamage);assert.equal(battleRollStages('board-attack-result',r).length,1);assert.match(battleRollStages('board-attack-result',r)[0].description,/⌊\(7\) × 1\.5⌋ = 10 raw/);
}
assert.equal(diceEquation([4],6,1,8,{multiplier:1.5}),null);
assert.equal(diceEquation([4],6,1,7,{multiplier:'1.5'}),null);
// Exercise the actual realm event route, including temporary and permanent records.
const s=freshRealm(),live=new Set(['dm','a','other']),session=id=>({client_id:id,dm:id==='dm',host_id:'dm',campaign_id:'multiplier-fixture'});let now=Date.now();
const ev=(id,n,d,dt=1000)=>realmEvent(s,session(id),n,d,null,live,now+=dt);
for(const id of live)assert(ev(id,'join',{name:id,race:0,className:'Fighter'}).changed);
const {a,t,b}=make();s.board={...b,encounter:{...b.encounter,name:'Multiplier test',terrain:'forest',difficulty:3,members:['a'],enemies:[{name:'Foe',preset:'brute',hp:t.hp,ac:t.ac,attack:0,damage:1,die:6,range:5,speed:30}]},explorers:{},revision:0};
const request={...raw,damageMultiplier:2,tokenId:'a',sequence:10,permanent:false};
assert(ev('a','board-quick-move',request).ack.error);assert(ev('dm','board-quick-move',{...request,damageMultiplier:10}).ack.error);
let created=ev('dm','board-quick-move',request).ack.ability;assert.equal(created.damageMultiplier,2);assert(!listAbilities(s.players.a).find(x=>x.id===created.id));
assert.equal(snapshot(s,session('a'),live,0,1).board.characterActions.a.find(x=>x.id===created.id).combatProfile.damageMultiplier,2);
const original=crypto.getRandomValues;let draws=0;crypto.getRandomValues=arr=>{arr.fill(draws++===0?18:3);return arr};
try{
 const attack=ev('a','board-attack',{attackerId:'a',targetId:'t',abilityId:created.id,damageMultiplier:100});assert(attack.changed,attack.ack.error);assert(s.board.pendingDamage);assert.equal(t.hp,50);
 const id=s.board.pendingDamage.id;
 assert(ev('a','board-damage',{id},1).ack.error);
 const damage=ev('dm','board-damage',{id,damageMultiplier:100});assert(damage.changed,damage.ack.error);assert.equal(t.hp,46);assert(!s.board.pendingDamage);assert(!s.board.quickMove);assert(ev('dm','board-damage',{id}).ack.error);
 const damageEvent=snapshot(s,session('a'),live,0,1).events.find(e=>e.event==='board-damage-result');assert.equal(damageEvent.data.damageMultiplier,2);assert.equal(damageEvent.data.rawDamage,8);assert.equal(damageEvent.data.damage,4);
 s.board.round++;s.board.turnSequence++;
 const added=ev('dm','board-quick-move',{...request,sequence:11,permanent:true,damageMode:'fixed',damageMultiplier:1.5}).ack.ability;assert.equal(added.damageMultiplier,1.5);
 const restored=JSON.parse(JSON.stringify(s));assert.equal(listAbilities(restored.players.a).find(x=>x.id===added.id).damageMultiplier,1.5);
 assert(ev('a','dm-ability',{id:'a',action:'save',abilityId:added.id,ability:{...added,damageMultiplier:3}}).ack.error);
 assert(ev('dm','dm-ability',{id:'a',action:'save',abilityId:added.id,ability:{...added,damageMultiplier:3}}).ack.error);
 s.board.round=0;delete s.board.encounter;
 assert(ev('dm','dm-ability',{id:'a',action:'save',abilityId:added.id,ability:{...added,damageMultiplier:3}}).changed);
 assert.equal(listAbilities(s.players.a).find(x=>x.id===added.id).damageMultiplier,3);
}finally{crypto.getRandomValues=original}
console.log('PASS bounded DM damage multipliers, defaults, fixed and rolled rounding, critical dice then multiplier then resistance, identical pending/roll arithmetic, no duplicate damage, real realm authorization, temporary consumption and permanent saved edits.');
