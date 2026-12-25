import assert from 'node:assert/strict';
import {quickAttack,abilityProfile,rollAbility,listAbilities,abilityDamageLabel} from '../shared/custom-abilities.js';
import {resolveAttack,finishAttackDamage,attackRollMode} from '../shared/tabletop-tokens.js';
import {freshRealm,realmEvent,snapshot} from '../worker/realm.js';
import {newCharacter} from '../shared/rules.js';
const raw={name:'Punch',ability:'STR',sides:6,damageMode:'fixed',fixedDamage:7,rollMode:'advantage',damageType:'Bludgeoning'};
const fixed=quickAttack(raw,'fixed'),rolled=quickAttack({...raw,name:'Improvised strike',damageMode:'roll',rollMode:'disadvantage'},'rolled');
assert(fixed&&rolled);assert(!quickAttack({...raw,fixedDamage:201},'bad'));assert(!quickAttack({...raw,rollMode:'bad'},'bad'));assert(!quickAttack({...raw,name:''},'bad'));
const p={...newCharacter('Fighter'),id:'a',customAbilities:[fixed,rolled]};
assert.equal(abilityProfile(p,'fixed').damage,7);assert.equal(abilityProfile(p,'fixed').die,0);assert.equal(rollAbility(p,'fixed',()=>{throw Error('Fixed must not roll')}).total,7);assert.match(abilityDamageLabel(fixed),/7 fixed/);
const make=()=>{const a={id:'a',ownerId:'a',type:'token',label:'Hero',x:.4,y:.4,hp:10,maxHp:10},t={id:'t',type:'token',label:'Foe',x:.44,y:.44,hp:50,maxHp:50,ac:1},b={active:true,round:1,turnSequence:10,activeTurn:'a',objects:[a,t],turns:[{id:'a',initiative:20},{id:'t',initiative:10}],grid:24,encounter:{phase:'active',strictRange:false,tokenIds:['a','t']}};return {a,t,b}};
{
 const {a,t,b}=make();let calls=0;const r=resolveAttack(b,a,t,'a',false,p,n=>{assert.equal(n,20);calls++;return calls===1?1:20},'fixed',{id:'hit',availableAt:500});assert.equal(r.mode,'advantage');assert.equal(calls,2);assert.equal(r.damage,7);assert.equal(t.hp,43);assert(!b.pendingDamage);assert.equal(attackRollMode(b,a,t,5,'disadvantage','advantage'),'normal');
}
{
 const {a,t,b}=make();let calls=0;const r=resolveAttack(b,a,t,'a',false,p,n=>{assert.equal(n,20);calls++;return 18},'rolled',{id:'hit',availableAt:500});assert(r.awaitingDamage);assert.equal(r.mode,'disadvantage');assert.equal(calls,2);assert.equal(t.hp,50);const done=finishAttackDamage(b,'hit','a',false,n=>{assert.equal(n,6);return 4},510);assert.equal(done.damage,4);assert.equal(t.hp,46);
}
const s=freshRealm(),live=new Set(['dm','a','other']),session=id=>({client_id:id,dm:id==='dm',host_id:'dm',campaign_id:'fixture'});let now=Date.now();const event=(id,n,d)=>realmEvent(s,session(id),n,d,null,live,now+=1000);
for(const id of live)assert(event(id,'join',{name:id,race:0,className:'Fighter'}).changed);
const {a,t,b}=make();s.board={...b,encounter:undefined,explorers:{},revision:0};const request={...raw,tokenId:'a',sequence:10,permanent:false};
assert(event('other','board-quick-move',request).ack.error);assert(event('dm','board-quick-move',{...request,sequence:9}).ack.error);
let created=event('dm','board-quick-move',request).ack.ability;assert(created);
const see=id=>snapshot(s,session(id),live,0,1).board.characterActions;
assert(see('a').a.some(x=>x.id===created.id&&x.temporary));assert(!JSON.stringify(see('other')).includes(created.id));assert(!listAbilities(s.players.a).some(x=>x.id===created.id));
assert(event('other','board-attack',{attackerId:'a',targetId:'t',abilityId:created.id}).ack.error);
const attack=event('a','board-attack',{attackerId:'a',targetId:'t',abilityId:created.id});assert(attack.changed,JSON.stringify(attack));assert(!s.board.quickMove);assert(event('a','board-attack',{attackerId:'a',targetId:'t',abilityId:created.id}).ack.error);
s.board.round=2;s.board.turnSequence=11;
const permanent=event('dm','board-quick-move',{...request,sequence:11,permanent:true}).ack.ability;assert(permanent);assert(listAbilities(s.players.a).some(x=>x.id===permanent.id&&x.fixedDamage===7));
const restored=JSON.parse(JSON.stringify(s));assert(listAbilities(restored.players.a).some(x=>x.id===permanent.id));assert(see('a').a.some(x=>x.id===permanent.id&&!x.temporary));
console.log('PASS: DM quick moves, owner-only temporary visibility, exact turn/permissions, consume once, permanent persistence, fixed damage and separate manual roll damage, advantage/disadvantage cancellation.');
