// Server-authoritative physical woodland ritual. Progress is character-scoped,
// survives reconnect, and cannot be awarded again or by remote interaction.
import {zoneInfo,canStand} from './map.js';
export const WOODLAND_GROVE='district:moonroot-grove';
export const WOODLAND_SANCTUM='district:rootheart-sanctum';
export const WOODLAND_SEQUENCE=Object.freeze(['seed','rain','sun','bloom']);
export const WOODLAND_REWARD=Object.freeze({xp:175,gold:10});
export const WOODLAND_CLUE='First the seed sleeps beneath the earth. Rain wakes it. The sun warms it. At last, the bloom rises.';
export function woodlandProgress(p){
 const q=p?.woodlandRunes;
 if(q?.solved===true)return {step:4,solved:true};
 return {step:Number.isInteger(q?.step)?Math.max(0,Math.min(3,q.step)):0,solved:false};
}
export function nearbyWoodlandRune(zone,x,y){
 if(![WOODLAND_GROVE,WOODLAND_SANCTUM].includes(zone)||!Number.isFinite(x)||!Number.isFinite(y)||!canStand(x,y,zone))return null;
 const z=zoneInfo(zone);if(zone===WOODLAND_SANCTUM){const q=z.rootheartAltar;return Math.hypot(x-q.x,y-q.y)<27?q:null}
 const all=[z.runeClue,...z.runeStones];let best=null,near=27;
 for(const r of all){const d=Math.hypot(r.x-x,r.y-y);if(d<near){best=r;near=d}}
 return best?{...best,label:best.id==='inscription'?best.label:'Touch the '+best.label+' stone'}:null;
}
export function activateWoodlandRune(p,id,now,awardXP){
 if(p.hp<1||p.ghost)return {error:'Only a living adventurer can perform the ritual.'};
 const rune=nearbyWoodlandRune(p.zone,p.x,p.y);
 if(!rune||rune.id!==id)return {error:'Walk closer to that runestone.'};
 const q=woodlandProgress(p);
 if(id==='rootheart'){
  if(!q.solved)return {error:'The living amber is quiet. Complete the Moonroot rite first.'};
  if(p.woodlandRunes.nectarClaimed)return {message:'A warm light pulses in the Heartwood. You have already received its blessing.',progress:q,unchanged:true};
  if((p.inventory?.['rootheart-nectar']||0)>=999)return {error:'Make room in your bag for the Rootheart nectar.'};
  p.inventory['rootheart-nectar']=(p.inventory['rootheart-nectar']||0)+1;p.woodlandRunes.nectarClaimed=true;
  return {message:'The ancient tree offers you a rare vial of Rootheart nectar.',progress:q,nectar:true};
 }
 if(id==='inscription')return {message:WOODLAND_CLUE,progress:q,clue:true,unchanged:true};
 // A completed ritual stays solved; touching a stone never rewards again.
 if(q.solved)return {message:'All four runes glow. The Rootheart Sanctum is open.',progress:q,unchanged:true};
 if(Number.isFinite(p.woodlandRunes?.at)&&now-p.woodlandRunes.at<600)return {error:'Let the stone settle for a moment.'};
 // A mistaken invocation returns to zero, or starts again if Seed was touched.
 const correct=WOODLAND_SEQUENCE[q.step]===id,step=correct?q.step+1:id===WOODLAND_SEQUENCE[0]?1:0,solved=step===4;
 p.woodlandRunes={step,solved,at:now};
 if(solved){
  awardXP(p,WOODLAND_REWARD.xp);p.gold+=WOODLAND_REWARD.gold;
  return {message:'The Rootheart awakens! +175 XP · +10 GP · Sanctum unlocked.',progress:{step,solved},reward:{...WOODLAND_REWARD}};
 }
 return {message:correct?'The '+rune.label.replace(/^Touch the | stone$/g,'')+' rune glows · '+step+' / 4':step===1?'The ritual begins anew · 1 / 4':'The stones fall quiet. Read the inscription and begin again.',progress:{step,solved},correct};
}
export function woodlandGateError(p,gate){return gate?.runeGate&&!woodlandProgress(p).solved?'The Rootheart is sealed. Awaken the four stones in the proper order.':null}
