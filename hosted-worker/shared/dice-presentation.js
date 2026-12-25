import {DAMAGE_MULTIPLIERS,fixedDamageEquation} from './custom-abilities.js';
import {affinityText,applyDamageAffinity} from './damage-affinities.js';
// Presentation only. Never rerolls or changes the authoritative game result.
export function diceEquation(dice,sides,bonus,actual,{minClamp=false,multiplier=1}={}){
 if(!Array.isArray(dice)||dice.length<1||dice.length>40||!Number.isInteger(sides)||sides<2||sides>1000||!dice.every(v=>Number.isInteger(v)&&v>=1&&v<=sides)||!Number.isInteger(bonus)||!Number.isInteger(actual)||!DAMAGE_MULTIPLIERS.includes(multiplier))return null;
 const sum=dice.reduce((a,b)=>a+b,0),raw=Math.floor((sum+bonus)*multiplier);
 if(actual!==raw&&!(minClamp&&actual===Math.max(0,raw)))return null;
 return {result:sum,min:dice.length,max:dice.length*sides,equation:{modifier:bonus,total:raw,...(multiplier!==1?{multiplier}:{})},actual,raw,breakdown:dice.length>1?'['+dice.join(', ')+'] · ':''}
}
export function equationText(face,modifier,total,multiplier=1){
 const base=face+(modifier<0?' − ':' + ')+Math.abs(modifier);
 if(multiplier===1)return base+' = '+total;
 const expression='('+base+') × '+multiplier;
 return (Number.isInteger((face+modifier)*multiplier)?expression:'⌊'+expression+'⌋')+' = '+total;
}

