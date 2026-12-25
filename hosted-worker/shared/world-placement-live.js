import {worldLocations,teleportSpots,canStand,zoneInfo} from './map.js';
import {clearWorldPath} from './campaign-world.js';
import {roomPath} from './campaign-world-session.js';
import {ITEMS,addItem} from './rules.js';
import {BASE_GEAR,gearKey,gearInfo} from './equipment.js';
import {PLAN_TYPES} from './world-draft.js';
import {objectiveTransition} from './campaign-objectives.js';
import {ENEMY_PRESETS,encounterTransition,difficultyStats} from './encounter.js';
const norm=s=>String(s||'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
const bad=error=>({error});
export const customObjectiveSite=(zone,room)=>'custom:'+zone+(room?':'+room:'');
export function placementSites(s){
 const ws=s.customWorld,rename=s.locationNames||{},base=worldLocations().map(z=>({id:z.id,key:z.id,label:rename[z.id]||z.name,aliases:[z.name,rename[z.id],z.id].filter(Boolean)}));
 return [...base,...(ws?.zones||[]).flatMap(z=>[{id:customObjectiveSite(z.id),key:'custom:'+ws.revision+':'+z.id+':',label:z.name,aliases:[z.name],zone:z.id},...(z.buildings||[]).map(b=>({id:customObjectiveSite(z.id,b.id),key:'custom:'+ws.revision+':'+z.id+':'+b.id,label:z.name+' / '+b.name,aliases:[b.name,z.name+' / '+b.name],zone:z.id,room:b.id}))])]
}
const placementRef=(kind,entry)=>JSON.stringify([kind,norm(entry.name),norm(entry.location)]);
function placementRows(s){
 const sites=placementSites(s),seen=new Set();
 return PLAN_TYPES.flatMap(kind=>(s.worldDraft?.plan?.[kind]?.entries||[]).flatMap(entry=>{
  const ref=placementRef(kind,entry);if(seen.has(ref))return [];seen.add(ref);
  return [{ref,kind,name:entry.name,location:entry.location,choices:sites.filter(z=>z.aliases.some(x=>norm(x)===norm(entry.location))).map(({id,label})=>({id,label})),used:(s.placementLive||[]).find(r=>r.ref===ref)?.type||null}]
 }))
}
const itemChoices=()=>[...Object.entries(ITEMS).map(([id,v])=>({id,name:v.name})),...Object.keys(BASE_GEAR).flatMap(base=>['common','rare','epic'].map(t=>({id:gearKey(base,t),name:t==='common'?base:base+' · '+t})))].sort((a,b)=>a.name.localeCompare(b.name));
function participants(s,actor,live,includeHost){
 const a=Object.values(s.players).filter(p=>p.hp>0&&!p.ghost&&(p.id===actor||live.has(p.id)));
 const req=a.filter(p=>p.id!==actor||includeHost).map(p=>p.id);return req.length?req:a.some(p=>p.id===actor)?[actor]:[]
}
function anchor(s,site){if(!site.zone)return teleportSpots(site.id,1)?.[0]||null;
 const z=s.customWorld.zones.find(v=>v.id===site.zone),room=site.room&&z?.buildings.find(b=>b.id===site.room);return room?room.interior?.spawn:z?.spawn||null;
}
function builtClear(site,from,to){
 const n=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/5));
 for(let j=0;j<=n;j++)if(!canStand(from.x+(to.x-from.x)*j/n,from.y+(to.y-from.y)*j/n,site))return false;return true
}
function location(s,id){
 const p=s.players[id],x=s.customWorld?.explorers?.[id];
 if(!p||p.ghost||!p.hp||p.ferryTransit||s.board.explorers?.[id]||s.board.encounter?.members?.includes(id)||s.board.round&&s.board.objects.some(o=>o.ownerId===id))return null;
 if(!x?.active)return {key:p.zone,x:p.x,y:p.y};
 const z=s.customWorld.zones.find(v=>v.id===x.zone);if(!z)return null;
 const room=x.room&&z.buildings.find(b=>b.id===x.room);
 return {key:'custom:'+s.customWorld.revision+':'+z.id+':'+(x.room||''),x:x.x,y:x.y,zone:z,room:room?.interior}
}
function cacheState(s,id,cache){
 const here=location(s,id);if(!here||cache.paused===true||cache.claimed.length>0)return null;
 let key=cache.key,to=cache.anchor;
 if(here.zone&&key!==here.key){
  const moved=placementSites(s).find(x=>x.key===here.key&&norm(x.label)===norm(cache.siteLabel));
  if(moved){key=moved.key;to=anchor(s,moved)}
 }
 if(!to||key!==here.key)return null;
 const dx=(to.x-here.x)*(here.zone?640:1),dy=(to.y-here.y)*(here.zone?440:1),distance=Math.hypot(dx,dy);
 const near=distance<=45&&(here.zone?(here.room?roomPath(here.room,here,to):clearWorldPath(here.zone,here,to)):builtClear(here.key,here,to));
 return {id:cache.id,name:cache.name,near,direction:Math.abs(dx)>Math.abs(dy)?(dx>0?'east':'west'):(dy>0?'south':'north')}
}
export function nearbyPlacementCaches(s,id){return (s.placementLive||[]).filter(v=>v.type==='item').flatMap(v=>cacheState(s,id,v)||[])}
export function claimPlacementCache(s,id,cacheId){
 const p=s.players[id],cache=(s.placementLive||[]).find(v=>v.type==='item'&&v.id===cacheId),view=cache&&cacheState(s,id,cache);
 if(cache&&cache.claimed.length>0)return bad('This cache has already been opened by the party.');
 if(!p||!view?.near)return bad('Find this cache in its assigned location first.');
 if((p.inventory?.[cache.item]||0)>=999)return bad('Inventory limit reached.');
 addItem(p,cache.item);cache.claimed.push(id);return {message:cache.name+' · Found '+(gearInfo(cache.item)?.name||ITEMS[cache.item]?.name||'an item')+'.',item:cache.item}
}
const field=(value,limit)=>typeof value==='string'?value.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,limit):'';
function livePlacements(s,sites){
 return (s.placementLive||[]).flatMap(p=>{
  if(p.type==='item'){const site=sites.find(x=>x.key===p.key)||sites.find(x=>x.zone&&x.label===p.siteLabel);return [{id:p.id,type:p.type,name:p.name,siteId:site?.id||'',siteLabel:p.siteLabel,paused:p.paused===true,claimed:p.claimed.length,reward:gearInfo(p.item)?.name||ITEMS[p.item]?.name||p.item}]}
  const q=(s.campaignObjectives||[]).find(x=>x.id===p.id),step=q?.steps[0];return q?[{id:p.id,type:p.type,name:q.title,description:q.description,siteId:step?.location||'',closed:q.closed===true}]:[]
 })
}
export function dmPlacementTransition(s,actor,live,d,uuid,roll,now=Date.now()){
 const rows=placementRows(s);
 if(d?.action==='list'){
  const sites=placementSites(s),liveRows=livePlacements(s,sites);
  return {list:true,rows,liveRows,sites:liveRows.length?sites.map(({id,label})=>({id,label})):[],items:itemChoices(),enemies:Object.entries(ENEMY_PRESETS).map(([id,v])=>({id,name:v.name}))};
 }
 if(d?.action==='edit-live'){
  const entry=(s.placementLive||[]).find(v=>v.id===d.id);
  if(!entry)return bad('This live placement was not found.');
  const name=field(d.name,70),site=placementSites(s).find(v=>v.id===d.siteId);
  if(!name||!site)return bad('Enter a name and select an available location.');
  if(entry.type==='quest')return objectiveTransition(s.campaignObjectives,s.players,{action:'revise-placement',id:entry.id,title:name,description:d.description,siteId:site.id,label:'Travel to '+site.label},s.customWorld,now);
  if(entry.type!=='item'||typeof d.paused!=='boolean')return bad('Choose whether this cache is paused.');
  const point=anchor(s,site);if(!point)return bad('This location has no accessible cache site.');
  Object.assign(entry,{name,key:site.key,siteLabel:site.label,anchor:{x:point.x,y:point.y},paused:d.paused});
  return {message:d.paused?'Cache paused. Claim history was kept.':'Cache updated. Claim history was kept.'};
 }
 if(d?.action!=='activate')return bad('Unknown placement action.');
 const row=rows.find(r=>r.ref===d.ref),site=row?.choices.some(z=>z.id===d.siteId)&&placementSites(s).find(z=>z.id===d.siteId);
 if(!row||!site)return bad('Save the plan and choose a matching location first.');
 const list=s.placementLive||[];if(row.used)return bad('This placement is already active.');
 if(row.kind==='boss'){
  const required=participants(s,actor,live,d.includeHost===true);if(!required.length)return bad('At least one living online character must rally.');
  if(!Object.hasOwn(ENEMY_PRESETS,d.preset))return bad('Choose a creature preset.');
  const b=s.board,staged={...b},stats=difficultyStats(d.preset);
  const setup=encounterTransition(staged,s.players,actor,true,'save',{name:row.name,notes:s.worldDraft.plan.boss.notes,difficulty:5,enemies:[{name:row.name,preset:d.preset,...stats}]},uuid,roll);if(setup.error)return setup;
  const queue=encounterTransition(staged,s.players,actor,true,'queue',{draftId:staged.encounterDraft.id},uuid,roll,{key:site.key,label:site.label,required,authoredBoss:true,biome:site.room?'interior':site.zone?s.customWorld.zones.find(z=>z.id===site.zone)?.biome:zoneInfo(site.id)?.biome});if(queue.error)return queue;
  b.encounter=staged.encounter;return {encounter:row.name,message:'Rally staged at '+site.label+'.'}
 }
 if(list.length>=72)return bad('Campaign placement limit reached.');
 const id=uuid();
 if(row.kind==='quest'){
  const quests=s.campaignObjectives||[],r=objectiveTransition(quests,s.players,{action:'create',id,title:row.name,description:d.description,scope:'party',steps:[{label:'Travel to '+site.label,location:site.id}]},s.customWorld,now);
  if(r.error)return r;s.campaignObjectives=quests;list.push({ref:row.ref,type:'quest',id});s.placementLive=list;return r
 }
 const gear=gearInfo(d.item);if(!Object.hasOwn(ITEMS,d.item)&&(!gear||gear.rarity==='mythic'))return bad('Choose a supply or non-Legendary gear.');
 const point=anchor(s,site);if(!point)return bad('This location has no accessible cache site.');
 list.push({ref:row.ref,type:'item',id,name:row.name,item:d.item,key:site.key,siteLabel:site.label,anchor:{x:point.x,y:point.y},claimed:[]});s.placementLive=list;
 return {message:'Cache placed at '+site.label+'.'}
}
