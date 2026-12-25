import assert from 'node:assert/strict';
import {resolveAttack,finishAttackDamage,visiblePendingDamage} from '../shared/tabletop-tokens.js';
import {battleRollStages} from '../shared/dice-presentation.js';
function fixture(strictRange=false){
 const a={id:'a',ownerId:'owner',label:'Adventurer',type:'token',x:.1,y:.1,hp:10,maxHp:10,attackDie:8,attackBonus:3,attackDamage:2};
 const t={id:'t',label:'Boss',type:'token',x:.9,y:.9,hp:50,maxHp:50,ac:14};
 const b={active:true,round:1,turnSequence:1,activeTurn:a.id,grid:24,objects:[a,t],encounter:{phase:'active',strictRange,tokenIds:['a','t']}};
 return {a,t,b};
}
{
 const {a,t,b}=fixture();
 let rolled=0;const hit=resolveAttack(b,a,t,'owner',false,null,()=>{rolled++;return 20},null,{id:'pending',availableAt:820});
 assert(hit.awaitingDamage);assert.equal(hit.damageRollId,'pending');assert(hit.critical);assert.equal(rolled,1);assert.equal(t.hp,50);assert.equal(a.attackRound,1);
 const visual=battleRollStages('board-attack-result',hit);assert.equal(visual.length,1);assert.match(visual[0].description,/Roll damage next/);
 assert.equal(visiblePendingDamage(b,false,b.objects).count,2);assert.equal(visiblePendingDamage(b,false,b.objects).weapon,hit.weapon);assert.equal(visiblePendingDamage(b,false,[a]),null);
 assert(finishAttackDamage(b,'pending','other',false,()=>3,900).error);
 assert(finishAttackDamage(b,'wrong','owner',false,()=>3,900).error);
 assert(finishAttackDamage(b,'pending','owner',false,()=>3,819).error);
 assert(resolveAttack(b,a,t,'owner',false,null,()=>20).error);
 const finished=finishAttackDamage(b,'pending','owner',false,()=>{rolled++;return 3},900);
 assert.equal(rolled,3);assert.equal(finished.damageRollId,hit.damageRollId);assert.equal(finished.damage,8);assert.equal(t.hp,42);assert(!b.pendingDamage);
 const damage=battleRollStages('board-damage-result',finished);assert.equal(damage.length,1);assert.match(damage[0].titleText,/Damage/);
 assert(finishAttackDamage(b,'pending','owner',false,()=>3,1000).error);
}
{
 const {a,t,b}=fixture(true);
 assert.match(resolveAttack(b,a,t,'owner',false,null,()=>20,null,{id:'p'}).error,/out of range/);assert.equal(t.hp,50);
}
{
 const {a,t,b}=fixture();const miss=resolveAttack(b,a,t,'owner',false,null,()=>1,null,{id:'p'});
 assert.equal(miss.hit,false);assert.equal(t.hp,50);assert(!b.pendingDamage);assert.equal(battleRollStages('board-attack-result',miss).length,1);
}
console.log('PASS: manual hit/damage stages, critical dice, no early damage, strict optional range, miss, stale and unauthorized completion.');
