import {CREATURE_SIZES,creatureSize} from './creature-size.js';
import {temporaryHp,validTemporaryHp,absorbDamage} from './temporary-hp.js';
import {CONDITION_NAMES,tokenConditions,normalizeConditions,setConditions,hasCondition,hasAnyCondition,ACTION_BLOCKING_CONDITIONS} from './conditions.js';
import {normalizeAffinities,ATTACK_DAMAGE_TYPES,applyDamageAffinity,effectiveAffinities,weaponDamageType,presetDamageType} from './damage-affinities.js';
import {speciesEffectActive,SPECIES_EFFECTS,speciesSelfTarget,speciesSupport} from './species-talents.js';
import {currentCover,currentAttackMode,COVER,invalidateAttackCoverFor} from './battle-cover.js';
import {maimModifiers,effectiveMaxHp,maimBlocksTarget} from './maim.js';
import {deathStatus,afterTokenDamage,afterTokenHealing,dmTokenHealthChange,clearDeathSaves} from './death-saves.js';
import {abilityProfile,abilityMultiplier,scaledDamage} from './custom-abilities.js';
import {equipmentFor,armorClass,equipmentSpeed,gearInfo,weaponTrained} from './equipment.js';
// Board token controls, separate from exploration avatars. Server passes authoritative roster/board.
export const tokenRoster=players=>players.map(p=>({id:p.id,name:p.name,race:p.race,level:p.level,className:p.className}));
// Track movement in exact feet, so crawling and standing share the same
// budget rather than a changed cell count granting extra movement mid-turn.
const moveSpeed=o=>Math.max(0,o.speed??30);
const moveBudget=(o,round)=>moveSpeed(o)*(round&&o.dashRound===round?2:1);
// 2024 Grappled: moving a held creature adds one foot per foot unless
// its size is Tiny or at least two categories smaller than its grappler.
export function grappleMoveSurcharge(o,targets=[]){
 const size=CREATURE_SIZES.indexOf(creatureSize(o));
 return targets.some(t=>creatureSize(t)!=='Tiny'&&size-CREATURE_SIZES.indexOf(creatureSize(t))<2)?5:0;
}
const moveCost=(o,targets=[])=> (hasCondition(o,'Prone')?10:5)+grappleMoveSurcharge(o,targets);
export function spentMovementFeet(o,round){return o.moveRound!==round?0:Number.isFinite(o.moveSpentFeet)?Math.max(0,o.moveSpentFeet):Math.max(0,o.moveSpent||0)*moveCost(o)}
function spendMovementFeet(o,round,feet){const used=spentMovementFeet(o,round)+feet;o.moveRound=round;o.moveSpentFeet=used;o.moveSpent=Math.ceil(used/5)}
export function movementLimit(o,round,targets=[]){return Math.floor(moveBudget(o,round)/moveCost(o,targets))}
export function movementBudgetRemaining(o,round){return tokenCannotMove(o)?0:Math.max(0,moveBudget(o,round)-spentMovementFeet(o,round))}
export function remainingMovement(o,round,targets=[]){return Math.floor(movementBudgetRemaining(o,round)/moveCost(o,targets))*5}
export function standCost(o){return Math.floor(moveSpeed(o)/2)}
export function standEligibility(board,o){
 if(!board?.active||!board.round||o?.type!=='token'||board.activeTurn!==o.id)return 'Wait for your turn.';
 if(!hasCondition(o,'Prone'))return 'This token is already standing.';
 if(tokenCannotMove(o)||moveSpeed(o)===0)return 'This token cannot stand while its speed is zero.';
 if(standCost(o)>moveBudget(o,board.round)-spentMovementFeet(o,board.round))return 'Not enough movement left to stand.';
 return null
}
const integer=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
export function preserveTokenFields(item,previous){
 if(item.type==='token'&&previous?.type==='token')for(const key of ['ownerId','race','hp','tempHp','maxHp','ac','speed','condition','conditions','conditionExpiries','concentration','grapple','moveRound','moveSpent','moveSpentFeet','attackRound','attackDie','attackRange','attackBonus','attackDamage','attackDamageType','damageAffinities','creatureSize','shoveStr','shoveDex','shoveDC','enemyPreset','boss','bossScale','reinforcement','deathStatus','deathSuccesses','deathFailures','deathPreviousCondition','deathSaveRound','dashRound','dodgeRound','helpRound','helpTargetId','lastAction','autoGear','equipment','maimBaseMaxHp','maimProtection',...SPECIES_EFFECTS])if(previous[key]!==undefined)item[key]=previous[key];
 return item;
}
export function assignToken(o,p,ownerId,objects){
 if(o?.type!=='token')return 'Select a token first.';
 if(ownerId===null){delete o.maimProtection;delete o.ownerId;delete o.creatureSize;delete o.shoveStr;delete o.shoveDex;delete o.shoveDC;delete o.tempHp;delete o.race;delete o.equipment;delete o.autoGear;delete o.helpRound;delete o.helpTargetId;delete o.damageAffinities;delete o.concentration;delete o.grapple;setConditions(o,[]);for(const k of SPECIES_EFFECTS)delete o[k];clearDeathSaves(o);return null}
 if(!p||p.id!==ownerId)return 'Choose a character in this campaign.';
 if(objects.some(t=>t.id!==o.id&&t.type==='token'&&t.ownerId===ownerId))return 'This character already has a token.';
 if(o.ownerId!==p.id){delete o.maimProtection;delete o.creatureSize;delete o.shoveStr;delete o.shoveDex;delete o.shoveDC;delete o.tempHp;if(o.ownerId)setConditions(o,[]);clearDeathSaves(o);delete o.helpRound;delete o.helpTargetId;delete o.damageAffinities;delete o.concentration;delete o.grapple;for(const k of SPECIES_EFFECTS)delete o[k];}o.ownerId=p.id;o.race=p.race;o.label=p.name;o.equipment=equipmentFor(p);
 return null;
}
export const CONDITIONS=CONDITION_NAMES;
export function tokenStatsSnapshot(o){return {hp:o?.hp??10,tempHp:o?.tempHp??0,maxHp:o?.maxHp??10,ac:o?.ac??10,speed:o?.speed??30}}
export function setTokenStats(o,d){
 if(o?.type!=='token')return 'Select a token first.';
 if(d.expectedStats!==undefined){const current=tokenStatsSnapshot(o);if(Object.keys(current).some(k=>d.expectedStats?.[k]!==current[k]))return 'Token statistics changed. Review the latest values before saving.'}
 const conditions=d.conditions!==undefined?normalizeConditions(d.conditions):d.condition!==undefined?normalizeConditions([d.condition]):tokenConditions(o);
 if(!conditions||d.tempHp!==undefined&&!validTemporaryHp(d.tempHp)||!integer(d.hp,0,999)||!integer(d.maxHp,1,999)||d.hp>d.maxHp||!integer(d.ac,1,40)||!integer(d.speed??30,0,120)||(d.speed??30)%5!==0)return 'Invalid token stats.';
 const previous=o.hp;Object.assign(o,{hp:d.hp,maxHp:d.maxHp,ac:d.ac,speed:d.speed??30,autoGear:false});if(d.tempHp!==undefined)o.tempHp=d.tempHp;if(d.conditions!==undefined||d.condition!==undefined)setConditions(o,conditions);dmTokenHealthChange(o,previous);return null;
}
export function setTokenAffinities(o,value){if(o?.type!=='token')return 'Select a token first.';const normalized=normalizeAffinities(value);if(!normalized)return 'Choose valid damage affinities.';o.damageAffinities=normalized;return null}
export function tokenCannotMove(o){return o.hp===0||hasAnyCondition(o,['Grappled','Paralyzed','Petrified','Restrained','Stunned','Unconscious'])}
const tokenCell=(p,n)=>[Math.round(p.x*n),Math.round(p.y*n)];
export function tokenDistance(a,b,n){const [x,y]=tokenCell(a,n),[u,v]=tokenCell(b,n);return Math.max(Math.abs(x-u),Math.abs(y-v))*5}
const tokenSteps={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
export function tokenStepDestination(o,grid,key){
 const step=Object.hasOwn(tokenSteps,key)?tokenSteps[key]:null;if(!step)return null;
 const [x,y]=tokenCell(o,grid),a=x+step[0],b=y+step[1];
 return a<0||b<0||a>grid||b>grid?null:{x:a/grid,y:b/grid,fromX:x,fromY:y};
}
// Only visible, explicitly placed wall rectangles block tactical movement.
// A straight drag cannot jump through a wall. Tokens accidentally placed in
// a wall by a DM may move toward its nearest edge to get out.
export function tokenPathBlocked(objects,from,to){
 if(from.x===to.x&&from.y===to.y)return false;
 for(const wall of objects||[]){
  if(wall.type!=='wall'||wall.hidden||![wall.x,wall.y,wall.x2,wall.y2].every(Number.isFinite))continue;
  const left=Math.min(wall.x,wall.x2),right=Math.max(wall.x,wall.x2),top=Math.min(wall.y,wall.y2),bottom=Math.max(wall.y,wall.y2);
  const inside=p=>p.x>=left&&p.x<=right&&p.y>=top&&p.y<=bottom;
  const depth=p=>Math.min(p.x-left,right-p.x,p.y-top,bottom-p.y);
  if(inside(from)){if(!inside(to)||depth(to)<depth(from)-1e-9)continue;return true}
  // Segment-vs-axis-aligned rectangle intersection on the unit square.
  let enter=0,exit=1;
  for(const [a,b,min,max] of [[from.x,to.x,left,right],[from.y,to.y,top,bottom]]){
   const delta=b-a;
   if(Math.abs(delta)<1e-12){if(a<min||a>max){enter=2;break}continue}
   const t1=(min-a)/delta,t2=(max-a)/delta;
   enter=Math.max(enter,Math.min(t1,t2));exit=Math.min(exit,Math.max(t1,t2));
  }
  if(enter<=exit+1e-9)return true;
 }
 return false;
}
const inEncounter=(b,o)=>!b.encounter||b.encounter.phase==='idle'||b.encounter.phase==='active'&&(b.encounter.tokenIds||b.encounter.participants||[]).includes(o.id);
const isPublic=(o,players)=>!!o&&!o.hidden&&!players?.[o.ownerId]?.ghost;
export function heldGrappleTargets(b,source,players={}){
 if(!b?.round||!source||!isPublic(source,players))return [];
 return (b.objects||[]).filter(t=>t.type==='token'&&t.id!==source.id&&isPublic(t,players)&&inEncounter(b,t)&&hasCondition(t,'Grappled')&&t.grapple?.sourceId===source.id);
}
export function grappleCarryPayload(targets){return targets.map(t=>({id:t.id,x:t.x,y:t.y}))}
// Plan the whole formation before mutating any token. Never refer to hidden
// pieces as obstacles or expose their existence to the moving player.
export function planGrappleCarry(b,source,to,carry,players={}){
 const invalid=error=>({error}),n=b.grid||24;
 if(!Array.isArray(carry)||carry.length<1||carry.length>8||!b.round||!inEncounter(b,source))return invalid('Choose visible linked grapple targets.');
 const choices=heldGrappleTargets(b,source,players);
 const ids=new Set(),targets=[];
 for(const request of carry){
  const t=choices.find(q=>q.id===request?.id);
  if(!t||ids.has(t.id)||request.x!==t.x||request.y!==t.y||tokenDistance(source,t,n)>t.grapple.reach||tokenPathBlocked(b.objects,source,t))return invalid('A linked target changed. Try the movement again.');
  targets.push(t);ids.add(t.id);
 }
 const [sx,sy]=tokenCell(source,n),[ex,ey]=tokenCell(to,n),dx=ex-sx,dy=ey-sy,cells=Math.max(Math.abs(dx),Math.abs(dy));
 const moving=[source,...targets],occupied=new Set(b.objects.filter(q=>q.type==='token'&&isPublic(q,players)&&q.id!==source.id&&!ids.has(q.id)).map(q=>tokenCell(q,n).join(',')));
 const origins=moving.map(o=>({o,cell:tokenCell(o,n)})),placements=[];
 for(const {o,cell} of origins){
  const [x,y]=cell,tx=x+dx,ty=y+dy;
  if(tx<0||ty<0||tx>n||ty>n)return invalid('A carried creature would leave the map.');
  const dest={x:tx/n,y:ty/n};
  if(tokenPathBlocked(b.objects,o,dest))return invalid('A wall blocks the grapple movement. Choose another direction or release the target.');
  if(cells)for(let i=1;i<=cells;i++){
   const xx=x+Math.round(dx*i/cells),yy=y+Math.round(dy*i/cells);
   if(occupied.has(xx+','+yy))return invalid('Another visible token blocks the grapple movement.');
  }
  placements.push({token:o,...dest});
 }
 if(cells&&new Set(placements.map(p=>tokenCell(p,n).join(','))).size!==placements.length)return invalid('The grappled tokens overlap. Ask the DM to separate them.');
 // A carried creature also cannot be translated across a wall separating it
 // from the grappler at the destination.
 if(placements.slice(1).some(p=>tokenPathBlocked(b.objects,placements[0],p)))return invalid('A wall would separate the grappled creatures.');
 return {targets,placements,cost:cells*moveCost(source,targets),distance:cells*5};
}
export function moveToken(b,o,ownerId,d,players={}){
 if(!b.active||!o||o.type!=='token'||o.hidden||o.ownerId!==ownerId)return 'You can only move your own visible token.';
 if(!Number.isFinite(d.x)||!Number.isFinite(d.y)||d.x<0||d.x>1||d.y<0||d.y>1)return 'Invalid token position.';
 if(tokenCannotMove(o))return 'This token cannot move.';
 if(b.round&&b.activeTurn!==o.id)return 'Wait for your turn.';
 const n=b.grid||24,x=Math.round(d.x*n)/n,y=Math.round(d.y*n)/n;
 if(d.sequence!==undefined&&(!b.round||d.sequence!==(b.turnSequence||0)))return 'The turn has already changed.';
 if(d.expectedX!==undefined&&(o.x!==d.expectedX||o.y!==d.expectedY||d.grid!==n))return 'The token position or grid changed. Try the movement again.';
 if(d.step!==undefined){
  if(!b.round||d.sequence!==(b.turnSequence||0))return 'The turn has already changed.';
  const dest=tokenStepDestination(o,n,d.step);
  if(!dest||dest.fromX!==d.fromX||dest.fromY!==d.fromY||dest.x!==x||dest.y!==y)return 'The token position changed. Choose a direction again.';
 }
 if(tokenPathBlocked(b.objects,o,{x,y}))return 'A wall blocks that path. Move around it.';
 const cells=Math.max(Math.abs(Math.round(o.x*n)-Math.round(x*n)),Math.abs(Math.round(o.y*n)-Math.round(y*n)));
 let carryPlan=null;
 if(d.carry!==undefined){
  if(!Number.isSafeInteger(d.sequence)||d.expectedX===undefined||d.expectedY===undefined||d.grid!==n)return 'The grapple movement needs a current turn and token position.';
  carryPlan=planGrappleCarry(b,o,{x,y},d.carry,players);if(carryPlan.error)return carryPlan.error;
 }
 if(b.round){
  const cost=carryPlan?.cost??cells*moveCost(o);
  if(spentMovementFeet(o,b.round)+cost>moveBudget(o,b.round))return 'Movement budget exceeded. Use Dash if your action is available.';
  spendMovementFeet(o,b.round,cost);
 }
 if(carryPlan?.distance){for(const q of carryPlan.placements){if(q.token.x!==q.x||q.token.y!==q.y)invalidateAttackCoverFor(b,q.token.id);q.token.x=q.x;q.token.y=q.y}}
 else{if(o.x!==x||o.y!==y)invalidateAttackCoverFor(b,o.id);o.x=x;o.y=y}return null;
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
  if(!gear){const mod=modifier(p.abilities.STR);return {name:'Unarmed strike',damageType:'Bludgeoning',die:0,range:5,bonus:mod+proficiency(p.level)-maimModifiers(p).attackPenalty,damage:1+mod}}
  const {name,die,ability,range,bonus}=gear;
  const mod=ability==='finesse'?Math.max(modifier(p.abilities.STR),modifier(p.abilities.DEX)):modifier(p.abilities[ability]);
  return {name,damageType:weaponDamageType(gear.base),die,range,bonus:mod+(weaponTrained(p,gear)?proficiency(p.level):0)+bonus-maimModifiers(p).attackPenalty,damage:mod+bonus};
 }
 return {name:'Attack',damageType:ATTACK_DAMAGE_TYPES.includes(o.attackDamageType)?o.attackDamageType:presetDamageType(o.enemyPreset),die:o.attackDie??6,range:o.attackRange??5,bonus:o.attackBonus??3,damage:o.attackDamage??1};
}
export function setTokenAttack(o,d){
 if(o?.type!=='token'||o.ownerId)return 'Select a DM-controlled token.';
 if(![4,6,8,10,12].includes(d.die)||!integer(d.range,5,600)||d.range%5||!integer(d.bonus,-10,30)||!integer(d.damage,-10,30)||d.damageType!==undefined&&!ATTACK_DAMAGE_TYPES.includes(d.damageType))return 'Invalid attack configuration.';
 Object.assign(o,{attackDie:d.die,attackRange:d.range,attackBonus:d.bonus,attackDamage:d.damage,...(d.damageType?{attackDamageType:d.damageType}:{})});return null;
}
const unable=ACTION_BLOCKING_CONDITIONS;
// The tactical table treats assigned adventurers as allies and unassigned
// tokens as opponents. The 2024 Help attack option is supported for adventurers.
export function helpEligibility(b,a,t){
 if(!a?.ownerId||a.hidden||!t||t.type!=='token'||t.ownerId||t.hidden||t.hp===0)return 'Choose a visible enemy to distract.';
 if(tokenDistance(a,t,b.grid||24)>5||tokenPathBlocked(b.objects,a,t))return 'Move within 5 ft of the enemy, with no intervening wall.';
 if(!(b.turns||[]).some(q=>q.id===a.id))return 'The helper needs a place in initiative.';
 return null;
}
export function attackHelpers(b,a,t){
 if(!a?.ownerId||!t||t.ownerId||t.hidden||!b.round)return [];
 const order=b.turns||[],i=order.findIndex(q=>q.id===b.activeTurn);
 return b.objects.filter(h=>{
  if(h.type!=='token'||!h.ownerId||h.hidden||h.id===a.id||h.helpTargetId!==t.id||!h.helpRound)return false;
  const j=order.findIndex(q=>q.id===h.id);
  return i>=0&&j>=0&&((h.helpRound===b.round&&j<i)||(h.helpRound===b.round-1&&j>i));
 });
}
export function tokenAction(b,a,actor,dm,action,t=null){
 if(!b.active||!b.round||a?.type!=='token'||a.id!==b.activeTurn)return {error:'Wait for your turn.'};
 if(!dm&&(a.hidden||a.ownerId!==actor))return {error:'You can only act with your own visible token.'};
 if(action==='stand'){const error=standEligibility(b,a);if(error)return {error};const cost=standCost(a);spendMovementFeet(a,b.round,cost);setConditions(a,tokenConditions(a).filter(c=>c!=='Prone'));return {id:a.id,name:a.label||'Token',action,cost,remaining:remainingMovement(a,b.round)}}

 if(a.hp===0||hasAnyCondition(a,unable))return {error:'This token cannot act.'};
 if((a.attackRound||0)>=b.round)return {error:'This token already used its action.'};
 if(!['dash','dodge','help'].includes(action))return {error:'Unknown action.'};
 if(action==='help'){const error=helpEligibility(b,a,t);if(error)return {error};}
 a.attackRound=b.round;a.lastAction=action;
 if(action==='dash')a.dashRound=b.round;else if(action==='dodge')a.dodgeRound=b.round;else {a.helpRound=b.round;a.helpTargetId=t.id}
 return {id:a.id,name:a.label||'Token',action,...(action==='help'?{targetId:t.id,target:t.label||'Enemy'}:{})};
}
function dodging(b,t){
 if(!t.dodgeRound||t.hp===0||hasAnyCondition(t,unable)||hasAnyCondition(t,['Grappled','Restrained'])||t.speed===0)return false;
 if(t.dodgeRound===b.round)return true;
 if(t.dodgeRound!==b.round-1)return false;
 const order=b.turns||[],i=order.findIndex(q=>q.id===b.activeTurn),j=order.findIndex(q=>q.id===t.id);
 return i>=0&&j>i;
}
export function attackRollMode(b,a,t,distance,ruling='normal',abilityMode='normal'){
 const advantage=(speciesEffectActive(t,'speciesMarkUntil',b.round)||speciesEffectActive(a,'speciesFocusUntil',b.round)||attackHelpers(b,a,t).length>0||ruling==='advantage'||abilityMode==='advantage'||(!!deathStatus(t)||hasAnyCondition(t,['Blinded','Paralyzed','Petrified','Stunned','Unconscious','Restrained'])||hasCondition(a,'Invisible')||(hasCondition(t,'Prone')&&distance<=5)));
 const disadvantage=(speciesEffectActive(t,'speciesVeilUntil',b.round)||speciesEffectActive(a,'speciesVeilUntil',b.round)||ruling==='disadvantage'||abilityMode==='disadvantage'||(hasAnyCondition(a,['Blinded','Poisoned','Prone','Restrained','Frightened'])||(hasCondition(a,'Grappled')&&a.grapple&&(a.grapple.sourceHidden||a.grapple.sourceId!==t.id))||hasCondition(t,'Invisible')||(hasCondition(t,'Prone')&&distance>5)||dodging(b,t)));
 return advantage===disadvantage?'normal':advantage?'advantage':'disadvantage';
}
export function resolveSpeciesEffect(b,a,t,actor,dm,talent){
 if(!talent||talent.type!=='talent'||talent.spent)return {error:'This species talent is unavailable until a long rest.'};
 if(b.pendingDamage||!b.active||!b.round||a?.type!=='token'||a.id!==b.activeTurn)return {error:'Wait for your turn.'};
 if(!a.ownerId||a.hidden&&!dm||!dm&&a.ownerId!==actor)return {error:'Choose your own visible adventurer.'};
 if(a.hp===0||hasAnyCondition(a,unable)||(a.attackRound||0)>=b.round)return {error:'This token cannot act or already used its action.'};
 const self=speciesSelfTarget(talent),target=self?a:t;
 if(!target||target.type!=='token'||target.hidden||target.hp===0)return {error:'Choose a living visible target.'};
 if(!speciesSupport(talent)&&maimBlocksTarget(a,target))return {error:'This adventurer has Maim protection until the end of their next turn.'};
 if(talent.kind==='mark'&&(target.ownerId||target.id===a.id))return {error:'Choose an enemy to expose.'};
 if(talent.kind==='focus'&&!target.ownerId)return {error:'Choose yourself or an allied adventurer.'};
 if(!self&&((b.encounter?.phase!=='active'||b.encounter.strictRange===true)&&tokenDistance(a,target,b.grid||24)>talent.range||currentCover(b,a,target)==='total'))return {error:'Target is out of range or behind total cover.'};
 if(talent.kind==='evade'){a.dashRound=b.round;a.dodgeRound=b.round}
 else if(talent.kind==='ward')a.speciesWardUntil=b.round+1;
 else if(talent.kind==='veil')a.speciesVeilUntil=b.round+1;
 else if(talent.kind==='mark')target.speciesMarkUntil=b.round+1;
 else if(talent.kind==='focus')target.speciesFocusUntil=b.round+1;
 else return {error:'Unknown species talent.'};
 a.attackRound=b.round;a.lastAction='species';
 return {id:a.id,attack:a.label||'Adventurer',targetId:target.id,target:target.label||'Adventurer',action:'species',kind:talent.kind,name:talent.name,effect:talent.effectLabel,untilRound:b.round+1};
}
export function resolveAttack(b,a,t,actor,dm,owner,roll,abilityId=null,options={}){
 if(b.pendingDamage)return {error:"Resolve the previous hit before attacking again."};
 if(!b.active||!b.round||!a||a.type!=='token'||a.id!==b.activeTurn)return {error:'Wait for the attacking token’s turn.'};
 if(!dm&&(a.hidden||a.ownerId!==actor))return {error:'You can only attack with your own visible token.'};
 const custom=abilityId?abilityProfile(owner,abilityId):null;if(abilityId&&!custom)return {error:'This character does not have that ability.'};
 if(!t||t.type!=='token'||t.id===a.id&&custom?.type!=='heal'||(!dm&&t.hidden))return {error:'Choose a valid target.'};
 if(custom?.type!=='heal'&&maimBlocksTarget(a,t))return {error:'This adventurer has Maim protection until the end of their next turn.'};
 if(a.hp===0||hasAnyCondition(a,unable))return {error:'This token cannot act.'};
 if(deathStatus(t)==='dead')return {error:'That adventurer is dead on the battle map. The DM may adjudicate revival.'};
 if(t.hp===0&&!t.ownerId&&custom?.type!=='heal')return {error:'That target is already at zero HP.'};
 if((a.attackRound||0)>=b.round)return {error:'This token already used its action.'};
 const cover=currentCover(b,a,t);if(cover==='total')return {error:'Total cover blocks direct targeting. Ask the DM to reassess cover after moving.'};
 if(!custom&&owner&&gearInfo(equipmentFor(owner).weapon)?.twoHanded&&b.objects.some(q=>q.grapple?.sourceId===a.id&&hasCondition(q,'Grappled')))return {error:'Release your grapple before attacking with a two-handed weapon.'};
 const profile=custom||attackProfile(a,owner),distance=tokenDistance(a,t,b.grid||24);
 if((b.encounter?.phase!=='active'||b.encounter.strictRange===true)&&distance>profile.range)return {error:'Target is out of range ('+distance+' ft).'};
 if(custom?.type==='heal'){
  const dice=Array.from({length:custom.count},()=>roll(custom.die)),healing=Math.max(0,dice.reduce((sum,x)=>sum+x,custom.damage)),previous=t.hp??10;
  t.hp=Math.min(t.maxHp??10,previous+healing);afterTokenHealing(t,previous);a.attackRound=b.round;a.lastAction='heal';
  return {attackerId:a.id,targetId:t.id,attack:a.label||'Token',target:t.label||'Token',weapon:custom.name,healing:t.hp-previous,rawHealing:healing,damageDice:dice,damageSides:custom.die,damageBonus:custom.damage,remaining:t.hp,kind:'heal',damageType:'Healing'}
 }
 const helpers=attackHelpers(b,a,t);
 const mode=attackRollMode(b,a,t,distance,currentAttackMode(b,a,t),custom?.rollMode||'normal');
 for(const h of helpers){delete h.helpRound;delete h.helpTargetId;}if(speciesEffectActive(a,'speciesFocusUntil',b.round))delete a.speciesFocusUntil;
 const rolls=mode==='normal'?[roll(20)]:[roll(20),roll(20)],natural=mode==='advantage'?Math.max(...rolls):mode==='disadvantage'?Math.min(...rolls):rolls[0];
 const ac=(t.ac??10)+COVER[cover]+(speciesEffectActive(t,'speciesWardUntil',b.round)?2:0),bonus=profile.bonus-(custom?maimModifiers(owner).attackPenalty:0),total=natural+bonus,hit=natural!==1&&(natural===20||total>=ac);
 const critical=hit&&(natural===20||((!!deathStatus(t)||hasAnyCondition(t,['Paralyzed','Unconscious']))&&distance<=5));
 const base={attackerId:a.id,targetId:t.id,attack:a.label||'Token',target:t.label||'Token',weapon:profile.name,rolls,natural,mode,bonus,total,ac,cover,hit,critical,damageSides:profile.die,damageBonus:profile.damage,damageType:custom?.damageType||profile.damageType||null,...(custom&&abilityMultiplier(custom)!==1?{damageMultiplier:abilityMultiplier(custom)}:{})};
 const count=(profile.count||1)*(critical?2:1);
 a.attackRound=b.round;a.lastAction='attack';
 if(hit&&profile.die>0&&b.encounter?.phase==='active'&&options.id){
  b.pendingDamage={id:options.id,sequence:b.turnSequence||0,round:b.round,availableAt:options.availableAt??0,count,base};
  return {...base,awaitingDamage:true,damageRollId:options.id};
 }
 return applyAttackDamage(t,base,count,roll);
}
function applyAttackDamage(t,base,count,roll){
 const damageDice=base.hit&&base.damageSides>0?Array.from({length:count},()=>roll(base.damageSides)):[];
 const raw=base.hit?scaledDamage(damageDice.reduce((sum,face)=>sum+face,base.damageBonus),abilityMultiplier(base)):0;
 const applied=applyDamageAffinity(raw,effectiveAffinities(t),base.damageType),damage=applied.damage;
 const previous=t.hp??10;
 let buffer={absorbed:0,hpLost:0,remainingTempHp:temporaryHp(t)};
 if(base.hit){t.maxHp=t.maxHp??10;t.ac=t.ac??10;buffer=absorbDamage(t,damage);afterTokenDamage(t,previous,previous===0&&damage>0?Math.max(1,buffer.excess):buffer.excess,base.critical)}
 return {...base,damage,damageDice,...(base.hit?{rawDamage:applied.rawDamage,affinity:applied.affinity,absorbed:buffer.absorbed,hpLost:buffer.hpLost,remainingTempHp:buffer.remainingTempHp}:{}),remaining:t.hp??previous};
}
export function finishAttackDamage(b,id,actor,dm,roll,now){
 const pending=b.pendingDamage;
 if(!pending||pending.id!==id)return {error:'This damage roll is no longer pending.'};
 const {base}=pending,a=b.objects.find(o=>o.id===base.attackerId),t=b.objects.find(o=>o.id===base.targetId);
 if(!b.active||b.encounter?.phase!=='active'||pending.sequence!==(b.turnSequence||0)||b.activeTurn!==a?.id||pending.round!==b.round||!t)return {error:'The turn or target changed. The DM can cancel this roll.'};
 if(!dm&&(a.hidden||t.hidden||a.ownerId!==actor))return {error:'Only the acting adventurer or DM can roll damage.'};
 if(now<pending.availableAt)return {error:'Wait for the attack roll to finish.'};
 if(maimBlocksTarget(a,t))return {error:'This adventurer has Maim protection. The DM can cancel this roll.'};
 if(deathStatus(t)==='dead'||t.hp===0&&!t.ownerId)return {error:'The target is already defeated. The DM can cancel this roll.'};
 delete b.pendingDamage;
 return {...applyAttackDamage(t,base,pending.count,roll),damageRollId:pending.id};
}
export function visiblePendingDamage(b,dm,objects){
 const p=b.pendingDamage;if(!p)return null;
 const {base}=p;if(!objects.some(o=>o.id===base.attackerId)||!objects.some(o=>o.id===base.targetId))return null;
 return {id:p.id,attackerId:base.attackerId,targetId:base.targetId,attack:base.attack,target:base.target,weapon:base.weapon,count:p.count,sides:base.damageSides,critical:base.critical,availableAt:p.availableAt,...(abilityMultiplier(base)!==1?{damageMultiplier:abilityMultiplier(base),damageBonus:base.damageBonus}:{})};
}

export function syncTokenGear(o,p){if(o?.type==='token'&&o.ownerId===p.id){o.equipment=equipmentFor(p);if(o.autoGear===true){o.ac=armorClass(p);o.speed=equipmentSpeed(p)}}}
