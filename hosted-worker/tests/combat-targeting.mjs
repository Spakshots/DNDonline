import assert from 'node:assert/strict';
import {combatTargetSelection,chooseCombatTarget,combatTargetLabel,combatTargetKey,combatAbilitySelection,quickMoveMatches,pendingCombatSelection} from '../client/src/combat-targeting.js';
const boss={o:{id:'drake',label:'Drake',boss:true,hp:62,maxHp:70,ac:17}},p={o:{id:'pal',label:'Pal',hp:4,maxHp:12,ac:13}},hidden={o:{id:'hidden',hidden:true}};
const choices=[p,boss,hidden],hit=()=>true,isBoss=o=>!!o.boss;
assert.equal(combatTargetSelection('pal','first','first',choices),'pal');
assert.equal(combatTargetSelection('pal','first','second',choices),'');
assert.equal(combatTargetSelection('deleted','first','first',choices),'');
assert.equal(chooseCombatTarget({},choices,hit,isBoss).o.id,'pal');
assert.equal(chooseCombatTarget({},choices,hit,isBoss,{blocked:true}),null);
assert.equal(chooseCombatTarget({},choices,hit,isBoss,{dm:true,blocked:true}).o.id,'hidden');
assert.equal(chooseCombatTarget({},[boss],hit,isBoss).o.id,'drake');
assert.equal(combatTargetLabel(p.o,25,null),'Pal · AC 13 · 4/12 HP · 25 ft');
assert.equal(combatTargetLabel(boss.o,5,'dead'),'Drake · dead · 62/70 HP · 5 ft');
console.log('PASS: reset on turn change, visible target click priority, fog/hidden permission, HP/AC and server-grid distance label.');

const described=(o,feet)=>combatTargetLabel(o,feet,null)+' · '+(o.conditions||[]).join(' · ');const timed=[{o:{...p.o,conditions:['Paralyzed','Poisoned']},feet:25}];const before=combatTargetKey('same','weapon',timed,described);timed[0].o.conditions=['Frightened','Poisoned'];const after=combatTargetKey('same','weapon',timed,described);assert.notEqual(before,after);assert.equal(combatTargetSelection('pal','same','same',timed),'pal');console.log('PASS: changed condition names refresh target labels without losing selection.');

const actions=[{id:'heal'},{id:'spent',spent:true}];
assert.equal(combatAbilitySelection('__grapple__','actor-A-turn-1','actor-B-turn-1',actions),'');
assert.equal(combatAbilitySelection('heal','actor-A-turn-1','actor-A-turn-2',actions),'');
assert.equal(combatAbilitySelection('heal','same','same',actions),'heal');
assert.equal(combatAbilitySelection('__shove__','same','same',actions),'__shove__');
assert.equal(combatAbilitySelection('spent','same','same',actions),'');
assert.equal(combatAbilitySelection('removed','same','same',actions),'');
assert.equal(combatAbilitySelection('__quick__','same','same',actions),'');
assert(quickMoveMatches({tokenId:'a',sequence:4},'a',4));
assert(!quickMoveMatches({tokenId:'a',sequence:4},'a',5));
assert(!quickMoveMatches({tokenId:'a',sequence:4},'b',4));
assert(!quickMoveMatches(null,'a',4));
console.log('PASS: each turn defaults to equipped weapon, valid selections persist during same turn, stale quick-attack tickets cannot target another turn.');

const token=(id,x,ownerId)=>({id,type:'token',x,y:.3,label:id,ownerId,hp:10,maxHp:10});
const actor=token('actor',.2,'owner'),first=token('first',.4),second=token('second',.6),board={grid:24,objects:[actor,first,second],pendingDamage:{id:'manual',attackerId:actor.id,targetId:second.id,weapon:'Moon Slash'}};
let pending=pendingCombatSelection(board,actor);assert.equal(pending.targetId,'second');assert.equal(pending.action,'Moon Slash');assert.deepEqual(pending.targets.map(q=>q.o.id),['second']);
assert.equal(pendingCombatSelection(board,first),null);
pending=pendingCombatSelection({...board,objects:[actor,first]},actor);assert.equal(pending.targetId,'');assert.deepEqual(pending.targets,[]);
pending=pendingCombatSelection({...board,pendingDamage:null,pendingShove:{id:'shove',attackerId:'actor',targetId:'first',effect:'prone'}},actor);assert.equal(pending.action,'Knock prone');assert.equal(pending.kind,'contest');assert.equal(pending.targetId,'first');
console.log('PASS: authoritative hit/contest target recovery prioritizes the locked target, projects no unavailable token, and never guesses from other choices.');
