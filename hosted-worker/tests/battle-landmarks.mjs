import assert from 'node:assert/strict';
import {paintBattleLandmark} from '../client/src/battle-landmarks.js';
import {ARENA_ATMOSPHERES} from '../client/src/battle-atmosphere.js';
function render(theme,seed){
 let depth=0,ops=[];
 const c=new Proxy({},{
  get(_,key){return(...args)=>{if(key==='save')depth++;if(key==='restore')depth--;assert(args.every(a=>typeof a!=='number'||Number.isFinite(a)));ops.push([key,...args])}},
  set(_,key,v){ops.push([key,v]);return true}
 });
 paintBattleLandmark(c,theme,seed);assert.equal(depth,0);
 // All landmark shapes remain near top or far sides: not inside battle's central staging zone.
 for(const [op,x,y] of ops){if(['moveTo','lineTo','fillRect'].includes(op)&&x>60&&x<260)assert(y<=45,'central gameplay area: '+theme+': '+[op,x,y]);}
 return ops;
}
const profiles=new Set();
for(const theme of ARENA_ATMOSPHERES){const ops=render(theme,112);assert(ops.length>10&&ops.length<450);assert.deepEqual(ops,render(theme,112));profiles.add(JSON.stringify(ops))}
assert.equal(profiles.size,10);
console.log('PASS ten distinctive static landmark silhouettes framed outside central combat space; deterministic and balanced canvas state.');
