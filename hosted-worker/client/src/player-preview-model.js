// Presentation from the server's already filtered player board.
// Only trusted DM preview controls may bypass player-only roll restrictions.
import {hasCondition,hasAnyCondition,conditionLabel,tokenConditions,ACTION_BLOCKING_CONDITIONS} from '../../shared/conditions.js';
import {deathStatus} from '../../shared/death-saves.js';
import {speciesSelfTarget,speciesSupport,speciesEffectActive} from '../../shared/species-talents.js';
import {pendingDamageFormula} from '../../shared/custom-abilities.js';
import {gearInfo} from '../../shared/equipment.js';
import {COVER,coverLabel} from '../../shared/battle-cover.js';
import {shoveEligibility} from '../../shared/shove.js';
import {remainingMovement,movementBudgetRemaining,heldGrappleTargets,standEligibility,standCost,helpEligibility,attackRollMode,attackHelpers,tokenCannotMove,tokenStepDestination,tokenPathBlocked,grappleCarryPayload,planGrappleCarry} from '../../shared/tabletop-tokens.js';
import {combatTargetOptions,describeCombatTarget,defaultCombatTarget,combatAbilitySelection,combatTargetSelection,pendingCombatSelection} from './combat-targeting.js';
import {combatSpentLabel,combatTurnCompletion,actionBlockReason,combatMoveSummary,potionRecoveryPreview} from './combat-move-summary.js';
import {describeMoveChoices,moveGuideAvailability,moveGuideOption} from './combat-move-guide.js';
import {pendingTurnReason} from './initiative-bar-ui.js';
export function playerPreviewModel(s,playerId,selection={},now=Date.now(),{dmControl=false,presentationPending=false}={}){
 const own=(s.objects||[]).find(o=>o.type==='token'&&!o.hidden&&o.ownerId===playerId),isTurn=!!own&&own.id===s.activeTurn&&!!s.round;
 const pendingConcentration=(s.objects||[]).filter(o=>o.concentration?.pending),shove=s.pendingShove||null;
 const pendingSaves=pendingConcentration.map(o=>({name:o.label||'Token',dc:o.concentration.pending.dc,label:o.concentration.label,own:o.ownerId===playerId,available:!s.dmOnlyRolls&&o.ownerId===playerId&&(!o.concentration.pending.availableAt||o.concentration.pending.availableAt<=now)}));
 const ownFocus=own?.concentration&&!own.concentration.pending?own.concentration:null;
 const turn=JSON.stringify([playerId,own?.id,s.round,s.turnSequence]),base={own,isTurn,turn,pendingSaves,shove,ownFocus,dmOnly:!!s.dmOnlyRolls,dmControl};
 if(!own||!isTurn)return {...base,selection:{turn,action:'',target:'',effect:'push',carry:true},visible:!!shove||pendingSaves.length>0||!!ownFocus};
 const all=s.characterActions?.[playerId]||[],weapon=s.activeWeapon?.tokenId===own.id?s.activeWeapon:null;
 const action=selection.turn===turn?combatAbilitySelection(selection.action,turn,turn,all.filter(q=>!moveGuideAvailability(q,own).disabled)):'';
 const effect=action==='__grapple__'?'grapple':selection.turn===turn&&selection.effect==='prone'?'prone':'push';
 const choice=all.find(o=>o.id===action),isShove=action==='__shove__'||action==='__grapple__',healing=choice?.type==='heal',talent=choice?.type==='talent';
 const moveGuide=describeMoveChoices(all,weapon?.name||'Equipped weapon',{actor:own});
 const actions=[{id:'',label:weapon?.name||'Equipped weapon'},{id:'__shove__',label:'Shove · unarmed control'},{id:'__grapple__',label:'Grapple · unarmed control'},...all.map(q=>moveGuideOption(q,own))];
 const resolving=pendingCombatSelection(s,own),targets=resolving?resolving.targets:combatTargetOptions(s,own,choice),prev=combatTargetSelection(selection.target,selection.turn,turn,targets),targetId=resolving?resolving.targetId:defaultCombatTarget(s,own,choice,targets,{previous:prev,isShove,effect});
 const target=targets.find(q=>q.o.id===targetId),life=deathStatus(own),spent=(own.attackRound||0)>=s.round,unavailable=own.hp===0||hasAnyCondition(own,ACTION_BLOCKING_CONDITIONS),focusWaiting=pendingConcentration.length>0||!!shove;
 const held=heldGrappleTargets(s,own),carry=selection.turn!==turn||selection.carry!==false,carrying=carry?held:[];
 const speedLeft=remainingMovement(own,s.round,carrying),rawBudget=movementBudgetRemaining(own,s.round);
 let status=(own.label||'Token')+(life==='dying'?' · Death saves '+(own.deathSuccesses||0)+'✓ / '+(own.deathFailures||0)+'✕':life==='stable'?' · Stable at 0 HP':life==='dead'?' · Dead on battle map':spent?' · '+combatSpentLabel(own.lastAction):unavailable?' · Cannot act':' · Action ready');
 if(!unavailable)status+=hasCondition(own,'Prone')||carrying.length?' · '+speedLeft+' ft '+(hasCondition(own,'Prone')?'crawl':'drag')+' · '+rawBudget+' ft budget':' · '+speedLeft+' ft left';
 if(conditionLabel(own))status+=' · '+conditionLabel(own);
 const strict=s.encounter?.phase!=='active'||s.encounter.strictRange===true,range=choice?.range??weapon?.range??null;
 const shoveError=isShove?shoveEligibility(s,own,target?.o,effect):null,out=!isShove&&strict&&!!target&&range!==null&&target.feet>range;
 const cover=(choice?.consumable||speciesSelfTarget(choice))?'none':s.attackCover?.find(c=>c.id===target?.o.id)?.degree||'none',totalCover=cover==='total';
 const mode=s.attackModes?.find(c=>c.id===target?.o.id)?.mode||'normal';
 const effectiveMode=!isShove&&target&&!healing&&!talent?attackRollMode(s,own,target.o,target.feet,mode,choice?.rollMode||'normal'):'normal';
 const modeRelevant=!isShove&&target&&!healing&&!talent&&(mode!=='normal'||effectiveMode!=='normal'||choice?.rollMode||attackHelpers(s,own,target.o).length);
 const handError=!isShove&&!choice&&gearInfo(own.equipment?.weapon)?.twoHanded&&held.length?'Release your grapple before attacking with a two-handed weapon.':'';
 const rangeNote=handError||(choice?.consumable?'Self only · uses one action':isShove?(shoveError||'Adjacent target · defender rolls a STR or DEX save'):!strict?(target?target.feet+' ft away':'No attack range restriction'):range===null?'':target?target.feet+' ft away · '+(out?'Out of range':'In range'):'Range '+range+' ft');
 const locked=!!s.dmOnlyRolls&&!dmControl,blocked=spent||unavailable||focusWaiting;
 const pending=s.pendingDamage?.attackerId===own.id?s.pendingDamage:null;
 const attackReason=actionBlockReason({concentration:pendingConcentration.length>0,pendingDamage:!!s.pendingDamage,pendingShove:!!shove,locked,life:own.hp===0&&!['dead','dying','stable'].includes(life)?'stable':life,conditions:tokenConditions(own).filter(c=>ACTION_BLOCKING_CONDITIONS.includes(c)),spent,hasTarget:!!target,talentSpent:!!choice?.spent,fullHealth:!!potionRecoveryPreview(own,choice)?.full,out,totalCover:!isShove&&totalCover,shoveError,handError});
 const canAttack=!presentationPending&&!attackReason&&!resolving;
 const moveNote=combatMoveSummary({chosen:choice,weapon,actor:own,isShove,isGrapple:effect==='grapple'});
 const pendingNote=pending?(presentationPending?'Attack rolling… ':pending.critical?'Critical hit! ':'Hit confirmed. ')+(pending.damageMultiplier?pendingDamageFormula(pending)+' · ':'')+(resolving?.action?resolving.action+' → '+pending.target+' · ':'')+(presentationPending||pending.availableAt>now?'Wait for the attack roll to finish.':locked?'The DM will roll damage.':'Roll damage when ready.'):'';
 const canDamage=!!pending&&!locked&&!presentationPending&&pending.availableAt<=now;
 const helpError=helpEligibility(s,own,target?.o);
 const completion=combatTurnCompletion({spent,resolving:!!resolving,unavailable,remaining:speedLeft,canMove:!tokenCannotMove(own),block:presentationPending?'Waiting for the roll result.':pendingTurnReason(s)});
 const result={...base,visible:true,status,actions,moveGuide,resolving,completion,targets:targets.map(q=>({id:q.o.id,label:describeCombatTarget(q.o,q.feet)})),selection:{turn,action,target:targetId,effect,carry},targetId,isShove,isGrapple:effect==='grapple',pending,canAttack,canDamage,attackReason:pending?'':presentationPending?'Waiting for the roll result.':attackReason,moveNote,pendingNote,rangeNote:attackReason===rangeNote?'':rangeNote,out,coverNote:cover==='none'||attackReason==='Total cover blocks this attack.'?'':coverLabel(cover)+(totalCover?' · Direct targeting blocked':' · Effective AC '+((target?.o.ac??10)+COVER[cover]+(speciesEffectActive(target?.o,'speciesWardUntil',s.round)?2:0))),modeNote:modeRelevant?((target&&!healing&&attackHelpers(s,own,target.o).length?'Ally Help · ':'')+(effectiveMode==='normal'?'Advantage and disadvantage cancel':effectiveMode==='advantage'?'Advantage · keep higher d20':'Disadvantage · keep lower d20')):'',canSelectAction:!presentationPending&&!resolving&&!locked&&!spent&&!unavailable,canSelectTarget:!presentationPending&&!resolving&&!spent&&!unavailable,damageLabel:pending?pendingDamageFormula(pending):'',attackLabel:isShove?(effect==='grapple'?'Attempt grapple':'Attempt shove'):choice?.consumable?'Drink potion':talent?'Use talent':healing?'Roll healing':'Roll attack',utility:[],carryCount:held.length};
 if(hasCondition(own,'Prone'))result.utility.push({label:'Stand up · '+standCost(own)+' ft',ready:!standEligibility(s,own)&&!s.pendingDamage&&!focusWaiting});
 if(own.grapple)result.utility.push({label:'Escape · DC '+own.grapple.dc,ready:!locked&&!blocked&&!s.pendingDamage});
 if(held.length)result.utility.push({label:'Release',ready:!focusWaiting});
 if(!completion.compact)result.utility.push({label:'Dash',ready:!blocked},{label:'Dodge',ready:!blocked},{label:'Help',ready:!blocked&&!helpError});
 for(const [label,key] of [['↑','ArrowUp'],['←','ArrowLeft'],['↓','ArrowDown'],['→','ArrowRight']]){
  const dest=tokenStepDestination(own,s.grid||24,key),legal=!!dest&&!tokenPathBlocked(s.objects,own,dest)&&(!carrying.length||!planGrappleCarry(s,own,dest,grappleCarryPayload(carrying)).error);
  result.utility.push({label,ready:legal&&!tokenCannotMove(own)&&speedLeft>=5&&!shove})
 }
 result.utility.push({label:'End turn',ready:!s.pendingDamage&&!focusWaiting});
 if(life==='dying')result.utility.push({label:(own.deathSaveRound||0)>=s.round?'Death save rolled':'Roll death save',ready:!locked&&!focusWaiting&&(own.deathSaveRound||0)<s.round});
 if(deathStatus(target?.o)==='dying'&&!unavailable)result.utility.push({label:'First aid',ready:!locked&&!blocked&&target.feet<=5});
 if(presentationPending)for(const option of result.utility)option.ready=false;
 return result;
}
