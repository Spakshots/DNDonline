import {CONDITION_NAMES,tokenConditions,conditionSummary} from '/shared/conditions.js';
import {CONDITION_GUIDE} from './condition-reference.js';
export function createConditionEditor(){
 const wrap=document.createElement('details'),summary=document.createElement('summary'),tip=document.createElement('small'),grid=document.createElement('div');wrap.className='condition-editor';grid.className='condition-choice-grid';tip.className='dm-help';tip.textContent='Keep any number of conditions. Optional expiration removes that condition at the start of the selected round. Attacks, movement and incapacitation follow supported combat rules; narrative conditions remain DM-adjudicated.';
 let fields={},round=0,down=false;
 function refresh(){const count=Object.values(fields).filter(f=>f.toggle.checked).length;summary.textContent='Conditions · '+(count?count+' active':'None');for(const [key,f] of Object.entries(fields)){f.expiry.disabled=!round||!f.toggle.checked||down&&key==='Unconscious';if(!f.toggle.checked)f.expiry.value=''}}
 for(const name of CONDITION_NAMES.slice(1)){const row=document.createElement('div'),label=document.createElement('label'),toggle=document.createElement('input'),expiry=document.createElement('input');row.className='condition-row';toggle.type='checkbox';toggle.setAttribute('aria-label',name+' condition');label.append(toggle,document.createTextNode(name));label.title=CONDITION_GUIDE[name]||'';expiry.type='number';expiry.step=1;expiry.placeholder='Manual';expiry.setAttribute('aria-label',name+' expires at round');toggle.onchange=refresh;row.append(label,expiry);grid.append(row);fields[name]={toggle,expiry}}
 function set(token,currentRound){
  round=currentRound||0;down=!!token?.ownerId&&token.hp===0;const values=tokenConditions(token);for(const [name,f] of Object.entries(fields)){f.toggle.checked=values.includes(name);f.toggle.disabled=down&&name==='Unconscious';f.expiry.min=round+1;f.expiry.max=round+99;f.expiry.value=token?.conditionExpiries?.[name]??''}refresh();summary.title=conditionSummary(token)||'No active conditions'
 }
 function read(){const conditions=Object.entries(fields).filter(([,f])=>f.toggle.checked).map(([name])=>name);const conditionExpiries=Object.fromEntries(conditions.filter(k=>!fields[k].expiry.disabled&&fields[k].expiry.value!=='').map(k=>[k,Number(fields[k].expiry.value)]));return {conditions,conditionExpiries}}
 wrap.append(summary,tip,grid);set(null,0);return {wrap,read,set}
}
