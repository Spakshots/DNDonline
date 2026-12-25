import {validateWorldAtlas,proposeAtlasMarkers} from './world-atlas.js';
// Deterministic, bounded extraction of game-data labels, not instructions.
// Unrecognized prose is never executed and is not automatically persisted.
export const DRAFT_BIOMES=['coast','mediterranean','jungle','pine','snow','swamp','desert','dungeon','city'];
export const BUILDING_KINDS=['home','inn','shop','temple','hall','study'];
const clean=(s,n)=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):'';
const key=s=>s.toLowerCase().replace(/\s+/g,' ').trim();
function zoneId(name){let v=2166136261;for(const c of key(name))v=Math.imul(v^c.charCodeAt(0),16777619);return 'zone-'+(v>>>0).toString(16)}
const line=(v)=>v.replace(/[\r\n|]/g,' ').trim();
export const PLAN_TYPES=['quest','boss','item'];
export const blankWorldPlan=()=>Object.fromEntries(PLAN_TYPES.map(k=>[k,{entries:[],notes:''}]));
export function worldPlanLines(plan){return PLAN_TYPES.flatMap(k=>{const sec=plan?.[k];return [...(sec?.entries||[]).slice(0,24).map(e=>[line(clean(e.name,70)),line(clean(e.location,70))]).filter(([n,l])=>n&&l).map(([n,l])=>k+': '+n+' | '+l),...(sec?.notes?[k+' notes: '+line(clean(sec.notes,600))]:[])]})}
export function replaceWorldPlan(source,plan){return [...String(source||'').split(/\r?\n/).filter(l=>!/^\s*(?:#{1,6}\s+|[-*]\s+)?(?:quest|boss|item)(?: notes)?\s*:/i.test(l)),...worldPlanLines(plan)].join('\n').trim()}
export function worldPlanFromForm(form){const plan=blankWorldPlan();for(const k of PLAN_TYPES){const n=form.getAll('plan-'+k+'-name'),l=form.getAll('plan-'+k+'-location');if(n.length!==l.length||n.length>24)return null;for(let i=0;i<n.length;i++){const a=line(clean(n[i],70)),b=line(clean(l[i],70));if(!a&&!b)continue;if(!a||!b)return null;plan[k].entries.push({name:a,location:b})}plan[k].notes=clean(form.get('plan-'+k+'-notes'),600)}return plan}
export function planPlacementWarnings(plan,zones){const names=(zones||[]).flatMap(z=>[key(z.name),...(z.buildings||[]).flatMap(b=>[key(b.name),key(z.name+' / '+b.name)])]);return PLAN_TYPES.flatMap(k=>(plan?.[k]?.entries||[]).flatMap(e=>{const n=names.filter(v=>v===key(e.location)).length;return n===1?[]:[k[0].toUpperCase()+k.slice(1)+' “'+e.name+'” has '+(n?'an ambiguous':'an unmatched')+' location: '+e.location]}))}
export function parseWorldOutline(source){
 const out={title:'Campaign world',zones:[],unrecognized:0,unresolved:[],truncated:false,plan:blankWorldPlan()};
 const text=typeof source==='string'?source.slice(0,24000):'';if(typeof source==='string'&&source.length>24000)out.truncated=true;
 let current=null;const zone=(name,biome='mediterranean')=>{const prior=out.zones.find(z=>key(z.name)===key(name));if(prior)return prior;if(out.zones.length>=8){out.truncated=true;return null}const z={id:zoneId(name),name,biome:DRAFT_BIOMES.includes(biome)?biome:'mediterranean',description:'',buildings:[],npcs:[],links:[]};out.zones.push(z);return z};
 for(const full of text.split(/\r?\n/).slice(0,500)){
  const raw=full.trim();if(!raw)continue;
  const planned=/^(?:#{1,6}\s+|[-*]\s+)?(quest|boss|item)( notes)?\s*:\s*(.+)$/i.exec(raw);
  if(planned){const sec=out.plan[planned[1].toLowerCase()];if(planned[2])sec.notes=clean(planned[3],600);else{const [a,b]=planned[3].split('|').map(v=>clean(v,70));if(a&&b){if(sec.entries.length<24)sec.entries.push({name:a,location:b});else out.truncated=true}else out.unrecognized++}continue}
  const m=/^(?:#{1,6}\s+|[-*]\s+)?(world|campaign|zone|location|biome|description|notes|building|npc|portal|link)\s*:\s*(.{1,900})$/i.exec(raw);if(!m){out.unrecognized++;continue}
  const type=m[1].toLowerCase(),parts=m[2].split('|').map(v=>clean(v,450)),name=clean(parts[0],70);
  if(!name){out.unrecognized++;continue}
  if(type==='world'||type==='campaign'){out.title=name;continue}
  if(type==='zone'||type==='location'){current=zone(name,key(parts[1]||''));if(current&&parts[2])current.description=clean(parts[2],400);continue}
  if(!current){out.unrecognized++;continue}
  if(type==='biome'){if(DRAFT_BIOMES.includes(key(name)))current.biome=key(name);else out.unrecognized++;continue}
  if(type==='description'||type==='notes'){current.description=clean(m[2],400);continue}
  if(type==='building'){if(current.buildings.length>=20){out.truncated=true;continue}if(current.buildings.some(b=>key(b.name)===key(name)))continue;const kind=key(parts[1]||'home');current.buildings.push({name,kind:BUILDING_KINDS.includes(kind)?kind:'home',description:clean(parts[2],300)});continue}
  if(type==='npc'){if(current.npcs.length>=20){out.truncated=true;continue}if(current.npcs.some(n=>key(n.name)===key(name)))continue;current.npcs.push({name,role:clean(parts[1],35)||'Resident',dialogue:clean(parts[2],320)});continue}
  if(type==='portal'||type==='link'){if(current.links.length>=8){out.truncated=true;continue}if(!current.links.some(n=>key(n)===key(name)))current.links.push(name)}
 }
 for(const z of out.zones)for(const to of z.links)if(!out.zones.some(v=>key(v.name)===key(to)&&v.id!==z.id))out.unresolved.push({from:z.name,to});
 return out
}
export function formatOutline(out){
 return ['World: '+line(out.title),...(out.zones||[]).flatMap(z=>['','Zone: '+line(z.name)+' | '+z.biome,...(z.description?['Description: '+line(z.description)]:[]),...z.buildings.map(b=>'Building: '+line(b.name)+' | '+b.kind+(b.description?' | '+line(b.description):'')),...z.npcs.map(n=>'NPC: '+line(n.name)+' | '+line(n.role)+(n.dialogue?' | '+line(n.dialogue):'')),...z.links.map(l=>'Portal: '+line(l))]),...worldPlanLines(out.plan)].join('\n')
}
const num=n=>Number.isFinite(n)&&n>=0&&n<=1;
function rect(v,withLabel){if(!v||![v.x,v.y,v.x2,v.y2].every(num))return null;const x=Math.min(v.x,v.x2),y=Math.min(v.y,v.y2),x2=Math.max(v.x,v.x2),y2=Math.max(v.y,v.y2);return x2-x>=.008&&y2-y>=.008?{x,y,x2,y2,...(withLabel?{label:clean(v.label,70)||'Unlabeled structure'}:{})}:null}
export function validateDraftGeometry(buildings,blocks){
 if(!Array.isArray(buildings)||!Array.isArray(blocks)||buildings.length>40||blocks.length>120)return null;
 const a=buildings.map(b=>rect(b,true)),b=blocks.map(x=>{const r=rect(x,false);return r?{...r,kind:'water'}:null});if(a.some(x=>!x)||b.some(x=>!x))return null;return {buildings:a,blocks:b}
}
export function saveWorldDraft(previous,source,at=Date.now()){
 const out=parseWorldOutline(source);if(!out.zones.length&&!worldPlanLines(out.plan).length&&!previous?.plan)return {error:'Add a Zone or a placement plan first.'};
 const zones=out.zones.map(z=>{const old=previous?.zones?.find(p=>p.id===z.id&&key(p.name)===key(z.name));return {...z,...(old?.map?{map:old.map}:{})}});
 const atlas=previous?.atlas&&(validateWorldAtlas(zones,previous.atlas.mapId,previous.atlas.markers)||{mapId:previous.atlas.mapId,markers:proposeAtlasMarkers(zones)});
 return {draft:{title:out.title,zones,source:formatOutline(out),unresolved:out.unresolved,plan:out.plan,updatedAt:at,...(atlas?{atlas}:{})},warning:out.truncated?'Some limits were reached. Review the draft.':out.unrecognized?out.unrecognized+' unlabeled lines were not saved. Review and label any missing details.':''}
}
export function attachWorldDraftMap(draft,zoneId,mapId,buildings,blocks,at=Date.now()){
 if(!draft||!draft.zones.some(z=>z.id===zoneId))return {error:'Save the draft outline and choose a zone first.'};
 if(typeof mapId!=='string'||!/^[a-f0-9]{64}$/.test(mapId))return {error:'Invalid stored map.'};
 const shapes=validateDraftGeometry(buildings,blocks);if(!shapes)return {error:'Invalid or oversized map geometry.'};
 return {draft:{...draft,updatedAt:at,zones:draft.zones.map(z=>z.id!==zoneId?z:{...z,map:{mapId,...shapes}})}}
}

// A conservative import assist for ordinary campaign notes. It suggests only
// names actually present in the uploaded text; still requires DM review/save.
// Never evaluates commands, URLs or directions embedded in the document.
export function inferWorldOutline(source){
 const original=parseWorldOutline(source);if(original.zones.length)return {...original,inferred:false};
 const lines=String(source||'').slice(0,24000).split(/\r?\n/).slice(0,500),zones=[],unknown=[];
 const biome=v=>/\b(?:harbou?r|coast(?:al)?|island|beach|port|sea|seaside)\b/i.test(v)?'coast':/\b(?:jungle|rainforest|tropical)\b/i.test(v)?'jungle':/\b(?:snow|glacier|frost|winter|arctic|tundra)\b/i.test(v)?'snow':/\b(?:swamp|marsh|bog|wetlands)\b/i.test(v)?'swamp':/\b(?:desert|dunes|oasis|sand)\b/i.test(v)?'desert':/\b(?:pine|forest|woods|woodland)\b/i.test(v)?'pine':/\b(?:dungeon|crypt|catacomb|cavern|ruins)\b/i.test(v)?'dungeon':/\b(?:city|capital|metropolis)\b/i.test(v)?'city':/\b(?:village|town|settlement|countryside|mediterranean|region|valley)\b/i.test(v)?'mediterranean':null;
 const kind=v=>/\b(?:inn|tavern|lodge|hostel)\b/i.test(v)?'inn':/\b(?:market|shop|forge|blacksmith|trading post|store)\b/i.test(v)?'shop':/\b(?:chapel|temple|shrine|sanctuary|church)\b/i.test(v)?'temple':/\b(?:hall|palace|guild|keep|castle)\b/i.test(v)?'hall':/\b(?:library|archive|school|academy|study)\b/i.test(v)?'study':/\b(?:house|home|cottage|hut|residence)\b/i.test(v)?'home':null;
 const blocked=/^(?:notes?|rules?|overview|setting|background|history|lore|plot|characters?|npcs?|buildings?|locations?|areas?|regions?|settlements?|encounters?|quests?|items?|rewards?|inventory|maps?|connections?|portals?|travel|objectives?|appendix|contents|table of contents|introduction|session notes?)\b/i;
 const safeName=n=>n&&!blocked.test(n)&&n.length<=70&&!/[{}<>\[\]\/\\=@#]/.test(n)&&n.split(/\s+/).length<=8&&/[A-Za-z]/.test(n)&&!/[.!?]$/.test(n);
 const cleanName=n=>clean(n.replace(/^\s*(?:#{1,6}\s*|[-*•]\s*|\d+[.)]\s*)/,'').replace(/^[“"']|[”"']$/g,''),70);
 let title=original.title,section='',current=null;
 for(const [index,full] of lines.entries()){const raw=full.trim();if(!raw)continue;
  const text=raw.replace(/^#{1,6}\s*|^[-*•]\s*|^\d+[.)]\s*/,'').trim(),isHeading=/^#{1,6}\s|^\d+[.)]\s/.test(raw),isBullet=/^[-*•]\s/.test(raw);
  const sub=/^(?:campaign|adventure|world|title)\s*:\s*(.+)$/i.exec(text);if(sub&&safeName(cleanName(sub[1]))){title=cleanName(sub[1]);continue}
  if(/^#\s+/.test(raw)&&!current&&safeName(text)){title=text;continue}
  if(/^(?:locations?|areas?|regions?|settlements?)\s*:?$/i.test(text)){section='locations';current=null;continue}
  if(/^(?:buildings?|points of interest|shops?|landmarks?)\s*:?$/i.test(text)){section='buildings';continue}
  if(/^(?:npcs?|characters?|residents?|inhabitants?)\s*:?$/i.test(text)){section='npcs';continue}
  if(/^(?:connections?|portals?|travel routes?)\s*:?$/i.test(text)){section='links';continue}
  if(/^(?:notes?|description|background|lore)\s*:?$/i.test(text)){section='description';continue}
  // Structured headings: "Cypress Grove — pine forest", "Harbor (coast)".
  const pair=/^(.{1,70}?)\s*(?:\s+[—–-]\s+|:\s+|\s*\()(.{1,120}?)\)?$/.exec(text),name=cleanName(pair?pair[1]:text),descriptor=pair?.[2]||'',zoneType=biome(descriptor||name),structureType=kind(descriptor||name);
  const explicit=/^(building|npc|portal|link|description|notes)\s*:\s*(.+)$/i.exec(text);
  if(current&&explicit){const [first,second='',third='']=explicit[2].split('|').map(s=>clean(s,450)),v=explicit[1].toLowerCase();
   if(v==='building'&&safeName(first)&&current.buildings.length<20){current.buildings.push({name:first,kind:BUILDING_KINDS.includes(key(second))?key(second):kind(first)||'home',description:clean(third,300)});continue}
   if(v==='npc'&&safeName(first)&&current.npcs.length<20){current.npcs.push({name:first,role:clean(second,35)||'Resident',dialogue:clean(third,320)});continue}
   if(v==='portal'||v==='link'){if(safeName(first))current.links.push(first);continue}
   if(v==='description'||v==='notes'){current.description=clean(explicit[2],400);continue}
  }
  const next=lines.slice(index+1,index+4).find(v=>v.trim())?.trim()||'',plainHeading=zoneType&&!structureType&&safeName(name)&&/^[A-Z][A-Za-z'’]*(?:\s+[A-Z][A-Za-z'’]*){0,5}$/.test(name)&&/^(?:buildings?|points of interest|npcs?|characters?|residents?|description|notes)\s*:?$/i.test(next);
  const loc=/^(?:settlement|area|region|location|city|town|village)\s*:\s*(.+)$/i.exec(text);
  const isLocation=(section==='locations'&&(isBullet||isHeading||pair||zoneType)||isHeading&&zoneType&&!structureType||loc||plainHeading||(pair&&zoneType&&!structureType&&section!=='description'&&section!=='npcs'&&section!=='links'));
  if(isLocation){const n=cleanName(loc?.[1]||name);if(safeName(n)&&zones.length<8){current=zones.find(z=>key(z.name)===key(n));if(!current){current={name:n,biome:zoneType||biome(n)||'mediterranean',buildings:[],npcs:[],links:[],description:''};zones.push(current)}section=section==='locations'&&isBullet?'locations':'';continue}}
  if(!current){unknown.push(text);continue}
  if((section==='buildings'||isBullet||isHeading)&&structureType&&safeName(name)&&current.buildings.length<20){if(!current.buildings.some(b=>key(b.name)===key(name)))current.buildings.push({name,kind:structureType,description:pair?clean(descriptor,300):''});continue}
  const npc=/^(.{1,70}?)\s+(?:[—–-]\s+)(.{1,100})$/.exec(text);const role=(npc?.[2]||descriptor).match(/\b(?:merchant|shopkeeper|innkeeper|priest|scholar|guard|blacksmith|traveler|scout|guide|resident|steward|ranger|healer)\b/i);
  if((section==='npcs'||isBullet)&&role&&safeName(name)&&current.npcs.length<20){current.npcs.push({name,role:role[0][0].toUpperCase()+role[0].slice(1).toLowerCase(),dialogue:clean((npc?.[2]||descriptor).match(/(?:dialogue|says)\s*:\s*(.+)$/i)?.[1]||'',320)});continue}
  if(section==='links'||/^connects? to\s*:/i.test(text)){const values=text.replace(/^connects? to\s*:/i,'').split(/[,;]/).map(cleanName).filter(safeName);current.links.push(...values.slice(0,8));continue}
  if((section==='description'||!section)&&text.length>28&&current.description.length<300&&!blocked.test(text)&&!isHeading){current.description=clean([current.description,text].filter(Boolean).join(' '),400);continue}
  unknown.push(text);
 }
 if(!zones.length)return {...original,inferred:false};
 for(const z of zones){
  z.links=[...new Set(z.links)].filter(n=>zones.some(q=>q!==z&&key(q.name)===key(n))).slice(0,8);
 }
 const formatted=formatOutline({title,zones,plan:original.plan});return {...parseWorldOutline(formatted),inferred:true,unrecognized:unknown.length,source:formatted};
}

export function attachWorldDraftAtlas(previous,source,mapId,markers,at=Date.now()){
 const r=saveWorldDraft(previous,source,at);if(r.error)return r;const atlas=validateWorldAtlas(r.draft.zones,mapId,markers);if(!atlas)return {error:'Place a separate marker for each named location.'};return {...r,draft:{...r.draft,atlas}};
}
