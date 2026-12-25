import assert from 'node:assert/strict';
import {bossTargetCandidates,defaultBossTarget,bossTargetProjection} from '../shared/boss-targets.js';
import {defaultCombatTarget,combatTargetOptions} from '../client/src/combat-targeting.js';
import {setAttackCover} from '../shared/battle-cover.js';
import {freshRealm,realmEvent} from '../worker/realm.js';
import {newCharacter} from '../shared/rules.js';
const token=(id,x=.5,y=.5,ownerId=id)=>({type:'token',id,ownerId,label:id,x,y,hp:12,maxHp:12,ac:12});
const boss={...token('dragon',.5,.5,null),enemyPreset:'drake',boss:true,attackDie:6,attackRange:5,attackBonus:3};
const a=token('a',.5,.54),b=token('b',.54,.5),c=token('c',.46,.5);
const hidden={...token('hidden'),hidden:true},ghost=token('ghost'),downed={...token('downed'),hp:0,deathStatus:'dying'},dead={...token('dead'),hp:0,deathStatus:'dead'},protectedToken={...token('protected'),hp:1,maimProtection:3},minion=token('minion',.6,.6,null),outside=token('outside');
const objects=[a,b,c,boss,hidden,ghost,downed,dead,protectedToken,minion,outside];
const players={ghost:{ghost:true}};
const board={active:true,grid:24,activeTurn:boss.id,round:1,turnSequence:1,objects,encounter:{id:'encounter-1',phase:'active',tokenIds:objects.filter(o=>o!==outside).map(o=>o.id),strictRange:false}};
assert.deepEqual(bossTargetCandidates(board,boss,players).map(o=>o.id),['a','b','c']);
const target=defaultBossTarget(board,boss,players);
assert(target);assert.equal(defaultBossTarget({...board,objects:[...objects].reverse()},boss,players).id,target.id);
assert.equal(defaultBossTarget({...board,revision:47},boss,players).id,target.id);
assert.equal(defaultBossTarget({...board,objects:objects.map(o=>o.id===a.id?{...o,hp:10}:o)},boss,players).id,target.id);
assert.deepEqual(new Set(Array.from({length:60},(_,i)=>defaultBossTarget({...board,turnSequence:i+1},boss,players).id)),new Set(['a','b','c']));
assert(!bossTargetCandidates({...board,activeTurn:a.id},boss,players).length);
assert(!bossTargetCandidates({...board,objects:[boss,a],encounter:{...board.encounter,tokenIds:[boss.id]}},boss,players).length);
setAttackCover(board,boss,a,{degree:'total',sequence:1});
assert(!bossTargetCandidates(board,boss,players).includes(a));delete board.attackCover;
const strict={...board,objects:objects.map(o=>o.id===b.id?{...o,x:.9}:o),encounter:{...board.encounter,strictRange:true}};
assert(!bossTargetCandidates(strict,boss,players).some(o=>o.id===b.id));
assert.deepEqual(bossTargetProjection(board,players),{bossDefaultTarget:target.id});
assert.deepEqual(bossTargetProjection({...board,activeTurn:a.id},players),{});
console.log('PASS random boss default excludes hidden, ghost, downed/dead, protected, non-party, out-of-range and total cover; stable per authoritative turn; selects all eligible players over new turns.');

const dmView={...board,...bossTargetProjection(board,players)};
const options=combatTargetOptions(dmView,boss,null,{dm:true});
assert.equal(defaultCombatTarget(dmView,boss,null,options),target.id);
const manual=[a,b,c].find(o=>o.id!==target.id).id;
assert.equal(defaultCombatTarget(dmView,boss,null,options,{previous:manual}),manual);
assert.equal(defaultCombatTarget({...dmView,bossDefaultTarget:null},boss,null,options),'');
const duel={...board,objects:[a,boss],encounter:{...board.encounter,tokenIds:[a.id,boss.id]}};
assert.equal(defaultCombatTarget(duel,a,null,combatTargetOptions(duel,a,null)),boss.id);
console.log('PASS client boss suggestion yields to explicit DM selection; empty eligible list remains unselected, and a player still auto-targets their lone enemy.');

const now=1700000000000,host={client_id:'dm',host_id:'dm',campaign_id:'fixture',dm:true},guest={...host,client_id:'a',dm:false},live=new Set(['a','b','dm']);
function setup(sequence=1){
 const s=freshRealm();
 s.players=Object.fromEntries(['a','b','dm'].map(id=>[id,{...newCharacter('Fighter'),id,name:id,hp:12}]));
 s.board={...s.board,...board,turnSequence:sequence,objects:[{...boss},{...a},{...b}],turns:[{id:boss.id,initiative:12},{id:a.id,initiative:10},{id:b.id,initiative:5}],encounter:{...board.encounter,members:['a','b'],enemies:[{}],tokenIds:[boss.id,a.id,b.id],contributions:{a:{damage:0,hits:0,misses:0,healing:0,support:0,defeats:0,taken:0},b:{damage:0,hits:0,misses:0,healing:0,support:0,defeats:0,taken:0}}}};
 return s;
}
for(const route of ['board-attack','dm-enemy-control']){
 const req=route==='board-attack'?{attackerId:boss.id}:{id:boss.id,action:'attack'};
 let s=setup(),expected=defaultBossTarget(s.board,s.board.objects[0],s.players).id;
 assert(realmEvent(s,guest,route,req,undefined,live,now).ack.error);
 assert(realmEvent(s,host,route,req,undefined,live,now).changed);
 assert.equal(s.events.find(e=>e.event==='board-attack-result').data.targetId,expected);
 s=setup();const explicit=expected==='a'?'b':'a';
 assert(realmEvent(s,host,route,{...req,targetId:explicit},undefined,live,now).changed);
 assert.equal(s.events.find(e=>e.event==='board-attack-result').data.targetId,explicit);
 s=setup();assert(realmEvent(s,host,route,{...req,targetId:'invalid'},undefined,live,now).ack.error);assert(!s.events.some(e=>e.event==='board-attack-result'));
 s=setup();s.players.a.ghost=true;s.players.b.ghost=true;
 assert.match(realmEvent(s,host,route,req,undefined,live,now).ack.error,/No eligible adventurer/);
}
console.log('PASS authoritative board and possession attacks use stable fallback when omitted, honor explicit targets, reject invalid targets and non-DM access.');
