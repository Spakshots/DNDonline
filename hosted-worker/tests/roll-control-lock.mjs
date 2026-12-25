import assert from 'node:assert/strict';
import {rollControlLocks,rollControlReason,GLOBAL_ROLL_LOCK,FREE_ROLL_LOCK,CHECK_ROLL_LOCK} from '../client/src/roll-control-lock.js';
assert.deepEqual(rollControlLocks(),{free:'',check:''});
assert.deepEqual(rollControlLocks({checks:true}),{free:'',check:CHECK_ROLL_LOCK});
assert.deepEqual(rollControlLocks({dice:true,checks:true}),{free:FREE_ROLL_LOCK,check:FREE_ROLL_LOCK});
assert.deepEqual(rollControlLocks({global:true,dice:true,checks:true}),{free:GLOBAL_ROLL_LOCK,check:GLOBAL_ROLL_LOCK});
assert.deepEqual(rollControlLocks({global:true,dice:true,checks:true,delegate:true}),{free:'',check:''});
const check=rollControlLocks({checks:true}),all=rollControlLocks({global:true});
for(const event of ['world-dice','ability-dice','species-field']){assert.equal(rollControlReason(event,check),'');assert.equal(rollControlReason(event,all),GLOBAL_ROLL_LOCK)}
assert.equal(rollControlReason('roll-check',check),CHECK_ROLL_LOCK);
for(const event of ['dm-roll-check','dm-roll-for','accept-check-request','decline-check-request'])assert.equal(rollControlReason(event,all),'');
console.log('PASS: player check-only, free, global and DM delegated roll controls resolve consistently; one-use GM-directed exceptions stay available.');
