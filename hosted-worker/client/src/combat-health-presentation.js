import {battleEventInScope,battlePresentationScope,battleRollStages} from '/shared/dice-presentation.js';
// The server commits each roll exactly once. Only the visible projection
// waits for the matching dice reveal, so no network races or duplicate damage.
const healthFields=['hp','tempHp','conditions','condition','deathStatus','deathSuccesses','deathFailures','deathPreviousCondition','deathSaveRound'];
const relevant=new Set(['board-attack-result','board-damage-result']);
const finite=n=>Number.isFinite(n);
export function createCombatHealthPresentation(){
 const pending=new Map();let scope;
 function reset(){pending.clear();scope=undefined}
 function capture(events,board){
  const current=battlePresentationScope(board);if(scope!==current){pending.clear();scope=current}
  for(const e of events||[]){
   const r=e?.data,seq=r?.eventSeq??e?.seq;if(!relevant.has(e?.event)||!Number.isSafeInteger(seq)||pending.has(seq)||!battleEventInScope(r,current)||!battleRollStages(e.event,r).length)continue;
   const target=board?.objects?.find(o=>o.type==='token'&&o.id===r.targetId);if(!target)continue;
   const changes=!r.awaitingDamage&&(r.kind==='heal'||r.hit===true);
   const before={};if(changes){
    for(const k of healthFields)if(Object.hasOwn(target,k))before[k]=Array.isArray(target[k])?[...target[k]]:target[k];
    // Multiple unseen rolls can arrive in one poll. The result itself
    // identifies the HP immediately before each hit, even in a batch.
    if(finite(r.remaining)){
     if(r.kind==='heal'&&finite(r.healing))before.hp=Math.max(0,r.remaining-r.healing);
     else if(finite(r.hpLost))before.hp=r.remaining+r.hpLost;
    }
    if(finite(r.remainingTempHp)&&finite(r.absorbed))before.tempHp=r.remainingTempHp+r.absorbed;
   }
   pending.set(seq,{scope:current,private:r.private===true,targetId:r.targetId,changes,before});
  }
 }
 function release(r){const seq=r?.eventSeq;return Number.isSafeInteger(seq)&&pending.delete(seq)}
 function project(board,{playerPreview=false}={}){
  if(!board)return board;const current=battlePresentationScope(board);
  if(scope!==current)return board;
  const entries=[...pending.entries()].sort((a,b)=>a[0]-b[0]).map(([,p])=>p).filter(p=>!playerPreview||!p.private);
  if(!entries.length)return board;
  const first=new Map();for(const p of entries)if(p.changes&&!first.has(p.targetId))first.set(p.targetId,p.before);
  const objects=(board.objects||[]).map(o=>{const before=first.get(o.id);if(!before)return o;const copy={...o};for(const k of healthFields){if(Object.hasOwn(before,k))copy[k]=before[k];else delete copy[k]}return copy});
  const hideVictory=!!board.encounter?.won&&objects.some(o=>first.has(o.id)&&!o.ownerId&&o.hp>0&&board.objects.find(t=>t.id===o.id)?.hp===0);
  const encounter=hideVictory?{...board.encounter,won:false,victoryReady:false,rewarded:false}:board.encounter;
  return {...board,objects,encounter}
 }
 function reconcile(board){const current=battlePresentationScope(board);if(scope!==current){pending.clear();scope=current}}
 return {capture,release,project,reconcile,reset,hasPending:({playerPreview=false}={})=>playerPreview?[...pending.values()].some(p=>!p.private):pending.size>0};
}
