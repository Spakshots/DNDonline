import assert from 'node:assert/strict';import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
import {REGIONS} from '../shared/map.js';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {summitWindowAnchors,summitFacadeBounds}=await import('../client/src/summit-art.js');
const {hikeProjectionFor}=await import('../client/src/hike-projection.js');
const {townExteriorPlan,townExteriorFrame}=await import('../client/src/town-exterior-motion.js');
function inside(poly,p){
 let sign=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],cross=(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);if(Math.abs(cross)<1e-5)continue;if(sign&&Math.sign(cross)!==sign)return false;sign=Math.sign(cross)}return true
}
let worlds=0,windows=0,facades=0;
for(const z of Object.values(REGIONS)){
 const p=hikeProjectionFor(z);if(!p?.settlement)continue;worlds++;
 const plan=townExteriorPlan(z,p);
 for(const b of z.buildings){
  const anchors=summitWindowAnchors(p,b),bounds=summitFacadeBounds(p,b);assert(anchors.length>=2,b.name+' lacks painted windows');facades++;windows+=anchors.length;
  for(const q of anchors){
   for(const dx of [-q.w/2,q.w/2])for(const dy of [-q.h/2,q.h/2])assert(inside(q.quad,{x:q.x+dx,y:q.y+dy}),b.name+' glow spills outside angled glass');
   assert(q.x-q.w/2>=bounds.x&&q.x+q.w/2<=bounds.x+bounds.width&&q.y-q.h/2>=bounds.y&&q.y+q.h/2<=bounds.y+bounds.height);
   assert(plan.some(a=>a.id===b.id&&a.kind==='window-glow'&&a.x===q.x&&a.y===q.y&&a.w===q.w&&a.h===q.h));
  }
 }
 const lights=plan.filter(x=>x.kind==='window-glow');assert.equal(townExteriorFrame(lights,3000,'day').length,0);
 assert.equal(townExteriorFrame(lights,3000,'night').length,2*lights.length);
}
assert.equal(worlds,2);assert.equal(facades,6);assert(windows>=12);
console.log('PASS '+windows+' projected light panes across '+facades+' summit facades, every glow within its real angled window and texture bounds.');
