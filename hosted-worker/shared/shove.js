import {maimBlocksTarget} from './maim.js';
// 2024 Free Rules: Unarmed Strike (Shove), Strength/Dexterity saving throw,
// DC 8 + STR modifier + proficiency. Creature size is not sprite scale.
// https://www.dndbeyond.com/sources/dnd/br-2024/rules-glossary#UnarmedStrike
import {setLinkedGrapple,linkedGrapple} from './grapple.js';
import {equipmentFor} from './equipment.js';
import {CREATURE_SIZES as SIZE_CATEGORIES,creatureSize as classifyCreatureSize} from './creature-size.js';
import {modifier,proficiency} from './rules.js';
import {combatCheck} from './combat-checks.js';
import {hasCondition,hasAnyCondition,tokenConditions,setConditions,ACTION_BLOCKING_CONDITIONS} from './conditions.js';
import {tokenDistance,tokenPathBlocked} from './tabletop-tokens.js';
import {forceEligible,forcePlan,forceCell,shoveDirection} from './forced-motion.js';
import {invalidateAttackCoverFor} from './battle-cover.js';
export const CREATURE_SIZES=SIZE_CATEGORIES;
export function creatureSize(o){return classifyCreatureSize(o)}
const validInt=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b,bad=error=>({error});
export function setShoveProfile(o,d){
 if(o?.type!=='token')return 'Choose a combat token.';
 if(d.size!==null&&!CREATURE_SIZES.includes(d.size))return 'Choose a creature size.';
 if(!o.ownerId&&(!validInt(d.str,-10,30)||!validInt(d.dex,-10,30)||d.dc!==null&&!validInt(d.dc,1,40)))return 'Choose valid monster saving bonuses and shove DC.';
 if(d.size===null)delete o.creatureSize;else o.creatureSize=d.size;
 if(!o.ownerId){o.shoveStr=d.str;o.shoveDex=d.dex;if(d.dc===null)delete o.shoveDC;else o.shoveDC=d.dc}
 return null;
}
export function shoveDifficulty(a,p){
 return p?Math.max(1,Math.min(40,8+modifier(p.abilities?.STR??10)+proficiency(p.level))):validInt(a?.shoveDC,1,40)?a.shoveDC:Math.max(1,Math.min(40,8+(a?.attackBonus??3)))
}
export function freeGrappleHands(b,a,player){
 if(!a?.ownerId)return 1; // Monster appendages are DM-adjudicated.
 const eq=player?equipmentFor(player):a.equipment||{},held=b.objects.filter(o=>linkedGrapple(o)?.sourceId===a.id).length;
 return Math.max(0,2-Number(!!eq.weapon)-Number(!!eq.shield)-held)
}
export function shoveEligibility(b,a,t,effect='push',player=null){
 if(maimBlocksTarget(a,t))return 'This adventurer has Maim protection until the end of their next turn.';
 if(forceEligible(b,a)||forceEligible(b,t)||b.activeTurn!==a?.id)return 'Choose a target during your active turn.';
 if(a.id===t.id||a.hidden||t.hidden||a.hp===0||t.hp===0&&!t.ownerId||hasAnyCondition(a,ACTION_BLOCKING_CONDITIONS))return 'Choose a visible target and a conscious attacker.';
 if((a.attackRound||0)>=b.round)return 'You already used your action.';
 if(b.pendingDamage||b.pendingShove||b.objects.some(o=>o.concentration?.pending))return 'Resolve pending rolls first.';
 if(!['push','prone','grapple'].includes(effect))return 'Choose push, knock prone or grapple.';
 if(tokenDistance(a,t,b.grid||24)!==5||tokenPathBlocked(b.objects,a,t))return 'Unarmed control requires an adjacent target within 5 feet and no wall.';
 if(CREATURE_SIZES.indexOf(creatureSize(t))-CREATURE_SIZES.indexOf(creatureSize(a))>1)return 'The target is more than one creature size larger.';
 if(effect==='grapple'&&hasCondition(t,'Grappled'))return 'This target already has a grapple. The DM can adjust the linked source.';
 if(effect==='grapple'&&freeGrappleHands(b,a,player)<1)return 'You need a free hand to grapple.';
 if(effect==='prone'&&hasCondition(t,'Prone'))return 'This target is already prone.';
 if(effect==='push'){const direction=shoveDirection(a,t,b.grid||24),plan=direction&&forcePlan(b,t,direction,5);if(!plan?.moved)return 'No legal space behind the target. Choose knock prone.'}
 return null;
}
export function beginShove(b,a,t,player,d,id){
 if(!Number.isSafeInteger(d?.sequence)||d.sequence!==(b.turnSequence||0))return bad('The turn has already changed.');
 const error=shoveEligibility(b,a,t,d.effect,player);if(error)return bad(error);
 const q={id,sequence:b.turnSequence||0,round:b.round,attackerId:a.id,targetId:t.id,effect:d.effect,dc:shoveDifficulty(a,player),oldAttackRound:a.attackRound,oldLastAction:a.lastAction};
 b.pendingShove=q;a.attackRound=b.round;a.lastAction=q.effect==='grapple'?'grapple':'shove';return q;
}
export function visiblePendingShove(b,objects){
 const q=b.pendingShove;if(!q)return null;
 const a=objects.find(o=>o.id===q.attackerId&&!o.hidden),t=objects.find(o=>o.id===q.targetId&&!o.hidden);
 if(!a||!t)return null;
 return {id:q.id,attackerId:a.id,targetId:t.id,attacker:a.label||'Token',target:t.label||'Token',effect:q.effect,dc:q.dc};
}
export function cancelShove(b,id){
 const q=b.pendingShove;if(!q||q.id!==id)return bad('This shove is no longer pending.');
 const a=b.objects.find(o=>o.id===q.attackerId);
 if(a&&b.round===q.round&&b.turnSequence===q.sequence&&a.attackRound===q.round&&['shove','grapple'].includes(a.lastAction)){
  if(q.oldAttackRound===undefined)delete a.attackRound;else a.attackRound=q.oldAttackRound;
  if(q.oldLastAction===undefined)delete a.lastAction;else a.lastAction=q.oldLastAction;
 }
 delete b.pendingShove;return {ok:true};
}
function monsterSave(t,ability,mode,roll){
 const blocked=['Paralyzed','Petrified','Stunned','Unconscious'].filter(c=>hasCondition(t,c));
 if(blocked.length)return {automatic:true,total:null,mode:'normal',conditionNote:blocked.join(' / ')+' · automatic failure'};
 if(ability==='DEX'&&hasCondition(t,'Restrained'))mode=mode==='advantage'?'normal':'disadvantage';
 const rolls=Array.from({length:mode==='normal'?1:2},()=>roll(20));if(!rolls.every(n=>validInt(n,1,20)))return null;
 const face=mode==='advantage'?Math.max(...rolls):mode==='disadvantage'?Math.min(...rolls):rolls[0],mod=ability==='STR'?(t.shoveStr??0):(t.shoveDex??0);
 return {rolls,face,modifier:mod,total:face+mod,mode}
}
export function resolveShove(b,d,player,roll,players={}){
 const q=b.pendingShove;if(!q||q.id!==d?.id)return bad('This shove is no longer pending.');
 if(!b.active||!b.round||q.sequence!==b.turnSequence||q.round!==b.round||b.activeTurn!==q.attackerId)return bad('The turn changed. The DM can cancel the shove.');
 const a=b.objects.find(o=>o.id===q.attackerId),t=b.objects.find(o=>o.id===q.targetId);
 if(!a||!t||a.hidden||t.hidden||tokenDistance(a,t,b.grid||24)!==5||tokenPathBlocked(b.objects,a,t))return bad('The participants changed. The DM can cancel the shove.');
 const ability=d.ability,mode=d.mode??'normal';if(!['STR','DEX'].includes(ability)||!['normal','advantage','disadvantage'].includes(mode))return bad('Choose a Strength or Dexterity saving throw.');
 const r=player?combatCheck(b,player,{kind:'save',ability,mode},()=> (roll(20)-.5)/20):monsterSave(t,ability,mode,roll);
 if(!r||!r.automatic&&!validInt(r.face,1,20))return bad('Unable to resolve the saving throw.');
 const passed=!r.automatic&&r.total>=q.dc;let outcome='Resisted',moved=0;
 if(!passed&&q.effect==='prone'){setConditions(t,[...new Set([...tokenConditions(t),'Prone'])]);if(t.conditionExpiries)delete t.conditionExpiries.Prone;outcome='Knocked prone'}
 if(!passed&&q.effect==='grapple'){const linked=setLinkedGrapple(b,t,a,players,{dc:q.dc,reach:5});if(linked.error)return bad(linked.error);outcome='Grappled · escape DC '+q.dc}
 if(!passed&&q.effect==='push'){
  const direction=shoveDirection(a,t,b.grid||24),plan=direction&&forcePlan(b,t,direction,5);
  if(plan?.moved){invalidateAttackCoverFor(b,t.id);t.x=plan.x;t.y=plan.y;moved=plan.moved;outcome='Pushed '+moved+' ft'}else outcome='Blocked by terrain';
 }
 delete b.pendingShove;
 return {...r,id:t.id,name:t.label||'Token',attackerId:a.id,attacker:a.label||'Token',targetId:t.id,ability,dc:q.dc,passed,effect:q.effect,outcome,moved}
}
