import assert from 'node:assert/strict';
import {zoneInfo,canStand} from '../shared/map.js';
import {frostglassHolePlan,frostglassHoleFrame,paintFrostglassHoles} from '../client/src/frostglass-hole-life.js';
const zone=zoneInfo('district:frostglass-lake'),plan=frostglassHolePlan(zone);
assert.equal(plan.length,3);assert.deepEqual(frostglassHolePlan(zoneInfo('frostfall')),[]);
for(const p of plan){
 assert(!canStand(p.x+p.w/2,p.y+p.h/2,zone.id));
 const start=(p.period-p.seed%p.period)%p.period,still=frostglassHoleFrame([p],start+3000,'day','clear',true);
 assert.deepEqual(still,frostglassHoleFrame([p],start+9000,'day','clear',true));
 const idle=frostglassHoleFrame([p],start+500),fish=frostglassHoleFrame([p],start+2800),bubble=frostglassHoleFrame([p],start+8200);
 assert(fish.length>idle.length&&bubble.length>idle.length&&fish.some(q=>q.color===p.color));
 assert.notDeepEqual(fish,frostglassHoleFrame([p],start+3200));
 assert(frostglassHoleFrame([p],start+2800,'day','blizzard').every((q,i)=>q.alpha<fish[i].alpha));
 for(let t=0;t<20000;t+=99)for(const q of frostglassHoleFrame([p],t)){
  assert(q.x>=p.x+3&&q.y>=p.y+3&&q.x+q.w<=p.x+p.w-3&&q.y+q.h<=p.y+p.h-3);
  assert(q.alpha>0&&q.alpha<=1);
 }
}
let count=0;paintFrostglassHoles({fillStyle(){},fillRect(){count++}},plan,4000,'day','clear');assert.equal(count,frostglassHoleFrame(plan,4000).length);
console.log('PASS three dark-water ice holes show distinct quiet fish glimpses and bubbles, clipped to water, reduced motion and weather visibility.');
