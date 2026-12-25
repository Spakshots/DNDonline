import {deathStatus} from '../../shared/death-saves.js';
import {victoryState} from './encounter-victory-state.js';
import {tokenDistance} from '../../shared/tabletop-tokens.js';
export const RECOVERY_ACTION='__recovery__';
export function recoveryAvailable(board,actor){
 return !!actor?.ownerId&&!!victoryState(board.encounter)&&!board.pendingDamage&&!board.pendingShove;
}
export function recoveryTargets(board,actor,{dm=false}={}){
 const ids=board.encounter?.participants||board.encounter?.tokenIds||[];
 return (board.objects||[]).filter(o=>o.id!==actor.id&&ids.includes(o.id)&&deathStatus(o)==='dying'&&(dm||!o.hidden)).map(o=>({o,feet:tokenDistance(actor,o,board.grid||24)})).sort((a,b)=>a.feet-b.feet||String(a.o.id).localeCompare(String(b.o.id)));
}
export function recoveryTarget(targets,previous=''){
 return targets.some(({o})=>o.id===previous)?previous:targets[0]?.o.id||'';
}
export function recoveryMessage({life,targets=[],target,spent=false,locked=false}={}){
 if(life==='dying')return 'Roll a death save when ready.';
 if(life==='stable')return 'Stable at 0 HP. An ally can heal you.';
 if(life==='dead')return 'Your character cannot act. The DM can resolve the aftermath.';
 if(spent)return 'Recovery action used. Finish any movement or end your turn.';
 if(locked)return 'The DM will handle recovery rolls.';
 if(!targets.length)return 'No allies need first aid. Choose a healing ability if needed, or end your turn.';
 if(!target)return 'Choose an ally to administer first aid.';
 return target.feet>5?'Move within 5 ft of '+(target.o.label||'your ally')+' to administer first aid.':'Choose First aid to try to stabilize your ally.';
}
