import {abilityProfile} from './custom-abilities.js';
import {equipmentFor,armorClass,equipmentSpeed,gearInfo,weaponTrained} from './equipment.js';
// Board token controls, separate from exploration avatars. Server passes authoritative roster/board.
export const tokenRoster=players=>players.map(p=>({id:p.id,name:p.name,race:p.race,level:p.level,className:p.className}));
export function movementLimit(o,round){return Math.floor((o.speed??30)/(o.condition==='Prone'?10:5))*(round&&o.dashRound===round?2:1)}
export function remainingMovement(o,round){return Math.max(0,movementLimit(o,round)-(o.moveRound===round?(o.moveSpent||0):0))*5}
const integer=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
export function preserveTokenFields(item,previous){
 if(item.type==='token'&&previous?.type==='token')for(const key of ['ownerId','race','hp','maxHp','ac','speed','condition','moveRound','moveSpent','attackRound','attackDie','attackRange','attackBonus','attackDamage','dashRound','dodgeRound','lastAction','autoGear','equipment'])if(previous[key]!==undefined)item[key]=previous[key];
 return item;
}
export function assignToken(o,p,ownerId,objects){
 if(o?.type!=='token')return 'Select a token first.';
 if(ownerId===null){delete o.ownerId;delete o.race;delete o.equipment;delete o.autoGear;return null}
 if(!p||p.id!==ownerId)return 'Choose a character in this campaign.';
 if(objects.some(t=>t.id!==o.id&&t.type==='token'&&t.ownerId===ownerId))return 'This character already has a token.';
 o.ownerId=p.id;o.race=p.race;o.label=p.name;o.equipment=equipmentFor(p);
 return null;
}
export const CONDITIONS=['None','Blinded','Charmed','Deafened','Exhaustion','Frightened','Grappled','Incapacitated','Invisible','Paralyzed','Petrified','Poisoned','Prone','Restrained','Stunned','Unconscious'];
export function setTokenStats(o,d){
 if(o?.type!=='token')return 'Select a token first.';
 if(!integer(d.hp,0,999)||!integer(d.maxHp,1,999)||d.hp>d.maxHp||!integer(d.ac,1,40)||!integer(d.speed??30,0,120)||(d.speed??30)%5!==0||!CONDITIONS.includes(d.condition))return 'Invalid token stats.';
 Object.assign(o,{hp:d.hp,maxHp:d.maxHp,ac:d.ac,speed:d.speed??30,condition:d.condition,autoGear:false});return null;
}
export function moveToken(b,o,ownerId,d){
 if(!b.active||!o||o.type!=='token'||o.hidden||o.ownerId!==ownerId)return 'You can only move your own visible token.';
 if(!Number.isFinite(d.x)||!Number.isFinite(d.y)||d.x<0||d.x>1||d.y<0||d.y>1)return 'Invalid token position.';
 if(o.hp===0||['Grappled','Paralyzed','Petrified','Restrained','Stunned','Unconscious'].includes(o.condition))return 'This token cannot move.';
 if(b.round&&b.activeTurn!==o.id)return 'Wait for your turn.';
 const n=b.grid||24,x=Math.round(d.x*n)/n,y=Math.round(d.y*n)/n;
 const cells=Math.max(Math.abs(Math.round(o.x*n)-Math.round(x*n)),Math.abs(Math.round(o.y*n)-Math.round(y*n)));
 if(b.round){
  const spent=o.moveRound===b.round?(o.moveSpent||0):0,limit=movementLimit(o,b.round);
  if(spent+cells>limit)return 'Movement budget exceeded. Use Dash if your action is available.';
  o.moveRound=b.round;o.moveSpent=spent+cells;
 }
 o.x=x;o.y=y;return null;
}

