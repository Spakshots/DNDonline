import assert from 'node:assert/strict';
import {ARENA_ATMOSPHERES,paintArenaAtmosphere} from '../client/src/battle-atmosphere.js';
import {readFileSync} from 'node:fs';
function record(){
 let ops=[],depth=0,alpha=1;
 const c=new Proxy({},{get(_,key){return(...args)=>{if(key==='save')depth++;if(key==='restore')depth--;assert(args.every(a=>typeof a!=='number'||Number.isFinite(a)));if(key==='fillRect'){assert(args[2]<=50&&args[3]<=5,'a localized effect must not wash the map');assert(alpha<.9)}ops.push([key,...args])}},set(_,key,value){if(key==='globalAlpha'){assert(Number.isFinite(value)&&value>=0&&value<=.9);alpha=value}ops.push([key,value]);return true}});
 return {c,ops,depth:()=>depth};
}
assert.equal(ARENA_ATMOSPHERES.length,10);
const signatures=new Set();
for(const theme of ARENA_ATMOSPHERES){
 const a=record(),b=record(),duplicate=record(),mobile=record();
 paintArenaAtmosphere(a.c,1000,700,theme,1000);
 paintArenaAtmosphere(b.c,1000,700,theme,1300);
 paintArenaAtmosphere(duplicate.c,1000,700,theme,1000);
 paintArenaAtmosphere(mobile.c,260,180,theme,1000);
 assert.equal(a.depth(),0);assert.equal(mobile.depth(),0);assert(a.ops.length>40&&a.ops.length<450);
 assert.deepEqual(a.ops,duplicate.ops);assert.notDeepEqual(a.ops,b.ops);signatures.add(JSON.stringify(a.ops));
}
assert.equal(signatures.size,10);
for(const [theme,t,reduced,w] of [['storm',1000,true,1000],['map',1000,false,1000],['bad',1000,false,1000],['storm',NaN,false,1000],['storm',1000,false,0]]){
 const r=record();paintArenaAtmosphere(r.c,w,700,theme,t,reduced);assert.equal(r.ops.length,0);
}
const source=readFileSync(new URL('../client/src/battle-terrain-art.js',import.meta.url),'utf8'),ui=readFileSync(new URL('../client/src/tabletop.js',import.meta.url),'utf8'),css=readFileSync(new URL('../client/style.css',import.meta.url),'utf8');
assert(source.includes('paintArenaAtmosphere(c,w,h,theme,t,reduce)'));
assert(ui.includes("if(active)vp.dataset.terrain=state.encounter.terrain||'map';else delete vp.dataset.terrain"));
for(const theme of ARENA_ATMOSPHERES)assert(css.includes('#board-viewport[data-terrain="'+theme+'"]'));
console.log('PASS: all ten arenas have deterministic distinct, localized and animated pixel effects; reduced motion/custom maps untouched; balanced canvas state and mobile dimensions.');
