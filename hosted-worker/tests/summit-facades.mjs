import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {zoneInfo,interactions,canStand}=await import('../shared/map.js'),{hikeProjectionFor,hikePoint}=await import('../client/src/hike-projection.js');
const {summitFacadePlan,summitFacadeBounds,summitChimneyAnchor,paintSummitFacade}=await import('../client/src/summit-art.js');
const styles=new Set(),art=new Set();
for(const zone of ['skywatch','lanternterrace']){
 const z=zoneInfo(zone),p=hikeProjectionFor(z);
 for(const b of z.buildings){
  const plan=summitFacadePlan(p,b),bounds=summitFacadeBounds(p,b),intent=interactions(zone).find(q=>q.building===b);
  assert(canStand(intent.x,intent.y,zone));
  const realDoor=hikePoint(p,intent.x,intent.y);
  assert(Math.abs(realDoor.x-plan.door.x)<2&&Math.abs(realDoor.y-plan.door.y)<4,'door anchored at true threshold');
  assert(bounds.depth<(intent.y||Infinity));
  assert(plan.d.x-plan.f.x>=15,'visible dimensional side at actual front corner');
  const side=plan.side,area=Math.abs(side.reduce((sum,q,i)=>{const o=side[(i+1)%4];return sum+q.x*o.y-o.x*q.y},0))/2;assert(area>500);
  const render=()=>{
   const ops=[],coords=[],ctx={fillStyle:null,fillRect(x,y,w,h){ops.push([this.fillStyle,x,y,w,h]);coords.push([x,y],[x+w,y+h])},beginPath(){},moveTo(x,y){ops.push(['m',x,y]);coords.push([x,y])},lineTo(x,y){ops.push(['l',x,y]);coords.push([x,y])},closePath(){},fill(){ops.push(['f',this.fillStyle])}};
   paintSummitFacade(ctx,p,b,bounds);
   assert(coords.every(([x,y])=>Number.isFinite(x)&&Number.isFinite(y)&&x>=-1&&y>=-1&&x<=bounds.width+1&&y<=bounds.height+1),'no geometry exceeds padded facade atlas');
   assert(ops.length>100);
   return ops;
  };
  const result=render();assert.deepEqual(result,render(),'deterministic pixel façade');art.add(JSON.stringify(result));styles.add(plan.style);
  const at=summitChimneyAnchor(p,b);assert.deepEqual(at,plan.chimney);
 }
}
assert.equal(styles.size,6);assert.equal(art.size,6);
console.log('PASS six distinct dimensional summit façades, real door and depth anchors, visible side planes, deterministic/restrained sprite bounds and shared chimney positions.');
