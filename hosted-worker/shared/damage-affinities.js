import {hasCondition} from './conditions.js';
// 2024 basic-rules damage types using a compact per-type campaign override.
// Resistance rounds down before vulnerability doubles; each applies at most once.
import {DAMAGE_TYPES} from './custom-abilities.js';
export const ATTACK_DAMAGE_TYPES=Object.freeze(DAMAGE_TYPES.filter(t=>t!=='Healing'));
export const DAMAGE_AFFINITIES=Object.freeze(['resistant','vulnerable','immune','both']);
export const AFFINITY_LABELS=Object.freeze({resistant:'Resistance',vulnerable:'Vulnerability',immune:'Immunity',both:'Resistance then vulnerability'});
export function normalizeAffinities(value){
 if(value===undefined)return {};
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const entries=Object.entries(value);if(entries.length>ATTACK_DAMAGE_TYPES.length||entries.some(([k,v])=>!ATTACK_DAMAGE_TYPES.includes(k)||!DAMAGE_AFFINITIES.includes(v)))return null;
 return Object.fromEntries(entries)
}
export function damageAffinity(defenses,type){return ATTACK_DAMAGE_TYPES.includes(type)&&DAMAGE_AFFINITIES.includes(defenses?.[type])?defenses[type]:null}
export function applyDamageAffinity(raw,defenses,type){
 const affinity=damageAffinity(defenses,type),n=Math.max(0,Math.trunc(raw)||0);
 const damage=affinity==='immune'?0:affinity==='resistant'?Math.floor(n/2):affinity==='vulnerable'?n*2:affinity==='both'?Math.floor(n/2)*2:n;
 return {rawDamage:n,damage,affinity}
}
export function affinityFactor(defenses,type){const mode=damageAffinity(defenses,type);return mode==='immune'?0:mode==='resistant'?.5:mode==='vulnerable'?2:1}
export function affinityText(result){return result?.affinity?AFFINITY_LABELS[result.affinity]+' · '+result.rawDamage+' → '+result.damage:''}
export function weaponDamageType(base){
 if(['Longbow','Shortbow','Dagger','Rapier','Spear'].includes(base))return 'Piercing';
 if(['Greataxe','Longsword','Greatsword','Scimitar'].includes(base))return 'Slashing';
 return 'Bludgeoning'
}
// Original realm preset defaults, not official monster stat blocks. DM can
// replace or clear any of them while configuring or running an encounter.
const ENEMY_TYPES=Object.freeze({wolf:'Piercing',boar:'Piercing',beast:'Piercing',bear:'Slashing',fox:'Piercing',hare:'Bludgeoning',deer:'Piercing',bird:'Piercing',lizard:'Piercing',frog:'Bludgeoning',serpent:'Poison',spider:'Poison',scorpion:'Poison',crocodile:'Piercing',scout:'Piercing',raider:'Slashing',bandit:'Slashing',knight:'Slashing',pirate:'Slashing',drake:'Lightning',crystal:'Force',mystic:'Psychic',spirit:'Necrotic',icewraith:'Cold',frostzombie:'Cold',slime:'Acid',bat:'Piercing',crab:'Bludgeoning'});
const ENEMY_DEFENSES=Object.freeze({
 drake:{Lightning:'resistant'},yeti:{Cold:'resistant'},icewraith:{Cold:'immune',Fire:'vulnerable'},
 frostzombie:{Cold:'resistant',Fire:'vulnerable'},crystal:{Piercing:'resistant',Thunder:'vulnerable'},
 guardian:{Poison:'immune'},sentinel:{Poison:'immune'},slime:{Acid:'resistant'},spirit:{Necrotic:'resistant',Radiant:'vulnerable'}
});
export function presetDamageType(preset){return ENEMY_TYPES[preset]||'Bludgeoning'}
export function presetAffinities(preset){return {...(ENEMY_DEFENSES[preset]||{})}}

// A petrified creature's blanket resistance layers after ordinary adjustments.
// It does not stack with resistance and can coexist with vulnerability.
export function effectiveAffinities(token){
 const result={...(normalizeAffinities(token?.damageAffinities)||{})};
 if(hasCondition(token,'Petrified'))for(const type of ATTACK_DAMAGE_TYPES){
  if(result[type]==='immune'||result[type]==='both')continue;
  result[type]=result[type]==='vulnerable'?'both':'resistant'
 }return result
}
