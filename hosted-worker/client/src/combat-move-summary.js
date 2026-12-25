import {abilityDamageLabel} from '../../shared/custom-abilities.js';
const mod=n=>n<0?' − '+Math.abs(n):' + '+n;
// Consumable heals are capped by visible combat HP. Preview the actual
// possible restoration, never a pre-rolled result or another player's items.
export function potionRecoveryPreview(actor,chosen){
 if(!chosen?.consumable||!Number.isFinite(actor?.hp)||!Number.isFinite(actor?.maxHp))return null;
 const missing=Math.max(0,actor.maxHp-actor.hp),p=chosen.combatProfile||{},count=p.count??chosen.count,sides=p.die??chosen.sides,bonus=p.damage??chosen.flat;
 if(!missing)return {full:true,label:'Already at full health.'};
 if(!Number.isSafeInteger(count)||count<1||!Number.isSafeInteger(sides)||sides<1||!Number.isFinite(bonus))return null;
 const min=Math.min(missing,Math.max(0,count+bonus)),max=Math.min(missing,Math.max(0,count*sides+bonus));
 return {full:false,label:'Restores '+(min===max?min:min+'–'+max)+' HP now',min,max};
}
export function combatMoveSummary({chosen,weapon,actor,isShove=false,isGrapple=false}={}){
 if(isShove)return (isGrapple?'Grapple':'Shove')+' · Target rolls a saving throw';
 if(chosen?.type==='talent')return chosen.effectLabel||'Ancestry talent';
 if(chosen){
  const p=chosen.combatProfile,label=abilityDamageLabel(chosen,p);
  if(chosen.type==='heal'){const preview=potionRecoveryPreview(actor,chosen);return (chosen.consumable?'Potion roll · '+label.replace(/\s+Healing$/i,''):'Healing · '+label)+(preview&&!preview.full?' · '+preview.label:'')}
  return Number.isInteger(p?.bonus)?'Attack d20'+mod(p.bonus)+' · On hit: '+label:'On hit: '+label
 }
 if(!weapon||!Number.isInteger(weapon.bonus)||!Number.isInteger(weapon.die)||!Number.isInteger(weapon.damage))return '';
 const amount=weapon.die>0?'1d'+weapon.die+(weapon.damage===0?'':mod(weapon.damage)):Math.max(0,weapon.damage)+' fixed';
 return 'Attack d20'+mod(weapon.bonus)+' · On hit: '+amount+' '+(weapon.damageType||'damage')
}
export function wireArenaAccordion(container){
 const panels=[...container.querySelectorAll('.battle-hazard-controls,.battle-scene-controls,.reinforcement-controls')];
 for(const panel of panels){
  const summary=panel.querySelector('summary');
  summary?.addEventListener('click',()=>{if(!panel.open)for(const sibling of panels)if(sibling!==panel)sibling.open=false});
  panel.addEventListener?.('toggle',()=>{if(panel.open)summary?.scrollIntoView?.({block:'nearest',inline:'nearest',behavior:'instant'})});
 }
}

// Keep the visible block explanation and the disabled attack button driven
// by the same conditions. No hidden target or DM-only data is needed here.
export function actionBlockReason({concentration=false,pendingDamage=false,pendingShove=false,locked=false,life,conditions=[],spent=false,busy=false,hasTarget=false,talentSpent=false,fullHealth=false,out=false,totalCover=false,shoveError='',handError=''}={}){
 if(concentration)return 'Resolve the pending concentration save first.';
 if(pendingDamage)return 'Resolve the pending damage roll first.';
 if(pendingShove)return 'Resolve the pending shove or grapple save first.';
 if(locked)return 'The DM has restricted player dice rolls.';
 if(life==='dead')return 'This character is dead and cannot act.';
 if(life==='dying'||life==='stable')return 'At 0 HP: recover before attacking.';
 if(conditions.length)return 'Cannot act while '+conditions.join(' / ')+'.';
 if(spent)return 'Action already used. Wait for your next turn.';
 if(busy)return 'Waiting for the current action to finish.';
 if(talentSpent)return 'This ability is spent. Rest to restore it.';
 if(!hasTarget)return 'Choose a valid target.';
 if(fullHealth)return 'Already at full health. Choose another action.';
 if(out)return 'Target is out of range.';
 if(totalCover)return 'Total cover blocks this attack.';
 if(shoveError)return shoveError;
 if(handError)return handError;
 return '';
}


// After an action finishes, the attack picker has no purpose. Keep pending
// damage/contests and unavailable actors on their full explanatory controls.
const spentLabels={attack:'Attack used',dash:'Dashed',dodge:'Dodging',heal:'Healed',potion:'Healing potion used',help:'Helped',species:'Talent used',escape:'Escape attempted',shove:'Shove attempted',grapple:'Grapple attempted','first-aid':'First aid attempted'};
export function combatSpentLabel(lastAction){return spentLabels[lastAction]||'Action used'}
export function combatTurnCompletion({spent=false,resolving=false,unavailable=false,remaining=0,canMove=true,busy=false,block='',turnControl='End turn'}={}){
 if(!spent||resolving||unavailable)return {compact:false,hint:''};
 const hint=block?block:busy?'Waiting for the current command…':canMove&&remaining>=5?'Finish any movement, then choose '+turnControl+'.':'Choose '+turnControl+' when ready.';
 return {compact:true,hint};
}
