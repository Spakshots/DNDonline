import assert from 'node:assert/strict';
import {zoneInfo,worldLocations,canStand,surfaceAt} from '../shared/map.js';
import {HARBOR_FOUNTAIN,harborFountainPlan,harborFountainFrame,paintHarborFountain} from '../client/src/harbor-fountain.js';
const p=harborFountainPlan(zoneInfo('emberhaven'));assert.deepEqual(p,HARBOR_FOUNTAIN);assert.equal(p.x,320);assert.equal(p.y,212);
for(const z of worldLocations())if(z.id!=='emberhaven')assert.equal(harborFountainPlan(zoneInfo(z.id)),null);
for(let t=0;t<10000;t+=73)for(const phase of ['day','night','evening','morning'])for(const q of harborFountainFrame(p,t,phase,'clear')){
 assert(q.alpha>0&&q.alpha<=1);for(const dx of [0,q.w])for(const dy of [0,q.h]){const x=q.x+dx,y=q.y+dy;assert(Math.abs(x-p.x)<=12&&Math.abs(y-p.y)<=12&&Math.abs(x-p.x)+Math.abs(y-p.y)<=17);assert(canStand(x,y,'emberhaven'));assert.equal(surfaceAt('emberhaven',x,y),'stone')}
}
const a=harborFountainFrame(p,750,'day');assert(a.length>8);assert.notDeepEqual(a,harborFountainFrame(p,1100,'day'));assert.notDeepEqual(a,harborFountainFrame(p,750,'night'));assert.deepEqual(harborFountainFrame(p,50,'morning','clear',true),harborFountainFrame(p,45000,'morning','clear',true));assert(harborFountainFrame(p,750,'day','storm').every((q,i)=>q.alpha<a[i].alpha));let n=0;assert.equal(paintHarborFountain({fillStyle(){},fillRect(){n++}},p,750,'day','clear',false),n);
console.log('PASS Emberhaven fountain mosaic water motion bounded to existing traversable basin, phase-specific reflections, weather and reduced motion.');
