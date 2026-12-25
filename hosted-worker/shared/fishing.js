// Server-timed waterfront fishing. Geometry comes from actual collision maps.
import {zoneInfo,canStand,PIERS,COLS,ROWS,TILE} from './map.js';
export const FISH_ITEMS=Object.freeze({
 'fishing-rod':{name:'Fishing rod',rarity:'common',description:'Cast from accessible waterfronts. Permanent tool, no durability.',price:8,tool:true},
 'fine-fishing-rod':{name:'Island fishing rod',rarity:'rare',description:'Improved chance of rare and epic fish. Permanent tool, no durability.',price:24,tool:true},
 'sardine':{name:'Sardine',rarity:'common',description:'Restore 5 hunger and 1d4 HP',price:2,food:5,dice:1,healBonus:0},
 'mackerel':{name:'Mackerel',rarity:'common',description:'Restore 8 hunger and 1d4 + 1 HP',price:3,food:8,dice:1,healBonus:1},
 'silverfin-tuna':{name:'Silverfin tuna',rarity:'rare',description:'Restore 10 hunger and 2d4 + 2 HP',price:7,food:10,dice:2,healBonus:2},
 'sea-bass':{name:'Sea bass',rarity:'rare',description:'Restore 12 hunger and 1d4 + 1 HP',price:5,food:12,dice:1,healBonus:1},
 'river-carp':{name:'River carp',rarity:'common',description:'Restore 7 hunger and 1d4 HP',price:2,food:7,dice:1,healBonus:0},
 'rainbow-trout':{name:'Rainbow trout',rarity:'rare',description:'Restore 10 hunger and 1d4 + 2 HP',price:4,food:10,dice:1,healBonus:2},
 'fen-eel':{name:'Moonfen eel',rarity:'rare',description:'Restore 10 hunger and 2d4 HP',price:5,food:10,dice:2,healBonus:0},
 'golden-fish':{name:'Goldenfin',rarity:'epic',description:'Restore 15 hunger and 2d4 + 3 HP',price:8,food:15,dice:2,healBonus:3},
 'pearlfin':{name:'Pearlfin',rarity:'epic',description:'Restore 14 hunger and 3d4 + 2 HP',price:9,food:14,dice:3,healBonus:2},
 'opal-trout':{name:'Opal trout',rarity:'epic',description:'Restore 16 hunger and 2d4 + 2 HP',price:9,food:16,dice:2,healBonus:2},
 'lantern-eel':{name:'Lantern eel',rarity:'epic',description:'Restore 9 hunger and 4d4 HP',price:10,food:9,dice:4,healBonus:0},
 'glacierfin':{name:'Glacierfin',rarity:'epic',description:'Restore 11 hunger and 3d4 + 4 HP',price:10,food:11,dice:3,healBonus:4},
 'ice-perch':{name:'Ice perch',rarity:'common',description:'Restore 7 hunger and 1d4 + 2 HP',price:3,food:7,dice:1,healBonus:2},
 'frost-char':{name:'Frostglass char',rarity:'rare',description:'Restore 12 hunger and 2d4 + 2 HP',price:6,food:12,dice:2,healBonus:2},
 'fish-stew':{name:'Fisher’s stew',rarity:'rare',description:'Restore 18 hunger and 2d4 + 2 HP',price:7,food:18,dice:2,healBonus:2}
});
export const FISH_SPECIES=Object.freeze({
 sardine:{min:9,max:22,water:'Coastal saltwater',rarity:'Common'},
 mackerel:{min:20,max:44,water:'Coastal saltwater',rarity:'Common'},
 'silverfin-tuna':{min:38,max:120,water:'Open-sea ferry rail',rarity:'Rare'},
 'sea-bass':{min:28,max:76,water:'Coastal saltwater',rarity:'Rare'},
 'river-carp':{min:18,max:60,water:'River and wetlands',rarity:'Common'},
 'rainbow-trout':{min:20,max:65,water:'Freshwater rivers',rarity:'Rare'},
 'fen-eel':{min:25,max:88,water:'Wetlands',rarity:'Rare'},
 'ice-perch':{min:14,max:38,water:'Frozen lakes',rarity:'Common'},
 'frost-char':{min:26,max:79,water:'Frozen lakes',rarity:'Rare'},
 'golden-fish':{min:15,max:53,water:'Any fishable water',rarity:'Epic'},
 'pearlfin':{min:22,max:72,water:'Coastal saltwater',rarity:'Epic'},
 'opal-trout':{min:24,max:83,water:'Freshwater rivers',rarity:'Epic'},
 'lantern-eel':{min:40,max:110,water:'Wetlands',rarity:'Epic'},
 'glacierfin':{min:28,max:94,water:'Frozen lakes',rarity:'Epic'}
});
// Catch feedback explains the edible item's true healing/hunger value; it
// never heals the character until the player consumes that item.
export function fishRecoverySummary(key){
 const item=Object.hasOwn(FISH_SPECIES,key)?FISH_ITEMS[key]:null;if(!item)return '';
 const hp=item.dice>0?item.dice+'d4'+(item.healBonus?' + '+item.healBonus:'')+' HP':'';
 return [hp,item.food?item.food+' hunger':''].filter(Boolean).join(' / ');
}
function journalCatchZone(id){
 if(typeof id!=='string'||id.startsWith('custom:'))return null;
 const z=zoneInfo(id);if(z?.id!==id||z.biome==='interior'||z.cave||z.transport||z.districtStyle==='steamveil-baths')return null;
 return id==='emberhaven'||id==='ferry:gullrock'||(z.water||[]).length?z:null;
}
export function fishingJournal(p){return Object.entries(FISH_SPECIES).map(([key,info])=>{
 const record=p?.fishingJournal?.[key],count=Math.max(0,record?.count||0),at=count>0?journalCatchZone(record?.lastCatchZone):null;
 return {key,name:FISH_ITEMS[key].name,...info,count,best:Math.max(0,record?.best||0),...(count?{recovery:fishRecoverySummary(key)}:{}),...(at?{lastCatchZone:at.id,lastCatchName:at.name}:{})};
})}
export const REGIONAL_EPIC_FISH=Object.freeze({salt:'pearlfin',river:'opal-trout',fen:'lantern-eel',ice:'glacierfin'});
export const ANGLER_CREST='four-waters-medallion',ANGLER_XP=160;
export function anglerCollection(p){const total=Object.values(REGIONAL_EPIC_FISH).length;return {caught:Object.values(REGIONAL_EPIC_FISH).filter(k=>(p?.fishingJournal?.[k]?.count||0)>0).length,total,claimed:!!p?.anglerCrestClaimed}}
export function awardAnglerCollection(p,result,awardXP){
 if(!result?.caught||!p||p.ghost||p.hp<1)return result;
 const a=anglerCollection(p);if(a.claimed||a.caught!==a.total||(p.inventory?.[ANGLER_CREST]||0)>=999)return result;
 p.anglerCrestClaimed=true;p.inventory[ANGLER_CREST]=(p.inventory[ANGLER_CREST]||0)+1;awardXP(p,ANGLER_XP);return {...result,anglerCrest:true,message:result.message+' · Four Waters medallion & +'+ANGLER_XP+' XP'};
}
export const FISHING_RODS=['fishing-rod','fine-fishing-rod'];
const inRect=(r,x,y)=>r.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);
const cells=new Map();
function fishingWater(zone){
 if(cells.has(zone))return cells.get(zone);const z=zoneInfo(zone),result=[];
 if(!z||z.biome==='interior'||z.cave||z.ferry||z.districtStyle==='steamveil-baths'){cells.set(zone,result);return result;}
 for(let x=0;x<COLS;x++)for(let y=0;y<ROWS;y++){
  const wet=zone==='emberhaven'?y>=23&&!inRect(PIERS,x,y):inRect(z.water||[],x,y)&&!inRect(z.bridges||[],x,y);
  if(wet)result.push({x:x*TILE+8,y:y*TILE+8});
 }
 cells.set(zone,result);return result;
}
export function fishingSpot(zone,x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y))return null;
 // The actual stern rail overlooks deep water, not an arbitrary deck tile.
 if(zone==='ferry:gullrock')return x>=140&&x<=500&&y>=286&&y<304&&canStand(x,y,zone)?{x,y:334,water:'salt',offshore:true}:null;
 const waters=fishingWater(zone);if(!waters.length||!canStand(x,y,zone))return null;let closest=null,min=35;
 for(const p of waters){const d=Math.hypot(p.x-x,p.y-y);if(d<min){min=d;closest=p}}
 return closest?{...closest,water:zoneInfo(zone).districtStyle==='frostglass-lake'?'ice':zoneInfo(zone).biome==='coast'?'salt':zoneInfo(zone).biome==='swamp'?'fen':'river'}:null;
}
export function fishingRod(p){return (p.inventory?.['fine-fishing-rod']||0)>0?'fine-fishing-rod':(p.inventory?.['fishing-rod']||0)>0?'fishing-rod':null}
export function activeFishingAt(p,where,now=Date.now()){const f=p?.fishing;return f&&where&&f.zone===where.zone&&f.expiresAt>now&&Math.hypot(where.x-f.originX,where.y-f.originY)<=8?f:null}
export function activeFishing(p,now=Date.now()){return activeFishingAt(p,p,now)}
const error=message=>({error:message});
export function fishStart(p,now,roll,id){return fishStartAt(p,p,fishingSpot(p.zone,p.x,p.y),now,roll,id)}
export function fishStartAt(p,where,spot,now,roll,id){
 if(p.ghost||p.hp<1)return error('Only a living adventurer can fish.');
 const rod=fishingRod(p);if(!rod)return error('Buy a fishing rod from a fishmonger first.');
 if(activeFishingAt(p,where,now))return {cast:p.fishing,replay:true};
 if((p.fishingNextAt||0)>now)return error('Wait '+Math.ceil((p.fishingNextAt-now)/1000)+' seconds before casting again.');
 if(!spot)return error('Move close to a shore, dock or river bank.');
 const wait=2500+roll(3500),biteAt=now+wait;
 p.fishing={id,zone:where.zone,originX:where.x,originY:where.y,x:spot.x,y:spot.y,water:spot.water,rod,biteAt,expiresAt:biteAt+2500,startedAt:now};return {cast:p.fishing,message:'Line cast. Wait for a bite!'};
}
export function fishCancel(p,now=Date.now()){if(!p.fishing)return {cancelled:false};delete p.fishing;p.fishingNextAt=Math.max(p.fishingNextAt||0,now+3000);return {cancelled:true}}
export function catchFish(p,id,now,roll){return catchFishAt(p,p,id,now,roll)}
export function catchFishAt(p,where,id,now,roll){
 const f=p.fishing;if(!f||f.id!==id)return error('Cast a line first.');
 if(!fishingRod(p)||p.ghost||p.hp<1||f.zone!==where.zone||Math.hypot(where.x-f.originX,where.y-f.originY)>8)return error('Return to the fishing spot and cast again.');
 if(now<f.biteAt)return error('Wait until the bobber dips.');
 if(now>f.expiresAt){fishCancel(p,now);return {escaped:true,message:'The fish got away. Cast again in a moment.'}}
 const lucky=roll(100),fine=f.rod==='fine-fishing-rod'&&fishingRod(p)==='fine-fishing-rod',rare=fine?9:3;
 // Keep total epic odds exactly 3% / 9%. One third remains Goldenfin,
 // the other two thirds return a creature exclusive to the actual water.
 const regional=REGIONAL_EPIC_FISH[f.water],offshore=f.zone==='ferry:gullrock'&&f.water==='salt',key=lucky<=rare?(lucky<=rare/3||!regional?'golden-fish':regional):f.water==='salt'?offshore?lucky<=rare+25?'silverfin-tuna':lucky<=rare+80?'mackerel':'sardine':lucky<=rare+25?'sea-bass':lucky<=rare+65?'mackerel':'sardine':f.water==='ice'?lucky<=rare+35?'frost-char':'ice-perch':f.water==='fen'?lucky<=rare+40?'fen-eel':'river-carp':lucky<=rare+42?'rainbow-trout':'river-carp';
 if((p.inventory[key]||0)>=999){fishCancel(p,now);return {escaped:true,message:'Your bag is full of '+FISH_ITEMS[key].name+'.'}}
 p.inventory[key]=(p.inventory[key]||0)+1;delete p.fishing;p.fishingNextAt=now+12000;
 const species=FISH_SPECIES[key],length=species.min+roll(species.max-species.min+1)-1; p.fishingJournal??={};const previous=p.fishingJournal[key]||{count:0,best:0},newRecord=length>previous.best;
 // Store only a verified built-in fishing location. A custom world can be
 // republished and its old zone IDs may cease to exist: don't guess a map
 // location for those or for legacy catches. The count and best stay intact.
 const at=journalCatchZone(f.zone)&&fishingSpot(f.zone,f.originX,f.originY)?f.zone:null;
 p.fishingJournal[key]={count:Math.min(1000000,previous.count+1),best:Math.max(previous.best,length),...(at?{lastCatchZone:at}:{})};
 return {caught:key,length,newRecord,rare:key==='golden-fish',message:'Caught '+FISH_ITEMS[key].name+' · '+length+' cm'+(newRecord?' · Personal best!':'!')+' · Eat: '+fishRecoverySummary(key)};
}

// Generated/imported worlds fish only along explicitly water-shaped collision areas.
export const customFishLocation=e=>({zone:'custom:'+e.zone,x:e.x*640,y:e.y*440});
export function customFishingSpot(z,x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y))return null;let closest=null,min=35;
 for(const w of z?.blocks||[]){if(!['pool','shore','water'].includes(w.kind)&&!(z.mapId&&!w.kind))continue;const tx=Math.max(w.x+.002,Math.min(w.x2-.002,x)),ty=Math.max(w.y+.002,Math.min(w.y2-.002,y)),d=Math.hypot((tx-x)*640,(ty-y)*440);if(d<min){min=d;closest={x:tx*640,y:ty*440,water:z.biome==='coast'?'salt':z.biome==='swamp'?'fen':'river'}}}
 return closest;
}
export function customFishingShop(z,room){return room?.kind==='shop'&&(z?.blocks?.some(w=>['pool','shore','water'].includes(w.kind)||z.mapId&&!w.kind)||/fish|bait|tackle/i.test(room.name||''))}
