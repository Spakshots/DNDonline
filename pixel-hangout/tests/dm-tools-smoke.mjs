import assert from 'node:assert/strict';
import {worldLocations,teleportSpots,canStand} from '../shared/map.js';
import {newCharacter,levelUp,levelDown,selectSubclass} from '../shared/rules.js';
const locations=worldLocations();assert.equal(locations.length,69);assert.equal(new Set(locations.map(z=>z.id)).size,69);
for(const location of locations){const spots=teleportSpots(location.id,30);assert(spots?.length===30,location.id);assert(spots.every(p=>canStand(p.x,p.y,location.id)));assert.equal(new Set(spots.map(p=>p.x+','+p.y)).size,30)}
assert.equal(teleportSpots('constructor',1),null);
const p=newCharacter('Fighter',null,{startLevel:3});assert(!selectSubclass(p,'Fighter').error);const oldHp=p.maxHp;assert(!levelDown(p,'Fighter').error);assert(p.maxHp<oldHp);assert.equal(p.subclasses.Fighter,undefined);assert.equal(p.level,2);assert(!levelDown(p,'Fighter').error);assert(levelDown(p,'Fighter').error);assert.equal(p.level,1);
assert(!levelUp(p,'Fighter',true).error);assert.equal(p.level,2);
console.log('PASS: 69 locations × 30 safe distinct teleport spots, level down HP/proficiency/subclass bounds');
