// Distinct regional crafting, server-authoritative inventory transformation.
// No durability or Mythic crafting. Existing equipment never changes automatically.
import {REGIONAL_CRAFTS,CRAFT_MATERIAL_NAMES} from './regional-craft-data.js';
import {gearInfo,gearKey,equipmentFor} from './equipment.js';
const workshops=Object.freeze({
 'interior:emberhaven:3':{tiers:['common'],slots:['weapon'],name:'Harbor steelwork'},
 'interior:frostfall:1':{tiers:['common','rare'],slots:['weapon','armor','shield'],name:'Frostforge tempering'},
 'interior:district:cinderfall-forge:0':{tiers:['common','rare'],slots:['weapon','armor','shield'],name:'Cinderfall volcanic tempering'},
 'interior:highspire:3':{tiers:['common','rare'],slots:['weapon','armor','shield'],name:'Master smithing'},
 'interior:sunstone:3':{tiers:['common'],bases:['Dagger','Rapier','Scimitar'],name:'Glass-inlaid blades'},
 'interior:verdant:4':{tiers:['common'],bases:['Leather Armor','Studded Leather Armor','Hide Armor'],name:'Rainleaf leatherwork'}
});
function signatureOption(zone,p){
 const r=REGIONAL_CRAFTS[zone];if(!r||!p)return null;
 const input=gearKey(r.base,r.inputRarity),output=gearKey(r.name,r.rarity),have=p.inventory||{},count=have[input]||0;
 const parts=[gearInfo(input).name+' ('+Math.min(1,count)+'/1)',...Object.entries(r.materials).map(([key,n])=>CRAFT_MATERIAL_NAMES[key]+' ('+Math.min(have[key]||0,n)+'/'+n+')')];
 const missing=Object.entries(r.materials).filter(([k,n])=>(have[k]||0)<n).map(([k,n])=>n+' × '+CRAFT_MATERIAL_NAMES[k]);
 const blocked=p.ghost?'Ghost mode cannot craft equipment.':count<1?'Bring one '+gearInfo(input).name+'.':count===1&&Object.values(equipmentFor(p)).includes(input)?'Unequip this item first.':missing.length?'Missing '+missing.join(', ')+'.':(have[output]||0)>=999?'Inventory limit reached.':'';
 return {id:'signature:'+r.id,name:'Craft '+gearInfo(output).name,desc:r.description+' Consumes '+gearInfo(input).name+' and '+Object.entries(r.materials).map(([k,n])=>n+' × '+CRAFT_MATERIAL_NAMES[k]).join(', ')+'.',price:r.price,forge:true,signature:true,input,output,icon:output,materials:r.materials,materialSummary:parts.join(' · '),blocked};
}
export function forgeOptions(zone,p){
 if(!p)return [];
 const w=Object.hasOwn(workshops,zone)?workshops[zone]:null;
 const ordinary=w?Object.entries(p.inventory||{}).flatMap(([key,count])=>{
  const g=gearInfo(key);if(!g||!(count>0)||!w.tiers.includes(g.rarity)||!(w.slots?.includes(g.slot)||w.bases?.includes(g.base)))return [];
  const next=g.rarity==='common'?'rare':'epic',output=gearKey(g.variant||g.base,next),price=Math.ceil(g.price*(next==='rare'?1.6:3.5))+3;
  const equipped=count===1&&Object.values(equipmentFor(p)).includes(key);
  return [{id:'forge:'+key,name:'Upgrade '+g.name+' → '+gearInfo(output).name,desc:w.name+' · consumes one '+g.name+' and upgrades its rarity to '+next+'.',price,forge:true,input:key,output,icon:output,blocked:equipped?'Unequip this item first.':(p.inventory[output]||0)>=999?'Inventory limit reached.':''}];
 }):[];
 const signature=signatureOption(zone,p);return signature?[signature,...ordinary]:ordinary;
}
export function forgeItem(p,option,price){
 if(!option?.forge)return {error:'This workshop cannot produce that upgrade.'};
 if(p.ghost)return {error:'Ghost mode cannot upgrade equipment.'};
 if(option.blocked)return {error:option.blocked};
 if(!(p.inventory[option.input]>0)||p.gold<price)return {error:'Missing equipment or gold.'};
 // Do not change equipped items; the player chooses when to equip the result.
 if(p.inventory[option.input]===1&&Object.values(equipmentFor(p)).includes(option.input))return {error:'Unequip this item first.'};
 if((p.inventory[option.output]||0)>=999)return {error:'Inventory limit reached.'};
 const materials=Object.entries(option.materials||{});if(materials.some(([k,n])=>!Number.isInteger(n)||n<=0||!(p.inventory[k]>=n)))return {error:'Missing crafting materials.'};
 for(const [key,n] of materials){p.inventory[key]-=n;if(!p.inventory[key])delete p.inventory[key]}
 p.inventory[option.input]--;if(!p.inventory[option.input])delete p.inventory[option.input];p.inventory[option.output]=(p.inventory[option.output]||0)+1;p.gold-=price;
 return {message:'Forged '+gearInfo(option.output).name,gear:option.output,forged:true};
}
