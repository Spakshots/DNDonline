// Separate campaign-scoped explorer state. Inventories and stats are shared
// with the established realm; positions and doors never overwrite it.
import {compileCampaignWorld,canWalkZone,clearWorldPath,customNpcPosition} from './campaign-world.js';
import {equipmentFor} from './equipment.js';
import {service,learnNpc,conductDialogue,travel,quoteMatches,taxQuoteMatches,activeBigotTax} from './rules.js';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),point=p=>({x:p.x,y:p.y}),bad=error=>({error});
const validPoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;
const directions=new Set(['down','up','left','right']);
function zoneOf(world,e){return world.zones.find(z=>z.id===e.zone)}
function roomOf(z,e){return z?.buildings.find(b=>b.id===e.room)?.interior}
export const roomWalk=(room,x,y)=>!!room&&x>=.09&&x<=.91&&y>=.11&&y<=.94&&!room.furniture.some(r=>x>=r.x-.018&&x<=r.x2+.018&&y>=r.y-.018&&y<=r.y2+.018);
export const roomPath=(room,a,b)=>{const n=Math.max(1,Math.ceil(distance(a,b)/.008));for(let i=0;i<=n;i++)if(!roomWalk(room,a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;return true};
function locationValid(world,e){const z=e&&zoneOf(world,e);return !!(z&&validPoint(e)&&(e.room?roomWalk(roomOf(z,e),e.x,e.y):canWalkZone(z,e.x,e.y)))}
const pose=(e,players)=>({id:e.id,name:players?.[e.id]?.name??e.name,race:players?.[e.id]?.race??e.race,equipment:equipmentFor(players?.[e.id]||{}),zone:e.zone,room:e.room,x:e.x,y:e.y,facing:e.facing,moving:!!e.moving,active:!!e.active});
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
export function customWorldLayout(world){return world?{title:world.title,revision:world.revision,start:world.start,zones:world.zones.map(z=>({...z,npcs:z.npcs.map(({dialogue,...n})=>n)})),generatedAt:world.generatedAt}:null}
export function publicCustomWorld(world,id,live=new Set(),players={}){
 if(!world)return null;const me=world.explorers?.[id]||null;
 return {title:world.title,revision:world.revision,start:world.start,me:me?pose(me,players):null,peers:me?.active?Object.values(world.explorers||{}).filter(e=>e.id!==id&&e.active&&live.has(e.id)&&e.zone===me.zone&&e.room===me.room&&!(players[e.id]?.ghost??e.ghost)).map(e=>pose(e,players)):[]}
}
export function customWitnesses(world,id,now=Date.now()){
 const e=world?.explorers?.[id];if(!e?.active)return [];const z=zoneOf(world,e);if(!z)return [];
 if(e.room){const room=roomOf(z,e);return room&&distance(e,room.resident)<=.18?[room.id]:[]}
 return z.npcs.filter(n=>distance(e,customNpcPosition(n,world,now))<=.19).map(n=>n.id)
}
export function customExplorerEvent(world,p,event,data,now=Date.now(),multiplier=1){
 if(!world||!p)return bad('No custom world has been published.');
 world.explorers??={};
 const e=world.explorers[p.id],zone=e&&zoneOf(world,e);
 if(event==='enter'){
  const first=world.zones.find(z=>z.id===world.start);if(!first)return bad('World unavailable.');
  const saved=locationValid(world,e);
  world.explorers[p.id]={...(saved?e:{id:p.id,zone:first.id,room:null,...first.spawn,facing:'down'}),name:p.name,race:p.race,ghost:!!p.ghost,active:true,moving:false,at:now,credit:.02};return {ok:true,explorer:pose(world.explorers[p.id])}
 }
 if(!e?.active||!zone)return bad('Enter the custom world first.');
 if(event==='leave'){e.active=false;e.moving=false;e.at=now;return {ok:true}}
 if(event==='move'){
  if(!validPoint(data)||!directions.has(data.facing)||data.zone!==e.zone||Boolean(data.room)!==Boolean(e.room)||data.room&&data.room!==e.room)return bad('Invalid destination.');
  // Token-bucket speed limit: no fresh additive slack on repeated rapid requests.
  const budget=Math.min(.13,(e.credit??.02)+.20*Math.min(1.3,Math.max(0,(now-e.at)/1000))),step=distance(e,data);
  if(step>budget+1e-7||!(e.room?roomPath(roomOf(zone,e),e,data):clearWorldPath(zone,e,data)))return {...bad('Movement blocked.'),customCorrection:pose(e)};
  travel(p,Math.hypot((data.x-e.x)*640,(data.y-e.y)*440));
  Object.assign(e,point(data),{facing:data.facing,moving:!!data.moving&&step>.0001,at:now,credit:budget-step});return {ok:true,explorer:pose(e)}
 }
 if(event==='door'){
  if(e.room){if(e.y<.78||Math.abs(e.x-.5)>.17)return bad('Walk to the exit.');const b=zone.buildings.find(b=>b.id===e.room);Object.assign(e,b.door,{room:null,at:now,credit:.02,moving:false});return {ok:true,explorer:pose(e)}}
  const b=zone.buildings.find(b=>b.id===data?.id);if(!b||distance(e,b.door)>.055||!clearWorldPath(zone,e,b.door))return bad('Walk closer to the door.');
  Object.assign(e,b.interior.spawn,{room:b.id,at:now,credit:.02,moving:false});return {ok:true,explorer:pose(e)}
 }
 if(event==='portal'){
  if(e.room)return bad('Leave the building first.');const portal=zone.portals.find(q=>q.id===data?.id);if(!portal||distance(e,portal)>.065||!clearWorldPath(zone,e,portal))return bad('Walk closer to the portal.');
  const dest=world.zones.find(z=>z.id===portal.destination),back=dest?.portals.find(q=>q.destination===zone.id);if(!dest||!back)return bad('Destination unavailable.');
  Object.assign(e,{zone:dest.id,room:null,x:back.x,y:back.y,at:now,credit:.02,moving:false});return {ok:true,explorer:pose(e),notice:dest.name}
 }
 if(event==='talk'){
  if(e.room){const room=roomOf(zone,e);if(!room||distance(e,room.resident)>(activeBigotTax(p,now)===2?.20:.09)||!roomPath(room,e,room.resident))return bad('Move closer to the resident.');const rebuke=conductDialogue(p,room.id,now),lesson=rebuke?null:learnNpc(p,room.resident.role);return {ok:true,message:rebuke||'Welcome to '+room.name+'.',kind:distance(e,room.resident)<=.09?room.kind:null,lesson}}
  const n=zone.npcs.find(n=>n.id===data?.id),npc=n&&customNpcPosition(n,world,now);if(!n||distance(e,npc)>(activeBigotTax(p,now)===2?.20:.07)||!clearWorldPath(zone,e,npc))return bad('Move closer to the resident.');const rebuke=conductDialogue(p,n.id,now),lesson=rebuke?null:learnNpc(p,n.role);return {ok:true,message:n.name+': '+(rebuke||n.dialogue),lesson}
 }
 if(event==='service'){if(!e.room||p.ghost)return bad('Enter the building before using its services.');const room=roomOf(zone,e);if(!room||distance(e,room.resident)>.09||!roomPath(room,e,room.resident))return bad('Walk closer to the resident.');if(!String(data?.id||'').startsWith('sell:')&&(!quoteMatches(data?.priceMultiplier,multiplier)||!taxQuoteMatches(data?.taxFactor,p,now)))return bad('Prices changed. Review the new prices.');const r=service(p,room.kind,data?.id,room.serviceKey,now,multiplier);if(r.error)return r;return {ok:true,...r}}
 return bad('Unknown custom world action.')
}
