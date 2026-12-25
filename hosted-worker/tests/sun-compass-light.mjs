import assert from 'node:assert/strict';
import {zoneInfo,worldLocations,surfaceAt,canStand} from '../shared/map.js';
import {TOWN_HERITAGE} from '../shared/town-heritage.js';
import {sunCompassPlan,sunCompassFrame,paintSunCompass} from '../client/src/sun-compass-light.js';
const plan=sunCompassPlan(zoneInfo('sunstone'));assert(plan&&plan.rays.length===8&&plan.rim.length===8);
assert(plan.rays.every(q=>q.length>=5));assert.equal(plan.cx,328);assert.equal(plan.cy,232);
for(const q of worldLocations())if(q.id!=='sunstone')assert.equal(sunCompassPlan(zoneInfo(q.id)),null);
const frames=['morning','day','evening','night'].map(phase=>sunCompassFrame(plan,1500,phase));assert.equal(new Set(frames.map(JSON.stringify)).size,4);
for(const f of frames)for(const q of f)for(const dx of [0,q.w])for(const dy of [0,q.h]){
 assert(canStand(q.x+dx,q.y+dy,'sunstone'));assert.equal(surfaceAt('sunstone',q.x+dx,q.y+dy),'stone');assert(Math.hypot(q.x+dx-TOWN_HERITAGE.sunstone.x,q.y+dy-TOWN_HERITAGE.sunstone.y)>11);assert(q.alpha>0&&q.alpha<=1);
}
assert(frames[0].every(q=>q.x>plan.cx));assert(frames[1].every(q=>q.y<plan.cy));assert(frames[2].every(q=>q.x<plan.cx));
assert.notDeepEqual(frames[0],sunCompassFrame(plan,2200,'morning'));assert.deepEqual(sunCompassFrame(plan,100,'morning','clear',true),sunCompassFrame(plan,18000,'morning','clear',true));
const dust=sunCompassFrame(plan,1500,'morning','dust');assert(dust.every((q,i)=>q.alpha<frames[0][i].alpha));
let count=0;const n=paintSunCompass({fillStyle(){},fillRect(){count++}},plan,1500,'day','clear',false);assert.equal(count,n);
console.log('PASS Sunstone sun-compass existing geometry with phase-directed light, traversable stone only, heritage marker protection, weather attenuation and reduced motion.');
