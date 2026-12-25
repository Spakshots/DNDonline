import assert from 'node:assert/strict';
import {setAttackCover,currentCover,visibleAttackCover,setAttackMode,currentAttackMode,visibleAttackModes} from '../shared/battle-cover.js';
import {resolveAttack,moveToken} from '../shared/tabletop-tokens.js';
const a={id:'a',type:'token',x:.5,y:.5,hp:10,attackBonus:0,attackRange:150},t={id:'t',type:'token',x:.5,y:.6,hp:10,ac:10,maxHp:10},b={active:true,round:1,turnSequence:1,activeTurn:'a'};
const set=degree=>setAttackCover(b,a,t,{degree,sequence:1});
assert(setAttackCover(b,a,t,{degree:'half',sequence:0}));
assert.equal(set('half'),null);assert.equal(currentCover(b,a,t),'half');assert.deepEqual(visibleAttackCover(b,[a,t]),[{id:'t',degree:'half'}]);assert.deepEqual(visibleAttackCover(b,[t]),[]);assert.deepEqual(visibleAttackCover(b,[a]),[]);
let r=resolveAttack(b,a,t,'dm',true,null,()=>11);assert.equal(r.ac,12);assert.equal(r.hit,false);assert.equal(t.ac,10);delete a.attackRound;
assert.equal(set('threeQuarters'),null);r=resolveAttack(b,a,t,'dm',true,null,()=>14);assert.equal(r.ac,15);assert.equal(r.hit,false);delete a.attackRound;
assert.equal(set('total'),null);assert.match(resolveAttack(b,a,t,'dm',true,null,()=>20).error,/Total cover/);assert.equal(a.attackRound,undefined);
t.x=.55;assert.equal(currentCover(b,a,t),'none');assert.equal(set('half'),null);a.x=.54;assert.equal(currentCover(b,a,t),'none');assert.equal(set('half'),null);b.turnSequence++;assert.equal(currentCover(b,a,t),'none');
assert.equal(t.ac,10);console.log('PASS: DM tactical cover, +2/+5 AC, total direct-target block, unchanged base AC, visibility and stale position/turn invalidation.');

// Moving back to the previous coordinate must not re-enable an old ruling.
b.turnSequence=1;b.grid=20;b.objects=[a,t];a.ownerId='p';a.x=.5;a.y=.5;a.speed=30;assert.equal(set('half'),null);
assert.equal(moveToken(b,a,'p',{x:.55,y:.5}),null);assert.equal(moveToken(b,a,'p',{x:.5,y:.5}),null);
assert.equal(currentCover(b,a,t),'none');console.log('PASS: moving out and back cannot revive an expired cover decision.');

// Cover must not become part of the target’s base AC on a successful attack.
b.turnSequence=1;t.hp=100;t.maxHp=100;t.ac=10;a.attackRange=150;
assert.equal(set('half'),null);delete a.attackRound;
r=resolveAttack(b,a,t,'dm',true,null,n=>n===20?15:1);
assert.equal(r.hit,true);assert.equal(r.ac,12);assert.equal(t.ac,10);
delete a.attackRound;
const setMode=mode=>setAttackMode(b,a,t,{mode,sequence:1});
assert(setAttackMode(b,a,t,{mode:'invalid',sequence:1}));
assert.equal(setMode('advantage'),null);assert.equal(currentCover(b,a,t),'half');
assert.deepEqual(visibleAttackModes(b,[a,t]),[{id:'t',mode:'advantage'}]);assert.deepEqual(visibleAttackModes(b,[t]),[]);assert.deepEqual(visibleAttackModes(b,[a]),[]);
let rolls=[5,18,1];r=resolveAttack(b,a,t,'dm',true,null,()=>rolls.shift());
assert.equal(r.mode,'advantage');assert.equal(r.natural,18);assert.equal(t.ac,10);
delete a.attackRound;a.condition='Poisoned';rolls=[15,1];
r=resolveAttack(b,a,t,'dm',true,null,()=>rolls.shift());assert.equal(r.mode,'normal');assert.deepEqual(r.rolls,[15]);
delete a.attackRound;a.condition='None';t.condition='Blinded';assert.equal(setMode('disadvantage'),null);
r=resolveAttack(b,a,t,'dm',true,null,()=>10);assert.equal(r.mode,'normal');assert.deepEqual(r.rolls,[10]);
delete a.attackRound;t.condition='None';rolls=[19,3];
r=resolveAttack(b,a,t,'dm',true,null,()=>rolls.shift());assert.equal(r.mode,'disadvantage');assert.equal(r.natural,3);
assert.equal(set('none'),null);assert.equal(currentAttackMode(b,a,t),'disadvantage');
assert.equal(setMode('normal'),null);assert.equal(currentAttackMode(b,a,t),'normal');
assert.equal(setMode('advantage'),null);assert.equal(moveToken(b,a,'p',{x:.55,y:.5}),null);assert.equal(moveToken(b,a,'p',{x:.5,y:.5}),null);assert.equal(currentAttackMode(b,a,t),'normal');
assert.equal(setMode('advantage'),null);b.turnSequence++;assert.equal(currentAttackMode(b,a,t),'normal');
console.log('PASS: attack mode is scoped, hidden target-safe, combines/cancels conditions, and successful cover hit preserves base AC.');
