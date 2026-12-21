// Atomic, authoritative gifts between existing characters in the same realm.
// Caller enforces membership and live recipient selection; no client-provided prices.
import {ITEMS} from './rules.js';
import {gearInfo,equipmentFor} from './equipment.js';
export function giftItems(p,{includeUnavailable=false}={}){
 if(!p)return [];
 const out=[];if(Number.isSafeInteger(p.gold)&&p.gold>0)out.push({key:'gold',name:'Gold coins',count:Math.min(p.gold,999999)});
 const equipped=Object.values(equipmentFor(p));
 for(const [key,count] of Object.entries(p.inventory||{})){
  const gear=gearInfo(key),item=Object.hasOwn(ITEMS,key)?ITEMS[key]:null;
  if(!gear&&!item||!Number.isSafeInteger(count)||count<=0)continue;
  const available=count-(equipped.includes(key)?1:0);if(available>0||includeUnavailable)out.push({key,name:item?.name||gear.name,count:Math.max(0,available),owned:count})
 }
 return out
}
export function transferGift(sender,recipient,key,quantity){
 if(!sender||!recipient||sender===recipient||sender.id===recipient.id)return {error:'Choose another adventurer.'};
 if(typeof key!=='string'||!Number.isSafeInteger(quantity)||quantity<1||quantity>999999)return {error:'Choose a valid quantity.'};
 const item=giftItems(sender).find(x=>x.key===key);
 if(!item||quantity>item.count)return {error:'Not enough available. Unequip equipped items before giving them away.'};
 if(key==='gold'){
  if(!Number.isSafeInteger(recipient.gold)||recipient.gold<0||!Number.isSafeInteger(recipient.gold+quantity)||recipient.gold+quantity>999999999)return {error:'Recipient gold limit reached.'};
  sender.gold-=quantity;recipient.gold+=quantity
 }else{
  if(!recipient.inventory||typeof recipient.inventory!=='object')return {error:'Recipient inventory unavailable.'};
  const old=Object.hasOwn(recipient.inventory,key)?recipient.inventory[key]:0;
  if(!Number.isSafeInteger(old)||old<0||old+quantity>999)return {error:'Recipient inventory limit reached.'};
  sender.inventory[key]-=quantity;if(sender.inventory[key]===0)delete sender.inventory[key];recipient.inventory[key]=old+quantity
 }
 return {key,quantity,label:key==='gold'?quantity+' GP':quantity+' × '+item.name}
}

export function transferGifts(sender,recipient,items){
 if(!Array.isArray(items)||items.length<1||items.length>80||new Set(items.map(i=>i?.key)).size!==items.length)return {error:'Choose one or more different items.'};
 if(!sender||!recipient||sender.id===recipient.id)return {error:'Choose another adventurer.'};
 // Validate on copies, then commit both together only after the entire batch passes.
 const a={...sender,inventory:{...sender.inventory}},b={...recipient,inventory:{...recipient.inventory}},results=[];
 for(const i of items){const r=transferGift(a,b,i?.key,i?.quantity);if(r.error)return r;results.push(r)}
 sender.inventory=a.inventory;recipient.inventory=b.inventory;sender.gold=a.gold;recipient.gold=b.gold;
 return {items:results,label:results.map(r=>r.label).join(' · ')};
}
