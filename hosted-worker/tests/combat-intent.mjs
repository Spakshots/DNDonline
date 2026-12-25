import assert from 'node:assert/strict';
import {combatIntent,stampCombatIntent,staleCombatIntent} from '../shared/combat-intent.js';
const b={turnSequence:12,encounter:{phase:'active',id:'fight-1'}};
for(const event of ['board-attack','board-action','board-death-save','board-first-aid','board-grapple-escape','board-shove-begin','board-end-turn','board-quick-move','board-cover','board-attack-mode','board-token-move','board-update','dm-enemy-control']){
 const data=event==='board-update'?{action:'turn-step'}:event==='dm-enemy-control'?{action:'attack'}:event==='board-token-move'?{sequence:12,step:'up'}:{id:'actor'},req=stampCombatIntent(b,event,data);
 assert.equal(req.sequence,12,event);assert.equal(req.encounterId,'fight-1',event);assert.equal(staleCombatIntent(b,event,req),'',event);
 assert.match(staleCombatIntent({...b,turnSequence:13},event,req),/turn has already changed/,event);
 assert.match(staleCombatIntent({...b,encounter:{phase:'active',id:'other'}},event,req),/encounter has already changed/,event)
}
assert.deepEqual(combatIntent({}),{sequence:0,encounterId:null});
assert.equal(stampCombatIntent(b,'board-token-move',{x:.4,y:.7}).sequence,undefined);
assert.equal(staleCombatIntent(b,'board-damage',{id:'old-pending',sequence:1}),''); // unique pending ID is its own guard
assert.equal(staleCombatIntent(b,'board-attack',{id:'legacy'}),''); // pre-update game clients retain existing authoritative turn checks
assert.equal(stampCombatIntent(b,'board-attack',{sequence:11}).sequence,11);
console.log('PASS: all new tactical actions retain the intended turn/encounter; stale delayed commands cannot roll or mutate later rounds; pending damage IDs stay independently guarded.');
const scenic=stampCombatIntent(b,'board-update',{action:'upsert',object:{id:'arena-npc',type:'npc'}});
assert.equal(scenic.encounterId,'fight-1');assert.equal(scenic.sequence,undefined);
assert.equal(staleCombatIntent({...b,turnSequence:13},'board-update',scenic),'');
assert.match(staleCombatIntent({turnSequence:13},'board-update',scenic),/encounter has already changed/);
const fromTable=stampCombatIntent({},'board-update',{action:'upsert',object:{id:'prior-building',type:'building'}});
assert.match(staleCombatIntent(b,'board-update',fromTable),/encounter has already changed/);
console.log('PASS scenery edits are encounter-scoped, independent of initiative, cannot leak delayed requests into permanent tabletop or next fight.');
for(const event of ['board-token-move','board-concentration-end','board-concentration-save','board-grapple-release','board-enter','board-walk','board-door','board-npc','board-service','dm-enemy-control']){
 const req=stampCombatIntent(b,event,{id:'authored-token',x:.4,y:.5});
 assert.equal(req.encounterId,'fight-1',event);
 assert.equal(req.sequence,undefined,event);
 assert.equal(staleCombatIntent({...b,turnSequence:13},event,req),'',event);
 assert.match(staleCombatIntent({},event,req),/encounter has already changed/,event);
}
for(const action of ['token-stats','token-conditions','token-grapple','token-shove-profile','token-force-motion','token-affinities','token-attack-config','clear','active','map','build-map','turns','assign-token','roll-initiative','initiative-tie']){
 const req=stampCombatIntent(b,'board-update',{action,id:'authored-token'});
 assert.match(staleCombatIntent({},'board-update',req),/encounter has already changed/,action);
 assert.equal(staleCombatIntent({...b,turnSequence:13},'board-update',req),'',action);
}
console.log('PASS reused authored token IDs are protected from delayed edits, equipment/condition changes and stale map commands.');
