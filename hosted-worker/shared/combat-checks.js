// Apply only unambiguous tabletop condition modifiers. The same server function
// is used by player, delegated DM, and accepted directed-check requests.
import {characterCheck,checkInfo} from './rules.js';
import {hasCondition} from './conditions.js';

export function currentCombatToken(board,player){
 if(!board?.active||!board.round||!player||player.ghost)return null;
 return board.objects.find(o=>o.type==='token'&&o.ownerId===player.id&&!o.hidden&&(board.encounter?.phase!=='active'||board.encounter.tokenIds.includes(o.id)))||null
}
export function combatCheck(board,p,data,random=Math.random){
 const info=checkInfo(p,data),requested=data?.mode??'normal';
 if(!info||!['normal','advantage','disadvantage'].includes(requested))return null;
 const token=currentCombatToken(board,p);if(!token)return characterCheck(p,data,random);
 const kind=data?.kind||'ability',reasons=[];
 if(kind==='save'&&['STR','DEX'].includes(info.ability)){
  const blocked=['Paralyzed','Petrified','Stunned','Unconscious'].filter(c=>hasCondition(token,c)||c==='Unconscious'&&token.hp===0);
  if(blocked.length)return {automatic:true,label:info.label,mode:'normal',total:null,passed:false,conditionNote:blocked.join(' / ')+' · automatic failure'};
 }
 if(kind==='save'&&info.ability==='DEX'&&hasCondition(token,'Restrained'))reasons.push('Restrained');
 if(kind!=='save'){
  if(hasCondition(token,'Poisoned')&&!hasCondition(token,'Petrified'))reasons.push('Poisoned');
  if(hasCondition(token,'Frightened'))reasons.push('Frightened');
 }
 const mode=reasons.length?(requested==='advantage'?'normal':'disadvantage'):requested;
 const rolled=characterCheck(p,{...data,mode},random);
 if(!rolled)return null;
 return {...rolled,...(reasons.length?{conditionNote:reasons.join(' / ')+(requested==='advantage'?' · advantage cancels disadvantage':' · disadvantage')}: {})}
}
