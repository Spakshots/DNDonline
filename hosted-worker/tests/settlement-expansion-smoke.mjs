import assert from 'node:assert/strict';
import {REGIONS,ROUTES,worldLocations,interactions,canStand,zoneInfo,teleportSpots,interiorServicePoint} from '../shared/map.js';
import {populationFor,npcPosition,talkToNpc} from '../shared/population.js';
import {merchantProfile,servicesFor,newCharacter,service} from '../shared/rules.js';
const locations=worldLocations();assert(locations.length>=101);assert.equal(new Set(locations.map(z=>z.id)).size,locations.length);
assert.deepEqual(ROUTES.slice(0,6).map(r=>r[6].length),[4,4,4,4,4,4]);assert.deepEqual(ROUTES.slice(6,10).map(r=>r[6].length),[1,3,6,2]);
for(const [id,buildings,people] of [['highspire',12,13],['juniper',3,3],['lanternrest',2,2]]){
 assert.equal(REGIONS[id].buildings.length,buildings);assert.equal(populationFor(id).npcs.length,people);assert.equal(teleportSpots(id,30).length,30)
}
let gates=0;const reachable=(id,start,end)=>{const nearest=p=>[Math.floor(p[0]/16),Math.floor((p[1]-.1)/16)],a=nearest(start),b=nearest(end),p=([x,y])=>[x*16+8,y*16+12],q=[a],seen=new Set([a.join(',')]);for(let i=0;i<q.length;i++){const [x,y]=q[i];if(x===b[0]&&y===b[1])return true;for(const n of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){const k=n.join(',');if(!seen.has(k)&&canStand(...p(n),id)){seen.add(k);q.push(n)}}}return false};
for(const {id} of locations){const g=interactions(id);assert.equal(new Set(g.map(x=>x.id)).size,g.length);for(const x of g){assert(canStand(x.x,x.y,id),id+' '+x.id);assert(canStand(...x.arrival,x.destination),id+' arrival '+x.destination);assert(interactions(x.destination).some(y=>y.destination===id),id+' no return');assert(reachable(id,[g[0].x,g[0].y],[x.x,x.y]),id+' inaccessible '+x.id);gates++}}
for(const {id} of locations.filter(z=>/interior:(highspire|juniper|lanternrest):/.test(z.id))){const p=populationFor(id),spot=interiorServicePoint(id);assert(canStand(spot.x,spot.y,id));assert.equal(p.npcs.length,1);assert(talkToNpc({...newCharacter('Fighter'),zone:id,...spot},p.npcs[0].id).resident);for(const c of p.caches)assert(canStand(c.x,c.y,id));const z=zoneInfo(id);assert(servicesFor(z.building.kind,id).length>0)}
for(const id of ['interior:highspire:8','interior:lanternrest:1']){assert.equal(merchantProfile(id).role,'Butcher');const p={...newCharacter('Fighter'),zone:id,gold:100};const r=service(p,'shop','buy-ration',id);assert(!r.error,r.error)}
console.log('PASS: '+locations.length+' zones, 17 settlement buildings, 13/3/2 outdoor citizens, 1/3/6/2-section new roads, '+gates+' reachable reciprocal transitions, functional butcher/service shops.');
