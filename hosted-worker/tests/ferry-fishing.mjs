import assert from 'node:assert/strict';
import {fishingSpot,fishStart,catchFish,FISH_ITEMS,FISH_SPECIES,fishingJournal} from '../shared/fishing.js';
import {canStand,worldInteractions} from '../shared/map.js';
import {newCharacter,itemRarity,useItem} from '../shared/rules.js';
import {freshRealm,realmEvent} from '../worker/realm.js';
const z='ferry:gullrock',p=newCharacter('Fighter');p.zone=z;p.hp=p.maxHp;p.inventory['fishing-rod']=1;
const dock=[138,244];assert(!fishingSpot(z,...dock));assert(!fishingSpot(z,320,260));assert(!fishingSpot(z,320,332));assert(!fishingSpot(z,105,300));
const q=fishingSpot(z,190,298);assert(q.offshore&&q.water==='salt');assert.equal(q.y,334);assert(!canStand(q.x,q.y,z));
let now=1700000000000;
for(const rod of ['fishing-rod','fine-fishing-rod']){
 p.inventory[rod]=1;let tuna=0,epic=0;
 for(let lucky=1;lucky<=100;lucky++){Object.assign(p,{x:190,y:298});now+=30000;const f=fishStart(p,now,()=>1,'f-'+now).cast;assert(f);
  let calls=0;const r=catchFish(p,f.id,f.biteAt,()=>++calls===1?lucky:1);if(r.caught==='silverfin-tuna')tuna++;if(itemRarity(r.caught)==='epic')epic++;assert(FISH_SPECIES[r.caught]);assert(catchFish(p,f.id,f.biteAt,()=>1).error);
 }
 assert.equal(tuna,25);assert.equal(epic,rod==='fine-fishing-rod'?9:3);
}
assert.equal(fishingJournal(p).find(s=>s.key==='silverfin-tuna').count,50);
assert.equal(FISH_ITEMS['silverfin-tuna'].rarity,'rare');p.hunger=0;p.hp=1;assert(useItem(p,'silverfin-tuna',()=>0).message);assert.equal(p.hunger,10);assert.equal(p.hp,5);
const s=freshRealm(),live=new Set(['a']),session={client_id:'a',dm:false,host_id:'a',campaign_id:'sea-fish'};
const ev=(name,data,dt=100)=>realmEvent(s,session,name,data,null,live,now+=dt);
assert(ev('join',{name:'Angler',race:0}).changed);const a=s.players.a;Object.assign(a,{zone:z,x:190,y:244,hp:10});a.inventory['fishing-rod']=1;
assert(ev('fishing',{action:'start'}).ack.error);
Object.assign(a,{x:190,y:298});const cast=ev('fishing',{action:'start'}).ack.cast;assert(cast);
assert(ev('fishing',{action:'reel',id:cast.id},1).ack.error);
now=cast.biteAt-100;const r=ev('fishing',{action:'reel',id:cast.id});assert(r.ack.caught&&r.ack.profile.fishingJournal[r.ack.caught]);
assert(ev('fishing',{action:'reel',id:cast.id}).ack.error);
const back=worldInteractions(z).find(x=>x.destination==='emberhaven');Object.assign(a,{x:190,y:298});now+=20000;const f=ev('fishing',{action:'start'}).ack.cast;assert(f);Object.assign(a,{x:back.x,y:back.y});assert(ev('interact',{id:back.id}).changed);assert(!a.fishing);
console.log('PASS ferry rail deepwater fishing, exclusive tuna and existing epic odds, private journal, server timed cast/reel, no casting from mid-deck, no repeat or carried cast after disembark.');
