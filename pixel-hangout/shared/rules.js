// DNDonline progression foundation. SRD values; exploration/survival economy is homebrew.
// This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.
export const XP_THRESHOLDS=[0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000];
export const ABILITIES=['STR','DEX','CON','INT','WIS','CHA'];
export const STANDARD_ARRAY=[15,14,13,12,10,8];
const c=(die,primary,subclass,gear)=>({die,primary,subclass,gear});
export const CLASSES={
 Barbarian:c(12,['STR'],'Path of the Berserker','Greataxe'),
 Bard:c(8,['CHA'],'College of Lore','Rapier'),
 Cleric:c(8,['WIS'],'Life Domain','Mace'),
 Druid:c(8,['WIS'],'Circle of the Land','Quarterstaff'),
 Fighter:c(10,['STR','DEX'],'Champion','Longsword'),
 Monk:c(8,['DEX','WIS'],'Warrior of the Open Hand','Quarterstaff'),
 Paladin:c(10,['STR','CHA'],'Oath of Devotion','Longsword'),
 Ranger:c(10,['DEX','WIS'],'Hunter','Longbow'),
 Rogue:c(8,['DEX'],'Thief','Dagger'),
 Sorcerer:c(6,['CHA'],'Draconic Sorcery','Dagger'),
 Warlock:c(8,['CHA'],'Fiend Patron','Quarterstaff'),
 Wizard:c(6,['INT'],'Evoker','Quarterstaff')
};
export const modifier=score=>Math.floor((score-10)/2);
export const proficiency=level=>2+Math.floor((level-1)/4);
export const levelForXP=xp=>Math.max(1,XP_THRESHOLDS.filter(t=>xp>=t).length);
export function defaultScores(name='Fighter'){
 const top=CLASSES[name]?.primary||CLASSES.Fighter.primary,order=[...new Set([...top,'CON','DEX','WIS','STR','INT','CHA'])];
 return Object.fromEntries(order.map((k,i)=>[k,STANDARD_ARRAY[i]]));
}
export function validScores(value){
 if(!value||typeof value!=='object')return false;
 return ABILITIES.every(a=>Number.isInteger(value[a]))&&ABILITIES.map(a=>value[a]).sort((a,b)=>b-a).join(',')===STANDARD_ARRAY.join(',');
}
export function newCharacter(className='Fighter',scores){
 const cls=Object.hasOwn(CLASSES,className)?className:'Fighter';const abilities=validScores(scores)?Object.fromEntries(ABILITIES.map(a=>[a,scores[a]])):defaultScores(cls);
 const maxHp=CLASSES[cls].die+modifier(abilities.CON);
 return {className:cls,classes:{[cls]:1},subclasses:{},abilities,level:1,xp:0,hp:maxHp,maxHp,proficiency:2,gold:15,hunger:100,maxHunger:100,inventory:{ration:3,potion:1,[CLASSES[cls].gear]:1},visited:['emberhaven'],studied:[],quests:[],travelDistance:0};
}
export function canMulticlass(p,cls){
 if(!Object.hasOwn(CLASSES,cls)||p.level<5)return false;
 if(p.classes[cls])return true;
 // Fighter needs Strength OR Dexterity. Others require all listed primary abilities.
 const qualifies=n=>n==='Fighter'?['STR','DEX'].some(a=>p.abilities[a]>=13):CLASSES[n].primary.every(a=>p.abilities[a]>=13);
 return qualifies(cls)&&Object.keys(p.classes).every(qualifies);
}
export function awardXP(p,amount){
 if(!Number.isInteger(amount)||amount<0)return false;
 p.xp=Math.min(355000,p.xp+amount);return true;
}
export function levelUp(p,cls=p.className){
 if(!Object.hasOwn(CLASSES,cls)||p.level>=20||p.level>=levelForXP(p.xp))return {error:'Not enough XP'};
 if(cls!==p.className&&!canMulticlass(p,cls))return {error:'Multiclassing is locked until level 5 and requires the class ability scores.'};
 const gain=Math.max(1,CLASSES[cls].die/2+1+modifier(p.abilities.CON));
 p.level++;p.classes[cls]=(p.classes[cls]||0)+1;p.maxHp+=gain;p.hp=Math.min(p.maxHp,p.hp+gain);p.proficiency=proficiency(p.level);
 return {message:'Level '+p.level+' reached'};
}
export function selectSubclass(p,cls){
 if(!Object.hasOwn(CLASSES,cls)||!(p.classes[cls]>=3)||p.subclasses[cls])return {error:'Subclass unlocks at class level 3'};
 p.subclasses[cls]=CLASSES[cls].subclass;return {message:'Specialization: '+p.subclasses[cls]};
}
export const ITEMS={ration:{name:'Travel ration',description:'Restore 25 hunger',price:2},potion:{name:'Healing potion',description:'Restore 2d4 + 2 HP',price:5}};
export function addItem(p,key,count=1){p.inventory[key]=(p.inventory[key]||0)+count}
export function useItem(p,key,random=Math.random){
 if(!Object.hasOwn(ITEMS,key)||!(p.inventory[key]>0))return {error:'Item not available'};
 if(key==='ration'){if(p.hunger>=p.maxHunger)return {error:'Already full'};p.hunger=Math.min(p.maxHunger,p.hunger+25)}
 if(key==='potion'){if(p.hp>=p.maxHp)return {error:'Already at full health'};p.hp=Math.min(p.maxHp,p.hp+2+Math.floor(random()*4)+1+Math.floor(random()*4)+1)}
 p.inventory[key]--;if(!p.inventory[key])delete p.inventory[key];return {message:'Used '+ITEMS[key].name};
}
// Real-time game adaptation: 80 px/s walking speed × 3600s ÷ 50 hunger = 5760 px per point.
// Stationary and offline time do not drain hunger.
export const HUNGER_DISTANCE_PER_POINT=5760;
export function travel(p,distance){
 if(!Number.isFinite(distance)||distance<0)return;
 p.travelDistance=(Number.isFinite(p.travelDistance)?Math.max(0,p.travelDistance):0)+Math.min(distance,30);while(p.travelDistance>=HUNGER_DISTANCE_PER_POINT){p.travelDistance-=HUNGER_DISTANCE_PER_POINT;p.hunger=Math.max(0,p.hunger-1)}
}
export function explore(p,zone){
 if(zone.startsWith('interior:')||p.visited.includes(zone))return null;
 p.visited.push(zone);awardXP(p,zone.startsWith('trail:')?50:100);
 return 'Exploration XP earned';
}
export const SERVICES={
 inn:[{id:'meal',name:'Hot meal',desc:'Restore 40 hunger',price:2},{id:'rest',name:'Bed and rest',desc:'Restore HP and 20 hunger',price:4}],
 shop:[{id:'buy-ration',name:'Buy travel ration',desc:'Add 1 ration to inventory',price:2},{id:'buy-potion',name:'Buy healing potion',desc:'Add 1 healing potion',price:5}],
 temple:[{id:'blessing',name:'Receive healing',desc:'Restore HP',price:3}],
 study:[{id:'study',name:'Study local lore',desc:'Earn 100 XP once per building',price:1}],
 hall:[{id:'quest',name:'Town exploration commission',desc:'Earn 100 XP and 3 gold once per hall',price:0}],
 home:[{id:'rest-home',name:'Catch your breath',desc:'Restore 2 HP',price:0}]
};
export function service(p,kind,id,zone,now=Date.now()){
 const option=SERVICES[kind]?.find(o=>o.id===id);if(!option)return {error:'Service not offered here'};
 if(p.gold<option.price)return {error:'Not enough gold'};
 if(id==='meal'&&p.hunger>=100)return {error:'Already full'};
 if((id==='blessing'||id==='rest-home')&&p.hp>=p.maxHp)return {error:'Already at full health'};
 if(id==='rest-home'&&now-(p.lastRest||0)<30000)return {error:'Rest available again soon'};
 if(id==='study'&&p.studied.includes(zone))return {error:'You have already studied this lore'};
 if(id==='quest'&&p.quests.includes(zone))return {error:'Commission already claimed'};
 p.gold-=option.price;
 if(id==='meal')p.hunger=Math.min(100,p.hunger+40);
 if(id==='rest'){p.hp=p.maxHp;p.hunger=Math.min(100,p.hunger+20)}
 if(id==='buy-ration')addItem(p,'ration');if(id==='buy-potion')addItem(p,'potion');
 if(id==='blessing')p.hp=p.maxHp;
 if(id==='rest-home'){p.lastRest=now;p.hp=Math.min(p.maxHp,p.hp+2)}
 if(id==='study'){p.studied.push(zone);awardXP(p,100)}
 if(id==='quest'){p.quests.push(zone);awardXP(p,100);p.gold+=3}
 return {message:option.name+' completed'};
}
export function d20(p,ability,trained=false,advantage=0,random=Math.random){
 if(!ABILITIES.includes(ability))return null;
 const roll=()=>1+Math.floor(random()*20),a=roll(),b=advantage?roll():null;
 const face=advantage>0?Math.max(a,b):advantage<0?Math.min(a,b):a;
 return {rolls:b===null?[a]:[a,b],face,modifier:modifier(p.abilities[ability])+(trained?p.proficiency:0),total:face+modifier(p.abilities[ability])+(trained?p.proficiency:0)};
}
