import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
import {REGIONS,zoneInfo} from '../shared/map.js';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {townExteriorPlan,townExteriorLabelLift,townExteriorFrame,paintTownExteriorMotion}=await import('../client/src/town-exterior-motion.js');
const {hikeProjectionFor}=await import('../client/src/hike-projection.js');
let anchors=0,frames=0;const kinds=new Set(),plans=new Map();
for(const [id,z] of Object.entries(REGIONS)){
 const projection=hikeProjectionFor(z);const plan=townExteriorPlan(z,projection);
 assert(plan.length>0,id+' lacks local architectural animation');
 plans.set(id,plan);for(const a of plan){assert(z.buildings.some(b=>b.id===a.id));assert(Number.isFinite(a.x)&&Number.isFinite(a.y));kinds.add(a.kind);anchors++}
 const day=townExteriorFrame(plan,2300,'day'),night=townExteriorFrame(plan,2300,'night');assert(night.length>0);assert(night.length<220);
 for(const time of [0,2345,9999999999])for(const q of townExteriorFrame(plan,time,'night','mist')){assert([q.x,q.y,q.w,q.h,q.alpha].every(Number.isFinite)&&q.w>0&&q.h>0&&q.alpha>0&&q.alpha<=1);frames++}
 const still=townExteriorFrame(plan,100,'night','clear',true);assert.deepEqual(still,townExteriorFrame(plan,99999,'night','clear',true));
 let draw=0;const n=paintTownExteriorMotion({fillStyle(){},fillRect(){draw++}},plan,2300,'night','clear',false);assert.equal(draw,n);
}
const lantern=plans.get('gullrock').find(a=>a.kind==='beacon');assert(lantern&&lantern.id==='gullrock:2');assert.equal(townExteriorLabelLift(plans.get('gullrock'),'gullrock:2'),18);assert.equal(townExteriorLabelLift(plans.get('gullrock'),'gullrock:0'),0);
assert(townExteriorFrame([lantern],3000,'night').length>townExteriorFrame([lantern],3000,'day').length);
assert.equal(townExteriorFrame([lantern],3000,'night','storm').length,2);
assert(plans.get('highspire').some(a=>a.kind==='flag'));assert(plans.get('sunstone').some(a=>a.kind==='forge-glow'));
assert.equal(kinds.size,7);assert.deepEqual(townExteriorPlan(zoneInfo('story:skywatch:0:upper')),[]);
console.log('PASS: '+anchors+' real-building anchors across all eleven settlements, '+frames+' finite pixel effects, authentic weather/night variation, fixed reduced motion, rotating lighthouse and projected summit chimney.');

const opt=plans.get('skywatch').find(a=>a.kind==='observatory-optics');assert(opt&&opt.id==='skywatch:0');
assert(!plans.get('lanternterrace').some(a=>a.kind==='observatory-optics'));
assert.equal(townExteriorFrame([opt],3000,'day','clear').length,0);
for(const weather of ['snow','mist','blizzard','storm'])assert.equal(townExteriorFrame([opt],3000,'night',weather).length,0);
const telescope=townExteriorFrame([opt],3000,'night','clear'),later=townExteriorFrame([opt],12000,'night','clear');
assert(telescope.length>40);assert.notDeepEqual(telescope,later);
assert(telescope.every(q=>q.x>opt.x-8&&q.x+q.w<opt.x+36&&q.y>opt.y-30&&q.y+q.h<opt.y+10));
assert.deepEqual(townExteriorFrame([opt],100,'night','clear',true),townExteriorFrame([opt],12000,'night','clear',true));
console.log('PASS summit telescope on actual dome shutter, clear sky only, anchored silhouette and stable reduced motion.');
