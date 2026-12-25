// Synchronized island tides expose shallow rock pools above the unchanged
// ocean collision boundary. Each player has a bounded material harvest.
import {canStand} from './map.js';
export const TIDE_ZONE='gullrock',TIDE_CYCLE=72000,TIDE_LOW=36000,TIDE_COOLDOWN=180000;
export const TIDE_POOLS=Object.freeze([
 {id:'west-glass',x:104,y:356,item:'sea-glass',label:'Gather sea glass'},
 {id:'western-shell',x:248,y:372,item:'pearl-shell',label:'Gather pearlescent shell'},
 {id:'east-glass',x:520,y:356,item:'sea-glass',label:'Gather sea glass'}
]);
export function tideAt(now){
 now=Number.isFinite(now)?now:0;const phase=((now%TIDE_CYCLE)+TIDE_CYCLE)%TIDE_CYCLE;
 const low=phase<TIDE_LOW,level=low?.12+.08*Math.sin(phase/36000*Math.PI):phase<48000?.20+.8*(phase-36000)/12000:phase<60000?1:1-.88*(phase-60000)/12000;
 return {low,level,phase:low?'Low tide':phase<48000?'Rising tide':phase<60000?'High tide':'Falling tide',lowIn:low?0:Math.ceil((TIDE_CYCLE-phase)/1000),nextIn:low?Math.ceil((TIDE_LOW-phase)/1000):Math.ceil((TIDE_CYCLE-phase)/1000)};
}
export function nearbyTidepool(p){
 if(!p||p.zone!==TIDE_ZONE||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!canStand(p.x,p.y,p.zone))return null;
 return TIDE_POOLS.map(q=>({...q,d:Math.hypot(p.x-q.x,p.y-q.y)})).filter(q=>q.d<24).sort((a,b)=>a.d-b.d)[0]||null;
}
export function tidepoolInteraction(p,now){
 const pool=nearbyTidepool(p);if(!pool)return null;const tide=tideAt(now),until=p.gatherCooldowns?.['tidepool:'+pool.id]||0;
 const message=!tide.low?tide.phase+' · low tide in '+tide.lowIn+'s':now<until?'Pool replenishes in '+Math.ceil((until-now)/1000)+'s':pool.label+' · low tide';
 return {...pool,label:message,ready:tide.low&&now>=until};
}
export function gatherTidepool(p,id,now){
 if(!p||p.hp<1||p.ghost)return {error:'Only a living adventurer can search the pools.'};
 const q=nearbyTidepool(p);if(!q||q.id!==id)return {error:'Walk to the tide pool first.'};
 const t=tideAt(now);if(!t.low)return {error:t.phase+' · low tide in '+t.lowIn+'s.'};
 const key='tidepool:'+q.id,cd=p.gatherCooldowns?.[key]||0;if(now<cd)return {error:'Pool replenishes in '+Math.ceil((cd-now)/1000)+'s.'};
 if(Number.isFinite(p.lastGather)&&now-p.lastGather<1500)return {error:'Give the pool a moment.'};
 if((p.inventory?.[q.item]||0)>=999)return {error:'Inventory limit reached.'};
 p.gatherCooldowns=Object.fromEntries(Object.entries(p.gatherCooldowns||{}).filter(([,until])=>until>now));p.gatherCooldowns[key]=now+TIDE_COOLDOWN;p.lastGather=now;
 p.inventory??={};p.inventory[q.item]=(p.inventory[q.item]||0)+1;return {item:q.item,source:q.label};
}
