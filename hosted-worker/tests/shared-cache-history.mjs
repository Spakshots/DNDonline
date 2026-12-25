import assert from 'node:assert/strict';
import {realmCacheClaims} from '../worker/realm.js';
const old={players:{a:{claimedLoot:['cache:emberhaven:1','custom-cache:x:0']},b:{claimedLoot:['cache:emberhaven:1','cache:woods:0','bad']},c:{}}};
const copy=structuredClone(old);
assert.deepEqual(realmCacheClaims(old),['cache:emberhaven:1','cache:woods:0','custom-cache:x:0']);
assert.deepEqual(old,copy);
old.realmClaimedLoot=['cache:prior:0'];assert(realmCacheClaims(old).includes('cache:prior:0'));
assert(!realmCacheClaims({players:{}}).includes('cache:prior:0'));
console.log('PASS: historical claims union, no roster/inventory mutations, persistent ledger and campaign isolation.');
