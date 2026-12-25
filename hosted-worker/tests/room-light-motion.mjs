import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
import {worldLocations,interiorDesign,interiorContainsTile} from '../shared/map.js';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {roomLampPositions}=await import('../client/src/art.js');
const {roomMotionPlan,paintRoomMotion}=await import('../client/src/interior-light-motion.js');
const inside=(s,x,y)=>s.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);
const frames=(plan,t,phase='day',reduced=false)=>{const a=[];let tint,opacity;paintRoomMotion({fillStyle(c,v){assert(Number.isInteger(c)&&c>=0&&c<=0xffffff);assert(Number.isFinite(v)&&v>=0&&v<=1);tint=c;opacity=v},fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));assert(w<=8&&h<=8&&w>0&&h>0);a.push([tint,opacity,x,y,w,h])}},plan,t,phase,reduced);return a};
const types=new Set(),plans=new Map();let count=0,max=0,naves=0;
for(const {id} of worldLocations()){const d=interiorDesign(id);if(!d)continue;const p=roomMotionPlan(d,roomLampPositions(d));if(d.theme==='spiral'){assert.equal(p,null);continue;}assert(p&&p.sources.length>0,id);plans.set(id,p);count++;for(const s of p.sources){types.add(s.type);for(const c of s.cells){const x=Math.floor((c.x+4)/16),y=Math.floor((c.y+4)/16);assert(interiorContainsTile(d,x,y)&&!inside(d.partitions,x,y)&&!inside(d.fixtures,x,y),id+' patch spills on void/fixture')}}const a=frames(p,100);max=Math.max(max,a.length);assert.notDeepEqual(a,frames(p,1500),id+' has static light');assert.deepEqual(frames(p,100,'night',true),[]);assert(a.length<1500,id+' unbounded graphics');if(d.layout==='nave'||d.theme==='prism-gallery'||d.theme==='harbor-belfry'||d.theme==='lantern-gallery'){if(d.layout==='nave')naves++;else assert.equal(p.windows.length,['harbor-belfry','lantern-gallery'].includes(d.theme)?3:4);assert(p.windows.length>2);for(const w of p.windows)for(const band of w.bands)for(const c of band){const x=Math.floor((c.x+4)/16),y=Math.floor((c.y+4)/16);assert(interiorContainsTile(d,x,y)&&!inside(d.partitions,x,y)&&!inside(d.fixtures,x,y),id+' stained light spills');}assert(frames(p,100,'day').length>frames(p,100,'night').length);assert.notDeepEqual(frames(p,100,'morning'),frames(p,100,'evening'));}else assert.equal(p.windows.length,0);}
assert(count>60&&naves>1&&types.size>=8&&max<1500);assert.notDeepEqual(frames(plans.get('interior:frostfall:7'),100),frames(plans.get('interior:sunstone:4'),100));
console.log('PASS: '+count+' interiors with '+types.size+' moving light and fixture types, '+naves+' chapel stained-glass daylight reflections, bounded '+max+' patches, clipped to floor and reduced-motion safe.');

const roots=plans.get('story:moonfen:7:underroot');assert.equal(roots.pools.length,2);assert.notDeepEqual(frames(roots,100),frames(roots,3000));assert.deepEqual(frames(roots,100,'day',true),[]);
for(const pool of roots.pools)assert(pool.w>12&&pool.h>12);
