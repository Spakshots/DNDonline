// DM-authored homebrew actions. No executable input or arbitrary formulas.
import { modifier,ABILITIES,proficiency } from './rules.js';
export const ABILITY_DICE=[4,6,8,10,12,20];
export const DAMAGE_TYPES=['Bludgeoning','Piercing','Slashing','Fire','Cold','Lightning','Poison','Acid','Thunder','Force','Radiant','Necrotic','Psychic','Healing'];
const bounded=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const clean=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):'';
export function normalizeAbility(raw,id){
 const name=clean(raw?.name,60),description=clean(raw?.description,480),type=raw?.type==='heal'?'heal':raw?.type==='attack'?'attack':null;
 if(!name||!description||!type||!ABILITIES.includes(raw.ability)||!ABILITY_DICE.includes(raw.sides)||!bounded(raw.count,1,12)||!bounded(raw.flat,-20,30)||!bounded(raw.range,0,300)||raw.range%5||type==='attack'&&raw.range<5||!DAMAGE_TYPES.includes(raw.damageType)||type==='attack'&&raw.damageType==='Healing'||!id||!/^[-a-zA-Z0-9_]{1,50}$/.test(id))return null;
 return {id,name,description,type,ability:raw.ability,sides:raw.sides,count:raw.count,flat:raw.flat,range:raw.range,damageType:type==='heal'?'Healing':raw.damageType,trained:raw.trained!==false,addModifier:raw.addModifier===true}
}
// Original class-themed starter actions for the pixel realm. They are intentionally
// simplified homebrew attacks, not complete tabletop spell/feature implementations.
const STARTERS={
 Barbarian:['Heavy swing','STR',12,5,'Slashing','A committed close-range swing.'],
 Bard:['Resonant note','CHA',6,60,'Thunder','A resonant burst of magical sound.'],
 Cleric:['Radiant strike','WIS',8,60,'Radiant','A focused ray of radiant power.'],
 Druid:['Briar lash','WIS',8,30,'Piercing','Thorny vines lash a nearby foe.'],
 Fighter:['Power strike','STR',10,5,'Slashing','A focused martial strike.'],
 Monk:['Focused palm','DEX',6,5,'Bludgeoning','A precise unarmed technique.'],
 Paladin:['Radiant blade','STR',8,5,'Radiant','A blade charged with radiant energy.'],
 Ranger:["Hunter's shot",'DEX',8,150,'Piercing','A carefully aimed ranged shot.'],
 Rogue:['Quick blade','DEX',6,5,'Piercing','A quick close-range attack.'],
 Sorcerer:['Arcane flare','CHA',10,120,'Fire','An arcane flame projectile.'],
 Warlock:['Eldritch ray','CHA',10,120,'Force','A focused blast of eldritch force.'],
 Wizard:['Flame bolt','INT',10,120,'Fire','A long-range magical flame projectile.']
};
export const listAbilities=p=>{if(!p)return [];if(Array.isArray(p.customAbilities))return p.customAbilities;const starter=STARTERS[p.className];if(!starter)return [];const [name,ability,sides,range,damageType,description]=starter;return [{id:'starter-'+p.className,name,description:description+' Simplified realm ability.',type:'attack',ability,sides,count:1,flat:0,range,damageType,trained:true,addModifier:range<=5||p.className==='Ranger'}]};
export function changeAbility(p,action,raw,id,generateId){
 const list=listAbilities(p).slice(),index=list.findIndex(a=>a.id===id);
 if(action==='remove'){if(index<0)return {error:'Ability not found.'};list.splice(index,1);p.customAbilities=list;return {message:'Ability removed.'}}
 if(action!=='save'||id&&index<0)return {error:'Ability not found.'};
 if(index<0&&list.length>=20)return {error:'This character has 20 custom abilities already.'};
 const value=normalizeAbility(raw,index>=0?id:generateId());if(!value)return {error:'Enter a valid name, description, dice, ability, damage type and range.'};
 if(index<0)list.push(value);else list[index]=value;p.customAbilities=list;return {message:value.name+' saved.',ability:value};
}
export function abilityProfile(p,id){
 const a=listAbilities(p).find(x=>x.id===id);if(!a)return null;
 const mod=modifier(p.abilities[a.ability]);
 return {...a,die:a.sides,bonus:mod+(a.trained?proficiency(p.level):0),damage:a.flat+(a.addModifier?mod:0)}
}
export function rollAbility(p,id,roll){const a=abilityProfile(p,id);if(!a)return null;const dice=Array.from({length:a.count},()=>roll(a.sides));return {name:a.name,kind:a.type,damageType:a.damageType,dice,sides:a.sides,bonus:a.damage,total:Math.max(0,dice.reduce((sum,x)=>sum+x,a.damage))}}
export function visibleAbilities(players,dm,id){return Object.fromEntries(players.filter(p=>dm||p.id===id).map(p=>[p.id,listAbilities(p)]))}
