import assert from 'node:assert/strict';
import {zoneInfo,canStand} from '../shared/map.js';
import {cavernMineral,caveCrystalPlan,crystalGlintFrame,paintCrystalGlints,caveWallVeins,caveWallVeinPixels} from '../client/src/cave-minerals.js';
import {regionalLightPlan} from '../client/src/regional-lights.js';
const zone=zoneInfo('cave:crystal-vein'),plan=caveCrystalPlan(zone);
assert.equal(plan.length,5);assert.equal(new Set(plan.map(p=>p.light)).size,4);
assert.deepEqual(caveCrystalPlan(zone),plan);assert.deepEqual(caveCrystalPlan(zoneInfo('cave:tidal-grotto')),[]);
for(const l of zone.landmarks){
 const m=cavernMineral(zone.id,l);if(l.kind!=='crystal'){assert.equal(m,null);continue}
 assert(m&&m.left!==m.face&&m.face!==m.right);
 const p=plan.find(p=>p.x===l.x*16+8&&p.y===l.y*16+10);assert.equal(p.light,m.glow);
 assert(!canStand(p.x,p.y,zone.id));assert.equal(cavernMineral('sunstone',l),null);
 const halo=regionalLightPlan({x:p.x,y:p.y-15,crystal:true,color:m.glow},0);
 assert(halo.slice(0,-1).every(q=>q.color===p.light));
 const begin=(p.period-p.seed*17%p.period)%p.period;
 const rows=crystalGlintFrame([p],begin+390);assert.equal(rows.length,2);assert(rows.every(q=>Math.abs(q.x-p.x)<6&&q.y<p.y&&q.alpha>0&&q.alpha<=.78));
 assert.deepEqual(crystalGlintFrame([p],begin+1000),[]);
 assert.deepEqual(crystalGlintFrame([p],begin+390,true),[]);
 assert.deepEqual(crystalGlintFrame([p],begin+390,false,(x,y)=>({x:x+34,y:y-12})),rows.map(q=>({...q,x:q.x+34,y:q.y-12})));
 let count=0;paintCrystalGlints({fillStyle(){},fillRect(){count++}},[p],begin+390,false,(x,y)=>({x,y}));assert.equal(count,2);
}
const veins=caveWallVeins(zone),pixels=caveWallVeinPixels(zone);
assert(veins.length>=10&&veins.length<=16);assert.deepEqual(caveWallVeins(zone),veins);
assert.deepEqual(caveWallVeins(zoneInfo('cave:tidal-grotto')),[]);
assert(new Set(veins.map(p=>p.mineral.glow)).size>=3);
for(const v of veins){
 assert(!canStand(v.tx*16+8,v.ty*16+8,zone.id));
 assert(!zone.landmarks.some(l=>l.x===v.tx&&l.y===v.ty));
 assert(veins.filter(p=>Math.hypot(p.tx-v.tx,p.ty-v.ty)<2.1).length===1);
}
for(const p of pixels)assert(p.x>=p.tx*16&&p.x+p.w<=(p.tx+1)*16&&p.y>=p.ty*16&&p.y+p.h<=(p.ty+1)*16);
console.log('PASS five authored cave crystals with matching mineral facets/light and sparse bounded glints; no other zone, geometry or reduced-motion changes.');
