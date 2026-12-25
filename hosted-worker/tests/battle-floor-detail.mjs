import assert from 'node:assert/strict';
import {paintBattleFloorDetail} from '../client/src/battle-floor-detail.js';
import {ARENA_ATMOSPHERES} from '../client/src/battle-atmosphere.js';
function capture(){let depth=0;const ops=[];const c=new Proxy({},{
 get(_,key){return(...args)=>{if(key==='save')depth++;if(key==='restore')depth--;assert(args.every(a=>typeof a!=='number'||Number.isFinite(a)));ops.push([key,...args])}},
 set(_,key,value){if(key==='globalAlpha')assert(value>=0&&value<=.7);ops.push([key,value]);return true}
 });return{c,ops,depth:()=>depth}}
const signatures=new Set();
for(const theme of ARENA_ATMOSPHERES){
 const a=capture(),b=capture(),different=capture();paintBattleFloorDetail(a.c,theme,937);paintBattleFloorDetail(b.c,theme,937);paintBattleFloorDetail(different.c,theme,938);
 assert.equal(a.depth(),0);assert.equal(b.depth(),0);assert(a.ops.length>100&&a.ops.length<1200);assert.deepEqual(a.ops,b.ops);assert.notDeepEqual(a.ops,different.ops);signatures.add(JSON.stringify(a.ops));
}
assert.equal(signatures.size,10);console.log('PASS all ten arenas render distinct, deterministic, cached decorative floor details with subdued opacity and balanced canvas state.');
