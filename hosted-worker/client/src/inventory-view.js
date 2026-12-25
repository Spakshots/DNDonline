// Inventory stays usable while the player walks, receives items, or takes
// damage. Reconcile keyed controls instead of deleting the focused menu.
import {ITEMS,itemRestriction} from '../../shared/rules.js';
import {gearInfo,equipmentFor,armorClass} from '../../shared/equipment.js';
import {itemDisclosure,stackLabel,resetInventoryDisclosures} from './item-icons.js';
import {equipmentComparison} from './gear-comparison.js';
import {itemHealingTraits,itemSearchTags} from './item-search-tags.js';
const el=(name,cls,text)=>{const n=document.createElement(name);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const button=(label,fn)=>{const b=el('button',null,label);b.type='button';b.onclick=fn;return b};
export function inventoryCategory(key){
 if(gearInfo(key))return 'gear';
 const item=ITEMS[key];
 return item&&(item.food||item.hunger||item.dice||item.heal||item.healBonus||item.damage||/potion|tonic|salve|elixir|medicine/i.test(item.name||''))?'consumables':'supplies';
}
const norm=s=>String(s??'').normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim().replace(/\s+/g,' ');
export function inventoryMatches(key,query='',category='all',label=''){
 const item=ITEMS[key],gear=gearInfo(key),words=norm(query).split(' ').filter(Boolean);
 // Multiple overlapping views: a fish can restore HP and hunger, but
 // only non-food restorative items are valid one-action combat potions.
 const {heals,combatHealing}=itemHealingTraits(item);
 if(category==='healing'){if(!heals)return false}
 else if(category==='combat-healing'){if(!combatHealing)return false}
 else if(category!=='all'&&inventoryCategory(key)!==category)return false;
 const text=norm([item?.name,gear?.name,item?.description,gear?.rarity,item?.rarity,gear?.slot,key,label,itemSearchTags(item)].filter(Boolean).join(' '));
 return words.every(w=>text.includes(w));
}
export function createInventoryView({list,gold,slots,ac,drawPreview,request,search,category,clearSearch,resultCount}){
 let owner=null,readOnly=false,goldDisclosure=null,previewKey='',records=new Map(),slotRecords=new Map(),query='',filter='all';
 function applyFilter(){
  let n=0;for(const [key,r] of records){const visible=inventoryMatches(key,query,filter);r.row.hidden=!visible;if(visible)n++}
  if(clearSearch)clearSearch.hidden=!query;
  if(resultCount)resultCount.textContent=query||filter!=='all'?n+' of '+records.size+' item types'+(!n?' · No matches':''):records.size+' item type'+(records.size===1?'':'s');
 }
 function resetFilters(){query='';filter='all';if(search)search.value='';if(category)category.value='all';applyFilter()}
 if(search)search.oninput=()=>{query=search.value;list.scrollTop=0;applyFilter()};
 if(category)category.onchange=()=>{filter=category.value;list.scrollTop=0;applyFilter()};
 if(clearSearch)clearSearch.onclick=()=>{query='';if(search){search.value='';search.focus()}list.scrollTop=0;applyFilter()};
 function reset(id){owner=id;records.clear();slotRecords.clear();goldDisclosure=null;previewKey='';list.replaceChildren();gold.replaceChildren();slots.replaceChildren();resetFilters()}
 function make(key){
  const row=el('div','item-row');row.dataset.item=key;
  const disclosure=itemDisclosure(key,'','inventory');row.append(disclosure);
  const kind=readOnly?null:ITEMS[key]?'use':gearInfo(key)?'equip':null,control=kind?button(kind==='use'?'Use':'Equip',()=>request(kind==='use'?'use-item':'equip-gear',kind==='use'?{id:key}:{key})):null;
  if(control)row.append(control);
  return {row,disclosure,control,kind};
 }
 function render(p,{inspect=false}={}){
  if(!p)return;if(owner!==p.id||readOnly!==inspect){readOnly=inspect;reset(p.id)}
  const eq=equipmentFor(p),entries=Object.entries(p.inventory||{}).filter(([,qty])=>qty>0),keys=new Set(entries.map(([key])=>key)),scroll=list.scrollTop;
  for(const [key,r] of records)if(!keys.has(key)){r.row.remove();records.delete(key)}
  // Gift mode owns the same list temporarily. Reattach the unchanged
  // inventory nodes after close, without retaining gift-mode controls.
  const existing=new Set([...records.values()].map(r=>r.row));if(Array.from(list.children).some(n=>!existing.has(n))||!records.size)list.replaceChildren();
  if(!entries.length){const empty=readOnly?'This pack is empty.':'Your pack is empty.';if(list.textContent!==empty)list.textContent=empty}
  else for(let i=0;i<entries.length;i++){
   const [key,qty]=entries[i];let r=records.get(key);if(!r){r=make(key);records.set(key,r)}
   const gear=gearInfo(key),restriction=itemRestriction(p,key),worn=!!gear&&eq[gear.slot]===key;
   r.disclosure.updateDisclosure(stackLabel(ITEMS[key]?.name||gear?.name||key,qty),restriction);r.disclosure.updateComparison(gear?equipmentComparison(p,key):null);
   if(r.control){const label=r.kind==='use'?'Use':worn?'Equipped':'Equip';if(r.control.textContent!==label)r.control.textContent=label;r.control.disabled=!!restriction||worn;r.control.title=restriction||''}
   if(list.children[i]!==r.row)list.insertBefore(r.row,list.children[i]||null);
  }
  applyFilter();if(list.scrollTop!==scroll)list.scrollTop=scroll;
  if(!goldDisclosure){goldDisclosure=itemDisclosure('gold','0 GP','currency');gold.replaceChildren(goldDisclosure)}
  goldDisclosure.updateDisclosure((p.gold||0)+' GP','');
  const armor='AC '+armorClass(p);if(ac.textContent!==armor)ac.textContent=armor;
  const pk=JSON.stringify([p.race,eq]);if(pk!==previewKey){previewKey=pk;drawPreview(p,eq)}
  for(const [slot,label] of [['weapon','Weapon'],['armor','Armor'],['shield','Shield']]){
   const key=eq[slot]||null,prior=slotRecords.get(slot);if(prior?.key===key)continue;
   const row=el('div','equip-slot');row.append(el('strong',null,label));
   let disclosure=null;if(key){disclosure=itemDisclosure(key,gearInfo(key)?.name||key,'equipped:'+slot);row.append(disclosure);if(!readOnly)row.append(button('Unequip',()=>request('equip-gear',{slot,remove:true})))}
   else row.append(el('small',null,'Empty'));
   if(prior)prior.row.replaceWith(row);else slots.append(row);slotRecords.set(slot,{key,row,disclosure});
  }
 }
 function resetSession(){resetFilters();resetInventoryDisclosures();for(const record of records.values())record.disclosure.closeDisclosure();for(const record of slotRecords.values())record.disclosure?.closeDisclosure();goldDisclosure?.closeDisclosure();list.scrollTop=0;list.scrollLeft=0}
 return {render,resetSession};
}
