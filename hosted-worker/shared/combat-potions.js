import {ITEMS,useItem} from './rules.js';
import {ACTION_BLOCKING_CONDITIONS,hasAnyCondition} from './conditions.js';
import {afterTokenHealing,deathStatus} from './death-saves.js';
import {effectiveMaxHp} from './maim.js';
const prefix='combat-potion:';
export const combatPotionKey=id=>typeof id==='string'&&id.startsWith(prefix)?id.slice(prefix.length):null;
const potion=key=>Object.hasOwn(ITEMS,key)&&ITEMS[key].dice>0&&!ITEMS[key].food&&!ITEMS[key].tool&&!ITEMS[key].material?ITEMS[key]:null;
export function combatPotionActions(owner){
 return Object.entries(owner.inventory||{}).flatMap(([key,quantity])=>{
  const item=potion(key);if(!item||!Number.isSafeInteger(quantity)||quantity<1)return [];
  return [{id:prefix+key,name:item.name+' ×'+quantity,description:item.description+'. Heal yourself; consumes one item and your action.',type:'heal',consumable:true,range:0,sides:4,count:item.dice,flat:item.healBonus,damageType:'Healing',combatProfile:{die:4,count:item.dice,damage:item.healBonus,damageType:'Healing'}}];
 });
}
export function useCombatPotion(b,a,t,owner,actor,dm,key,roll){
 const item=potion(key);
 if(!b.active||!b.round||b.encounter?.phase!=='active'||!b.encounter.tokenIds.includes(a?.id)||a.id!==b.activeTurn)return {error:'Wait for your turn in the active encounter.'};
 if(!owner||owner.ghost||a.hidden||a.type!=='token'||a.ownerId!==owner.id||!b.encounter.members.includes(owner.id)||!dm&&owner.id!==actor)return {error:'Choose your own visible combat character.'};
 if(t!==a)return {error:'Use a healing potion on yourself.'};
 if(b.pendingDamage||b.pendingShove)return {error:'Resolve the pending action first.'};
 if(a.hp<=0||deathStatus(a)==='dead'||hasAnyCondition(a,ACTION_BLOCKING_CONDITIONS))return {error:'This character cannot act.'};
 if((a.attackRound||0)>=b.round)return {error:'This character already used its action.'};
 if(!item||!(owner.inventory?.[key]>0))return {error:'Healing potion not available.'};
 // Apply the existing item rule against authoritative battle HP; clone just
 // inventory so any rejected use leaves both character and token untouched.
 const previous=a.hp,cap=Math.min(a.maxHp,effectiveMaxHp(owner));
 if(previous>=cap)return {error:'Already at full health.'};
 const copy={...owner,hp:previous,inventory:{...owner.inventory}},dice=[];
 const used=useItem(copy,key,()=>{const face=roll(4);dice.push(face);return (face-.5)/4});
 if(used.error)return used;
 owner.inventory=copy.inventory;a.hp=Math.min(cap,copy.hp);afterTokenHealing(a,previous);a.attackRound=b.round;a.lastAction='potion';
 return {attackerId:a.id,targetId:a.id,attack:a.label||'Token',target:a.label||'Token',weapon:item.name,healing:a.hp-previous,rawHealing:dice.reduce((n,v)=>n+v,item.healBonus),damageDice:dice,damageSides:4,damageBonus:item.healBonus,remaining:a.hp,kind:'heal',damageType:'Healing'};
}
