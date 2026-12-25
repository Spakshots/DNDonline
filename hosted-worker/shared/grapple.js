// SRD 5.2.1 / 2024 Rules Glossary, Grappling and Grappled.
// The DM adjudicates the initial grapple and size restrictions. Linked
// grapples enforce range, attack penalties, escape action and release.
import {hasCondition,hasAnyCondition,setConditions,tokenConditions,ACTION_BLOCKING_CONDITIONS} from './conditions.js';
import {modifier,proficiency} from './rules.js';
import {tokenDistance,tokenPathBlocked} from './tabletop-tokens.js';
import {combatCheck} from './combat-checks.js';
const bad=error=>({error}),integer=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
const participant=(b,o)=>o?.type==='token'&&(b.encounter?.phase!=='active'||b.encounter.tokenIds.includes(o.id));
export function linkedGrapple(o){return hasCondition(o,'Grappled')&&o?.grapple&&typeof o.grapple.sourceId==='string'?o.grapple:null}
export function grappleDC(source,player){
 // NPCs don't necessarily have character scores; their attack bonus offers a
 // transparent suggested DC, not an official stat block. The DM can override.
 return player?8+modifier(player.abilities?.STR??10)+proficiency(player.level):Math.max(1,Math.min(40,8+(source?.attackBonus??3)))
}
export function clearGrapple(o){
 if(!o?.grapple&&!hasCondition(o,'Grappled'))return false;
 delete o.grapple;setConditions(o,tokenConditions(o).filter(c=>c!=='Grappled'));return true
}
export function grappleSourceEligible(b,target,source,players,reach=5){
 if(!participant(b,target)||!participant(b,source)||target.id===source.id)return 'Choose another combat token.';
 if(source.hp===0||hasAnyCondition(source,ACTION_BLOCKING_CONDITIONS)||players?.[source.ownerId]?.ghost||players?.[target.ownerId]?.ghost)return 'Choose a conscious grappler and a participant.';
 if(tokenDistance(target,source,b.grid||24)>reach||tokenPathBlocked(b.objects,source,target))return 'The grappler must be within its reach and not separated by a wall.';
 return null
}
export function setLinkedGrapple(board,target,source,players,data){
 if(!board?.active||!board.round||!participant(board,target))return bad('Choose a token in active combat.');
 const reach=data?.reach??5,dc=data?.dc??grappleDC(source,players?.[source?.ownerId]);
 if(!integer(reach,5,30)||reach%5||!integer(dc,1,40))return bad('Choose a valid reach and escape DC.');
 const error=grappleSourceEligible(board,target,source,players,reach);if(error)return bad(error);
 const previous=target.grapple,conditions=tokenConditions(target);
 if(!conditions.includes('Grappled'))setConditions(target,[...conditions,'Grappled']);
 target.grapple={sourceId:source.id,dc,reach};
 // Replace prior authored timing when switching grapplers; leave other conditions.
 if(previous?.sourceId!==source.id&&target.conditionExpiries)delete target.conditionExpiries.Grappled;
 return {targetId:target.id,sourceId:source.id,dc,reach}
}
// Broken links automatically release. An unrelated manually applied legacy
// Grappled condition is left alone until the DM links or removes it.
export function reconcileGrapples(board,players){
 const released=[];
 for(const target of board?.objects||[]){
  if(!target.grapple)continue;
  const link=linkedGrapple(target);
  if(!link){delete target.grapple;continue}
  const source=board.objects.find(o=>o.id===link.sourceId);
  if(!board.active||!board.round||grappleSourceEligible(board,target,source,players,link.reach)){
   clearGrapple(target);released.push({id:target.id,name:target.label||'Token',hidden:!!target.hidden||!!players?.[target.ownerId]?.ghost})
  }
 }return released
}
export function escapeGrapple(board,target,player,data,random=Math.random,dm=false){
 if(!board?.active||!board.round||board.activeTurn!==target?.id||board.pendingDamage||!participant(board,target))return bad('Wait for your turn and finish pending rolls.');
 const link=linkedGrapple(target);
 if(!link)return bad('Ask the Dungeon Master to link this grapple first.');
 if((target.ownerId?(!player||player.id!==target.ownerId):!dm)||target.hp===0||hasAnyCondition(target,ACTION_BLOCKING_CONDITIONS))return bad('This token cannot attempt an escape.');
 if((target.attackRound||0)>=board.round)return bad('You already used your action.');
 if(!['Athletics','Acrobatics'].includes(data?.skill)||!['normal','advantage','disadvantage'].includes(data?.mode??'normal'))return bad('Choose Athletics or Acrobatics and a valid roll mode.');
 let roll;
 if(player)roll=combatCheck(board,player,{kind:'skill',skill:data.skill,mode:data.mode??'normal'},random);
 else{
  const bonus=data.bonus??0;if(!integer(bonus,-10,30))return bad('Choose a monster skill modifier from -10 to 30.');
  const requested=data.mode??'normal',disadv=hasCondition(target,'Poisoned')||hasCondition(target,'Frightened'),mode=disadv?(requested==='advantage'?'normal':'disadvantage'):requested;
  const rolls=Array.from({length:mode==='normal'?1:2},()=>Math.floor(random()*20)+1);if(rolls.some(v=>!integer(v,1,20)))return bad('Invalid saving roll.');
  const face=mode==='advantage'?Math.max(...rolls):mode==='disadvantage'?Math.min(...rolls):rolls[0];
  roll={rolls,face,modifier:bonus,total:face+bonus,mode};
 }
 if(!roll||roll.automatic)return bad('Unable to resolve escape check.');
 const passed=roll.total>=link.dc;target.attackRound=board.round;target.lastAction='escape';
 if(passed)clearGrapple(target);
 return {...roll,id:target.id,name:target.label||player?.name||'Token',dc:link.dc,passed,skill:data.skill}
}
