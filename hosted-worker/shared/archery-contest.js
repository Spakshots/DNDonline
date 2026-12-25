// An optional fictional fairground timing game, separate from battle or dice.
// The server owns each round and timing window. Only the first attainment of
// each ribbon tier grants rewards, so replay cannot farm XP, gold or gear.
import {canStand} from './map.js';
export const ARCHERY_ZONE='lanternrest';
export const ARCHERY_MARK=Object.freeze({x:480,y:208});
export const ARCHERY_TARGETS=Object.freeze([{x:424,y:128},{x:480,y:128},{x:552,y:128}]);
export const ARCHERY_PRIZE='Shortbow:rare';
export const ARCHERY_PERIOD=4800,ARCHERY_DELAY=1000,ARCHERY_LIMIT=18000;
const centers=[.40,.62,.37],goldWidths=[.13,.115,.10];
const ribbons=[{min:0,name:'Practice',xp:0,gold:0},{min:3,name:'Bronze',xp:35,gold:3},{min:6,name:'Silver',xp:75,gold:7},{min:8,name:'Gold',xp:125,gold:12}];
const validNow=n=>Number.isFinite(n);
export function archeryNear(zone,x,y){return zone===ARCHERY_ZONE&&Number.isFinite(x)&&Number.isFinite(y)&&canStand(x,y,zone)&&Math.hypot(x-ARCHERY_MARK.x,y-ARCHERY_MARK.y)<29}
export function archeryBest(p){return Math.max(0,Math.min(9,Math.trunc(Number(p?.archeryContest?.best)||0)))}
export function archeryRibbon(score){return ribbons.filter(r=>score>=r.min).at(-1)||ribbons[0]}
export function archeryRound(p,now){
 const s=p?.archeryContest?.round;
 if(!s||typeof s.id!=='string'||!Array.isArray(s.shots)||s.shots.length>=3||!validNow(s.readyAt)||!validNow(s.expiresAt)||now>s.expiresAt)return null;
 return s;
}
export function archeryTiming(round,now){
 if(!round)return null;
 const i=round.shots.length,phase=now<round.readyAt?0:((now-round.readyAt)%ARCHERY_PERIOD)/ARCHERY_PERIOD;
 return {phase,center:centers[i],goldWidth:goldWidths[i],silverWidth:goldWidths[i]+.09,bronzeWidth:goldWidths[i]+.18,ready:now>=round.readyAt,remaining:Math.max(0,round.expiresAt-now),shot:i+1};
}
export function archeryInteraction(p,now){
 if(!archeryNear(p?.zone,p?.x,p?.y))return null;
 const r=archeryRound(p,now);
 return {label:r?'Release shot '+(r.shots.length+1)+' / 3':'Enter archery contest',active:!!r};
}
export function archeryAction(p,d,now,awardXP,newId){
 if(!p||p.hp<1||p.ghost)return {error:'Only a living adventurer can enter the contest.'};
 if(!archeryNear(p.zone,p.x,p.y))return {error:'Stand at the marked archery line.'};
 const best=archeryBest(p),state=p.archeryContest??={best:0},round=archeryRound(p,now);
 if(d?.action==='start'){
  if(round)return {replay:true,round,message:'Your current contest is ready.'};
  if(now<(state.nextAt||0))return {error:'The targets are being reset. Try again in a moment.'};
  state.round={id:newId,shots:[],readyAt:now+ARCHERY_DELAY,expiresAt:now+ARCHERY_DELAY+ARCHERY_LIMIT};
  return {round:state.round,message:'Three shots. Press F when the marker enters the gold band.'};
 }
 if(d?.action!=='release'||!round||d.id!==round.id||d.shot!==round.shots.length)return {error:'That shot is no longer available. Start a new contest.'};
  // A bounded input timestamp accounts for network transit, not arbitrary
 // client scoring; the server still owns the window, score and exact shot.
 const at=Number.isFinite(d.releasedAt)&&d.releasedAt>=now-650&&d.releasedAt<=now+100?Math.min(d.releasedAt,now):now;
 const t=archeryTiming(round,at);if(!t.ready)return {error:'Wait for the timing marker to begin.'};
 const dist=Math.abs(t.phase-t.center),points=dist<=t.goldWidth?3:dist<=t.silverWidth?2:dist<=t.bronzeWidth?1:0;
 const next=[...round.shots,points],total=next.reduce((a,b)=>a+b,0);
 if(next.length<3){
  state.round={...round,shots:next,readyAt:now+ARCHERY_DELAY,expiresAt:now+ARCHERY_DELAY+ARCHERY_LIMIT};
  return {shot:next.length,points,total,round:state.round,message:['Miss','Outer ring','Inner ring','Bullseye!'][points]+' · '+total+' / 9'};
 }
 const former=archeryRibbon(best),ribbon=archeryRibbon(total),newBest=Math.max(best,total),reward={xp:Math.max(0,ribbon.xp-former.xp),gold:Math.max(0,ribbon.gold-former.gold)};
 state.best=newBest;state.last={score:total,shots:next,ribbon:ribbon.name,finishedAt:now};state.round=null;state.nextAt=now+3000;
 if(reward.xp)awardXP(p,reward.xp);p.gold+=reward.gold;
 // A full bag does not lose the prize or produce duplicate rewards. Claim at
 // the line after freeing a slot; a previously awarded prize is perpetual.
 if(archeryRibbon(newBest).name==='Gold'&&!state.prizeGranted){
  if((p.inventory?.[ARCHERY_PRIZE]||0)<999){p.inventory??={};p.inventory[ARCHERY_PRIZE]=(p.inventory[ARCHERY_PRIZE]||0)+1;state.prizeGranted=true;reward.item=ARCHERY_PRIZE}
  else state.prizeOwed=true;
 }
 if(state.prizeGranted)delete state.prizeOwed;
 return {shot:3,points,total,ribbon:ribbon.name,best:newBest,reward,message:ribbon.name+(ribbon.name==='Practice'?' round':' ribbon')+' · '+total+' / 9'+(reward.xp?' · +'+reward.xp+' XP · +'+reward.gold+' GP':'')+(reward.item?' · Rare Shortbow +1!':state.prizeOwed?' · Prize waiting; make room and replay.':'')};
}