// Basic SRD 5.2.1 attack rolls adapted to one action per token per round.
// Character starter equipment is server-owned; NPCs use DM-configured attacks.
import {CLASSES,modifier,proficiency} from './rules.js';
const WEAPONS={
 Greataxe:[12,'STR',5],Rapier:[8,'finesse',5],Mace:[6,'STR',5],
 Quarterstaff:[6,'STR',5],Longsword:[8,'STR',5],Longbow:[8,'DEX',150],Dagger:[4,'finesse',5]
};
export function attackProfile(o,p){
 if(p&&CLASSES[p.className]){
  const gear=gearInfo(equipmentFor(p).weapon);
  if(!gear){const mod=modifier(p.abilities.STR);return {name:'Unarmed strike',die:0,range:5,bonus:mod+proficiency(p.level),damage:1+mod}}
  const {name,die,ability,range,bonus}=gear;
  const mod=ability==='finesse'?Math.max(modifier(p.abilities.STR),modifier(p.abilities.DEX)):modifier(p.abilities[ability]);
  return {name,die,range,bonus:mod+(weaponTrained(p,gear)?proficiency(p.level):0)+bonus,damage:mod+bonus};
 }
 return {name:'Attack',die:o.attackDie??6,range:o.attackRange??5,bonus:o.attackBonus??3,damage:o.attackDamage??1};
}
export function setTokenAttack(o,d){
 if(o?.type!=='token'||o.ownerId)return 'Select a DM-controlled token.';
 if(![4,6,8,10,12].includes(d.die)||!integer(d.range,5,600)||d.range%5||!integer(d.bonus,-10,30)||!integer(d.damage,-10,30))return 'Invalid attack configuration.';
 Object.assign(o,{attackDie:d.die,attackRange:d.range,attackBonus:d.bonus,attackDamage:d.damage});return null;
}
const unable=['Incapacitated','Paralyzed','Petrified','Stunned','Unconscious'];
export function tokenAction(b,a,actor,dm,action){
 if(!b.active||!b.round||a?.type!=='token'||a.id!==b.activeTurn)return {error:'Wait for your turn.'};
 if(!dm&&(a.hidden||a.ownerId!==actor))return {error:'You can only act with your own visible token.'};
 if(a.hp===0||unable.includes(a.condition))return {error:'This token cannot act.'};
 if((a.attackRound||0)>=b.round)return {error:'This token already used its action.'};
 if(!['dash','dodge'].includes(action))return {error:'Unknown action.'};
 a.attackRound=b.round;a.lastAction=action;
 if(action==='dash')a.dashRound=b.round;else a.dodgeRound=b.round;
 return {id:a.id,name:a.label||'Token',action};
}
function dodging(b,t){
 if(!t.dodgeRound||t.hp===0||unable.includes(t.condition)||['Grappled','Restrained'].includes(t.condition)||t.speed===0)return false;
 if(t.dodgeRound===b.round)return true;
 if(t.dodgeRound!==b.round-1)return false;
 const order=b.turns||[],i=order.findIndex(q=>q.id===b.activeTurn),j=order.findIndex(q=>q.id===t.id);
 return i>=0&&j>i;
}
export function resolveAttack(b,a,t,actor,dm,owner,roll,abilityId=null){
 if(!b.active||!b.round||!a||a.type!=='token'||a.id!==b.activeTurn)return {error:'Wait for the attacking token’s turn.'};
 if(!dm&&(a.hidden||a.ownerId!==actor))return {error:'You can only attack with your own visible token.'};
 const custom=abilityId?abilityProfile(owner,abilityId):null;if(abilityId&&!custom)return {error:'This character does not have that ability.'};
 if(!t||t.type!=='token'||t.id===a.id&&custom?.type!=='heal'||(!dm&&t.hidden))return {error:'Choose a valid target.'};
 if(a.hp===0||unable.includes(a.condition))return {error:'This token cannot act.'};
 if(t.hp===0&&custom?.type!=='heal')return {error:'That target is already at zero HP.'};
 if((a.attackRound||0)>=b.round)return {error:'This token already used its action.'};
 const profile=custom||attackProfile(a,owner),n=b.grid||24;
 const distance=Math.max(Math.abs(Math.round(a.x*n)-Math.round(t.x*n)),Math.abs(Math.round(a.y*n)-Math.round(t.y*n)))*5;
 if(distance>profile.range)return {error:'Target is out of range ('+distance+' ft).'};
 if(custom?.type==='heal'){
  const dice=Array.from({length:custom.count},()=>roll(custom.die)),healing=Math.max(0,dice.reduce((sum,x)=>sum+x,custom.damage)),previous=t.hp??10;
  t.hp=Math.min(t.maxHp??10,previous+healing);a.attackRound=b.round;a.lastAction='heal';
  return {attackerId:a.id,targetId:t.id,attack:a.label||'Token',target:t.label||'Token',weapon:custom.name,healing:t.hp-previous,rawHealing:healing,damageDice:dice,damageSides:custom.die,damageBonus:custom.damage,remaining:t.hp,kind:'heal',damageType:'Healing'}
 }
 const advantage=(['Blinded','Paralyzed','Petrified','Stunned','Unconscious','Restrained'].includes(t.condition)||a.condition==='Invisible'||(t.condition==='Prone'&&distance<=5));
 const disadvantage=(['Blinded','Poisoned','Prone','Restrained','Frightened'].includes(a.condition)||t.condition==='Invisible'||(t.condition==='Prone'&&distance>5)||dodging(b,t));
 const mode=advantage===disadvantage?'normal':advantage?'advantage':'disadvantage';
 const rolls=mode==='normal'?[roll(20)]:[roll(20),roll(20)],natural=mode==='advantage'?Math.max(...rolls):mode==='disadvantage'?Math.min(...rolls):rolls[0];
 const ac=t.ac??10,total=natural+profile.bonus,hit=natural!==1&&(natural===20||total>=ac);
 const critical=hit&&(natural===20||(['Paralyzed','Unconscious'].includes(t.condition)&&distance<=5));
 const damageDice=hit&&profile.die>0?Array.from({length:(profile.count||1)*(critical?2:1)},()=>roll(profile.die)):[];
 const damage=hit?Math.max(0,damageDice.reduce((s,x)=>s+x,profile.damage)):0;
 const previous=t.hp??10;
 a.attackRound=b.round;a.lastAction='attack';
 if(hit){t.maxHp=t.maxHp??10;t.ac=ac;t.hp=Math.max(0,previous-damage)}
 return {attackerId:a.id,targetId:t.id,attack:a.label||'Token',target:t.label||'Token',weapon:profile.name,rolls,natural,mode,bonus:profile.bonus,total,ac,hit,critical,damage,damageDice,damageSides:profile.die,damageBonus:profile.damage,remaining:t.hp??previous,damageType:custom?.damageType||null};
}

export function syncTokenGear(o,p){if(o?.type==='token'&&o.ownerId===p.id){o.equipment=equipmentFor(p);if(o.autoGear===true){o.ac=armorClass(p);o.speed=equipmentSpeed(p)}}}
