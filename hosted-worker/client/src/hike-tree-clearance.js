import {waysideFacadeBounds} from './hike-wayside-art.js';
// Tree trunks are already outside the authored roads. In a side-on view,
// however, a foreground canopy can cover the path and the hiker behind it.
// Keep the same collision footprint and depth while turning visually
// obstructive trees into low alpine scrub. No saved positions move.
import {hikePoint,hikeDepth} from './hike-projection.js';
import {TILE} from '/shared/map.js';
const cache=new WeakMap;
export function hikeTreeLayout(zone,projection){
 if(!projection||projection.settlement)return null;
 if(cache.has(projection))return cache.get(projection);
 const road=[];
 for(const [tx,ty,w,h] of [...(zone.paths||[]),...(zone.bridges||[])])for(let y=ty;y<ty+h;y++)for(let x=tx;x<tx+w;x++){
   const sx=x*TILE+8,sy=y*TILE+12,p=hikePoint(projection,sx,sy);
   road.push({...p,depth:hikeDepth(projection,sx,sy)});
 }
 for(const gate of zone.ends||[]){const p=hikePoint(projection,gate.x,gate.y);road.push({...p,depth:hikeDepth(projection,gate.x,gate.y)})}
 const facades=(zone.buildings||[]).map(b=>waysideFacadeBounds(projection,b));
 const result=zone.trees.map(([tx,ty])=>{
  const x=tx*TILE+8,y=ty*TILE+12,p=hikePoint(projection,x,y),depth=hikeDepth(projection,x,y);
  // A hiker's body is ~34 px tall above the feet. If a foreground tree
  // intersects that envelope, reduce the crown and place it behind actors.
  const facadeOverlap=facades.some(g=>p.x+22>g.x&&p.x-22<g.x+g.width&&p.y>g.y&&p.y-45<g.y+g.height );
  const obstructs=facadeOverlap||road.some(q=>q.depth<=depth+1&&Math.abs(q.x-p.x)<31&&q.y>p.y-45&&q.y<p.y+35);
  return obstructs?{scale:.42,depth:-20,obstructs:true}:{scale:.85,depth:depth+1,obstructs:false};
 });
 cache.set(projection,result);return result;
}
