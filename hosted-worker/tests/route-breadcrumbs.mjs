import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {REGIONS,TRAILS,zoneInfo,worldInteractions,canStand}=await import('../shared/map.js');
const {routeField,routePath,routeChevrons,paintRouteChevrons}=await import('../client/src/route-breadcrumbs.js');
const {hikeProjectionFor,hikePoint}=await import('../client/src/hike-projection.js');
const {setupServiceWaypoint}=await import('../client/src/atlas-waypoint.js');
let verified=0,n=0;
for(const z of [...Object.values(REGIONS),...Object.values(TRAILS)]){
 const gates=worldInteractions(z.id).filter(g=>canStand(g.x,g.y,z.id));
 if(gates.length<2)continue;
 const from=gates[0],to=gates.at(-1);if(Math.hypot(to.x-from.x,to.y-from.y)<32)continue;
 const field=routeField(z.id,to),path=routePath(field,from,400);
 assert(path.length>1,z.id+' no local flight-free path');assert.deepEqual(path.at(-1),{x:to.x,y:to.y},z.id);
 for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i];assert(canStand(b.x,b.y,z.id));const length=Math.hypot(b.x-a.x,b.y-a.y);for(let s=0;s<=Math.ceil(length/2);s++){const k=Math.min(1,s*2/Math.max(.01,length));assert(canStand(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k,z.id),'collision path '+z.id)}}
 const h=hikeProjectionFor(z),arrows=routeChevrons(path,(x,y)=>hikePoint(h,x,y));
 assert(arrows.length>0&&arrows.length<=3);for(const a of arrows){assert([a.x,a.y,a.dx,a.dy].every(Number.isFinite));assert(Math.abs(Math.hypot(a.dx,a.dy)-1)<1e-8)}
 paintRouteChevrons({fillStyle(c,a){assert(c>=0&&a>0&&a<=1)},fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));n++}},arrows);
 assert.deepEqual(routePath(field,to),[]);verified++;
}
assert(verified>=50&&n>1000);
assert.equal(routeField('ride:sled:0',{x:320,y:244}),null);assert.equal(routeField('emberhaven',{x:0,y:0}),null);
let current='emberhaven',active=true,profile={id:'one',visited:['emberhaven'],seenLocations:['interior:emberhaven:5']};
const container={hidden:true},tracker=setupServiceWaypoint({container,title:{},details:{},close:{},profile:()=>profile,current:()=>current,names:()=>({}),active:()=>active});
assert.equal(tracker.getGate(),null);assert(tracker.pin('interior:emberhaven:5'));const actual=worldInteractions('emberhaven').find(q=>q.destination==='interior:emberhaven:5');assert.deepEqual(tracker.getGate(),{zone:'emberhaven',x:actual.x,y:actual.y});
active=false;tracker.refresh();assert.equal(tracker.getGate(),null);active=true;tracker.refresh();assert(tracker.getGate());
current='interior:emberhaven:5';assert.equal(tracker.getGate(),null);tracker.refresh();assert.equal(tracker.getGate(),null);
current='emberhaven';assert.equal(tracker.pin('interior:highspire:2'),false);assert.equal(tracker.getGate(),null);
console.log('PASS collision-safe local route arrows in '+verified+' towns/trails including projected hikes; at most three, no hidden routes, no guide when inactive or arrived.');
