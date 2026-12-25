import assert from 'node:assert/strict';
import {rallyProgress} from '../client/src/rally-progress.js';
assert.deepEqual(rallyProgress(2,3,false,false),{count:2,total:3,ready:false,host:false,seals:[true,true,false],percent:200/3});
const ready=rallyProgress(3,3,true,true);assert(ready.seals.every(Boolean));assert.equal(ready.percent,100);
assert.equal(rallyProgress(20,100,false,false).seals.length,12);assert.equal(rallyProgress(20,100,false,false).seals.filter(Boolean).length,2);
assert.equal(rallyProgress(400,300,false,false).count,300);assert.equal(rallyProgress(-1,-4,false,false).total,0);assert.equal(rallyProgress(NaN,0,false,false).percent,0);
console.log('PASS aggregate muster progress, party sizes, caps, complete arrival and safe empty state.');
