// Deterministic, bounded extraction of game-data labels, not instructions.
// Unrecognized prose is never executed and is not automatically persisted.
export const DRAFT_BIOMES=['coast','mediterranean','jungle','pine','snow','swamp','desert','dungeon','city'];
export const BUILDING_KINDS=['home','inn','shop','temple','hall','study'];
const clean=(s,n)=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):'';
const key=s=>s.toLowerCase().replace(/\s+/g,' ').trim();
function zoneId(name){let v=2166136261;for(const c of key(name))v=Math.imul(v^c.charCodeAt(0),16777619);return 'zone-'+(v>>>0).toString(16)}
const line=(v)=>v.replace(/[\r\n|]/g,' ').trim();
export function parseWorldOutline(source){
 const out={title:'Campaign world',zones:[],unrecognized:0,unresolved:[],truncated:false};
 const text=typeof source==='string'?source.slice(0,24000):'';if(typeof source==='string'&&source.length>24000)out.truncated=true;
 let current=null;const zone=(name,biome='mediterranean')=>{const prior=out.zones.find(z=>key(z.name)===key(name));if(prior)return prior;if(out.zones.length>=8){out.truncated=true;return null}const z={id:zoneId(name),name,biome:DRAFT_BIOMES.includes(biome)?biome:'mediterranean',description:'',buildings:[],npcs:[],links:[]};out.zones.push(z);return z};
 for(const full of text.split(/\r?\n/).slice(0,500)){
  const raw=full.trim();if(!raw)continue;
  const m=/^(?:#{1,6}\s+|[-*]\s+)?(world|campaign|zone|location|biome|description|building|npc|portal|link)\s*:\s*(.{1,900})$/i.exec(raw);if(!m){out.unrecognized++;continue}
  const type=m[1].toLowerCase(),parts=m[2].split('|').map(v=>clean(v,450)),name=clean(parts[0],70);
  if(!name){out.unrecognized++;continue}
  if(type==='world'||type==='campaign'){out.title=name;continue}
  if(type==='zone'||type==='location'){current=zone(name,key(parts[1]||''));if(current&&parts[2])current.description=clean(parts[2],400);continue}
  if(!current){out.unrecognized++;continue}
  if(type==='biome'){if(DRAFT_BIOMES.includes(key(name)))current.biome=key(name);else out.unrecognized++;continue}
  if(type==='description'){current.description=clean(m[2],400);continue}
  if(type==='building'){if(current.buildings.length>=20){out.truncated=true;continue}if(current.buildings.some(b=>key(b.name)===key(name)))continue;const kind=key(parts[1]||'home');current.buildings.push({name,kind:BUILDING_KINDS.includes(kind)?kind:'home',description:clean(parts[2],300)});continue}
  if(type==='npc'){if(current.npcs.length>=20){out.truncated=true;continue}if(current.npcs.some(n=>key(n.name)===key(name)))continue;current.npcs.push({name,role:clean(parts[1],35)||'Resident',dialogue:clean(parts[2],320)});continue}
  if(type==='portal'||type==='link'){if(current.links.length>=8){out.truncated=true;continue}if(!current.links.some(n=>key(n)===key(name)))current.links.push(name)}
 }
 for(const z of out.zones)for(const to of z.links)if(!out.zones.some(v=>key(v.name)===key(to)&&v.id!==z.id))out.unresolved.push({from:z.name,to});
 return out
}
export function formatOutline(out){
 return ['World: '+line(out.title),...(out.zones||[]).flatMap(z=>['','Zone: '+line(z.name)+' | '+z.biome,...(z.description?['Description: '+line(z.description)]:[]),...z.buildings.map(b=>'Building: '+line(b.name)+' | '+b.kind+(b.description?' | '+line(b.description):'')),...z.npcs.map(n=>'NPC: '+line(n.name)+' | '+line(n.role)+(n.dialogue?' | '+line(n.dialogue):'')),...z.links.map(l=>'Portal: '+line(l))])].join('\n')
}
const num=n=>Number.isFinite(n)&&n>=0&&n<=1;
function rect(v,withLabel){if(!v||![v.x,v.y,v.x2,v.y2].every(num))return null;const x=Math.min(v.x,v.x2),y=Math.min(v.y,v.y2),x2=Math.max(v.x,v.x2),y2=Math.max(v.y,v.y2);return x2-x>=.008&&y2-y>=.008?{x,y,x2,y2,...(withLabel?{label:clean(v.label,70)||'Unlabeled structure'}:{})}:null}
export function validateDraftGeometry(buildings,blocks){
 if(!Array.isArray(buildings)||!Array.isArray(blocks)||buildings.length>40||blocks.length>120)return null;
 const a=buildings.map(b=>rect(b,true)),b=blocks.map(x=>rect(x,false));if(a.some(x=>!x)||b.some(x=>!x))return null;return {buildings:a,blocks:b}
}
export function saveWorldDraft(previous,source,at=Date.now()){
 const out=parseWorldOutline(source);if(!out.zones.length)return {error:'Add at least one Zone: name line.'};
 const zones=out.zones.map(z=>{const old=previous?.zones?.find(p=>p.id===z.id&&key(p.name)===key(z.name));return {...z,...(old?.map?{map:old.map}:{})}});
 return {draft:{title:out.title,zones,source:formatOutline(out),unresolved:out.unresolved,updatedAt:at},warning:out.truncated?'Some limits were reached. Review the draft.':out.unrecognized?out.unrecognized+' unlabeled lines were not saved. Review and label any missing details.':''}
}
export function attachWorldDraftMap(draft,zoneId,mapId,buildings,blocks,at=Date.now()){
 if(!draft||!draft.zones.some(z=>z.id===zoneId))return {error:'Save the draft outline and choose a zone first.'};
 if(typeof mapId!=='string'||!/^[a-f0-9]{64}$/.test(mapId))return {error:'Invalid stored map.'};
 const shapes=validateDraftGeometry(buildings,blocks);if(!shapes)return {error:'Invalid or oversized map geometry.'};
 return {draft:{...draft,updatedAt:at,zones:draft.zones.map(z=>z.id!==zoneId?z:{...z,map:{mapId,...shapes}})}}
}
