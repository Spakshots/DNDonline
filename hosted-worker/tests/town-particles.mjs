import assert from 'node:assert/strict';
import {REGIONS} from '../shared/map.js';
import {townParticlePlan,townParticleFrame,paintTownParticles} from '../client/src/town-particles.js';
const all=new Set();let count=0;
for(const id of Object.keys(REGIONS)){
 const plan=townParticlePlan(id);assert(plan,id);assert(plan.n<=32);
 const day=townParticleFrame(plan,2300),night=townParticleFrame(plan,2300,'night'),later=townParticleFrame(plan,5900);
 assert(day.length&&day.length<=64);assert.notDeepEqual(day,later);
 assert.deepEqual(day,townParticleFrame(townParticlePlan(id),2300));
 assert(night.reduce((n,q)=>n+q.alpha,0)>day.reduce((n,q)=>n+q.alpha,0));
 assert(townParticleFrame(plan,2300,'day','rain').reduce((n,q)=>n+q.alpha,0)<day.reduce((n,q)=>n+q.alpha,0));
 assert.deepEqual(townParticleFrame(plan,2300,'day','blizzard'),[]);assert.deepEqual(townParticleFrame(plan,2300,'night','clear',true),[]);
 all.add(JSON.stringify(day));for(const time of [0,2300,9999999999])for(const q of townParticleFrame(plan,time)){
  assert(q.x>=0&&q.x<640&&q.y>=0&&q.y<480&&q.w>0&&q.w<=7&&q.h>0&&q.h<=4&&q.alpha>=0&&q.alpha<=.7);count++
 }
 let n=0;assert.equal(paintTownParticles({fillStyle(){},fillRect(x,y){assert(x>1&&y>1);n++}},plan,2300,'day','clear',false,(x,y)=>({x:x+10,y:y+12})),n);assert.equal(n,day.length)
}
assert.equal(all.size,11);assert.equal(townParticlePlan('trail:0'),null);assert.equal(townParticlePlan('interior:juniper:0'),null);assert.deepEqual(townParticleFrame(null,1000),[]);
console.log('PASS: eleven distinct, bounded outdoor ambience profiles, '+count+' finite particles, weather suppression, night shift, reduced motion, deterministic projection.');
