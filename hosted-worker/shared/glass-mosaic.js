// Sunstone's glassworkers repair the Palace of Dawn's stained-glass designs.
// A stable six-piece order is personal; rewards are authoritative and once-only.
import {canStand} from './map.js';
export const GLASS_ZONE='interior:sunstone:3',GLASS_MARK={x:253,y:236},GLASS_REWARD='sunstone-prism',GLASS_XP=120;
export const GLASS_TILES=Object.freeze([
 {name:'Sun',color:'#e5bc64',light:'#fff0b4',dark:'#a77532'},
 {name:'Dune',color:'#df8c61',light:'#ffd3a2',dark:'#9e5545'},
 {name:'Oasis',color:'#72c4bd',light:'#c7f5da',dark:'#397975'},
 {name:'Star',color:'#8b96d4',light:'#d9d8fc',dark:'#4b548c'},
 {name:'Palm',color:'#8fbf79',light:'#e7f4ad',dark:'#496f46'},
 {name:'Ember',color:'#d4778d',light:'#ffcbcb',dark:'#873d51'}
]);
const hash=s=>{let h=2166136261;for(const c of String(s||''))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h};
export function glassTarget(id){let n=hash('sunstone-mosaic:'+id),out=[0,1,2,3,4,5];for(let i=5;i>0;i--){n=(Math.imul(n,1664525)+1013904223)>>>0;const j=n%(i+1);[out[i],out[j]]=[out[j],out[i]]}return out}
export function glassStart(id){const a=glassTarget(id);return [a[4],a[2],a[1],a[5],a[0],a[3]]}
export function validGlassTiles(a){return Array.isArray(a)&&a.length===6&&new Set(a).size===6&&Array.from(a).every(v=>Number.isInteger(v)&&v>=0&&v<6)}
export function glassNear(p){return !!(p&&p.zone===GLASS_ZONE&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&canStand(p.x,p.y,p.zone)&&Math.hypot(p.x-GLASS_MARK.x,p.y-GLASS_MARK.y)<29)}
export function glassInteraction(p){return glassNear(p)&&p.hp>0&&!p.ghost?{label:p.glassMosaicSolved?'Revisit Sunstone mosaic':'Restore the sun mosaic'}:null}
export function solveGlassMosaic(p,tiles,awardXP){
 if(!p||p.hp<1||p.ghost)return {error:'Only a living adventurer can restore the mosaic.'};
 if(!glassNear(p))return {error:'Walk to the mosaic workbench inside Sunstone Glassworks.'};
 if(!validGlassTiles(tiles))return {error:'Each of the six glass pieces must be used exactly once.'};
 if(p.glassMosaicSolved)return {replay:true,message:'This masterpiece is already recorded.'};
 const target=glassTarget(p.id),correct=tiles.filter((v,i)=>v===target[i]).length;
 if(correct!==6)return {mistake:true,correct,message:correct+' / 6 pieces restored. Compare the symbols and swap two pieces.'};
 if((p.inventory?.[GLASS_REWARD]||0)>=999)return {error:'Make room for your prism before accepting it.'};
 p.glassMosaicSolved=true;p.inventory??={};p.inventory[GLASS_REWARD]=(p.inventory[GLASS_REWARD]||0)+1;awardXP(p,GLASS_XP);
 return {solved:true,item:GLASS_REWARD,xp:GLASS_XP,message:'Sunlight floods the restored mosaic! Sunstone prism · +'+GLASS_XP+' XP'};
}
