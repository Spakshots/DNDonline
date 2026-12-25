import assert from 'node:assert/strict';import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';import {readFileSync} from 'node:fs';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {zoneInfo,worldInteractions,canStand}=await import('../shared/map.js');
const {hikeProjectionFor,hikePoint,hikeDepth}=await import('../client/src/hike-projection.js');
const {hikeTreeLayout}=await import('../client/src/hike-tree-clearance.js');
const {waysideFacadePlan,waysideFacadeBounds,paintWaysideFacade}=await import('../client/src/hike-wayside-art.js');
const {populationFor}=await import('../shared/population.js');
const z=zoneInfo('trail:8:2'),p=hikeProjectionFor(z),b=z.buildings[0],q=waysideFacadePlan(p,b),g=waysideFacadeBounds(p,b),door=worldInteractions(z.id).find(x=>x.building?.id===b.id);
assert(canStand(door.x,door.y,z.id));assert.deepEqual(q.door,hikePoint(p,door.x,door.y));
assert(g.depth>hikeDepth(p,door.x,door.y-9)-1);let ops=0;const limit=(x,y)=>{assert(x>=0&&y>=0&&x<=g.width+1&&y<=g.height+1,JSON.stringify([x,y,g]))};
paintWaysideFacade({fillStyle:'',fillRect(x,y,w,h){limit(x,y);limit(x+w,y+h);ops++},beginPath(){},moveTo:limit,lineTo:limit,closePath(){},fill(){ops++}},p,b,g);
assert(ops>50);
const cache=populationFor(z.id).caches[0];assert(hikeDepth(p,cache.x,cache.y)+2<g.depth,'rear stash must be behind facade');
for(const [i,[tx,ty]] of z.trees.entries()){const v=hikePoint(p,tx*16+8,ty*16+12),t=hikeTreeLayout(z,p)[i];if(v.x+22>g.x&&v.x-22<g.x+g.width&&v.y>g.y&&v.y-45<g.y+g.height)assert(t.depth<g.depth,'roof overlap has lower depth');}
const source=readFileSync(new URL('../client/src/world.js',import.meta.url),'utf8');assert.equal([...source.matchAll(/includeBuildings:false/g)].length,2);assert.match(source,/wayside-facade:/);assert.match(source,/wayside\.g\.y-3/);
console.log('PASS Dustwind level facade bounds, actual door, rear stash and cacti depth, separate terrain layers and rooftop label anchor.');
