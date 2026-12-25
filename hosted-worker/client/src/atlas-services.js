import {zoneInfo,interiorServicePoint} from '/shared/map.js';
import {ITEMS,merchantProfile,servicesFor} from '/shared/rules.js';
import {knownRouteDistances} from './known-atlas-routes.js';
import {itemHealingTraits,itemSearchTags} from './item-search-tags.js';
import {regionalOptions} from '/shared/regional-services.js';
import {PACK_UPGRADES_PER_VENDOR,stableAnimals} from '/shared/companions.js';

const base={
 inn:['Inn','Meals and overnight rest'],
 shop:['Merchant','Provisions and equipment'],
 temple:['Temple','Healing'],
 study:['Study','Local lore'],
 hall:['Hall','Exploration commission'],
 home:['Residence','A place to catch your breath']
};
const label=(id,names)=>names[id]||zoneInfo(id)?.name||id;
// seenLocations is the server's physical visit ledger, not a list of all
// landmarks on the map. The directory deliberately omits undiscovered interiors,
// even in a discovered town. Listings describe services, never guaranteed stock.
export function knownServices(profile,current,names={}){
 const visited=new Set([...(profile?.visited||[]),...(profile?.seenLocations||[]),profile?.zone,current].filter(Boolean));
 const distance=knownRouteDistances(profile,current);
 return [...visited].flatMap(id=>{
  const z=zoneInfo(id),kind=z?.building?.kind;
  const handlers=stableAnimals(id).length;
  if(handlers){
   const available=profile?.packUpgradeDirectory?.[id];
   const status=Number.isSafeInteger(available?.remaining)&&available?.total===handlers*PACK_UPGRADES_PER_VENDOR
    ?available.remaining+' of '+available.total+' pack upgrades remaining':'Two pack upgrades per handler';
   return [{id,parent:id,name:label(id,names),town:label(id,names),category:'Stable handlers',description:'Buy or adopt companions; expand travel pack storage.',regional:[handlers+' '+(handlers===1?'handler':'handlers'),status],searchTags:available?.total===handlers*PACK_UPGRADES_PER_VENDOR&&available?.remaining===0?[]:['pack upgrades available'],here:id===current,steps:distance.get(id)??null}];
  }
  if(z?.biome!=='interior'||!base[kind]||!interiorServicePoint(id))return [];
  const regional=regionalOptions(id).filter(o=>o.id!=='regional:complete').map(o=>o.name.replace(/^(Buy |Accept · )/,''));
  const merchant=merchantProfile(id);
  if(kind==='home'&&!regional.length)return [];
  const [category,description]=base[kind];
  const stock=merchant?servicesFor(kind,id).map(row=>ITEMS[row.item||(row.id==='buy-potion'?'potion':row.id==='buy-ration'?'ration':'')]).filter(Boolean):[];
  const healing=stock.some(item=>itemHealingTraits(item).heals);
  const searchTags=stock.flatMap(item=>[item.name,itemSearchTags(item)]);
  if(healing)regional.push('HP recovery supplies');
  if(kind==='inn'||kind==='temple'||kind==='home')searchTags.push('heal healing health hp recovery rest restore');
  if(kind==='inn')regional.push('HP recovery and overnight rest');
  return [{id,parent:z.parent,name:label(id,names),town:label(z.parent,names),category:merchant?.role||category,description:merchant?.specialty||description,regional,searchTags,here:id===current,steps:distance.get(id)??null}];
 }).sort((a,b)=>Number(b.here)-Number(a.here)||((a.steps??Infinity)-(b.steps??Infinity))||a.town.localeCompare(b.town)||a.name.localeCompare(b.name));
}
export function serviceDistanceLabel(entry){return entry.here?'You are here':entry.steps===null?'Route not explored':Number.isInteger(entry.steps)?entry.steps+' '+(entry.steps===1?'crossing':'crossings')+' away':''}
export function serviceSummary(entry){return [entry.town!==entry.name?entry.town:null,entry.description,...(entry.category==='Stable handlers'?entry.regional:[])].filter(Boolean).join(' · ')}
export function filterKnownServices(entries,query=''){
 const terms=String(query).toLowerCase().trim().split(/\s+/).filter(Boolean);
 return entries.filter(e=>{const searchable=[e.name,e.town,e.category,e.description,...e.regional,...(e.searchTags||[])].join(' ').toLowerCase();return terms.every(t=>searchable.includes(t))});
}
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
// Retain the actual search element across live atlas updates, including its
// cursor and keyboard focus. A changed discovery or pack allowance only updates
// the results; a route-pin or unrelated refresh never clears a typed query.
const serviceViews=new WeakMap();
export function renderKnownServices(container,profile,current,names,onSelect){
 const entries=knownServices(profile,current,names),key=JSON.stringify(entries);
 let view=serviceViews.get(container);
 if(!view||!container.contains(view.input)){
  const wasOpen=container.open,oldQuery=container.querySelector('input')?.value||'';
  const summary=el('summary',''),help=el('small','atlas-service-instructions','Closest by explored crossings first. Prices and available stock may change.'),list=el('div','atlas-service-list'),input=el('input','atlas-service-search');
  input.type='search';input.placeholder='Search smithy, healing, pack storage…';input.setAttribute('aria-label','Search known services');input.value=oldQuery;
  const count=el('small','atlas-service-instructions');count.setAttribute('role','status');
  container.replaceChildren(summary,help,input,count,list);container.open=wasOpen;
  view={summary,list,input,count,entries:[],key:null,select:null};serviceViews.set(container,view);
  input.addEventListener('input',()=>drawServiceResults(view,false));
 }
 view.select=onSelect;
 if(view.key===key)return;
 view.key=key;view.entries=entries;view.summary.textContent='Known services · '+entries.length;
 drawServiceResults(view,true);
}
function drawServiceResults(view,preserve){
 const {entries,input,count,list}=view,scroll=preserve?list.scrollTop:0;
 const focused=preserve&&list.contains(document.activeElement)?document.activeElement?.dataset?.serviceId:null;
 const filtered=filterKnownServices(entries,input.value);count.textContent=filtered.length+' of '+entries.length+' known services';list.replaceChildren();
 let nextFocus=null;
 if(!filtered.length)list.append(el('p','atlas-service-empty',entries.length?'No matching services. Try another search.':'Visit towns, inns, shops or temples to record their services here.'));
 for(const entry of filtered){
  const card=el('button','atlas-service-card'),head=el('span','atlas-service-head'),title=el('strong','',entry.name),kind=el('small','',entry.category);
  card.type='button';card.dataset.serviceId=entry.id;head.append(title);if(entry.category.toLowerCase()!==entry.name.toLowerCase())head.append(kind);card.append(head);const location=[entry.town!==entry.name?entry.town:null,serviceDistanceLabel(entry)].filter(Boolean).join(' · ');if(location)card.append(el('span','atlas-service-location',location));card.append(el('span','atlas-service-copy',entry.description));
  if(entry.regional.length)card.append(el('span','atlas-service-regional',entry.regional.join(' · ')));
  card.onclick=()=>view.select?.(entry);list.append(card);if(focused===entry.id)nextFocus=card;
 }
 if(focused)(nextFocus||input).focus?.({preventScroll:true});
 list.scrollTop=scroll;
}

// Explicit service shortcuts prefill only this directory, leaving normal atlas opens fresh.
export function openKnownServiceSearch(container,query){
 const input=container?.querySelector('input');
 if(!input)return false;
 container.open=true;input.value=query;input.dispatchEvent(new Event('input',{bubbles:true}));
 container.scrollIntoView?.({block:'start'});input.focus?.({preventScroll:true});return true;
}
