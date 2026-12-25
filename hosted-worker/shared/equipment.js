import {REGIONAL_CRAFT_GEAR} from './regional-craft-data.js';
import {MONSTER_GEAR} from './monster-loot.js';
import {maimModifiers,effectiveSpeed} from './maim.js';
// Lightweight, server-authoritative equipment for the pixel realm.
// Armor and weapon base numbers are adapted from SRD 5.2.1 (CC BY 4.0).
// Four rarity tiers, instant out-of-combat equipment, unlimited ammo, prices and
// strict trained-armor rule are this game's homebrew adaptations.
export const RARITIES=Object.freeze({common:{label:'Common',bonus:0,color:'#ffffff'},rare:{label:'Rare',bonus:1,color:'#84c5ff'},epic:{label:'Epic',bonus:2,color:'#d4a3ff'},mythic:{label:'Legendary',bonus:3,color:'#ffc95d'}});
const weapon=(die,ability,range,price,twoHanded=false,martial=false)=>({slot:'weapon',die,ability,range,price,twoHanded,martial});
const armor=(category,ac,price,requiredStrength=0)=>({slot:'armor',category,ac,price,requiredStrength});
export const BASE_GEAR=Object.freeze({
 Greataxe:weapon(12,'STR',5,14,true,true),Rapier:weapon(8,'finesse',5,12,false,true),Mace:weapon(6,'STR',5,7),
 Quarterstaff:weapon(6,'STR',5,4),Longsword:weapon(8,'STR',5,10,false,true),Longbow:weapon(8,'DEX',150,13,true,true),Dagger:weapon(4,'finesse',5,5),
 'Leather Armor':armor('light',11,8),'Studded Leather Armor':armor('light',12,15),
 'Hide Armor':armor('medium',12,10),'Chain Shirt':armor('medium',13,17),'Scale Mail':armor('medium',14,24),'Half Plate':armor('medium',15,38),
 'Ring Mail':armor('heavy',14,18),'Chain Mail':armor('heavy',16,32,13),'Splint Armor':armor('heavy',17,44,15),'Plate Armor':armor('heavy',18,60,15),
 Shield:{slot:'shield',category:'shield',ac:2,price:8},
 Warhammer:weapon(8,'STR',5,16,false,true),Greatsword:weapon(12,'STR',5,24,true,true),Spear:weapon(6,'STR',5,8),Scimitar:weapon(6,'finesse',5,14,false,true),Shortbow:weapon(6,'DEX',80,10,true)
});
const mod=x=>Math.floor((Number(x??10)-10)/2);
const rank={light:1,medium:2,heavy:3};
const armorTraining={Fighter:3,Paladin:3,Barbarian:2,Cleric:2,Druid:2,Ranger:2,Bard:1,Rogue:1,Warlock:1,Monk:0,Sorcerer:0,Wizard:0};
const classWeapon={Barbarian:'Greataxe',Bard:'Rapier',Cleric:'Mace',Druid:'Quarterstaff',Fighter:'Longsword',Monk:'Quarterstaff',Paladin:'Longsword',Ranger:'Longbow',Rogue:'Dagger',Sorcerer:'Dagger',Warlock:'Quarterstaff',Wizard:'Quarterstaff'};
const classes=p=>Object.keys(p?.classes||{[p?.className||'Fighter']:1});
export function gearInfo(key){
 if(typeof key!=='string'||key.length>80)return null;
 const [identity,tier,...extra]=key.split(':'),monster=Object.hasOwn(MONSTER_GEAR,identity)?MONSTER_GEAR[identity]:null,regional=Object.hasOwn(REGIONAL_CRAFT_GEAR,identity)?REGIONAL_CRAFT_GEAR[identity]:null,variant=monster||regional,base=variant?.base||identity;
 if(extra.length||!Object.hasOwn(BASE_GEAR,base)||tier&&!Object.hasOwn(RARITIES,tier)||tier==='common')return null;
 const rarity=tier||'common',def=BASE_GEAR[base],r=RARITIES[rarity];
 return {...def,key,base,rarity,bonus:r.bonus,name:identity+(r.bonus?' +'+r.bonus:''),...(variant?{variant:identity,description:variant.description}:{}),...(monster?{monsterPreset:monster.preset,monsterAccent:monster.accent,monsterDark:monster.dark,monsterLight:monster.light}:{}),...(regional?{regionalCraft:regional.id,regionalAccent:regional.accent,regionalDark:regional.dark,regionalLight:regional.light}:{})}
}
export function gearKey(base,rarity='common'){return rarity==='common'?base:base+':'+rarity}
export function armorEligible(p,gear){
 if(!gear)return false;if(gear.slot==='weapon')return true;
 const trained=Math.max(0,...classes(p).map(c=>armorTraining[c]||0));
 return gear.slot==='shield'?trained>=2:trained>=(rank[gear.category]||99)
}
export function weaponTrained(p,gear){
 if(!gear?.martial)return true;
 return classes(p).some(c=>['Fighter','Paladin','Barbarian','Ranger'].includes(c)||classWeapon[c]===gear.base||c==='Rogue'&&['Rapier'].includes(gear.base))
}
// Existing characters retain the starter weapon they already own. Missing armor
// stays empty until found or purchased; no migration or automatic inventory grants.
export function equipmentFor(p){
 if(!p)return {weapon:null,armor:null,shield:null};
 const legacy=classWeapon[p.className]||null, def={weapon:legacy&&p.inventory?.[legacy]?legacy:null,armor:null,shield:null};
 const given=p.equipment&&typeof p.equipment==='object'?p.equipment:def,output={};
 for(const slot of ['weapon','armor','shield']){
  const key=given[slot],g=gearInfo(key);output[slot]=g?.slot===slot&&(p.inventory?.[key]||0)>0?key:null
 }
 if(gearInfo(output.weapon)?.twoHanded)output.shield=null;
 return output
}
export function startingEquipment(p){
 const eq=equipmentFor(p);
 // A reasonable basic starter set, not the full official class equipment package.
 if(armorEligible(p,BASE_GEAR['Leather Armor'])){p.inventory['Leather Armor']=(p.inventory['Leather Armor']||0)+1;eq.armor='Leather Armor'}
 p.equipment=eq;return eq
}
export function equipGear(p,key,slot,remove=false){
 const eq=equipmentFor(p);
 if(remove){
  if(!['weapon','armor','shield'].includes(slot))return {error:'Invalid equipment slot.'};
  if(!eq[slot])return {error:'Nothing equipped there.'};
  const old=gearInfo(eq[slot]);eq[slot]=null;p.equipment=eq;return {message:'Unequipped '+old.name}
 }
 const gear=gearInfo(key);
 if(!gear||!(p.inventory?.[key]>0))return {error:'You do not own this equipment.'};
 if(!armorEligible(p,gear))return {error:'Your class is not trained for this armor or shield.'};
 if(gear.slot==='shield'&&gearInfo(eq.weapon)?.twoHanded)return {error:'Unequip the two-handed weapon first.'};
 if(gear.slot==='weapon'&&gear.twoHanded&&eq.shield)return {error:'Unequip the shield first.'};
 eq[gear.slot]=key;p.equipment=eq;return {message:'Equipped '+gear.name}
}
export function armorClass(p){
 const eq=equipmentFor(p),armor=gearInfo(eq.armor),shield=gearInfo(eq.shield),dex=mod(p?.abilities?.DEX);
 let ac=10+dex;
 if(armor&&armorEligible(p,armor)){ac=armor.ac+armor.bonus+(armor.category==='light'?dex:armor.category==='medium'?Math.min(2,dex):0)}
 else if(classes(p).includes('Barbarian'))ac+=mod(p?.abilities?.CON);
 else if(classes(p).includes('Monk')&&!shield)ac+=mod(p?.abilities?.WIS);
 if(shield&&armorEligible(p,shield))ac+=shield.ac+shield.bonus;
 return Math.max(1,Math.min(40,ac-maimModifiers(p).defensePenalty))
}
export function equipmentSpeed(p){const armor=gearInfo(equipmentFor(p).armor);return effectiveSpeed(p,armor?.requiredStrength>Number(p?.abilities?.STR??10)?20:30)}
export function equipmentPublic(p){return equipmentFor(p)}
export function shopGear(){return Object.entries(BASE_GEAR).map(([key,v])=>({id:'gear:'+key,name:key,desc:v.slot==='weapon'?'Permanent weapon · '+v.die+'-sided damage die':v.slot==='shield'?'+2 AC with shield training':v.category+' armor · base AC '+v.ac,price:v.price,gear:key}))}
export function lootGear(seed){
 // Uses an independent cache seed so existing chest placements and supplies stay unchanged.
 let n=2166136261;for(const c of seed)n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;
 const next=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
 if(next()>=.43)return null;
 const r=next(),rarity=r<.56?'common':r<.82?'rare':'epic';
 // Keep old seeded chest rewards stable when new merchant gear is added.
 const keys=Object.keys(BASE_GEAR).slice(0,18),base=keys[Math.floor(next()*keys.length)];return gearKey(base,rarity)
}
