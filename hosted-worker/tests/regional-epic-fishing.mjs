import assert from 'node:assert/strict';import {worldLocations,zoneInfo,canStand} from '../shared/map.js';
import {fishStart,catchFish,catchFishAt,fishStartAt,fishingSpot,FISH_SPECIES,REGIONAL_EPIC_FISH,anglerCollection,awardAnglerCollection,ANGLER_CREST,ANGLER_XP} from '../shared/fishing.js';
import {newCharacter,ITEMS,itemRarity,awardXP,useItem} from '../shared/rules.js';
const waters={};
for(const {id} of worldLocations()){const z=zoneInfo(id);if(z?.biome==='interior')continue;outer:for(let x=24;x<630;x+=16)for(let y=28;y<470;y+=16){if(!canStand(x,y,id))continue;const q=fishingSpot(id,x,y);if(q&&!waters[q.water]){waters[q.water]={zone:id,x,y};break outer}}if(Object.keys(waters).length===4)break;}
assert.deepEqual(Object.keys(waters).sort(),['fen','ice','river','salt']);
let now=100000;function catchAt(p,water,lucky,rod='fishing-rod'){Object.assign(p,waters[water]);p.inventory[rod]=1;delete p.fishingNextAt;const start=fishStart(p,now+=30000,()=>1,'cast-'+now).cast;assert(start&&start.water===water);let count=0;const r=catchFish(p,start.id,start.biteAt,n=>count++===0?lucky:Math.ceil(n/2));assert(r.caught);assert(catchFish(p,start.id,start.biteAt,()=>1).error);return r}
for(const [water,key] of Object.entries(REGIONAL_EPIC_FISH))for(const rod of ['fishing-rod','fine-fishing-rod']){
 const p=newCharacter('Fighter');p.hp=p.maxHp;let epic=0,golden=0,local=0;
 for(let lucky=1;lucky<=100;lucky++){const r=catchAt(p,water,lucky,rod);if(itemRarity(r.caught)==='epic')epic++;if(r.caught==='golden-fish')golden++;if(r.caught===key)local++;else assert(!Object.values(REGIONAL_EPIC_FISH).includes(r.caught),water+' caught wrong regional species');assert(r.length>=FISH_SPECIES[r.caught].min&&r.length<=FISH_SPECIES[r.caught].max);}
 const n=rod==='fine-fishing-rod'?9:3;assert.equal(epic,n);assert.equal(golden,n/3);assert.equal(local,n*2/3);assert.equal(p.fishingJournal[key].count,local);assert.equal(p.fishingJournal[key].lastCatchZone,waters[water].zone);
}
const p=newCharacter('Fighter'),other=newCharacter('Fighter');p.hp=p.maxHp;let awarded=0;const xp=(p,n)=>{awarded+=n;awardXP(p,n)};
for(const [water,key] of Object.entries(REGIONAL_EPIC_FISH)){const r=catchAt(p,water,2);assert.equal(r.caught,key);const updated=awardAnglerCollection(p,r,xp);assert.equal(!!updated.anglerCrest,water==='ice');}
assert.deepEqual(anglerCollection(p),{caught:4,total:4,claimed:true});assert.equal(p.inventory[ANGLER_CREST],1);assert.equal(awarded,ANGLER_XP);assert.equal(p.xp,ANGLER_XP);assert.equal(other.inventory[ANGLER_CREST],undefined);
assert.equal(awardAnglerCollection(p,catchAt(p,'salt',2),xp).anglerCrest,undefined);assert.equal(awarded,ANGLER_XP);delete p.inventory[ANGLER_CREST];assert(!awardAnglerCollection(p,catchAt(p,'river',2),xp).anglerCrest);assert.equal(awarded,ANGLER_XP);
const gifted=newCharacter('Fighter');for(const k of Object.values(REGIONAL_EPIC_FISH))gifted.inventory[k]=1;assert.equal(anglerCollection(gifted).caught,0);assert(!awardAnglerCollection(gifted,{caught:'pearlfin'},xp).anglerCrest);
for(const key of Object.values(REGIONAL_EPIC_FISH)){const a=newCharacter('Fighter');a.inventory[key]=1;a.hp=1;a.hunger=10;const item=ITEMS[key];assert(useItem(a,key,()=>0).message);assert.equal(a.hp,Math.min(a.maxHp,1+item.dice+item.healBonus));assert.equal(a.hunger,10+item.food);}
const custom=newCharacter('Fighter');custom.inventory['fishing-rod']=1;const where={zone:'custom:lake',x:50,y:50},spot={x:51,y:51,water:'river'};const cast=fishStartAt(custom,where,spot,now+=10000,()=>1,'custom').cast;let n=0;assert.equal(catchFishAt(custom,where,cast.id,cast.biteAt,()=>++n===1?2:1).caught,'opal-trout');assert.equal(custom.fishingJournal['opal-trout'].lastCatchZone,undefined);
console.log('PASS all four regional epics, 800 deterministic catch outcomes, unchanged total epic chances, authentic private journal collection and one-time 160 XP medallion, no gift/replay rewards, food balance and authored-water catches.');
