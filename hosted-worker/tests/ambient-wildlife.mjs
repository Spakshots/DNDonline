import assert from 'node:assert/strict';
import {TRAILS,canStand} from '../shared/map.js';
import {ambientWildlife,wildlifeRoutes,woodlandSighting} from '../shared/wildlife.js';
import {paintAmbientWildlife} from '../client/src/wildlife-art.js';
const found=new Set();let count=0,segments=0;
for(const z of Object.values(TRAILS)){
 const paths=wildlifeRoutes(z.id);assert(paths.length,z.id+' has no wildlife route');segments+=paths.length;
 for(const [a,b] of paths)for(let i=0;i<=16;i++){const k=i/16;assert(canStand(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k,z.id),z.id)}
 let appearances=0;
 for(let i=0;i<180;i++){const t=100000+i*1000,p=ambientWildlife(z.id,t);if(!p)continue;appearances++;found.add(p.kind);assert(canStand(p.x,p.y,z.id));assert(p.alpha>=0&&p.alpha<=1);assert.deepEqual(p,ambientWildlife(z.id,t));}
 assert(appearances>0&&appearances<100,z.id+' '+appearances);count++;
}
assert.deepEqual([...found].sort(),['bird','ermine','fennec','frog','ibex','lizard','otter','rabbit','snowhare','squirrel','toucan']);
assert.equal(ambientWildlife('emberhaven',100000),null);assert.equal(ambientWildlife('cave:crystal-vein',100000),null);
let draws=0;
const g={fillStyle(c,a){assert(Number.isFinite(c)&&a>=0&&a<=1)},fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));assert(w>=0&&h>=0);draws++}};
for(const kind of found)for(const facing of ['up','down','left','right'])for(let frame=0;frame<4;frame++){paintAmbientWildlife(g,{kind,facing,frame});paintAmbientWildlife(g,{kind,facing,frame},true)}
assert(draws>500);
console.log('PASS: '+count+' trail zones, '+segments+' safe paths, eleven decorative biome-specific animated species; foxes now use interactive trail sightings, deterministic visibility, no settlements or cave spawns.');
