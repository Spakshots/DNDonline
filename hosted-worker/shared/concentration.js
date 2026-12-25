// 2024 Free Rules: https://www.dndbeyond.com/sources/dnd/br-2024/rules-glossary
// The DM chooses the effect to track; spell-specific effects remain under DM control.
import {hasAnyCondition,ACTION_BLOCKING_CONDITIONS} from './conditions.js';
import {characterCheck} from './rules.js';
const bad=error=>({error});
export function concentrationIncapacitated(token){return token?.hp===0||hasAnyCondition(token,ACTION_BLOCKING_CONDITIONS)}
export function concentrationDC(damage){return Math.min(30,Math.max(10,Math.floor(damage/2)))}
export function activeConcentration(token){return token?.concentration&&typeof token.concentration.label==='string'?token.concentration:null}
export function clearConcentration(token){if(token?.concentration){delete token.concentration;return true}return false}
export function startConcentration(board,token,data){
 if(!board?.active||!board.round||token?.type!=='token'||board.encounter?.phase==='active'&&!board.encounter.tokenIds.includes(token.id))return bad('Choose a token in active combat.');
 if(concentrationIncapacitated(token))return bad('An incapacitated or defeated token cannot concentrate.');
 const label=typeof data?.label==='string'?data.label.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,80):'';
 const until=data?.expiresRound??null,bonus=data?.bonus??0;
 if(!label||until!==null&&(!Number.isInteger(until)||until<=board.round||until>board.round+600)||!token.ownerId&&(!Number.isInteger(bonus)||bonus< -10||bonus>30))return bad('Enter an effect, optional future round, and valid Constitution save bonus.');
 if(activeConcentration(token)?.pending)return bad('Resolve or end the current concentration first.');
 token.concentration={label,...(until===null?{}:{expiresRound:until}),...(token.ownerId?{}:{bonus})};return {label}
}
// Queue a separate manual save after each actual damage event. Damage zero
// and healing never create a check; an unconscious target immediately loses it.
export function queueConcentrationDamage(token,damage,id,now,delay=820){
 const c=activeConcentration(token);if(!c||!Number.isInteger(damage)||damage<=0)return false;
 if(concentrationIncapacitated(token)){clearConcentration(token);return true}
 if(c.pending)return false;
 c.pending={id,damage,dc:concentrationDC(damage),availableAt:now+delay};return true
}
export function pendingConcentration(board){return board?.active&&board.round?board.objects.filter(o=>activeConcentration(o)?.pending):[]}
export function reconcileConcentration(board){
 let changed=false;
 for(const o of board?.objects||[]){
  const c=activeConcentration(o);if(!c)continue;
  if(!board.active||!board.round||board.encounter?.phase==='active'&&!board.encounter.tokenIds.includes(o.id)||concentrationIncapacitated(o)||Number.isInteger(c.expiresRound)&&board.round>=c.expiresRound)changed=clearConcentration(o)||changed;
 }return changed
}
export function resolveConcentration(board,token,player,data,roll,now){
 const c=activeConcentration(token);
 if(!board?.active||!board.round||!c?.pending||data?.requestId!==c.pending.id)return bad('This concentration save is no longer pending.');
 if(concentrationIncapacitated(token))return bad('Concentration has already ended.');
 if(now<c.pending.availableAt)return bad('Wait for the damage dice to finish.');
 const mode=data?.mode??'normal';if(!['normal','advantage','disadvantage'].includes(mode))return bad('Choose a valid roll mode.');
 let r;
 if(player)r=characterCheck(player,{kind:'save',ability:'CON',mode},()=> (roll(20)-.5)/20);
 else {const rolls=Array.from({length:mode==='normal'?1:2},()=>roll(20));if(!rolls.every(n=>Number.isInteger(n)&&n>=1&&n<=20))return bad('Invalid die roll.');
  const face=mode==='advantage'?Math.max(...rolls):mode==='disadvantage'?Math.min(...rolls):rolls[0],modifier=c.bonus||0;r={rolls,face,modifier,total:face+modifier,mode}}
 if(!r||!Number.isInteger(r.face)||r.face<1||r.face>20)return bad('Invalid die roll.');
 const dc=c.pending.dc,passed=r.total>=dc,label=c.label;
 if(!passed)clearConcentration(token);else delete c.pending;
 return {...r,id:token.id,name:token.label||'Token',effect:label,dc,passed}
}
