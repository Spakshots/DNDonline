// Skywatch's optional observatory puzzle. Each adventurer has a stable
// three-ring sky chart; only the server can grant the once-only discovery.
import {canStand} from './map.js';
export const SKY_LENS_ZONE='story:skywatch:0:upper',SKY_LENS_MARK={x:408,y:200},SKY_LENS_REWARD='skywatch-astrolabe',SKY_LENS_XP=100;
const hash=s=>{let h=2166136261;for(const ch of String(s||''))h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;return h};
export const LENS_RING_LABELS=Object.freeze(['Outer ring','Middle ring','Inner ring']);
export const LENS_DIRECTIONS=Object.freeze(['North','Northeast','East','Southeast','South','Southwest','West','Northwest']);
export function skyLensTarget(id){const n=hash('skywatch:'+id);return [n&7,(n>>>10)&7,(n>>>20)&7]}
export function skyLensStart(id){return skyLensTarget(id).map((v,i)=>(v+[3,5,2][i])%8)}
export function validSkyLensRings(r){return Array.isArray(r)&&r.length===3&&Array.from(r).every(v=>Number.isInteger(v)&&v>=0&&v<8)}
export function skyLensNear(p){return !!(p&&p.zone===SKY_LENS_ZONE&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&canStand(p.x,p.y,p.zone)&&Math.hypot(p.x-SKY_LENS_MARK.x,p.y-SKY_LENS_MARK.y)<28)}
export function skyLensInteraction(p){return skyLensNear(p)&&p.hp>0&&!p.ghost?{label:p.skyLensSolved?'Revisit star chart':'Align the stellar lens'}:null}
export function solveSkyLens(p,rings,awardXP){
 if(!p||p.hp<1||p.ghost)return {error:'Only a living adventurer can align the lens.'};
 if(!skyLensNear(p))return {error:'Walk to the brass observatory lens first.'};
 if(!validSkyLensRings(rings))return {error:'Choose three valid ring positions.'};
 if(p.skyLensSolved)return {replay:true,message:'This star chart is already recorded.'};
 const target=skyLensTarget(p.id);
 if(!rings.every((r,i)=>r===target[i])){const correct=rings.filter((r,i)=>r===target[i]).length;return {mistake:true,correct,message:correct+' / 3 rings aligned. Compare the coloured stars with the reference chart.'}}
 if((p.inventory?.[SKY_LENS_REWARD]||0)>=999)return {error:'Make room for the astrolabe before recording the chart.'};
 p.skyLensSolved=true;p.inventory??={};p.inventory[SKY_LENS_REWARD]=(p.inventory[SKY_LENS_REWARD]||0)+1;awardXP(p,SKY_LENS_XP);
 return {solved:true,item:SKY_LENS_REWARD,xp:SKY_LENS_XP,message:'The three constellations align! Skywatch astrolabe · +'+SKY_LENS_XP+' XP'};
}
