import assert from 'node:assert/strict';
import {TRAILS} from '../shared/map.js';
import {trailParticlePlan,townParticleFrame,paintTownParticles,townParticlePlan} from '../client/src/town-particles.js';
const kinds=new Set(),fingerprints=new Set();
let count=0;
for(const z of Object.values(TRAILS)){
 const plan=trailParticlePlan(z);
 assert(plan&&plan.points.length===plan.n&&plan.n<=20&&plan.n>=12);kinds.add(plan.kind);fingerprints.add(JSON.stringify(plan.points));
 const a=townParticleFrame(plan,10000,'day','clear'),b=townParticleFrame(plan,14000,'day','clear'),night=townParticleFrame(plan,10000,'night','clear');
 assert(a.length>0&&night.length>0);assert.notDeepEqual(a,b);
 for(const q of [...a,...b,...night])assert(q.x>=4&&q.x<626&&q.y>=20&&q.y<450&&q.alpha>=0&&q.alpha<=.7&&q.w>0&&q.h>0);
 for(const weather of ['storm','blizzard','dust'])assert.deepEqual(townParticleFrame(plan,10000,'day',weather),[]);
 assert.deepEqual(townParticleFrame(plan,10000,'night','clear',true),[]);
 let projected=0;paintTownParticles({fillStyle(){},fillRect(x,y,w,h){assert(Number.isFinite(x)&&Number.isFinite(y));projected++}},plan,10000,'day','clear',false,(x,y)=>({x:x*1.6,y:y*.5+100}));assert.equal(projected,a.length);
 if(z.biome==='swamp'){const avg=xs=>xs.reduce((n,q)=>n+q.alpha,0);assert(avg(night)>avg(a)*2)}
 count++;
}
assert.equal(kinds.size,6);assert.equal(fingerprints.size,count);assert.equal(trailParticlePlan({id:'emberhaven'}),null);assert(townParticlePlan('emberhaven'));
console.log('PASS '+count+' independent trail motion profiles, '+kinds.size+' biome behaviors, projected/reduced-motion/severe-weather controls.');
