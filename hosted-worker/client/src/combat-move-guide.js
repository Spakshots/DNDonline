// A readable list of projected, actually available move options. The same
// native select drives the authoritative attack flow; selecting a card never
// consumes the action or rolls dice.
import {abilityDamageLabel} from '../../shared/custom-abilities.js';
import {potionRecoveryPreview} from './combat-move-summary.js';
export function moveGuideAvailability(ability,actor){
 const recovery=potionRecoveryPreview(actor,ability);return {recovery,disabled:!!ability?.spent||!!recovery?.full,reason:ability?.spent?'Rest to restore.':recovery?.full?'Already at full health.':null};
}
// One native picker model and one guide explanation for real player and
// DM player-perspective. Never label full HP as an exhausted/rest ability.
export function moveGuideOption(a,actor){
 const available=moveGuideAvailability(a,actor);
 return {id:a.id,label:a.name+' · '+(a.type==='talent'?a.effectLabel:abilityDamageLabel(a,a.combatProfile))+(a.spent?' (rest to restore)':available.recovery?.full?' (full HP)':a.temporary?' (this turn)':''),disabled:available.disabled};
}
export function moveGuideDetail(row){return row.detail+(row.disabledReason?' · '+row.disabledReason:'')}
export function customMoveGuideCopy(dm=false){return dm?{name:'Add new attack',detail:'Create a custom move for this character.'}:{name:'Request a new move',detail:'Propose a custom move for DM approval before using it.'}}
export function describeMoveChoices(abilities=[],weaponName='Attack',{canAdd=false,recovering=false,actor,dm=false}={}){
 const rows=[{id:'',name:weaponName,detail:'Roll an attack with your equipped weapon.'},{id:'__shove__',name:'Shove',detail:'Push or knock a target prone; they make a saving throw.'},{id:'__grapple__',name:'Grapple',detail:'Grab and restrain a target’s movement; they make a saving throw.'}];
 if(recovering)rows.unshift({id:'__recovery__',name:'Recovery · First aid',detail:'Try to stabilize a nearby dying ally.'});
 for(const a of abilities){const available=moveGuideAvailability(a,actor),recovery=available.recovery;rows.push({id:a.id,name:a.name,detail:(a.description||a.effectLabel||'Use this character ability.')+(recovery?' · '+recovery.label:''),disabled:available.disabled,disabledReason:a.spent?available.reason:null})}
 if(canAdd)rows.push({id:'__quick__',...customMoveGuideCopy(dm)});
 return rows;
}
export function renderMoveGuide(container,rows,select,{disabled=false}={}){
 const key=JSON.stringify([rows,select.value,disabled]);
 if(container.dataset.key===key)return;container.dataset.key=key;container.replaceChildren();
 for(const row of rows){const button=document.createElement('button');button.type='button';button.className='combat-guide-move';button.setAttribute('aria-pressed',String(select.value===row.id));button.disabled=disabled||!!row.disabled;
  const label=document.createElement('strong'),description=document.createElement('small');label.textContent=row.name;description.textContent=moveGuideDetail(row);button.append(label,description);
  button.onclick=()=>{select.value=row.id;select.dispatchEvent(new Event('change',{bubbles:true}));container.closest('details')?.removeAttribute('open');if(row.id!=='__quick__')select.focus?.({preventScroll:true})};container.append(button)}
}
