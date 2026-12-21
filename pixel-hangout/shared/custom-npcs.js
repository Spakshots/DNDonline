// Persistent, campaign-scoped DM-created actors. Only proximity-authorized players
// receive dialogue/shop/quest details; visuals expose no private quest text.
import {worldLocations,zoneInfo,teleportSpots,canStand,interactions} from './map.js';
import {populationFor,npcPosition,TAX_DIALOGUE_REACH} from './population.js';
import {RACES} from './races.js';
import {ITEMS,addItem,awardXP,marketPrice,activeBigotTax,conductDialogue} from './rules.js';
import {BASE_GEAR,RARITIES,gearInfo,gearKey,equipmentFor} from './equipment.js';
const own=(o,k)=>Object.hasOwn(o,k),integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max,point=(p)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const clean=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):'';
export const NPC_ROLES=['Resident','Merchant','Quest giver','Innkeeper','Priest','Scout','Guard','Scholar','Traveler','Craftsperson','Enemy'];
const itemOk=key=>typeof key==='string'&&(own(ITEMS,key)||!!gearInfo(key));
export const NPC_ITEMS=[...Object.keys(ITEMS),...Object.keys(BASE_GEAR).flatMap(key=>Object.keys(RARITIES).map(t=>gearKey(key,t)))];
export const itemName=key=>ITEMS[key]?.name||gearInfo(key)?.name||key;
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function npcSpots(zone,existing=[],omit=null){
 const candidates=teleportSpots(zone,30)||[],pop=populationFor(zone),gates=interactions(zone);
 return candidates.filter(p=>!gates.some(g=>near(p,g)<32)&&!pop.caches.some(g=>near(p,g)<20)&&!pop.npcs.some(n=>near(p,npcPosition(n,Date.now()))<18)&&!existing.some(n=>n.id!==omit&&n.zone===zone&&near(p,n)<20))
}
export function validNpcPayload(raw,id,existing=[]){
 if(!raw||typeof raw!=='object'||!id||!/^npc-[a-zA-Z0-9-]{1,60}$/.test(id))return null;
 const name=clean(raw.name,60),dialogue=clean(raw.dialogue,600),role=NPC_ROLES.includes(raw.role)?raw.role:null,zone=worldLocations().find(z=>z.id===raw.zone)?.id;
 if(!name||!dialogue||!role||!zone||!integer(raw.race,0,RACES.length-1))return null;
 const old=existing.find(n=>n.id===id),spots=npcSpots(zone,existing,id);
 const keep=old?.zone===zone&&canStand(old.x,old.y,zone)&&!raw.reposition;
 const slot=integer(raw.slot,0,29)?raw.slot:0,position=keep?{x:old.x,y:old.y}:spots[slot];if(!position)return null;
 if(!Array.isArray(raw.stock)||raw.stock.length>8)return null;const stock=[];
 for(const line of raw.stock){if(!itemOk(line?.key)||gearInfo(line.key)?.rarity==='mythic'||!integer(line.price,0,5000)||!integer(line.count,0,99)||stock.some(s=>s.key===line.key))return null;stock.push({key:line.key,price:line.price,count:line.count})}
 let quest=null;if(raw.quest){const q=raw.quest,title=clean(q.title,75),description=clean(q.description,450);
  if(!title||!description||!integer(q.gold,0,500)||!integer(q.xp,0,5000)||q.rewardItem&&!itemOk(q.rewardItem)||q.requiredItem&&!itemOk(q.requiredItem)||q.requiredItem&&!integer(q.requiredCount,1,20))return null;
  quest={title,description,gold:q.gold,xp:q.xp,rewardItem:q.rewardItem||null,requiredItem:q.requiredItem||null,requiredCount:q.requiredItem?q.requiredCount:0};
 }
 return {id,name,dialogue,role,zone,race:raw.race,x:position.x,y:position.y,facing:'down',stock,quest}
}
export function editNpc(list,action,raw,id,generate){
 const found=list.findIndex(n=>n.id===id);
 if(action==='remove'){if(found<0)return {error:'NPC not found.'};list.splice(found,1);return {message:'NPC removed from the campaign.'}}
 if(action!=='save'||id&&found<0)return {error:'NPC not found.'};if(found<0&&list.length>=60)return {error:'Campaign limit of 60 custom NPCs reached.'};
 const npc=validNpcPayload(raw,id||'npc-'+generate(),list);if(!npc)return {error:'Choose a valid name, location, appearance, dialogue, clear location and valid shop/quest values.'};
 if(found<0)list.push(npc);else list[found]=npc;return {message:npc.name+' saved.',npc}
}
export function publicNpc(n){return {id:n.id,zone:n.zone,x:n.x,y:n.y,race:n.race,role:n.role,facing:n.facing||'down',...(Number.isFinite(n._possessAt)?{movedAt:n._possessAt}: {})}}
export function npcNearby(p,n,radius=44){
 if(!p||!n||p.zone!==n.zone||!point(p)||near(p,n)>radius||!canStand(p.x,p.y,p.zone))return false;
 const count=Math.max(1,Math.ceil(near(p,n)/4));for(let i=0;i<=count;i++){if(!canStand(p.x+(n.x-p.x)*i/count,p.y+(n.y-p.y)*i/count,p.zone))return false}return true;
}
export function customNpcInfo(p,n,multiplier=1,now=Date.now()){
 const remote=!npcNearby(p,n);if(remote&&!(activeBigotTax(p,now)!==1&&npcNearby(p,n,TAX_DIALOGUE_REACH+7)))return {error:'Move closer to this NPC.'};
 if(remote)return {customNpc:{...publicNpc(n),name:n.name,dialogue:conductDialogue(p,n.id,now),stock:[],quest:null,remote:true}};
 const q=p.customQuests?.[n.id]||null,quest=n.quest?{...n.quest,accepted:!!q,completed:q==='complete'}:null;
 return {customNpc:{...publicNpc(n),name:n.name,dialogue:conductDialogue(p,n.id,now)||n.dialogue,stock:n.stock.filter(s=>gearInfo(s.key)?.rarity!=='mythic').map(s=>({...s,basePrice:s.price,price:marketPrice(s.price,multiplier,activeBigotTax(p,now)),name:itemName(s.key)})),quest}};
}
export function customNpcAction(p,n,action,key,multiplier=1,now=Date.now()){
 if(!npcNearby(p,n))return {error:'Move closer to this NPC.'};if(p.ghost)return {error:'Exit ghost mode before trading or accepting quests.'};
 if(action==='buy'){const line=n.stock.find(s=>s.key===key);if(!line||line.count<1||gearInfo(key)?.rarity==='mythic')return {error:'Item unavailable. Mythic gear is earned in major encounters.'};const price=marketPrice(line.price,multiplier,activeBigotTax(p,now));if(p.gold<price)return {error:'Not enough gold.'};if((p.inventory[key]||0)>=999)return {error:'Inventory limit reached.'};p.gold-=price;line.count--;addItem(p,key);return {...customNpcInfo(p,n,multiplier,now),message:'Purchased '+itemName(key)+' for '+price+' GP.'}}
 if(!n.quest)return {error:'No quest available.'};p.customQuests??={};if(p.customQuests[n.id]==='complete')return {error:'Quest already completed.'};
 if(action==='accept'){if(p.customQuests[n.id])return {error:'Quest already accepted.'};p.customQuests[n.id]='accepted';return {...customNpcInfo(p,n,multiplier,now),message:'Quest accepted: '+n.quest.title}}
 if(action!=='complete'||p.customQuests[n.id]!=='accepted')return {error:'Accept the quest first.'};const q=n.quest;
 if(q.requiredItem){if((p.inventory[q.requiredItem]||0)<q.requiredCount)return {error:'Bring '+q.requiredCount+' × '+itemName(q.requiredItem)+'.'};
  if(Object.values(equipmentFor(p)).includes(q.requiredItem)&&(p.inventory[q.requiredItem]||0)<=q.requiredCount)return {error:'Unequip the requested item first.'};
 }
 if(q.rewardItem&&((p.inventory[q.rewardItem]||0)-(q.requiredItem===q.rewardItem?q.requiredCount:0))>=999)return {error:'Inventory limit reached.'};
 if(q.requiredItem){p.inventory[q.requiredItem]-=q.requiredCount;if(p.inventory[q.requiredItem]<=0)delete p.inventory[q.requiredItem]}
 p.gold+=q.gold;awardXP(p,q.xp);if(q.rewardItem)addItem(p,q.rewardItem);p.customQuests[n.id]='complete';return {...customNpcInfo(p,n,multiplier,now),message:'Quest completed: +'+q.gold+' GP · +'+q.xp+' XP'+(q.rewardItem?' · '+itemName(q.rewardItem):'')}
}
