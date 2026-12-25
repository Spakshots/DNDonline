import {abilityProfile,abilityDamageLabel} from '/shared/custom-abilities.js';
import {speciesSelfTarget,speciesSupport} from '/shared/species-talents.js';
import {maimModifiers} from '/shared/maim.js';

const signed=n=>n<0?' − '+Math.abs(n):' + '+n;
export function sheetAbilityFacts(p,a){
 const species=!!a.species,charges=species?(a.spent?'0 / 1 use · Rest to restore':'1 / 1 use · Long or inn rest restores'):'No separate charges';
 let formula='',target='',field='',attackMode='';
 if(a.type==='talent'){
  formula=a.effectLabel;
  target=speciesSelfTarget(a)?'Self':speciesSupport(a)?'Self or allied adventurer':'Enemy';
 }else{
  const q=abilityProfile({...p,customAbilities:[a]},a.id);
  if(!q)return null;
  const dice=abilityDamageLabel(a,q);
  formula=a.type==='heal'?'Restore '+dice:'Attack d20'+signed(q.bonus-maimModifiers(p).attackPenalty)+' · On hit: '+dice;
  target=a.type==='heal'?'Self or allied adventurer':'Enemy';
  if(a.type==='attack'&&a.rollMode&&a.rollMode!=='normal')attackMode=a.rollMode==='advantage'?'Base advantage':'Base disadvantage';
  if(species&&a.type==='heal')field='Outside battle: restore your own HP'+(a.fieldFood&&p.rules?.hunger!==false?' and 10 hunger':'')+'.';
 }
 const range=a.range>0?' · '+a.range+' ft when range limits apply':'';
 return {formula,usage:'Your turn · 1 action · '+target+range,charges,field,attackMode,preview:!species?'A sheet roll shows the formula for the table; it does not change anyone’s HP. Use the action in combat to apply it.':''};
}
