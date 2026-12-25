import assert from 'node:assert/strict';
import {bridgeArchitecture,bridgePixels} from '../client/src/bridge-architecture.js';
import {worldLocations,zoneInfo,canStand} from '../shared/map.js';
const signatures=new Set(),kinds=new Set();
for(const entry of worldLocations()){
 const zone=zoneInfo(entry.id),plan=bridgeArchitecture(zone);if(!plan)continue;kinds.add(plan.kind);
 for(const b of zone.bridges){
  const [tx,ty,w,h]=b,rows=bridgePixels(zone,b),covered=new Uint8Array(w*16*h*16);
  assert(rows.length>20);
  for(const q of rows){assert(q.x>=tx*16&&q.y>=ty*16&&q.x+q.w<=(tx+w)*16&&q.y+q.h<=(ty+h)*16&&q.w>0&&q.h>0);assert.match(q.color,/^#[0-9a-f]{6}$/);for(let y=q.y-ty*16;y<q.y-ty*16+q.h;y++)for(let x=q.x-tx*16;x<q.x-tx*16+q.w;x++)covered[y*w*16+x]=1;}
  assert(covered.every(x=>x===1),'continuous deck footprint');signatures.add(JSON.stringify(rows.map(q=>[q.color,q.x-tx*16,q.y-ty*16,q.w,q.h])));
  assert(canStand(tx*16+w*8,ty*16+h*8,zone.id));
 }
}
assert.equal(signatures.size,13);assert(kinds.size>=8);assert.equal(bridgePixels({id:'unrelated'},[0,0,2,2]),null);
console.log('PASS 13 distinct collision-matched bridge decks, regional rope/bamboo/reed/stone/cedar/frost/copper/mosaic/sandstone style, no unpainted openings or overflow.');
