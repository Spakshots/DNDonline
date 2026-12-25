// Trail antiquities are physically inspected at safe edges of the original
// blocking tiles. Readable history is personal, once per distinct monument style.
import {zoneInfo,canStand,closestInteraction,TILE} from './map.js';
import {TOWN_HERITAGE} from './town-heritage.js';
export const MONUMENT_LORE=Object.freeze({
 'trail:0:2':{name:'The Verdant Oath',note:'Under this root-bound arch, travelers once swore to leave the forest richer than they found it. Two carved leaves mark the road toward the canopy guild.'},
 'trail:1:2':{name:'The Redrock Sundial',note:'The broken sandstone points toward the rising sun. Caravan masters once read the shadow to calculate the safest hour to cross the ravine.'},
 'trail:2':{name:'The Broken Fen Ring',note:'Only a fragment of the old reed-priest circle remains. Its stone bears a spiral representing the flood, the tide and the return of spring.'},
 'trail:2:2':{name:'The Wisp Keeper’s Rune',note:'The violet rune reads: follow the light that waits, not the light that runs. The lantern keepers used it to guide lost travelers through the marsh.'},
 'trail:3:2':{name:'The Blueglass Spires',note:'Meltwater froze around a pair of ancient standing stones. The crystal edges sing softly in the mountain wind, like glass touched by a wet finger.'},
 'trail:3:3':{name:'The Snowbound Cairn',note:'Count four stones from the ground upward: courage, shelter, warmth, home. Each winter the ridge shepherds replace the highest fallen stone.'},
 'trail:4:3':{name:'The Quartz of Winter’s End',note:'Natural quartz trapped in the snow glows blue at dawn. The first thaw of the year once drew pilgrims here to leave small copper wishes.'},
 'trail:5:1':{name:'The River Guardian',note:'Moss covers the guardian’s stone face, but its eyes still watch the Moonvine. The carving remembers an era when bridges were woven from living branches.'},
 'trail:7':{name:'The Crown Road Milepost',note:'Thin bands in these slates are distance marks from the first road survey. The lower band is worn smooth by citizens who touch it for luck.'},
 'trail:8':{name:'The Buried Sphinx',note:'Sand has swallowed the paws of the sphinx. Its crown shows a sun between two stars, the emblem of the old desert astronomers.'},
 'trail:8:3':{name:'The Wandering Colonnade',note:'These marble columns once shaded a traveling market. The inscription names four crafts: pottery, glass, leather and the art of telling stories.'},
 'trail:9:1':{name:'The King’s Mercy Stone',note:'A broken crown over an open hand marks an ancient refuge. Any hungry traveler could rest here without paying a gate toll.'},
 'trail:10:1':{name:'The Amethyst Heart',note:'A seam of violet stone glitters in the split rock. The old miners left it intact, believing every mountain deserved one untouched treasure.'},
 'trail:10:2':{name:'The Porter’s Promise',note:'A weathered rope circles the cairn. Before the ropeway, neighboring villages left spare line here for the next climber to use.'},
 'trail:11:1':{name:'The Arch of First Snow',note:'Wind has carved the ice into a pale doorway. Summit watchers say the first traveler through each winter carries a wish to the stars.'}
});
const ALL_MONUMENTS=Object.freeze({...MONUMENT_LORE,...TOWN_HERITAGE});
export const MONUMENT_XP=20;
const marks=new Map();
export function monumentSites(zone){
 if(marks.has(zone))return marks.get(zone);
 const z=zoneInfo(zone),v=ALL_MONUMENTS[zone];if(!v||!z)return [];
 if(TOWN_HERITAGE[zone]){const q={x:v.x,y:v.y,landmarkX:v.x,landmarkY:v.y};const found=canStand(q.x,q.y,zone)&&!closestInteraction(zone,q.x,q.y,25)?.direction?[q]:[];marks.set(zone,found);return found}
 if(!z.trail)return [];
 const sites=[];
 for(const l of z.landmarks||[])if(l.blocking&&['ruins','stones','crystal'].includes(l.kind)){
  const x=l.x*TILE+8,y=l.y*TILE+10;
  // Position beside, never inside, the blocking landmark.
  for(const [dx,dy] of [[0,16],[16,0],[-16,0],[0,-16]]){
   const sx=x+dx,sy=y+dy;
   if(canStand(sx,sy,zone)&&!closestInteraction(zone,sx,sy,25)?.direction)sites.push({x:sx,y:sy,landmarkX:x,landmarkY:y});
  }
 }
 marks.set(zone,sites);return sites;
}
export function monumentEntries(p){
 const ids=new Set(Array.isArray(p?.monumentJournal)?p.monumentJournal:[]);
 return Object.entries(ALL_MONUMENTS).filter(([id])=>ids.has(id)).map(([id,v])=>({id,...v}));
}
export function monumentInteraction(p){
 const v=ALL_MONUMENTS[p?.zone];if(!v||p.ghost||!(p.hp>0)||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!canStand(p.x,p.y,p.zone))return null;
 const q=monumentSites(p.zone).find(q=>{
  const d=Math.hypot(q.x-p.x,q.y-p.y);if(d>12)return false;
  for(let i=1;i<=Math.ceil(d/3);i++){const f=Math.min(1,i*3/d);if(!canStand(p.x+(q.x-p.x)*f,p.y+(q.y-p.y)*f,p.zone))return false}
  return true;
 });
 if(!q)return null;const recorded=monumentEntries(p).some(e=>e.id===p.zone);
 return {...v,recorded,label:(recorded?'Read ':'Study ')+v.name};
}
export function recordMonument(p,awardXP){
 if(!p||p.ghost||!(p.hp>0))return {error:'Only a living adventurer can study the landmark.'};
 const v=monumentInteraction(p);if(!v)return {error:'Walk beside the historic landmark first.'};
 const kind=TOWN_HERITAGE[p.zone]?'town':'trail';if(v.recorded)return {kind,replay:true,name:v.name,note:v.note,message:v.note};
 p.monumentJournal=[...monumentEntries(p).map(e=>e.id),p.zone];awardXP(p,MONUMENT_XP);
 return {kind,name:v.name,note:v.note,reward:MONUMENT_XP,message:v.name+' recorded · +'+MONUMENT_XP+' XP'};
}
