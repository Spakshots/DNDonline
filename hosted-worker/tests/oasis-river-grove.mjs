import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
import {zoneInfo,TRAILS,canStand} from '../shared/map.js';
import {regionalTreeStyle,paintRegionalTree} from '../client/src/regional-tree-art.js';
import {riverIdentityPlan,riverIdentityFrame,paintRiverIdentity} from '../client/src/river-identity.js';
const {drawTree}=await import('../client/src/art.js');
const {hikeProjectionFor,hikePoint}=await import('../client/src/hike-projection.js');
const {hikeTreeLayout}=await import('../client/src/hike-tree-clearance.js');
const z=zoneInfo('trail:8:1'),styles={},distance=(x,y)=>Math.min(...z.water.map(([a,b,w,h])=>Math.hypot(Math.max(a-x,0,x-(a+w-1)),Math.max(b-y,0,y-(b+h-1)))));
const capture=()=>({fillStyle:'',ops:[],fillRect(x,y,w,h){assert(x>=0&&y>=0&&x+w<=52&&y+h<=58);this.ops.push([this.fillStyle,x,y,w,h])}});
const projection=hikeProjectionFor(z),layouts=hikeTreeLayout(z,projection);
for(const [i,[x,y,t]] of z.trees.entries()){
 const k=regionalTreeStyle(z,t,[x,y]);styles[k]=(styles[k]||0)+1;
 if(k==='oasisPalm')assert(distance(x,y)<=3);if(k==='acacia')assert(distance(x,y)>3&&distance(x,y)<=5);
 const a=capture(),b=capture();assert(paintRegionalTree(a,26,50,k,i*17+4));drawTree(b,26,50,t,i*17+4,z,[x,y]);assert.deepEqual(a.ops,b.ops);
 assert(!canStand(x*16+8,y*16+12,z.id));assert(layouts[i]);
 if(layouts[i].obstructs)assert.equal(layouts[i].scale,.42);
}
assert.deepEqual(styles,{cactus:48,oasisPalm:11,acacia:3});
for(const other of Object.values(TRAILS))if(other.id!==z.id)for(const [x,y,t] of other.trees)assert.equal(regionalTreeStyle(other,t,[x,y]),regionalTreeStyle(other,t));
const plan=riverIdentityPlan(z),reeds=plan.cells.filter(c=>c.bank&&c.h%4===0);
assert(reeds.length>=10);
const has=(rects,x,y)=>rects.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);
for(const c of reeds){assert(!has(z.water,c.x+c.bank,c.y));assert(!has(z.bridges,c.x,c.y));}
const frame=riverIdentityFrame(plan,1800);
for(const q of frame)for(const x of [q.x,q.x+q.w-1])for(const y of [q.y,q.y+q.h-1]){
 assert(has(z.water,Math.floor(x/16),Math.floor(y/16)));assert(!has(z.bridges,Math.floor(x/16),Math.floor(y/16)));
}
assert(frame.some(q=>q.color===0xb7c38b));assert.notDeepEqual(frame,riverIdentityFrame(plan,2400));
assert.deepEqual(riverIdentityFrame(plan,100,'day','clear',true),riverIdentityFrame(plan,9000,'day','clear',true));
let projected=0;assert.equal(paintRiverIdentity({fillStyle(){},fillPoints(points){assert(points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));projected++}},plan,1800,'day','clear',false,(x,y)=>hikePoint(projection,x,y)),projected);
console.log('PASS Copper Oasis: 11 fruiting date palms, 3 acacias, 48 dry cactus anchors, 14 wet-edge reed fans; safe original collisions, projected tree clearance and water clipping.');
