// Forced displacement is distinct from voluntary movement. A shove, spell or
// DM ruling cannot consume the target's movement budget, even when prone.
import {tokenPathBlocked} from './tabletop-tokens.js';
import {invalidateAttackCoverFor} from './battle-cover.js';
export const FORCED_DIRECTIONS=Object.freeze({N:[0,-1],NE:[1,-1],E:[1,0],SE:[1,1],S:[0,1],SW:[-1,1],W:[-1,0],NW:[-1,-1]});
export const FORCED_DISTANCE=[5,10,15,20,25,30];
const bad=error=>({error});
export function forceCell(o,n){return [Math.round(o.x*n),Math.round(o.y*n)]}
export function forceEligible(b,o){
 if(!b?.active||!b.round||o?.type!=='token'||!b.objects.some(q=>q.id===o.id))return 'Choose a token in active combat.';
 if(b.encounter&&b.encounter.phase!=='idle'&&(b.encounter.phase!=='active'||!(b.encounter.tokenIds||b.encounter.participants||[]).includes(o.id)))return 'Choose an active encounter participant.';
 return null
}
export function forcePlan(b,o,direction,distance){
 const error=forceEligible(b,o);if(error)return bad(error);
 if(!Object.hasOwn(FORCED_DIRECTIONS,direction)||!FORCED_DISTANCE.includes(distance))return bad('Choose a direction and distance from 5 to 30 feet.');
 const n=b.grid||24,[dx,dy]=FORCED_DIRECTIONS[direction],[sx,sy]=forceCell(o,n);
 const occupied=new Set(b.objects.filter(q=>q.type==='token'&&q.id!==o.id).map(q=>forceCell(q,n).join(',')));
 let from={x:o.x,y:o.y},moved=0,reason=null;
 for(let step=1;step<=distance/5;step++){
  const x=sx+dx*step,y=sy+dy*step;
  if(x<0||x>n||y<0||y>n){reason='Edge of the map';break}
  const next={x:x/n,y:y/n};
  if(tokenPathBlocked(b.objects,from,next)){reason='Wall blocks the path';break}
  if(occupied.has(x+','+y)){reason='Another token occupies the space';break}
  // A diagonal move may not squeeze between two occupied orthogonal cells.
  if(dx&&dy&&occupied.has((x-dx)+','+y)&&occupied.has(x+','+(y-dy))){reason='No space between tokens';break}
  from=next;moved+=5
 }
 return {x:from.x,y:from.y,moved,requested:distance,reason,fromX:sx,fromY:sy,direction}
}
export function applyForcedMotion(b,o,d){
 if(!Number.isSafeInteger(d?.sequence)||d.sequence!==(b.turnSequence||0))return bad('The turn has already changed.');
 if(b.pendingDamage||b.objects.some(q=>q.concentration?.pending))return bad('Resolve pending rolls first.');
 const plan=forcePlan(b,o,d.direction,d.distance);if(plan.error)return plan;
 if(plan.fromX!==d.fromX||plan.fromY!==d.fromY||o.x!==d.expectedX||o.y!==d.expectedY||d.grid!==(b.grid||24))return bad('The token position or grid changed. Preview again.');
 if(!plan.moved)return bad(plan.reason||'No legal displacement.');
 invalidateAttackCoverFor(b,o.id);o.x=plan.x;o.y=plan.y;return plan;
}
export function shoveDirection(source,target,n){
 const [a,b]=forceCell(source,n),[x,y]=forceCell(target,n),dx=Math.sign(x-a),dy=Math.sign(y-b);
 return Object.keys(FORCED_DIRECTIONS).find(k=>FORCED_DIRECTIONS[k][0]===dx&&FORCED_DIRECTIONS[k][1]===dy)||null
}
