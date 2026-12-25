import assert from 'node:assert/strict';
import {worldLocations,zoneInfo,interiorDesign,interiorFixtures,canStand,teleportSpots,interactions,nearInteriorService,recoverInteriorPosition} from '../shared/map.js';
import {populationFor,talkToNpc,ordinaryCacheReward} from '../shared/population.js';
import {newCharacter} from '../shared/rules.js';
import {scaledCacheReward,ordinaryCacheSubset} from '../shared/loot-progression.js';
import {PRESERVED_INTERIORS} from '../shared/interior-preserved.js';
const interiors=worldLocations().filter(z=>Object.hasOwn(PRESERVED_INTERIORS,z.id)),plans=new Set(),themes=new Set(),layouts=new Set();let walls=0,left=0,right=0;
for(const {id} of interiors){const z=zoneInfo(id),d=interiorDesign(z),old=interiorFixtures(z.building.kind);plans.add(JSON.stringify(d.fixtures.map(f=>f.slice(0,4)).concat(d.partitions)));themes.add(d.theme);layouts.add(d.layout);walls+=d.partitions.length;
 if(d.layout!=='nave')for(const [x,y,w,h] of d.fixtures)for(let tx=x;tx<x+w;tx++)for(let ty=y;ty<y+h;ty++)assert(old.some(([a,b,c,e])=>tx>=a&&tx<a+c&&ty>=b&&ty<b+e),id+' new furniture obstacle');
 assert(canStand(320,380,id));assert(canStand(320,394,id));assert.equal(teleportSpots(id,30).length,30);assert.equal(interactions(id)[0].destination,z.parent);
 const oldPop=PRESERVED_INTERIORS[id],pop=populationFor(id);assert.deepEqual(pop.caches,ordinaryCacheSubset(id,oldPop.caches.map(c=>({...c,reward:scaledCacheReward(c.reward,id,c.id)}))));assert.deepEqual(pop.npcs.map(n=>[n.id,n.name,n.race]),oldPop.npcs.map(n=>[n.id,n.name,n.race]));
 assert(canStand(d.service.x,d.service.y,id));assert(nearInteriorService(id,d.service.x,d.service.y));left+=d.service.x<245?1:0;right+=d.service.x>395?1:0;
 const pts=new Set();for(let x=5;x<=34;x++)for(let y=5;y<=25;y++)if(canStand(x*16+8,y*16+12,id))pts.add(x+','+y);
 const queue=['20,23'],seen=new Set(queue);while(queue.length){const [x,y]=queue.shift().split(',').map(Number);for(const [a,b] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){const k=a+','+b;if(pts.has(k)&&!seen.has(k)){seen.add(k);queue.push(k)}}}
 assert.equal(seen.size,pts.size,id+' disconnected walkable tiles');
 for(const n of pop.npcs){const p=n.segments[0].a;assert(canStand(p.x,p.y,id));assert(nearInteriorService(id,p.x,p.y));assert(seen.has(Math.floor(p.x/16)+','+Math.floor(p.y/16)));const edge=[...pts].map(k=>k.split(',').map(Number)).map(([x,y])=>({x:x*16+8,y:y*16+12})).find(q=>{const dist=Math.hypot(q.x-p.x,q.y-p.y);return dist>45&&dist<=56});if(edge){assert(nearInteriorService(id,edge.x,edge.y));assert(talkToNpc({...newCharacter('Fighter'),zone:id,...edge},n.id).resident,id+' service proximity mismatch')}}
 for(const c of pop.caches){assert(canStand(c.x,c.y,id));assert(seen.has(Math.floor(c.x/16)+','+Math.floor(c.y/16)))}
 for(const [x,y] of d.partitions){const q=recoverInteriorPosition(id,x*16+8,y*16+12);assert(q&&canStand(q.x,q.y,id));assert(Math.hypot(q.x-(x*16+8),q.y-(y*16+12))<=48)}
 assert.equal(recoverInteriorPosition(id,320,380),null);
}
for(const zone of ['interior:emberhaven:0','interior:frostfall:2']){const d=interiorDesign(zone);assert.equal(d.layout,'nave');assert.equal(d.fixtures.filter(f=>f[4]==='pew').length,zone.includes('frostfall')?8:10);for(let y=155;y<394;y+=8)assert(canStand(320,y,zone))}
assert.equal(plans.size,40);assert.equal(themes.size,40);assert(layouts.size>=8);assert(left>=10&&right>=10);assert(walls>200);
console.log('PASS: 40 connected unique interiors, '+layouts.size+' room layouts, '+left+' left and '+right+' right service positions, original cache coordinates and rewards, saved position recovery.');
