import assert from 'node:assert/strict';
import {rangePercent,syncRangeFill} from '../client/src/range-ui.js';
assert.equal(rangePercent(1,1,10),0);assert.equal(rangePercent(10,1,10),100);assert.equal(rangePercent(5,1,10),400/9);
assert.equal(rangePercent(11,1,10),100);assert.equal(rangePercent(-1,1,10),0);assert.equal(rangePercent(5,1,1),0);
let props={};const input={value:'10',min:'1',max:'10',style:{setProperty:(k,v)=>props[k]=v}};assert.equal(syncRangeFill(input),100);assert.equal(props['--range-fill'],'100%');input.value='1';syncRangeFill(input);assert.equal(props['--range-fill'],'0%');
console.log('PASS slider fill matches actual min/max and native range value.');
