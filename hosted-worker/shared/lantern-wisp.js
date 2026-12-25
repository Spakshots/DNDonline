// A personal, optional lantern-wisp chase along the real Lantern Fen bridge.
// All positions and rewards are server-derived; no collision or travel is changed.
import {canStand} from './map.js';
export const WISP_ZONE='trail:2:2',WISP_MARK={x:152,y:248};
export const WISP_ANCHORS=Object.freeze([{x:224,y:240},{x:336,y:240},{x:480,y:240}]);
export const WISP_REWARD='wisp-dew',WISP_XP=100,WISP_DURATION=90000;
const radius=26,finite=Number.isFinite;
const near=(p,q,d)=>!!p&&p.zone===WISP_ZONE&&finite(p.x)&&finite(p.y)&&canStand(p.x,p.y,p.zone)&&Math.hypot(p.x-q.x,p.y-q.y)<d;
export function wispRound(p,now){const r=p?.lanternWisp?.round;return r&&typeof r.id==='string'&&Number.isInteger(r.stage)&&r.stage>=0&&r.stage<3&&finite(r.started)&&finite(r.until)&&now>=r.started&&now<r.until?r:null}
export function wispPoint(r,now){if(!r)return null;const a=WISP_ANCHORS[r.stage];if(!a)return null;const t=(now-r.started)/900+r.stage*1.8;return {x:a.x+12*Math.sin(t),y:a.y+8*Math.cos(t*.77),stage:r.stage}}
export function wispInteraction(p,now){
 if(p?.zone!==WISP_ZONE||p.ghost||p.hp<1)return null;
 const r=wispRound(p,now),q=wispPoint(r,now);
 if(r&&near(p,q,radius))return {label:'Touch lantern wisp · '+(r.stage+1)+' / 3',stage:r.stage,id:r.id};
 if(!r&&near(p,WISP_MARK,30))return {label:p.lanternWisp?.claimed?'Follow the wisp again':'Awaken the lantern wisp',start:true};
 return null;
}
export function wispAction(p,d,now,awardXP,newId){
 if(!p||p.hp<1||p.ghost)return {error:'Only a living adventurer can follow the wisp.'};
 const r=wispRound(p,now);
 if(d?.action==='start'){
  if(r)return {error:'Follow the glowing wisp along the bridge.'};
  if(!near(p,WISP_MARK,30))return {error:'Walk to the old lantern at Lantern Fen.'};
  p.lanternWisp??={};p.lanternWisp.round={id:newId,stage:0,started:now,until:now+WISP_DURATION};
  return {message:'Follow the glowing wisp east along the bridge. Touch it three times in 90 seconds.'};
 }
 if(!r||d?.action!=='touch'||d.id!==r.id||d.stage!==r.stage)return {error:'That wisp is no longer there. Return to the old lantern.'};
 const point=wispPoint(r,now);if(!near(p,point,radius))return {error:'Move closer to the drifting light.'};
 const state=p.lanternWisp;
 if(r.stage<2){state.round={...r,stage:r.stage+1};return {stage:r.stage+1,message:'Lantern wisp '+(r.stage+1)+' / 3 · follow it east!'};}
 if(!state.claimed&&(p.inventory?.[WISP_REWARD]||0)>=999)return {error:'Make space for the wisp’s gift, then touch it again.'};
 state.round=null;state.lastCompleted=now;
 if(state.claimed)return {completed:true,replay:true,message:'Three lights reunited. The wisp dances away.'};
 state.claimed=true;awardXP(p,WISP_XP);p.inventory??={};p.inventory[WISP_REWARD]=(p.inventory[WISP_REWARD]||0)+1;
 return {completed:true,item:WISP_REWARD,xp:WISP_XP,message:'The Lantern Wisp reunited · +'+WISP_XP+' XP · Lantern dew'};
}
