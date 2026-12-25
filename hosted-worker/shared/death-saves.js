import {tokenConditions,hasCondition,hasAnyCondition,setConditions,ACTION_BLOCKING_CONDITIONS} from './conditions.js';
// SRD 5.2.1 / 2024 Basic Rules inspired tabletop-token death saves.
// https://www.dndbeyond.com/sources/dnd/br-2024/playing-the-game
// These states never delete a character. Active authored encounters synchronize HP separately.
const down=o=>o?.type==='token'&&!!o.ownerId&&o.hp===0;
const bad=error=>({error});
export function deathStatus(o){return down(o)?o.deathStatus||'dying':null}
export function clearDeathSaves(o,condition=true){
 if(condition&&(o.deathStatus||o.deathPreviousCondition)&&hasCondition(o,'Unconscious')){const next=tokenConditions(o).filter(c=>c!=='Unconscious');if(!Array.isArray(o.conditions)&&o.deathPreviousCondition&&o.deathPreviousCondition!=='None')next.push(o.deathPreviousCondition);setConditions(o,next)}
 for(const k of ['deathStatus','deathSuccesses','deathFailures','deathPreviousCondition','deathSaveRound'])delete o[k];
}
function markDying(o){
 if(!o.deathStatus){o.deathPreviousCondition=o.condition==='Unconscious'?'None':o.condition||'None';o.deathStatus='dying';o.deathSuccesses=0;o.deathFailures=0}
 const next=tokenConditions(o);if(!Array.isArray(o.conditions)&&o.deathPreviousCondition&&o.deathPreviousCondition!=='None'&&!next.includes(o.deathPreviousCondition))next.push(o.deathPreviousCondition);if(!next.includes('Unconscious'))next.push('Unconscious');setConditions(o,next);if(o.conditionExpiries)delete o.conditionExpiries.Unconscious;
}
function stable(o){o.deathStatus='stable';o.deathSuccesses=0;o.deathFailures=0}
function dead(o){markDying(o);o.deathStatus='dead';o.deathFailures=3}
export function afterTokenDamage(o,previous,damage,critical=false){
 if(!down(o)||damage<=0)return;markDying(o);
 if(damage-previous>=o.maxHp){dead(o);return}
 if(previous===0&&o.deathStatus!=='dead'){if(o.deathStatus==='stable'){o.deathStatus='dying';o.deathSuccesses=0;o.deathFailures=0}o.deathFailures=Math.min(3,(o.deathFailures||0)+(critical?2:1));if(o.deathFailures>=3)dead(o)}
}
export function afterTokenHealing(o,previous){if(o.ownerId&&previous===0&&o.hp>0)clearDeathSaves(o,true)}
export function dmTokenHealthChange(o,previous){
 if(!o.ownerId)return;
 if(o.hp>0){clearDeathSaves(o,previous===0||!!o.deathStatus);return}
 markDying(o);
}
export function rollDeathSave(board,o,actor,dm,roll){
 if(!board.active||!board.round||o?.id!==board.activeTurn||deathStatus(o)!=='dying')return bad('Only a dying adventurer can roll on their active turn.');
 if(!dm&&(o.hidden||o.ownerId!==actor))return bad('You can only roll for your own visible token.');
 if((o.deathSaveRound||0)>=board.round)return bad('Death save already rolled this round.');
 markDying(o);const face=roll(20);if(!Number.isInteger(face)||face<1||face>20)return bad('Invalid die roll.');
 o.deathSaveRound=board.round;
 let outcome='';
 if(face===20){o.hp=1;clearDeathSaves(o);outcome='Recovered 1 HP'}
 else if(face>=10){o.deathSuccesses=(o.deathSuccesses||0)+1;if(o.deathSuccesses>=3){stable(o);outcome='Stabilized'}else outcome='Success'}
 else{o.deathFailures=(o.deathFailures||0)+(face===1?2:1);if(o.deathFailures>=3){dead(o);outcome='Died on the battle map'}else outcome=face===1?'Two failures':'Failure'}
 // A natural 20 restores HP; preserve the same-round marker against new down/re-roll.
 o.deathSaveRound=board.round;
 return {id:o.id,name:o.label||'Adventurer',face,outcome,successes:o.deathSuccesses||0,failures:o.deathFailures||0,status:deathStatus(o)||'recovered'};
}
export function stabilizeToken(board,a,target,actor,dm,roll,bonus){
 if(!board.active||!board.round||a?.type!=='token'||a.id!==board.activeTurn||a.hp===0||hasAnyCondition(a,ACTION_BLOCKING_CONDITIONS))return bad('Only an active conscious token can administer first aid.');
 if(!dm&&(a.hidden||a.ownerId!==actor))return bad('You can only act with your own visible token.');
 if((a.attackRound||0)>=board.round)return bad('This token already used its action.');
 if(deathStatus(target)!=='dying'||(!dm&&target.hidden))return bad('Choose a visible dying adventurer.');
 const n=board.grid||24,dist=Math.max(Math.abs(Math.round(a.x*n)-Math.round(target.x*n)),Math.abs(Math.round(a.y*n)-Math.round(target.y*n)))*5;
 if(dist>5)return bad('Move within 5 feet of that adventurer.');
 const face=roll(20),total=face+bonus;if(total>=10){markDying(target);stable(target)}
 a.attackRound=board.round;a.lastAction='first-aid';return {id:a.id,name:a.label||'Adventurer',targetId:target.id,target:target.label||'Adventurer',face,modifier:bonus,total,passed:total>=10};
}
