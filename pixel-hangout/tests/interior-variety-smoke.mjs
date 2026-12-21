import assert from 'node:assert/strict';
import {worldLocations,zoneInfo,interiorDesign,interiorFixtures,canStand,teleportSpots,interactions} from '../shared/map.js';
import {populationFor} from '../shared/population.js';
import {PRESERVED_INTERIORS} from '../shared/interior-preserved.js';
const interiors=worldLocations().filter(z=>z.id.startsWith('interior:')),plans=new Set(),themes=new Set();
for(const {id} of interiors){const z=zoneInfo(id),d=interiorDesign(z),old=interiorFixtures(z.building.kind);plans.add(JSON.stringify(d.fixtures.map(f=>f.slice(0,4))));themes.add(d.theme);
 for(const [x,y,w,h] of d.fixtures)for(let tx=x;tx<x+w;tx++)for(let ty=y;ty<y+h;ty++)assert(old.some(([a,b,c,e])=>tx>=a&&tx<a+c&&ty>=b&&ty<b+e),id+' new obstacle');
 assert(canStand(320,380,id));assert(canStand(320,185,id));assert.equal(teleportSpots(id,30).length,30);assert.equal(interactions(id)[0].destination,z.parent);
 assert.deepEqual(populationFor(id),PRESERVED_INTERIORS[id]);for(const n of populationFor(id).npcs)assert(canStand(n.segments[0].a.x,n.segments[0].a.y,id));for(const c of populationFor(id).caches)assert(canStand(c.x,c.y,id));}
assert.equal(plans.size,40);assert.equal(themes.size,40);console.log('PASS: 40 unique room plans/themes, collision footprint only shrinks, original NPCs/cache IDs/positions/rewards unchanged, exits, service access, teleport safety.');
