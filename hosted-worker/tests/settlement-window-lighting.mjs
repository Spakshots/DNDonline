import assert from 'node:assert/strict';
import {REGIONS,TILE} from '../shared/map.js';
import {settlementWindowAnchors} from '../client/src/settlement-architecture.js';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {townExteriorPlan,townExteriorFrame}=await import('../client/src/town-exterior-motion.js');
const {hikeProjectionFor}=await import('../client/src/hike-projection.js');
let buildings=0,windows=0,regions=0;const colors=new Set();
for(const z of Object.values(REGIONS)){
 const projection=hikeProjectionFor(z);if(projection?.settlement)continue;
 const plan=townExteriorPlan(z,projection),lights=plan.filter(q=>q.kind==='window-glow');
 if(lights.length)regions++;
 windows+=lights.length;
 const grouped=new Map();
 for(const q of lights){
  colors.add(q.color);const b=z.buildings.find(b=>b.id===q.id),index=z.buildings.indexOf(b),anchors=settlementWindowAnchors(b,z.biome,z.id,index);
  assert(anchors.some(a=>Math.abs(q.x-(b.x+b.w*a.x/96)*TILE)<.01&&Math.abs(q.y-(b.y+b.h*a.y/96)*TILE)<.01));
  assert(q.x-q.w/2>=b.x*TILE&&q.x+q.w/2<=(b.x+b.w)*TILE);
  assert(q.y-q.h/2>=b.y*TILE&&q.y+q.h/2<=(b.y+b.h)*TILE);
  grouped.set(q.id,(grouped.get(q.id)||0)+1);
 }
 assert([...grouped.values()].every(n=>n<=2));
 buildings+=grouped.size;
 assert(townExteriorFrame(lights,1000,'day').length===0);
 assert(townExteriorFrame(lights,1000,'night').length===2*lights.length);
 if(lights.length){
  assert.notDeepEqual(townExteriorFrame(lights,1000,'night'),townExteriorFrame(lights,2700,'night'));
  assert.deepEqual(townExteriorFrame(lights,1000,'night','clear',true),townExteriorFrame(lights,2700,'night','clear',true));
 }
}
assert(buildings>=47&&windows>=90&&regions>=9&&colors.size>=10);
console.log('PASS '+windows+' lighted windows across '+buildings+' real facades in '+regions+' settlements; exact painted glass locations, varied night palette, reduced-motion and bounded two-window budget.');
