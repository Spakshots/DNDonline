// Presentation only. All original service IDs, quotes, quantities, equipment
// and authoritative eligibility checks remain unchanged.
import {gearInfo} from '/shared/equipment.js';
import {ITEMS,sellPrice} from '/shared/rules.js';
import {itemSearchTags} from './item-search-tags.js';
export const MERCHANT_TABS=Object.freeze([
 {key:'buy',label:'Buy'},{key:'craft',label:'Craft & upgrade'},{key:'services',label:'Services'},{key:'sell',label:'Sell'}
]);
const GROUPS=['Weapons','Armor & shields','Food & drink','Potions & remedies','Tools & supplies','Local signature craft','Upgrade equipment','Activities & commissions','Other services','Your sellable items'];
export function merchantOptionTab(o){
 if(o?.forge||o?.signature)return 'craft';
 if(o?.gear||o?.item||o?.id==='buy-ration'||o?.id==='buy-potion')return 'buy';
 return 'services';
}
function optionGroup(o){
 const tab=merchantOptionTab(o);
 if(tab==='craft')return o.signature?'Local signature craft':'Upgrade equipment';
 if(tab==='services')return /^(regional:|quest$)/.test(o.id)?'Activities & commissions':'Other services';
 if(o.gear)return gearInfo(o.gear)?.slot==='weapon'?'Weapons':'Armor & shields';
 const item=ITEMS[o.item];
 if(o.id==='buy-ration'||item?.food||item?.hunger)return 'Food & drink';
 if(o.id==='buy-potion'||item?.dice||item?.heal||item?.healBonus||/potion|tonic|elixir|salve|medicine/i.test(o.name))return 'Potions & remedies';
 return 'Tools & supplies';
}
export function merchantCatalog(kind,options=[],inventory={}){
 const sections={buy:[],craft:[],services:[],sell:[]};
 for(const o of options){
  const item=ITEMS[o.item]||(o.id==='buy-potion'?ITEMS.potion:o.id==='buy-ration'?ITEMS.ration:null);
  sections[merchantOptionTab(o)].push({kind:'option',group:optionGroup(o),value:o,name:o.name,search:[o.name,o.desc,o.materialSummary,o.gear,o.item,itemSearchTags(item)].filter(Boolean).join(' ')});
 }
 if(kind==='shop')for(const [key,n] of Object.entries(inventory||{})){
  if(!Number.isFinite(n)||n<=0||sellPrice(key)===null)continue;
  const name=ITEMS[key]?.name||gearInfo(key)?.name||key;
  sections.sell.push({kind:'sell',group:'Your sellable items',key,name,count:n,search:[name,itemSearchTags(ITEMS[key])].filter(Boolean).join(' ')});
 }
 const tabs=MERCHANT_TABS.filter(t=>sections[t.key].length>0||(t.key==='sell'&&kind==='shop')).map(t=>({...t,count:sections[t.key].length}));
 return {tabs,sections,defaultTab:tabs[0]?.key||'services'};
}
function norm(s){return String(s??'').normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim().replace(/\s+/g,' ')}
export function merchantView(catalog,tab,query=''){
 const active=catalog.tabs.some(t=>t.key===tab)?tab:catalog.defaultTab,source=catalog.sections[active]||[],terms=norm(query).split(' ').filter(Boolean);
 const rows=source.filter(r=>terms.every(t=>norm(r.search).includes(t)));
 const groups=GROUPS.flatMap(name=>{const list=rows.filter(r=>r.group===name);return list.length?[{name,rows:list}]:[]});
 return {active,groups,rows,matching:rows.length,total:source.length,quantity:active==='buy'||active==='sell'};
}
