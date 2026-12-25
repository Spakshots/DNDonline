import assert from 'node:assert/strict';
import {freeGrappleHands,shoveEligibility,beginShove,resolveShove} from '../shared/shove.js';
import {linkedGrapple,escapeGrapple,reconcileGrapples} from '../shared/grapple.js';
import {hasCondition} from '../shared/conditions.js';
import {remainingMovement,resolveAttack} from '../shared/tabletop-tokens.js';
import {newCharacter} from '../shared/rules.js';
import {battleRollStages} from '../shared/dice-presentation.js';
import {realmEvent,freshRealm,snapshot} from '../worker/realm.js';
const player={...newCharacter('Fighter'),id:'p',abilities:{STR:16,DEX:12,CON:12,INT:10,WIS:10,CHA:10}},a={id:'a',type:'token',ownerId:'p',label:'P',race:0,x:.5,y:.5,hp:11,maxHp:11,speed:30,equipment:{weapon:'Longsword',shield:null}};
const t={id:'t',type:'token',label:'Monster',x:13/24,y:.5,hp:14,maxHp:14,speed:30,ac:12,shoveStr:-10},
 other={id:'u',type:'token',label:'Other',x:12/24,y:13/24,hp:10,maxHp:10,speed:30};
const b={active:true,grid:24,objects:[a,t,other],round:1,turnSequence:1,activeTurn:a.id,explorers:{},turns:[{id:a.id,initiative:20},{id:t.id,initiative:10}],revision:0};
assert.equal(freeGrappleHands(b,a),1);a.equipment.shield='Shield';assert.equal(freeGrappleHands(b,a),0);assert.match(shoveEligibility(b,a,t,'grapple'),/free hand/);a.equipment.shield=null;
assert.equal(shoveEligibility(b,a,t,'grapple',player),null);let q=beginShove(b,a,t,player,{effect:'grapple',sequence:1},'grapple-1');assert.equal(q.dc,13);assert(!linkedGrapple(t));
let r=resolveShove(b,{id:'grapple-1',ability:'STR'},null,()=>5,{p:player});assert.equal(r.passed,false);assert.equal(r.effect,'grapple');assert.equal(linkedGrapple(t).sourceId,a.id);assert.equal(linkedGrapple(t).dc,13);assert(hasCondition(t,'Grappled'));assert.equal(remainingMovement(t,1),0);assert.equal(a.attackRound,1);
assert.match(battleRollStages('shove-save-result',r)[0].titleText,/Resist grapple/);assert.match(battleRollStages('shove-save-result',r)[0].description,/Grappled · escape DC 13/);
b.round=2;b.turnSequence=2;assert.match(shoveEligibility(b,a,other,'grapple'),/free hand/);
a.equipment.weapon=null;assert.equal(freeGrappleHands(b,a),1);assert.match(shoveEligibility(b,a,t,'grapple'),/already has/);
// Two-handed physical attacks require both hands; narrative/custom moves stay separate.
const archer={...newCharacter('Ranger'),id:'p'};assert(resolveAttack(b,a,other,'p',false,archer,()=>20).error?.includes('two-handed'));
t.x=.9;assert.equal(reconcileGrapples(b,{p:player}).length,1);assert(!hasCondition(t,'Grappled'));
// Player rolls can establish a linked grapple on an NPC without a DM manual link.
const s=freshRealm(),live=new Set(['dm','p','q']),session=id=>({client_id:id,dm:id==='dm',host_id:'dm',campaign_id:'grapple-initiation-test'});let now=Date.now();
const event=(id,n,d)=>realmEvent(s,session(id),n,d,null,live,now+=1000);
for(const id of live)assert(event(id,'join',{name:id,className:'Fighter',race:0}).changed);
const pc=s.players.p;pc.abilities.STR=20;
a.x=.5;a.y=.5;a.equipment=pc.equipment;a.hp=pc.hp;delete a.attackRound;delete a.lastAction;t.x=13/24;t.y=.5;t.shoveStr=-10;b.round=3;b.turnSequence=3;b.objects=[a,t,other];s.board=b;
assert(event('p','board-shove-begin',{attackerId:a.id,targetId:t.id,effect:'grapple',sequence:3}).changed);
const pending=b.pendingShove;assert.equal(snapshot(s,session('p'),live,0,1).board.pendingShove.effect,'grapple');assert(event('q','board-shove-save',{id:pending.id,ability:'STR'}).ack.error);
assert(event('dm','board-shove-save',{id:pending.id,ability:'STR'}).changed);assert.equal(linkedGrapple(t).sourceId,a.id);
assert.equal(snapshot(s,session('p'),live,0,1).board.objects.find(o=>o.id===t.id).grapple.dc,15);
b.round=4;b.turnSequence=4;b.activeTurn=t.id;assert(event('p','board-grapple-escape',{id:t.id,skill:'Athletics',bonus:30}).ack.error);assert(event('dm','board-grapple-escape',{id:t.id,skill:'Athletics',bonus:30}).changed);assert(!linkedGrapple(t));
b.round=5;b.turnSequence=5;b.activeTurn=a.id;assert(event('p','board-shove-begin',{attackerId:a.id,targetId:t.id,effect:'grapple',sequence:5}).changed);assert(event('dm','board-shove-save',{id:b.pendingShove.id,ability:'STR'}).changed);assert(event('p','board-grapple-release',{id:t.id}).changed);assert(!linkedGrapple(t));
console.log('PASS: manual 2024 grapple initiation and defender roll, free-hand/equipment and size checks, linked DC/zero speed, separate die, two-handed restriction, permissions, release and separation.');
