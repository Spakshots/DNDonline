import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {frostglassIceTile,zoneInfo,TILE,canStand}=await import('../shared/map.js');
const {frostglassReflectionPlan,frostglassReflectionFrame,paintFrostglassReflections}=await import('../client/src/frostglass-reflections.js');
const zone=zoneInfo('district:frostglass-lake'),plan=frostglassReflectionPlan(zone);assert(plan.length>150&&plan.length<550);assert.equal(frostglassReflectionPlan(zoneInfo('frostfall')),null);
const hit=(r,x,y,pad=0)=>(r||[]).some(([a,b,w,h])=>x>=a-pad&&x<a+w+pad&&y>=b-pad&&y<b+h+pad);
const map=new Set(plan.map(p=>p.x+','+p.y));assert.equal(map.size,plan.length);
for(const p of plan){assert(frostglassIceTile(p.x,p.y));assert(!hit(zone.paths,p.x,p.y));assert(!hit(zone.water,p.x,p.y,1));assert(canStand(p.x*TILE+8,p.y*TILE+8,zone.id))}
const unique=new Set(),sample=t=>frostglassReflectionFrame(plan,t,'night','clear');
for(const phase of ['day','morning','evening','night']){
 const rows=frostglassReflectionFrame(plan,1000,phase,'clear');assert(rows.length>80&&rows.length<1850);
 for(const q of rows){const tx=Math.floor(q.x/TILE),ty=Math.floor(q.y/TILE);assert(map.has(tx+','+ty));assert(Math.floor((q.x+q.w-1)/TILE)===tx&&Math.floor((q.y+q.h-1)/TILE)===ty);assert(q.alpha>0&&q.alpha<.5&&q.w>0&&q.h>0)}
 unique.add(JSON.stringify(rows));assert.deepEqual(frostglassReflectionFrame(plan,1000,phase,'clear',true),frostglassReflectionFrame(plan,50000,phase,'clear',true));
}
assert.equal(unique.size,4);assert.notDeepEqual(sample(1000),sample(50000));
const clear=sample(1000),blizzard=frostglassReflectionFrame(plan,1000,'night','blizzard');assert(blizzard.length<clear.length);assert(Math.max(...blizzard.map(r=>r.alpha))<Math.max(...clear.map(r=>r.alpha))*.3);
assert(clear.some(r=>r.color===0x4cdbad)&&clear.some(r=>r.color===0xbb8fe5));
const g={count:0,fillStyle(){},fillRect(){this.count++}};assert.equal(paintFrostglassReflections(g,plan,1000,'night','clear'),g.count);assert.equal(g.count,clear.length);
console.log('PASS four distinct frostglass reflection phases, genuine ice-only mask and fishing-hole protection, moving clear aurora, storm attenuation and reduced motion static.');
