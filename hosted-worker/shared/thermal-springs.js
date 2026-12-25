// Steamveil bathing is a modest, timed, server-authoritative out-of-combat
// heal, not a replacement for potions, food, death saves or long rests.
import {canStand} from './map.js';
import {effectiveMaxHp} from './maim.js';
export const SPRING_ZONE='district:steamveil-baths',SPRING_DURATION=8000,SPRING_COOLDOWN=600000;
export const SPRING_SEATS=Object.freeze([{id:'amber',x:248,y:244,label:'Amber pool'},{id:'jade',x:392,y:244,label:'Jade pool'},{id:'cloud',x:320,y:124,label:'Cloud pool'}]);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function springNear(p){if(!p||p.zone!==SPRING_ZONE||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!canStand(p.x,p.y,p.zone))return null;return SPRING_SEATS.map(s=>({...s,d:distance(s,p)})).filter(s=>s.d<25).sort((a,b)=>a.d-b.d)[0]||null}
export function springActive(p,now){const s=p?.thermalSpring?.active,q=springNear(p);return s&&q&&s.seat===q.id&&typeof s.id==='string'&&Number.isFinite(s.x)&&Number.isFinite(s.y)&&distance(s,p)<=12&&Number.isFinite(s.readyAt)&&Number.isFinite(s.until)&&now<s.until?s:null}
export function springCancel(p,x,y,zone){const s=p?.thermalSpring?.active;if(s&&(zone!==SPRING_ZONE||Math.hypot(x-s.x,y-s.y)>12)){delete p.thermalSpring.active;return true}return false}
export function springInteraction(p,now){const q=springNear(p);if(!q||p.ghost||p.hp<1)return null;const active=springActive(p,now),until=p.thermalSpring?.nextAt||0;
 const label=active?(now<active.readyAt?'Soaking · '+Math.ceil((active.readyAt-now)/1000)+'s':'Finish soaking'):until>now?'Spring blessing in '+Math.ceil((until-now)/60000)+'m':p.hp>=Math.max(1,p.maxHp||1)?'Enjoy the warm spring · full health':'Soak in '+q.label;
 return {...q,label,active:!!active,ready:!!active&&now>=active.readyAt,id:q.id};}
export function springAction(p,d,now,newId){
 if(!p||p.hp<1||p.ghost)return {error:'Only a living adventurer can rest at the spring.'};
 const q=springNear(p);if(!q)return {error:'Walk onto a mineral pool ledge.'};
 const state=p.thermalSpring??={},s=springActive(p,now),max=effectiveMaxHp(p);
 if(d?.action==='start'){
  if(s)return {error:'Stay still while the spring warms you.'};
  if(now<(state.nextAt||0))return {error:'The spring blessing returns in '+Math.ceil((state.nextAt-now)/60000)+' minute(s).'};
  if(p.hp>=max)return {message:'The mineral water is warm. You are already at full health.',unchanged:true};
  state.active={id:newId,seat:q.id,x:p.x,y:p.y,readyAt:now+SPRING_DURATION,until:now+SPRING_DURATION+20000};return {message:'Relax in the warm mineral water. Stay still for eight seconds.'};
 }
 if(!s||d?.action!=='finish'||d.id!==s.id)return {error:'That soak ended. Begin a new one at the ledge.'};
 if(now<s.readyAt)return {error:'Keep soaking for '+Math.ceil((s.readyAt-now)/1000)+'s.'};
 const amount=Math.max(0,Math.min(max-p.hp,Math.max(2,Math.ceil(max*.25))));delete state.active;
 if(amount<=0)return {message:'You feel warmed and rested, already at full health.'};
 p.hp+=amount;state.nextAt=now+SPRING_COOLDOWN;return {healed:amount,message:'Steamveil blessing · restored '+amount+' HP'};
}
