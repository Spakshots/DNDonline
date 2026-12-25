import assert from 'node:assert/strict';
import {TRAILS,zoneInfo,canStand,interactions} from '../shared/map.js';
import {riverIdentityPlan,riverIdentityFrame,paintRiverIdentity} from '../client/src/river-identity.js';
const inside=(rs,x,y)=>rs.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);
const kinds=new Set();let n=0;
for(const z of Object.values(TRAILS)){
 const p=riverIdentityPlan(z);if(!z.water.length){assert.equal(p,null);continue}
 assert(p);n++;kinds.add(p.kind);assert(p.cells.length>10);const rows=riverIdentityFrame(p,1200,'day','clear');
 assert(rows.length>20, z.id);if(p.kind==='lilies'||p.kind==='fen')assert(rows.some(q=>q.color===0x799960),z.id+' visible lily art');if(p.kind==='ice')assert(rows.some(q=>q.color===0xb8e2e4));assert.notDeepEqual(rows,riverIdentityFrame(p,2400,'day','clear'));assert.notDeepEqual(rows,riverIdentityFrame(p,1200,'night','clear'));assert.deepEqual(riverIdentityFrame(p,0,'day','clear',true),riverIdentityFrame(p,32000,'day','clear',true));
 for(const t of [0,1234,8987])for(const q of riverIdentityFrame(p,t,'day','storm')){assert(q.w>0&&q.h>0&&q.alpha>=0&&q.alpha<=1);for(const [x,y] of [[q.x,q.y],[q.x+q.w-.01,q.y+q.h-.01]]){assert(inside(z.water,x/16,y/16),z.id);assert(!inside(z.bridges,x/16,y/16),z.id+' bridge obscured')}}
 let polygons=0;paintRiverIdentity({fillStyle(){},fillPoints(pts){assert(pts.length===4&&pts.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)));polygons++}},p,1000,'day','clear',false,(x,y)=>({x:x/2,y:y/3}));assert(polygons>20);
 for(const q of interactions(z.id))assert(canStand(q.x,q.y,z.id));
}
assert.equal(n,13);assert.equal(kinds.size,13);assert.equal(riverIdentityPlan(zoneInfo('emberhaven')),null);
console.log('PASS 13 distinct river scenes: waterfall spill, rapids, ice, lilies, petals, copper stream, oasis and woodland shoals; all primitives safely confined to real water, bridges never affected, reduced motion and projection tested.');
