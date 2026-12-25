import assert from 'node:assert/strict';
import {createInspectionGuard} from '../client/src/inspection-guard.js';
const gate=createInspectionGuard();
const pal=gate.start('pal');assert(gate.current(pal,'pal'));assert(!gate.current(pal,'pal',false));assert(!gate.current(pal,'scout'));
const scout=gate.start('scout');assert(!gate.current(pal,'pal'));assert(gate.current(scout,'scout'));
gate.cancel();assert(!gate.current(scout,'scout'));const reopened=gate.start('scout');assert(gate.current(reopened,'scout'));assert(!gate.current(scout,'scout'));
const oldEpoch=gate.epoch();gate.cancel();assert.notEqual(gate.epoch(),oldEpoch);
console.log('PASS: late DM character reads or writes cannot reopen a closed panel, cross between characters, or affect a reopened inspection of the same character.');
