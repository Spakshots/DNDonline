// Four old maritime signal lanterns along the actual horseshoe cave path.
// Discovery is personal, order-independent, and cannot cross water or combat.
import {canStand} from './map.js';
export const GROTTO_ZONE='cave:tidal-grotto',GROTTO_REWARD='tidekeeper-compass',GROTTO_XP=140;
export const GROTTO_SIGNALS=Object.freeze([
 {id:'harbor',name:'Harbor flame',x:232,y:364,color:0xe7bd77,light:0xffe6a2,verse:'When daylight fails, remember the harbor.'},
 {id:'shoal',name:'Shoal flame',x:152,y:236,color:0x76c9c3,light:0xd1f2df,verse:'Where waves break white, keep the rocks to port.'},
 {id:'star',name:'Star flame',x:376,y:140,color:0xa99ad7,light:0xe7d8ff,verse:'When clouds hide the moon, hold fast to the northern star.'},
 {id:'home',name:'Home flame',x:488,y:284,color:0xe99484,light:0xffdbb7,verse:'When all four lights burn, every sailor has a road home.'}
]);
const valid=new Set(GROTTO_SIGNALS.map(a=>a.id));
export function grottoProgress(p){
 return [...new Set((Array.isArray(p?.grottoSignals)?p.grottoSignals:[]).filter(id=>valid.has(id)))];
}
const reachable=(p,m)=>{
 const d=Math.hypot(m.x-p.x,m.y-p.y);
 if(!(d<28))return false;
 for(let i=0;i<=Math.ceil(d/3);i++){const f=d?Math.min(1,i*3/d):0;if(!canStand(p.x+(m.x-p.x)*f,p.y+(m.y-p.y)*f,GROTTO_ZONE))return false}
 return true;
};
export function grottoInteraction(p){
 if(!p||p.zone!==GROTTO_ZONE||p.ghost||!(p.hp>0)||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!canStand(p.x,p.y,GROTTO_ZONE))return null;
 const mark=GROTTO_SIGNALS.filter(m=>reachable(p,m)).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];if(!mark)return null;
 const progress=grottoProgress(p);
 return {...mark,lit:progress.includes(mark.id),label:(progress.includes(mark.id)?'Read ':'Light ')+mark.name+' · '+progress.length+'/4'};
}
export function activateGrottoSignal(p,id,awardXP){
 if(!p||p.ghost||!(p.hp>0))return {error:'Only a living adventurer can tend the signal lanterns.'};
 const near=grottoInteraction(p);if(!near||near.id!==id)return {error:'Walk to the named signal lantern along the dry grotto path first.'};
 const progress=grottoProgress(p);if(progress.includes(id))return {replay:true,message:near.verse+' · '+progress.length+'/4 lit'};
 const complete=progress.length===3;
 if(complete&&(p.inventory?.[GROTTO_REWARD]||0)>=999)return {error:'Make room in your inventory for the Tidekeeper’s compass.'};
 p.grottoSignals=[...progress,id];
 if(complete){p.inventory??={};p.inventory[GROTTO_REWARD]=(p.inventory[GROTTO_REWARD]||0)+1;awardXP(p,GROTTO_XP);return {complete:true,item:GROTTO_REWARD,xp:GROTTO_XP,count:4,message:'All four harbor signals are lit. The Tidekeeper’s compass appears in the final flame.'}}
 return {count:p.grottoSignals.length,message:near.verse+' · '+p.grottoSignals.length+'/4 lit'};
}
