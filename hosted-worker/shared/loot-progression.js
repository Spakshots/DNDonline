// Travel-based loot quality. Deterministic per cache ID, not per refresh.
// Existing claims and non-gear rewards are unchanged; Mythic is never ordinary loot.
import {REGIONS,zoneInfo,interactions} from './map.js';
import {BASE_GEAR,gearInfo,gearKey} from './equipment.js';
export const LOOT_ODDS=Object.freeze([
 {common:.30,rare:.045,epic:0},
 {common:.33,rare:.13,epic:.01},
 {common:.33,rare:.22,epic:.045},
 {common:.30,rare:.27,epic:.10},
 {common:.26,rare:.30,epic:.18}
]);
const hash=s=>{let n=2166136261;for(const c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619);n^=n>>>16;n=Math.imul(n,0x7feb352d);n^=n>>>15;return n>>>0};
const tier=({steps,towns})=>towns>=3||steps>=15?4:towns>=2||steps>=9?3:towns>=1||steps>=4?2:steps>=2?1:0;
let distances=null;
function fixedDistances(){
 if(distances)return distances;const result=new Map([['emberhaven',{steps:0,towns:0}]]),q=['emberhaven'];
 for(let i=0;i<q.length;i++){const id=q[i],d=result.get(id);for(const edge of interactions(id,{legacy:true})){const dest=edge.destination;if(edge.scenicShortcut||dest.startsWith('interior:')||result.has(dest))continue;result.set(dest,{steps:d.steps+1,towns:d.towns+(REGIONS[dest]?1:0)});q.push(dest)}}
 return distances=result
}
export function lootTravelTier(zone){const id=zoneInfo(zone)?.parent||zone;return tier(fixedDistances().get(id)||{steps:0,towns:0})}
export function customLootTravelTier(world,zone){
 if(!world?.start||!Array.isArray(world.zones))return 0;
 const result=new Map([[world.start,{steps:0,towns:0}]]),q=[world.start],zones=new Map(world.zones.map(z=>[z.id,z]));
 for(let i=0;i<q.length;i++){const id=q[i],d=result.get(id);for(const p of zones.get(id)?.portals||[]){const dest=zones.get(p.destination);if(!dest||result.has(dest.id))continue;result.set(dest.id,{steps:d.steps+1,towns:d.towns+(dest.trail?0:1)});q.push(dest.id)}}
 return tier(result.get(zone)||{steps:0,towns:0})
}
export function distanceLootGear(seed,level){
 const odds=LOOT_ODDS[Math.max(0,Math.min(4,Math.trunc(level)||0))],roll=hash('travel-loot:'+seed)/4294967296;
 const rarity=roll<odds.epic?'epic':roll<odds.epic+odds.rare?'rare':roll<odds.epic+odds.rare+odds.common?'common':null;if(!rarity)return null;
 const names=Object.keys(BASE_GEAR),base=names[hash('travel-base:'+seed)%names.length];return gearKey(base,rarity)
}
export function scaledCacheReward(reward,zone,id){
 const out={};for(const [k,n] of Object.entries(reward||{}))if(!gearInfo(k))out[k]=n;
 const gear=distanceLootGear(id,lootTravelTier(zone));if(gear)out[gear]=1;return out
}

// Thin existing deterministic ordinary caches after placement, preserving IDs,
// coordinates, rewards and already-stored claims. Odd counts round by location.
export function ordinaryCacheSubset(location,caches){
 const count=Math.floor(caches.length/2)+(caches.length%2&&((hash('cache-frequency:'+location)>>>17)&1)?1:0);
 const selected=new Set([...caches].sort((a,b)=>hash('cache-keep:'+a.id)-hash('cache-keep:'+b.id)||a.id.localeCompare(b.id)).slice(0,count).map(c=>c.id));
 return caches.filter(c=>selected.has(c.id))
}
