import {speciesSelfTarget,speciesSupport} from '../../shared/species-talents.js';
import {maimBlocksTarget,maimProtected} from '../../shared/maim.js';
import {deathStatus} from '../../shared/death-saves.js';
import {tokenDistance} from '../../shared/tabletop-tokens.js';
import {shoveEligibility} from '../../shared/shove.js';
import {conditionLabel} from '../../shared/conditions.js';
// The target selection belongs to one authoritative turn, not a character
// carried from a previous turn. A tap selects only; it never attacks.
export function combatTargetSelection(previous,priorTurn,nextTurn,choices){
 return priorTurn===nextTurn&&choices.some(({o})=>o.id===previous)?previous:'';
}
export function chooseCombatTarget(point,choices,hit,isBoss,{dm=false,blocked=false}={}){
 if(blocked&&!dm)return null;
 const ordered=choices.slice().reverse().filter(({o})=>dm||!o.hidden);
 return ordered.find(({o})=>!isBoss(o)&&hit(point,o))||ordered.find(({o})=>hit(point,o))||null;
}
export function combatTargetLabel(o,feet,status){
 const hp=Number.isFinite(o.hp)&&Number.isFinite(o.maxHp)?' · '+o.hp+'/'+o.maxHp+' HP'+(o.tempHp?' +'+o.tempHp+' THP':''):'';
 return (o.label||'Token')+' · '+(status||'AC '+(o.ac??10))+hp+' · '+feet+' ft';
}

// Cache exactly what is rendered, including timed conditions. Preserve the
// selected target within the same turn when its stats or status change.
export function combatTargetKey(turn,abilityId,choices,describe){
 return JSON.stringify([turn,abilityId,choices.map(({o,feet})=>[o.id,describe(o,feet)])])
}

// Every new authoritative turn begins with the equipped weapon, including
// revisiting the same actor. Within one turn keep a valid explicit choice.
export function combatAbilitySelection(previous,priorTurn,nextTurn,abilities){
 if(priorTurn!==nextTurn)return '';
 return ['__shove__','__grapple__'].includes(previous)||abilities.some(q=>q.id===previous&&!q.spent)?previous:'';
}
export function quickMoveMatches(ticket,tokenId,sequence){
 return !!ticket&&ticket.tokenId===tokenId&&ticket.sequence===sequence;
}

// Identical target list for a real player and a host's server-projected
// read-only preview. No DM-only object is introduced in the player path.
export function combatTargetOptions(board,actor,choice,{dm=false}={}){
 if(!actor)return [];
 const selfOnly=choice?.consumable||speciesSelfTarget(choice),support=speciesSupport(choice),healing=choice?.type==='heal',talent=choice?.type==='talent';
 return (board.objects||[]).filter(o=>(board.encounter?.phase!=='active'||(board.encounter.participants||board.encounter.tokenIds||[]).includes(o.id))&&o.type==='token'&&(selfOnly?o.id===actor.id:support?!!o.ownerId:healing||o.id!==actor.id)&&(!choice?.species||!o.hidden)&&(dm||!o.hidden)&&(healing||support||selfOnly||!maimBlocksTarget(actor,o))&&(!talent||o.hp>0)&&(choice?.kind!=='mark'||!o.ownerId)&&(o.hp!==0||deathStatus(o)==='dying'||deathStatus(o)==='stable'||healing&&!o.ownerId)&&deathStatus(o)!=='dead').map(o=>({o,feet:tokenDistance(actor,o,board.grid||24)}));
}
export function describeCombatTarget(o,feet){
 return combatTargetLabel(o,feet,deathStatus(o))+(conditionLabel(o)?' · '+conditionLabel(o):'')+(maimProtected(o)?' · Maim protected':'');
}
export function defaultCombatTarget(board,actor,choice,targets,{previous='',isShove=false,effect='push'}={}){
 if(!actor)return '';
 const selfOnly=choice?.consumable||speciesSelfTarget(choice),support=speciesSupport(choice),healing=choice?.type==='heal';
 // A server-projected default only exists for the active boss. Keep explicit
 // DM choices and do not bypass the usual shove/grapple or player targeting.
 if(!isShove&&!actor.ownerId&&!choice&&Object.hasOwn(board,'bossDefaultTarget'))
  return previous||(targets.some(({o})=>o.id===board.bossDefaultTarget)?board.bossDefaultTarget:'');
 const opponents=targets.filter(({o})=>o.hp!==0&&!!o.ownerId!==!!actor.ownerId);
 let selected=selfOnly?actor.id:previous||(support&&targets.length===1?targets[0].o.id:'')||(!healing&&board.encounter?.phase==='active'&&opponents.length===1?opponents[0].o.id:'');
 if(isShove&&shoveEligibility(board,actor,targets.find(({o})=>o.id===selected)?.o,effect)){
  const adjacent=opponents.filter(({o})=>!shoveEligibility(board,actor,o,effect));
  if(adjacent.length===1)selected=adjacent[0].o.id;
 }
 return selected;
}

// A resolved hit/contest belongs to the authoritative target, even after a
// refresh, opening a new view or an ability list changing between rolls.
export function pendingCombatSelection(board,actor){
 if(!actor)return null;
 const damage=board.pendingDamage?.attackerId===actor.id?board.pendingDamage:null;
 const shove=board.pendingShove?.attackerId===actor.id?board.pendingShove:null;
 const pending=damage||shove;if(!pending)return null;
 const target=(board.objects||[]).find(o=>o.type==='token'&&o.id===pending.targetId);
 const action=damage?(damage.weapon||'Attack'):shove.effect==='grapple'?'Grapple':shove.effect==='prone'?'Knock prone':'Shove';
 return {id:pending.id||pending.targetId,kind:damage?'damage':'contest',action,targetId:target?.id||'',targets:target?[{o:target,feet:tokenDistance(actor,target,board.grid||24)}]:[]};
}
