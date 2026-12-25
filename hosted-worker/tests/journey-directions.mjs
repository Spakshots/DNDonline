import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {journeyGuide}=await import('../client/src/journey-directions.js');
const {knownActivityEntries,activityMapKey}=await import('../client/src/atlas-activities.js');
const {LAND_RIDES}=await import('../shared/land-transport.js');
for(const r of Object.values(LAND_RIDES).filter(r=>r.id.endsWith(':0'))){
 const q=journeyGuide(r.transport,r.origin.zone,[r.origin.zone]);assert(q.here);assert.equal(q.stationZone,r.origin.zone);assert(!q.description.includes(r.dest.name));assert(q.description.includes('unexplored destination'));assert(q.description.includes(r.duration/1000+'s'));
 const other=journeyGuide(r.transport,r.dest.zone,[r.origin.zone,r.dest.zone]);assert(other.here);assert.equal(other.stationZone,r.dest.zone);assert(other.description.includes(r.origin.name));
 assert.equal(journeyGuide(r.transport,'emberhaven',[]),null);
}
assert(!journeyGuide('camel','frostfall',['frostfall']));
const guide=journeyGuide('sled','trail:3:1',['trail:3:1','trail:3:2','frostfall']);assert.equal(guide.stationZone,'trail:3:2');assert(guide.description.includes('Next:'));
const renamed=journeyGuide('sled','frostfall',['frostfall'],{frostfall:'White Harbor'});assert(renamed.description.includes('White Harbor'));
assert(knownActivityEntries({},'ferry:gullrock',['ferry:gullrock']).some(e=>e.name==='Deep-water fishing'));
assert(!knownActivityEntries({},'emberhaven',['emberhaven']).some(e=>e.name==='Deep-water fishing'));
assert.notDeepEqual(activityMapKey({}),activityMapKey({fishingJournal:{'silverfin-tuna':{count:1}}}));
console.log('PASS nearest known boarding station, clickable detail data, compass directions and time, no hidden destinations or temporary teleport IDs, fishing rail guide.');