// Translate only authenticated, server-resolved combat events into the same
// top-screen dice cards used for free rolls and checks.
export const BATTLE_DICE_EVENTS=['board-roll','board-attack-result','board-damage-result','death-save-result','first-aid-result','concentration-save-result','grapple-escape-result','shove-save-result'];
// Roll effects belong to the encounter that produced them. A null scope
// means the ordinary table (no active encounter); undefined is legacy data.
export const battlePresentationScope=board=>board?.encounter?.phase==='active'?board.encounter.id:null;
export function battleEventInScope(roll,scope){return !!roll&&(!Object.hasOwn(roll,'encounterId')||scope===undefined||roll.encounterId===scope)}
const faceOK=(face,sides)=>Number.isInteger(face)&&face>=1&&face<=sides;
const display=(value,fallback)=>typeof value==='string'&&value.trim()?value.slice(0,96):fallback;
function d20(face,modifier,total){
 return faceOK(face,20)&&Number.isInteger(modifier)&&total===face+modifier?{result:face,min:1,max:20,equation:{modifier,total}}:null;
}
export function battleRollStages(event,r){
 if(!r)return [];
 const shared={suspenseful:r.suspenseful===true,private:r.private===true,battle:true};
 const stage=(calc,titleText,description,extra={})=>({...calc,...shared,...extra,titleText,description});
 if(event==='board-roll'){
  const calc=diceEquation(r.dice,r.sides,r.modifier,r.total);if(!calc)return [];
  const mode=r.mode??'normal',pair=['advantage','disadvantage'].includes(mode)&&Array.isArray(r.rolls)&&r.rolls.length===2&&r.rolls.every(n=>faceOK(n,r.sides))&&r.dice.length===1&&r.dice[0]===(mode==='advantage'?Math.max(...r.rolls):Math.min(...r.rolls))?r.rolls:null;
  if(mode!=='normal'&&!pair)return [];
  return [stage(calc,'Dungeon Master · '+(pair?'2 × ':r.dice.length)+'d'+r.sides,pair?(mode==='advantage'?'Advantage':'Disadvantage')+' · '+pair.join(' / ')+' · Kept '+r.dice[0]:calc.breakdown+'Table roll',{rollPair:pair,rollId:r.rollId,rollingText:'Rolling '+(pair?'2 × ':r.dice.length)+'d'+r.sides+'…'})];
 }
 if(event==='death-save-result'){
  const calc=d20(r.face,0,r.face);if(!calc)return [];
  const tally=r.status==='dying'?' · '+r.successes+' successes, '+r.failures+' failures':'';
  return [stage(calc,'Death saving throw',display(r.name,'Adventurer')+' · '+display(r.outcome,'Death save')+tally)];
 }
 if(event==='grapple-escape-result'){
  const calc=d20(r.face,r.modifier,r.total);if(!calc||!Number.isInteger(r.dc)||r.dc<1||r.dc>40)return [];
  const mode=r.mode??'normal',pair=['advantage','disadvantage'].includes(mode)&&Array.isArray(r.rolls)&&r.rolls.length===2&&r.rolls.every(f=>faceOK(f,20))&&r.face===(mode==='advantage'?Math.max(...r.rolls):Math.min(...r.rolls))?r.rolls:null;
  return [stage(calc,'Escape · '+display(r.name,'Adventurer'),display(r.skill,'Check')+' · DC '+r.dc+' · '+(r.passed?'Escaped':'Still grappled'),{rollPair:pair})]
 }
 if(event==='shove-save-result'){
  const calc=d20(r.face,r.modifier,r.total);if(!calc||!Number.isInteger(r.dc)||r.dc<1||r.dc>40)return [];
  const mode=r.mode??'normal',pair=['advantage','disadvantage'].includes(mode)&&Array.isArray(r.rolls)&&r.rolls.length===2&&r.rolls.every(f=>faceOK(f,20))&&r.face===(mode==='advantage'?Math.max(...r.rolls):Math.min(...r.rolls))?r.rolls:null;
  return [stage(calc,'Resist '+(r.effect==='grapple'?'grapple':'shove')+' · '+display(r.name,'Token'),r.ability+' save · DC '+r.dc+' · '+display(r.outcome,'Resolved'),{rollPair:pair})]
 }
 if(event==='concentration-save-result'){
  const calc=d20(r.face,r.modifier,r.total);if(!calc||!Number.isInteger(r.dc)||r.dc<10||r.dc>30)return [];
  const mode=r.mode??'normal',pair=['advantage','disadvantage'].includes(mode)&&Array.isArray(r.rolls)&&r.rolls.length===2&&r.rolls.every(f=>faceOK(f,20))&&r.face===(mode==='advantage'?Math.max(...r.rolls):Math.min(...r.rolls))?r.rolls:null;
  return [stage(calc,'Concentration · '+display(r.name,'Token'),display(r.effect,'Effect')+' · DC '+r.dc+' · '+(r.passed?'Maintained':'Broken'),{rollPair:pair})]
 }
 if(event==='first-aid-result'){
  const calc=d20(r.face,r.modifier,r.total);if(!calc)return [];
  return [stage(calc,'First aid · Medicine',display(r.name,'Adventurer')+' → '+display(r.target,'Ally')+' · DC 10 · '+(r.passed?'Stable':'Failed'))];
 }
 if(!['board-attack-result','board-damage-result'].includes(event))return [];
 const weapon=display(r.weapon,'Attack'),matchup=display(r.attack,'Adventurer')+' → '+display(r.target,'Target'),healing=r.kind==='heal',hit=r.hit===true;
 function damage(){
  const actual=healing?r.rawHealing:Number.isInteger(r.rawDamage)?r.rawDamage:r.damage;
  if(!healing&&r.affinity&&applyDamageAffinity(actual,{[r.damageType]:r.affinity},r.damageType).damage!==r.damage)return null;
  const calc=diceEquation(r.damageDice,r.damageSides,r.damageBonus,actual,{minClamp:true,multiplier:r.damageMultiplier??1});
  if(!calc)return null;
  const result=healing?r.healing+' HP restored':r.damage+' '+display(r.damageType,'damage')+(r.affinity?' · '+affinityText(r):'')+(r.absorbed?' · '+r.absorbed+' THP absorbed':'')+' · '+r.remaining+' HP left';
  return stage(calc,weapon+(healing?' · Healing':' · Damage'),calc.breakdown+(calc.raw!==calc.actual?'Minimum 0 · ':'')+result,{rollingText:'Rolling '+r.damageDice.length+'d'+r.damageSides+'…'});
 }
 if(healing||event==='board-damage-result'){const result=damage();return result?[result]:[]}
 const calc=d20(r.natural,r.bonus,r.total);
 if(!calc||!Number.isInteger(r.ac))return [];
 const two=r.mode==='advantage'||r.mode==='disadvantage';
 const pair=two&&Array.isArray(r.rolls)&&r.rolls.length===2&&r.rolls.every(f=>faceOK(f,20))&&r.natural===(r.mode==='advantage'?Math.max(...r.rolls):Math.min(...r.rolls))?r.rolls:null;
 const result=r.critical?'Critical hit':hit?'Hit':'Miss',follow=hit?damage():null;
 const detail=matchup+' · '+result+' vs AC '+r.ac+(pair?' · '+(r.mode==='advantage'?'Advantage':'Disadvantage')+' ['+pair.join(', ')+']':'')+(r.awaitingDamage?' · Roll damage next':hit&&!follow?' · '+(r.damageMultiplier&&r.damageSides===0?fixedDamageEquation(r.damageBonus,r.damageMultiplier)+' raw · ':'')+r.damage+' '+display(r.damageType,'damage')+(r.affinity?' · '+affinityText(r):'')+(r.absorbed?' · '+r.absorbed+' THP absorbed':''):'');
 const attack=stage(calc,weapon+' · Attack roll',detail,{rollPair:pair});
 return follow?[attack,follow]:[attack];
}
