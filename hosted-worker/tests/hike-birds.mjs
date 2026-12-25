import assert from 'node:assert/strict';import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
import {TRAILS} from '../shared/map.js';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {hikeProjectionFor}=await import('../client/src/hike-projection.js');
const {hikeBirds}=await import('../client/src/hike-birds.js');
const {hikeSkyEffects}=await import('../client/src/hike-art.js');
const types=new Set(),routes=Object.values(TRAILS).filter(z=>hikeProjectionFor(z));assert.equal(routes.length,17);
for(const z of routes){
 const p=hikeProjectionFor(z),surface=()=>400;let presence=0,absent=0,prev=null,changes=0;
 types.add(p.profile.sand?'dune':p.profile.snow?'snow':'cliff');
 for(let t=0;t<90000;t+=110){
  const a=hikeBirds(z,p,'day',t,false,'clear',surface);
  assert.deepEqual(a,hikeBirds(z,p,'day',t,false,'clear',surface));
  assert(a.length<=24&&a.every(q=>q.color>=0&&q.alpha>0&&q.alpha<=1&&q.x>=0&&q.x+q.w<=p.width&&q.y>=0&&q.y+q.h<100));
  assert(!hikeBirds(z,p,'night',t,false,'clear',surface).length);
  assert(!hikeBirds(z,p,'day',t,true,'clear',surface).length);
  assert(!hikeBirds(z,p,'day',t,false,'blizzard',surface).length);
  if(a.length){presence++;if(prev&&prev.length&&JSON.stringify(a)!==JSON.stringify(prev))changes++}else absent++;
  prev=a;
 }
 assert(presence>50&&absent>50&&changes>40,z.id+' insufficient independent movement/quiet intervals');
 const dayOne=hikeSkyEffects(z,p,'day',3000),dayTwo=hikeSkyEffects(z,p,'day',15000);
 assert(dayOne.length>=24&&dayTwo.length>=24);
}
assert.deepEqual([...types].sort(),['cliff','dune','snow']);
console.log('PASS distant region-specific bird silhouettes on all 17 hikes, flight variation, alternating quiet periods, bounded sky pixels, no night/storm/reduced-motion wildlife.');
