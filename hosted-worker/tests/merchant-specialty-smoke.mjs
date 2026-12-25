import assert from 'node:assert/strict';
import {servicesFor,merchantProfile,service,newCharacter} from '../shared/rules.js';
import {gearInfo,equipGear} from '../shared/equipment.js';
import {attackProfile} from '../shared/tabletop-tokens.js';
import {populationFor} from '../shared/population.js';
import {worldLocations,interiorServicePoint} from '../shared/map.js';
const smith='interior:emberhaven:3',frost='interior:frostfall:1',apoth='interior:emberhaven:6',fish='interior:emberhaven:5';
assert.equal(merchantProfile(smith).role,'Blacksmith');assert.equal(populationFor(smith).npcs[0].role,'Blacksmith');
assert(servicesFor('shop',smith).some(o=>o.gear==='Warhammer:rare'));
assert(!servicesFor('shop',smith).some(o=>o.gear==='Longsword:epic'));
assert(servicesFor('shop',frost).some(o=>o.gear==='Greatsword:epic'));
assert(!servicesFor('shop',apoth).some(o=>o.gear));assert(servicesFor('shop',fish).some(o=>o.id==='buy-ration'));
const p={...newCharacter('Fighter'),gold:200};assert(service(p,'shop','gear:Warhammer:rare',apoth).error);assert.equal(p.gold,200);
const row=servicesFor('shop',smith).find(o=>o.gear==='Warhammer:rare');assert(service(p,'shop',row.id,smith).gear);assert.equal(p.gold,200-row.price);assert.equal(p.inventory['Warhammer:rare'],1);assert(equipGear(p,'Warhammer:rare').message);const profile=attackProfile({},p);assert.equal(profile.name,'Warhammer +1');assert.equal(profile.die,8);assert.equal(gearInfo('Warhammer:rare').bonus,1);
for(const z of worldLocations()){const sp=interiorServicePoint(z.id);if(sp)assert(Number.isFinite(sp.x));if(merchantProfile(z.id))assert(servicesFor('shop',z.id).length>0)}
console.log('PASS: unique specialty inventories, rare/epic forge weapons, no forged service purchase, actual equipment attacks, merchant position and role.');
