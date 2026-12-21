import assert from 'node:assert/strict';
import {createAbilityRoll,rollLuck,validateAssignment,MEAN_ROLL_TOTAL} from '../shared/ability-rolls.js';
const values=[1,2,3,4,6,6,6,1,5,4,3,2,1,1,1,1,4,4,4,4,2,2,6,6];const r=createAbilityRoll(n=>{assert.equal(n,6);return values.shift()});
assert.deepEqual(r.scores,[9,18,12,3,12,14]);assert.equal(r.groups[0].drop,0);assert.equal(r.luck.total,68);assert(r.luck.aboveAveragePercent<0);assert(MEAN_ROLL_TOTAL>73&&MEAN_ROLL_TOTAL<74);
const assignment={STR:18,DEX:14,CON:12,INT:12,WIS:9,CHA:3};assert(validateAssignment(r.scores,assignment));assert(!validateAssignment(r.scores,{...assignment,CHA:18}));assert(!validateAssignment(r.scores,{...assignment,INT:13}));
assert(rollLuck([3,3,3,3,3,3]).percentile<.001);assert(rollLuck([18,18,18,18,18,18]).percentile>99.999);
assert(rollLuck([12,12,12,12,12,12]).percentile<rollLuck([13,13,13,13,13,13]).percentile);
console.log('PASS: six 4d6 drop lowest, exact six-score distribution, percentile math, and duplicate-safe assignment. Mean total:',MEAN_ROLL_TOTAL.toFixed(3));
