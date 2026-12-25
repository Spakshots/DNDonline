import assert from 'node:assert/strict';
import {ordinaryCacheSubset} from '../shared/loot-progression.js';
import {populationFor} from '../shared/population.js';
import {worldLocations,zoneInfo} from '../shared/map.js';
import {compileCampaignWorld,segmentHitsRect} from '../shared/campaign-world.js';
import {saveWorldDraft} from '../shared/world-draft.js';
import {customWorldLayout} from '../shared/campaign-world-session.js';
let two=0,one=0;
for(let i=0;i<1000;i++){const id='zone-'+i,cache=[{id:id+':0',x:12,y:34},{id:id+':1',x:56,y:78}];const chosen=ordinaryCacheSubset(id,cache);assert.equal(chosen.length,1);assert(cache.includes(chosen[0]));assert.deepEqual(chosen,ordinaryCacheSubset(id,cache));two+=chosen.length;one+=ordinaryCacheSubset(id,cache.slice(0,1)).length}
assert(two===1000);assert(one>450&&one<550);
const oldSites=worldLocations().filter(z=>!zoneInfo(z.id).storyExpansion&&z.id!=='cave:tidal-grotto'&&!zoneInfo(z.id).elevated&&!zoneInfo(z.id).ruinStyle&&!z.id.includes('district:crown-arcade')&&!z.id.includes('district:frostglass-lake')&&!z.id.includes('district:cinderfall-forge')&&!z.id.includes('district:moonroot-grove')&&!z.id.includes('district:rootheart-sanctum')),newSites=worldLocations().filter(z=>zoneInfo(z.id).storyExpansion);
const previous=oldSites.reduce((n,z)=>n+populationFor(z.id).caches.length,0),added=newSites.reduce((n,z)=>n+populationFor(z.id).caches.length,0),tidal=populationFor('cave:tidal-grotto').caches.length,solar=populationFor('ruin:sun-chamber').caches.length,total=previous+added+tidal+solar;assert(worldLocations().filter(z=>(z.id.includes('district:crown-arcade')||z.id.includes('district:frostglass-lake')||z.id.includes('district:cinderfall-forge')||z.id.includes('district:moonroot-grove')||z.id.includes('district:rootheart-sanctum'))).every(z=>populationFor(z.id).caches.length===0),'new specialty districts do not add caches');assert.equal(solar,1,'the hidden sun chamber adds one remote chest');assert.equal(populationFor('ruin:sun-labyrinth').caches.length,0);assert.equal(populationFor('canopy:verdant-bridges').caches.length,0,'canopy crossing must not inflate existing chest density');assert.equal(tidal,1,'the new remote grotto has one stable cache, no change to previous site frequency');assert(previous>=82&&previous<=94);assert.equal(added,3,'only the three secluded new story vaults should add caches');
const w=compileCampaignWorld(saveWorldDraft(null,'Zone: Hamlet | mediterranean\n'+Array.from({length:12},(_,i)=>'Building: House '+i+' | home').join('\n'),1).draft,1000).world;
const l=customWorldLayout(w),zone=l.zones[0];assert.equal(zone.caches.length,1);const indoors=zone.buildings.flatMap(b=>b.interior.caches);assert(indoors.length>0&&indoors.length<zone.buildings.length);assert(indoors.every(c=>!c.reward));assert.deepEqual(l,customWorldLayout(w));
// Tangential and near-corner collision: no tunneling between discrete samples.
assert(segmentHitsRect({x:.1,y:.199},{x:.3,y:.201},{x:.2,y:.2,x2:.3,y2:.3},0));
assert(!segmentHitsRect({x:.1,y:.198},{x:.3,y:.198},{x:.2,y:.2,x2:.3,y2:.3},0));
console.log('PASS: deterministic approximately half cache frequency, '+total+' built-in sites; imported outdoor and interior thinning, stable IDs and continuous corner collision.');
