import {maimModifiers} from './maim.js';
import {awardAnglerCollection,customFishingSpot,customFishLocation,customFishingShop,activeFishingAt,fishStartAt,catchFishAt,fishCancel} from './fishing.js';
// Separate campaign-scoped explorer state. Inventories and stats are shared
// with the established realm; positions and doors never overwrite it.
import {compileCampaignWorld,canWalkZone,clearWorldPath,customNpcPosition,applyCustomConductMotion,segmentHitsRect} from './campaign-world.js';
import {equipmentFor,gearInfo} from './equipment.js';
import {distanceLootGear,customLootTravelTier,ordinaryCacheSubset} from './loot-progression.js';
import {service,learnNpc,conductDialogue,travel,quoteMatches,taxQuoteMatches,serviceSiteMatches,MERCHANT_MOVED,activeBigotTax,addItem,awardXP,ITEMS} from './rules.js';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),point=p=>({x:p.x,y:p.y}),bad=error=>({error});
const validPoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;
const directions=new Set(['down','up','left','right']);
function zoneOf(world,e){return world.zones.find(z=>z.id===e.zone)}
function roomOf(z,e){return z?.buildings.find(b=>b.id===e.room)?.interior}
export const roomWalk=(room,x,y)=>!!room&&x>=.09&&x<=.91&&y>=.11&&y<=.94&&!room.furniture.some(r=>x>=r.x-.018&&x<=r.x2+.018&&y>=r.y-.018&&y<=r.y2+.018);
export const roomPath=(room,a,b)=>roomWalk(room,a.x,a.y)&&roomWalk(room,b.x,b.y)&&!room.furniture.some(r=>segmentHitsRect(a,b,r,.018));
const pixelDistance=(a,b)=>Math.hypot((a.x-b.x)*640,(a.y-b.y)*440);
const residentKey=room=>'resident:'+room.id;
export function customResidentPosition(room,world,now=Date.now()){return {...room.resident,...customNpcPosition({...room.resident,id:residentKey(room),route:[room.resident]},world,now)}}
export function applyCustomWorldConduct(world,e,mode='avoid',now=Date.now()){
 if(!e?.active)return [];if(!e.room)return applyCustomConductMotion(world,e,mode,now);
 const zone=zoneOf(world,e),room=roomOf(zone,e);if(!room)return [];const stationary=['shop','inn'].includes(room.kind),panic=mode==='panic';if(stationary&&!panic)return [];
 const id=residentKey(room),from=customResidentPosition(room,world,now),d=pixelDistance(from,e),range=panic?120:112;if(d>range||!roomPath(room,e,from))return [];
 world.motions??={};const old=world.motions[id],speed=(panic?74:42)+(panic?42:158)*Math.max(0,1-d/range);
 if(old&&stationary&&now<old.returnEnd)return [];
 if(old&&now<old.until&&pixelDistance(old.to,e)>d+6){if(speed>old.speed*1.2&&now-old.at>=250){const until=now+Math.max(150,pixelDistance(from,old.to)/speed*1000);world.motions[id]={...old,from:point(from),at:now,until,hold:until+1400,speed};return [id]}return []}
 if(old&&now-old.at<350)return [];
 const a=Math.atan2((from.y-e.y)*440,(from.x-e.x)*640||.01),candidates=[];
 for(const length of [100,74,54,32,18])for(const offset of [0,.4,-.4,.8,-.8,1.25,-1.25,1.57,-1.57,2.1,-2.1,Math.PI]){const x=from.x+Math.cos(a+offset)*length/640,y=from.y+Math.sin(a+offset)*length/440,to={x,y};if(!roomPath(room,from,to))continue;const gain=pixelDistance(to,e)-d;if(gain>5)candidates.push({to,score:gain+.12*length})}
 candidates.sort((a,b)=>b.score-a.score);const to=candidates[0]?.to;if(!to)return [];const until=now+Math.max(150,pixelDistance(from,to)/speed*1000),hold=until+(panic?3400:900);let patrolEnd=null;
 if(!stationary)for(const offset of [0,.7,-.7,1.57,-1.57,2.4,-2.4]){const q={x:to.x+Math.cos(a+offset)*30/640,y:to.y+Math.sin(a+offset)*30/440};if(roomPath(room,to,q)&&pixelDistance(q,from)>18){patrolEnd=q;break}}
 world.motions[id]={id,zone:zone.id,room:room.id,from:point(from),to,at:now,until,hold,speed,stationary,returnEnd:hold+Math.max(150,pixelDistance(from,to)/34*1000),patrolEnd};return [id]
}
function locationValid(world,e){const z=e&&zoneOf(world,e);return !!(z&&validPoint(e)&&(e.room?roomWalk(roomOf(z,e),e.x,e.y):canWalkZone(z,e.x,e.y)))}
const pose=(e,players)=>({id:e.id,name:players?.[e.id]?.name??e.name,race:players?.[e.id]?.race??e.race,equipment:equipmentFor(players?.[e.id]||{}),zone:e.zone,room:e.room,x:e.x,y:e.y,facing:e.facing,moving:!!e.moving,active:!!e.active,...(Number(players?.[e.id]?.victoryAuraUntil)>Date.now()?{victoryAuraUntil:players[e.id].victoryAuraUntil}:{}),...(e.teleportId?{teleportId:e.teleportId}:{}),fishing:!e.room&&players?.[e.id]?activeFishingAt(players[e.id],customFishLocation(e)):null});
export function publishCampaignWorld(current,draft,{confirm,revision,live=new Set(),now=Date.now()}={}){
 if(confirm!=='PUBLISH')return bad('Confirm publication after reviewing your world.');
 const r=compileCampaignWorld(draft,now);if(r.error)return r;
 if(revision!==r.world.revision)return bad('The draft changed. Preview it again before publishing.');
 if(current?.revision===r.world.revision)return {world:current,counts:r.counts,warnings:r.warnings,unchanged:true};
 if(Object.values(current?.explorers||{}).some(e=>e.active&&live.has(e.id)))return bad('Ask online explorers to return to the original realm before replacing this world.');
 const world={...r.world,explorers:{}};let relocated=0;
 for(const [id,old] of Object.entries(current?.explorers||{})){
  const z=zoneOf(world,old),oldRoom=roomOf(zoneOf(current,old),old),newRoom=old.room&&roomOf(z,old);
  if(locationValid(world,old)&&(!old.room||oldRoom?.serviceKey===newRoom?.serviceKey)){world.explorers[id]={...old,active:false,moving:false,at:now,credit:.02};continue}
  const dest=z||world.zones[0];world.explorers[id]={...old,zone:dest.id,room:null,...dest.spawn,active:false,moving:false,at:now,credit:.02};relocated++;
 }
 if(relocated)r.warnings.push(relocated+' saved explorer position(s) moved to safe entrances after the map changed. Character progress unchanged.');
 return {...r,world,relocated}
}
// Stable cache IDs are based on the authored zone/building, not publication
// revision. Previously opened chests never regenerate when the DM edits a map.
const cacheHash=value=>{let n=2166136261;for(const c of String(value))n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;return n};
function cacheSites(z,room=null){
 const base='custom-cache:'+z.id+(room?':'+cacheHash(room.serviceKey||room.name).toString(16):''),anchors=room?[room.spawn,room.resident]:[z.spawn,...z.buildings.map(b=>b.door),...z.portals];
 const candidates=[];for(let y=.15;y<.9;y+=.045)for(let x=.12;x<.91;x+=.045)candidates.push({x,y,h:cacheHash(base+':'+Math.round(x*1000)+':'+Math.round(y*1000))});
 candidates.sort((a,b)=>a.h-b.h);
 const out=[],count=room?1:2;for(const p of candidates){
  if(anchors.some(a=>distance(a,p)<.10)||out.some(q=>distance(q,p)<.17))continue;
  if(room){if(!roomWalk(room,p.x,p.y)||!roomPath(room,room.spawn,p))continue}
  else if(!canWalkZone(z,p.x,p.y,.035)||!anchors.some(a=>distance(a,p)<.28&&clearWorldPath(z,a,p))||z.npcs.some(n=>(n.route||[n]).some(q=>distance(p,q)<.08)))continue;
  const i=out.length;out.push({x:p.x,y:p.y,id:base+':'+i,style:room?'chest':'stash'});if(out.length>=count)break}return ordinaryCacheSubset(base,out)
}
function cacheReward(id,world,zone){const h=cacheHash(id+':reward'),gear=distanceLootGear(id,customLootTravelTier(world,zone));return {gold:2+h%7,xp:15+h%21,...(h%4===0?{potion:1}:h%3===0?{'trail-bread':2}:{ration:1}),...(gear?{[gear]:1}:{})}}
function discoverZone(p,z){if(p.ghost)return 0;const key='custom:'+z.id;p.customVisited??=[];if(p.customVisited.includes(key)||p.customVisited.length>=1000)return 0;p.customVisited.push(key);awardXP(p,50);return 50}
export function customWorldLayout(world){return world?{title:world.title,revision:world.revision,start:world.start,...(world.atlas?{atlas:world.atlas}:{}),zones:world.zones.map(z=>({...z,caches:cacheSites(z),buildings:z.buildings.map(b=>({...b,interior:{...b.interior,caches:cacheSites(z,b.interior)}})),npcs:z.npcs.map(({dialogue,...n})=>n)})),generatedAt:world.generatedAt}:null}
export function publicCustomWorld(world,id,live=new Set(),players={}){
 if(!world)return null;const me=world.explorers?.[id]||null;
 return {title:world.title,revision:world.revision,start:world.start,motions:me?.active?Object.fromEntries(Object.entries(world.motions||{}).filter(([,m])=>m.zone===me.zone&&(m.room||null)===(me.room||null))): {},me:me?pose(me,players):null,peers:me?.active?Object.values(world.explorers||{}).filter(e=>e.id!==id&&e.active&&live.has(e.id)&&e.zone===me.zone&&e.room===me.room&&!(players[e.id]?.ghost??e.ghost)).map(e=>pose(e,players)):[]}
}
export function customWitnesses(world,id,now=Date.now()){
 const e=world?.explorers?.[id];if(!e?.active)return [];const z=zoneOf(world,e);if(!z)return [];
 if(e.room){const room=roomOf(z,e),resident=room&&customResidentPosition(room,world,now);return resident&&distance(e,resident)<=.18&&roomPath(room,e,resident)?[residentKey(room)]:[]}
 return z.npcs.filter(n=>distance(e,customNpcPosition(n,world,now))<=.19&&clearWorldPath(z,e,customNpcPosition(n,world,now))).map(n=>n.id)
}
// Find a connected, collision-free arrival group near a published entry point.
export function customTeleportPlan(world,siteId,count){
 if(!world||!Number.isInteger(count)||count<1||count>30)return null;
 for(const z of world.zones){
  const room=z.buildings.find(b=>siteId==='custom:'+z.id+':'+b.id)?.interior;
  if(!room&&siteId!=='custom:'+z.id)continue;
  const anchor=room?.spawn||z.spawn,walk=p=>room?roomWalk(room,p.x,p.y):canWalkZone(z,p.x,p.y),path=(p,q)=>room?roomPath(room,p,q):clearWorldPath(z,p,q);
  const candidates=[];for(let y=-12;y<=12;y++)for(let x=-12;x<=12;x++){
   const p={x:anchor.x+x*18/640,y:anchor.y+y*18/440};
   if(walk(p)&&path(anchor,p))candidates.push({p,d:x*x+y*y});
  }
  candidates.sort((a,b)=>a.d-b.d);if(candidates.length<count)return null;
  return {zone:z.id,room:room?.id||null,label:room?z.name+' / '+room.name:z.name,spots:candidates.slice(0,count).map(c=>c.p)};
 }
 return null;
}
export function applyCustomTeleport(world,p,plan,index,now,teleportId){
 fishCancel(p,now);delete p.ferryTransit;world.explorers??={};
 const e={id:p.id,name:p.name,race:p.race,ghost:!!p.ghost,zone:plan.zone,room:plan.room,...plan.spots[index],facing:'down',moving:false,active:true,at:now,credit:0,teleportId};
 world.explorers[p.id]=e;return pose(e,{[p.id]:p});
}
export function customExplorerEvent(world,p,event,data,now=Date.now(),multiplier=1,roll=n=>Math.floor(Math.random()*n)+1,makeId=()=>crypto.randomUUID()){
 if(!world||!p)return bad('No custom world has been published.');
 world.explorers??={};
 const e=world.explorers[p.id],zone=e&&zoneOf(world,e);
 if(event==='enter'){
  fishCancel(p,now);
  const first=world.zones.find(z=>z.id===world.start);if(!first)return bad('World unavailable.');
  const saved=locationValid(world,e);
  world.explorers[p.id]={...(saved?e:{id:p.id,zone:first.id,room:null,...first.spawn,facing:'down'}),name:p.name,race:p.race,ghost:!!p.ghost,active:true,moving:false,at:now,credit:.02};return {ok:true,explorer:pose(world.explorers[p.id]),discoveryXP:discoverZone(p,zoneOf(world,world.explorers[p.id]))}
 }
 if(!e?.active||!zone)return bad('Enter the custom world first.');
 if(event==='leave'){fishCancel(p,now);e.active=false;e.moving=false;e.at=now;return {ok:true}}
 if(event==='move'){
  if(e.teleportId&&data?.teleportId!==e.teleportId)return {...bad('Location changed.'),customCorrection:pose(e)};
  if(!validPoint(data)||!directions.has(data.facing)||data.zone!==e.zone||Boolean(data.room)!==Boolean(e.room)||data.room&&data.room!==e.room)return bad('Invalid destination.');
  // Token-bucket speed limit: no fresh additive slack on repeated rapid requests.
  const hasPath=Array.isArray(data.path),factor=maimModifiers(p).speedFactor,budget=Math.min((hasPath?.23:.13)*factor,(e.credit??.02)+.20*factor*Math.min(hasPath?2:1.3,Math.max(0,(now-e.at)/1000)));
  if(data.path!==undefined&&(!hasPath||!data.path.length||data.path.length>48||data.path.some(q=>!Array.isArray(q)||q.length!==2||!validPoint({x:q[0],y:q[1]}))||data.path.at(-1)[0]!==data.x||data.path.at(-1)[1]!==data.y))return {...bad('Movement blocked.'),customCorrection:pose(e)};
  const route=hasPath?data.path:[[data.x,data.y]],room=e.room?roomOf(zone,e):null,safe=(a,b)=>room?roomPath(room,a,b):clearWorldPath(zone,a,b);
  let prev={x:e.x,y:e.y},step=0,pixels=0;for(const [x,y] of route){const dest={x,y};step+=distance(prev,dest);pixels+=Math.hypot((x-prev.x)*640,(y-prev.y)*440);if(step>budget+1e-7||!(safe(prev,dest)||(safe(prev,{x,y:prev.y})&&safe({x,y:prev.y},dest))||(safe(prev,{x:prev.x,y})&&safe({x:prev.x,y},dest))))return {...bad('Movement blocked.'),customCorrection:pose(e)};prev=dest}
  travel(p,pixels);
  if(p.fishing&&Math.hypot(data.x*640-p.fishing.originX,data.y*440-p.fishing.originY)>8)fishCancel(p,now);
  Object.assign(e,point(data),{facing:data.facing,moving:!!data.moving&&step>.0001,at:now,credit:budget-step});if(!p.ghost&&activeBigotTax(p,now)===2&&now-(e.lastAvoidance||0)>=350){e.lastAvoidance=now;applyCustomWorldConduct(world,e,'avoid',now)}return {ok:true,explorer:pose(e)}
 }
 if(event==='door'){
  if(e.room){if(e.y<.78||Math.abs(e.x-.5)>.17)return bad('Walk to the exit.');const b=zone.buildings.find(b=>b.id===e.room);fishCancel(p,now);Object.assign(e,b.door,{room:null,at:now,credit:.02,moving:false});return {ok:true,explorer:pose(e)}}
  const b=zone.buildings.find(b=>b.id===data?.id);if(!b||distance(e,b.door)>.055||!clearWorldPath(zone,e,b.door))return bad('Walk closer to the door.');
  fishCancel(p,now);Object.assign(e,b.interior.spawn,{room:b.id,at:now,credit:.02,moving:false});return {ok:true,explorer:pose(e)}
 }
 if(event==='portal'){
  if(e.room)return bad('Leave the building first.');const portal=zone.portals.find(q=>q.id===data?.id);if(!portal||distance(e,portal)>.065||!clearWorldPath(zone,e,portal))return bad('Walk closer to the portal.');
  const dest=world.zones.find(z=>z.id===portal.destination),back=dest?.portals.find(q=>q.destination===zone.id);if(!dest||!back)return bad('Destination unavailable.');
  fishCancel(p,now);Object.assign(e,{zone:dest.id,room:null,x:back.x,y:back.y,at:now,credit:.02,moving:false});return {ok:true,explorer:pose(e),notice:dest.name,discoveryXP:discoverZone(p,dest)}
 }
 if(event==='fishing'){
  if(e.room||!canWalkZone(zone,e.x,e.y))return bad('Walk to a waterfront outside.');
  const where=customFishLocation(e);let r;if(data?.kind==='start')r=fishStartAt(p,where,customFishingSpot(zone,e.x,e.y),now,roll,makeId());else if(data?.kind==='reel')r=awardAnglerCollection(p,catchFishAt(p,where,data.id,now,roll),awardXP);else if(data?.kind==='cancel')r=fishCancel(p,now);else return bad('Choose a fishing action.');
  return r.error?r:{ok:true,...r,explorer:pose(e,{[p.id]:p})}
 }
 if(event==='talk'){
  if(e.room){const room=roomOf(zone,e),resident=room&&customResidentPosition(room,world,now);if(!resident||distance(e,resident)>(activeBigotTax(p,now)===2?.20:.09)||!roomPath(room,e,resident))return bad('Move closer to the resident.');const rebuke=conductDialogue(p,room.id,now),lesson=rebuke?null:learnNpc(p,room.resident.role);return {ok:true,message:rebuke||'Welcome to '+room.name+'.',kind:distance(e,resident)<=.09?room.kind:null,lesson}}
  const n=zone.npcs.find(n=>n.id===data?.id),npc=n&&customNpcPosition(n,world,now);if(!n||distance(e,npc)>(activeBigotTax(p,now)===2?.20:.07)||!clearWorldPath(zone,e,npc))return bad('Move closer to the resident.');const rebuke=conductDialogue(p,n.id,now),lesson=rebuke?null:learnNpc(p,n.role);return {ok:true,message:n.name+': '+(rebuke||n.dialogue),lesson}
 }
 if(event==='loot'){
  if(p.ghost)return bad('Ghosts cannot collect treasure.');const room=e.room?roomOf(zone,e):null,cache=cacheSites(zone,room).find(c=>c.id===data?.id);if(!cache)return bad('No cache here.');
  if(distance(e,cache)>.075||!(room?roomPath(room,e,cache):clearWorldPath(zone,e,cache)))return bad('Move closer to the cache.');
  p.claimedLoot??=[];if(p.claimedLoot.includes(cache.id))return bad('This cache has already been opened.');if(p.claimedLoot.length>=5000)return bad('Cache history is full.');
  p.claimedLoot.push(cache.id);const rewards=cacheReward(cache.id,world,zone.id),parts=[];for(const [key,n] of Object.entries(rewards)){if(key==='gold'){p.gold+=n;parts.push(n+' GP')}else if(key==='xp'){awardXP(p,n);parts.push(n+' XP')}else if(ITEMS[key]||gearInfo(key)){addItem(p,key,n);parts.push((gearInfo(key)?.name||ITEMS[key].name)+' ×'+n)}}
  return {ok:true,lootId:cache.id,rewards,message:'Found '+parts.join(' · ')};
 }
 if(event==='service'){if(!e.room||p.ghost)return bad('Enter the building before using its services.');const room=roomOf(zone,e),resident=room&&customResidentPosition(room,world,now);if(!serviceSiteMatches(data?.expectedSite,room?.id))return bad(MERCHANT_MOVED);if(!resident||distance(e,resident)>.09||!roomPath(room,e,resident))return bad('Walk closer to the resident.');if(!String(data?.id||'').startsWith('sell:')&&(!quoteMatches(data?.priceMultiplier,multiplier)||!taxQuoteMatches(data?.taxFactor,p,now)))return bad('Prices changed. Review the new prices.');const r=service(p,room.kind,data?.id,room.serviceKey,now,multiplier,Math.random,1,{fishingShop:customFishingShop(zone,room),quotedUnitPrice:data?.quotedUnitPrice});if(r.error)return r;return {ok:true,...r}}
 return bad('Unknown custom world action.')
}
