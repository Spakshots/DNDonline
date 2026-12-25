import assert from 'node:assert/strict';
import {fishingSpot,fishStart,catchFish,fishCancel,activeFishing,FISH_ITEMS,fishingJournal} from '../shared/fishing.js';
import {canStand,zoneInfo,worldLocations} from '../shared/map.js';
import {newCharacter,service,useItem,itemRestriction} from '../shared/rules.js';
const p={...newCharacter(),zone:'emberhaven',x:160,y:360};p.gold=100;
assert(fishingSpot(p.zone,p.x,p.y));assert(!fishingSpot('emberhaven',320,248));assert(!fishingSpot('interior:emberhaven:5',320,360));assert(fishStart(p,1000,n=>1,'cast').error);
assert(service(p,'shop','supply:fishing-rod','interior:emberhaven:5').message);assert(p.inventory['fishing-rod']);assert(useItem(p,'fishing-rod').error);
const cast=fishStart(p,1000,n=>1,'cast').cast;assert(cast);assert.equal(cast.zone,'emberhaven');assert(cast.biteAt>1000);assert(fishStart(p,1000,n=>1,'other').replay);
assert(catchFish(p,'cast',cast.biteAt-1,n=>1).error);assert(catchFish(p,'other',cast.biteAt,n=>1).error);
const got=catchFish(p,'cast',cast.biteAt,n=>1);assert.equal(got.caught,'golden-fish');assert.equal(p.inventory['golden-fish'],1);assert.equal(got.length,15);assert(got.newRecord);assert.equal(fishingJournal(p).find(f=>f.key==='golden-fish').count,1);assert(catchFish(p,'cast',cast.biteAt,n=>1).error);assert.equal(fishingJournal(p).find(f=>f.key==='golden-fish').count,1);assert(fishStart(p,cast.biteAt+1,n=>1,'new').error);
p.hp=1;p.hunger=100;assert(!itemRestriction(p,'golden-fish'));assert(useItem(p,'golden-fish',()=>0).message);assert.equal(p.hp,6);assert.equal(p.hunger,100);
p.inventory['sea-bass']=1;p.hp=p.maxHp;p.hunger=20;assert(useItem(p,'sea-bass').message);assert.equal(p.hunger,32);assert.equal(p.hp,p.maxHp);
p.inventory['sea-bass']=1;p.hunger=100;assert(useItem(p,'sea-bass').error);assert.equal(p.inventory['sea-bass'],1);
assert(!service(p,'shop','supply:fine-fishing-rod','interior:emberhaven:5').message);assert(service(p,'shop','supply:fine-fishing-rod','interior:gullrock:1').message);
const later=fishStart(p,cast.biteAt+12001,n=>1,'second').cast;assert(later);p.x+=10;assert(!activeFishing(p,later.biteAt));assert(catchFish(p,'second',later.biteAt,n=>1).error);fishCancel(p,later.biteAt);
let count=0,types=new Set();for(const z of worldLocations()){let candidates=0;for(let x=8;x<640;x+=16)for(let y=12;y<480;y+=16){if(!canStand(x,y,z.id))continue;const spot=fishingSpot(z.id,x,y);if(spot){candidates++;types.add(spot.water)}}if(candidates)count++}
assert(count>=5);assert(types.has('salt')&&types.has('river')&&types.has('fen'));console.log('PASS: '+count+' fishable zones, real waterfronts, timed server catches, rods, movement/cooldown and dual food/HP effects.');

const {fishRecoverySummary,FISH_SPECIES}=await import('../shared/fishing.js');
assert.equal(fishRecoverySummary('ice-perch'),'1d4 + 2 HP / 7 hunger');
assert.equal(fishRecoverySummary('sardine'),'1d4 HP / 5 hunger');
assert.equal(fishRecoverySummary('fishing-rod'),'');
assert(Object.keys(FISH_SPECIES).every(key=>fishRecoverySummary(key).includes('HP')));
assert(got.message.includes('Eat: '+fishRecoverySummary(got.caught)));
const log=fishingJournal(p);assert(log.find(f=>f.key===got.caught).recovery);
assert(log.filter(f=>!f.count).every(f=>!('recovery' in f)));

assert.equal(log.find(f=>f.key===got.caught).lastCatchZone,'emberhaven');
assert.equal(log.find(f=>f.key===got.caught).lastCatchName,'Emberhaven');
assert(fishingJournal({fishingJournal:{sardine:{count:1,best:10}}}).find(f=>f.key==='sardine').lastCatchZone===undefined);
assert(fishingJournal({fishingJournal:{sardine:{count:1,best:10,lastCatchZone:'interior:emberhaven:1'}}}).find(f=>f.key==='sardine').lastCatchZone===undefined);
assert(fishingJournal({fishingJournal:{sardine:{count:0,best:0,lastCatchZone:'emberhaven'}}}).find(f=>f.key==='sardine').lastCatchZone===undefined);
console.log('PASS verified private last catch destination, no location inferred for old/unknown/custom catches.');
