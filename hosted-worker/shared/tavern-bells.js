// Optional Bell Court Tavern performance. The server owns each private verse,
// demonstration window, sequential note inputs and once-only festival prize.
import {canStand} from './map.js';
export const BELL_ZONE='interior:district:crown-arcade:3',BELL_MARK={x:472,y:216};
export const BELL_NOTES=Object.freeze(['C','E','G','A']);
export const BELL_STEP_MS=820,BELL_PRELUDE_MS=650,BELL_REWARD='bellcourt-medallion',BELL_XP=120,BELL_GOLD=8;
const lengths=[3,4,5];
const valid=Number.isFinite;
export function bellNear(p){return p?.zone===BELL_ZONE&&valid(p.x)&&valid(p.y)&&canStand(p.x,p.y,p.zone)&&Math.hypot(p.x-BELL_MARK.x,p.y-BELL_MARK.y)<30}
function melody(id,verse){let seed=2166136261;for(const c of id+':'+verse)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;const out=[];for(let i=0;i<lengths[verse];i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;let n=seed>>>29&3;if(i&&n===out.at(-1))n=(n+1+(seed>>>24&1))%4;out.push(n)}return out}
function makeRound(id,verse,at,notes=melody(id,verse)){const readyAt=at+BELL_PRELUDE_MS+notes.length*BELL_STEP_MS;return {id,verse,notes,step:0,demoAt:at+BELL_PRELUDE_MS,readyAt,until:readyAt+60000}}
export function bellRound(p,now){const r=p?.bellCourt?.round;return r&&typeof r.id==='string'&&Number.isInteger(r.verse)&&r.verse>=0&&r.verse<3&&Array.isArray(r.notes)&&r.notes.length===lengths[r.verse]&&r.notes.every(n=>Number.isInteger(n)&&n>=0&&n<4)&&Number.isInteger(r.step)&&r.step>=0&&r.step<r.notes.length&&valid(r.demoAt)&&valid(r.readyAt)&&valid(r.until)&&now<r.until?r:null}
export function bellPresentation(r,now){if(!r)return null;const i=Math.floor((now-r.demoAt)/BELL_STEP_MS),demo=now<r.readyAt&&i>=0&&i<r.notes.length,beat=demo?((now-r.demoAt)%BELL_STEP_MS)/BELL_STEP_MS:0;return {ready:now>=r.readyAt,cue:demo?i:-1,note:demo&&beat<.72?r.notes[i]:null,verse:r.verse+1,step:r.step,length:r.notes.length}}
export function bellInteraction(p,now){if(!bellNear(p)||p.hp<1||p.ghost)return null;const r=bellRound(p,now);return {label:r?(now<r.readyAt?'Listen to the melody':'Replay melody'):p.bellCourt?.claimed?'Play the chimes again':'Join the Bell Court performance',active:!!r}}
export function bellAction(p,d,now,awardXP,newId){
 if(!p||p.hp<1||p.ghost)return {error:'Only a living adventurer can play the chimes.'};
 if(!bellNear(p))return {error:'Walk to the Bell Court chimes first.'};
 const r=bellRound(p,now),state=p.bellCourt??={best:0};
 if(d?.action==='start'){
  if(r)return {error:'Your current melody is ready. Replay it if needed.'};
  state.round=makeRound(newId,0,now);return {message:'Watch or listen to the bells, then repeat the melody.'};
 }
 if(!r||d?.id!==r.id)return {error:'That verse is no longer available. Start a new performance.'};
 if(d.action==='replay'){
  if(now<r.readyAt)return {error:'Let the melody finish first.'};
  state.round=makeRound(newId,r.verse,now,r.notes);return {message:'Listen again, then repeat the melody.'};
 }
 if(d.action!=='note'||d.step!==r.step||!Number.isInteger(d.note)||d.note<0||d.note>=4)return {error:'Play the next note in this verse.'};
 if(now<r.readyAt)return {error:'Wait for the full melody before playing.'};
 if(d.note!==r.notes[r.step]){state.round=makeRound(newId,r.verse,now,r.notes);return {mistake:true,message:'Try that verse again. Listen to the melody.'};}
 if(r.step+1<r.notes.length){state.round={...r,step:r.step+1};return {message:'Note '+(r.step+1)+' / '+r.notes.length};}
 if(r.verse<2){state.best=Math.max(state.best||0,r.verse+1);state.round=makeRound(newId,r.verse+1,now);return {verse:r.verse+1,message:'Verse '+(r.verse+1)+' complete! Listen to the next melody.'};}
 if(!state.claimed&&(p.inventory?.[BELL_REWARD]||0)>=999)return {error:'Make room for the festival medallion, then play the last note.'};
 state.best=3;state.round=null;state.lastCompleted=now;
 if(state.claimed)return {completed:true,replay:true,message:'Bravo! The Bell Court applauds your encore.'};
 state.claimed=true;awardXP(p,BELL_XP);p.gold=(p.gold||0)+BELL_GOLD;p.inventory??={};p.inventory[BELL_REWARD]=(p.inventory[BELL_REWARD]||0)+1;
 return {completed:true,item:BELL_REWARD,xp:BELL_XP,gold:BELL_GOLD,message:'Bravo! Bell Court festival medallion · +'+BELL_XP+' XP · +'+BELL_GOLD+' GP'};
}
