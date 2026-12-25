import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {BATTLE_BUILDING_STYLES,battleBuildingModel,paintBattleBuildingArt}=await import('../client/src/battle-building-art.js');
const terrains=['forest','jungle','desert','snow','cave','coast','swamp','city','ruins','storm'];
assert.deepEqual(Object.keys(BATTLE_BUILDING_STYLES).sort(),terrains.sort());
for(const region of terrains){
 const variants=BATTLE_BUILDING_STYLES[region];assert.equal(variants.length,3);
 const picked=new Set(Array.from({length:60},(_,i)=>battleBuildingModel(region,{id:'building-'+i,label:'Building'}).name));assert.equal(picked.size,3,region);
 for(const [name] of variants){const m=battleBuildingModel(region,{id:'same',label:name});assert.equal(m.name,name);assert.equal(m.region,region);assert.deepEqual(m,battleBuildingModel(region,{id:'same',label:name}));let fills=0;const ctx=new Proxy({},{get(_,k){if(k==='fillRect')return (...v)=>{assert(v.every(Number.isFinite));fills++};if(k==='fill')return ()=>fills++;return ()=>{}},set(){return true}});paintBattleBuildingArt(ctx,m);assert(fills>10,region+' '+name);}
}
assert.equal(battleBuildingModel('desert',{label:'Ancient pyramid'}).variant,'pyramid');
assert.equal(battleBuildingModel('cave',{label:'Prism altar'}).variant,'crystal-arch');
assert.equal(battleBuildingModel('snow',{label:'My watchtower'}).variant,'tower');
assert.equal(battleBuildingModel('ruins',{label:'Fallen keep'}).variant,'ruin-keep');
console.log('PASS 30 stable biome-appropriate building styles, generic variety, meaningful labels select matching structure.');
