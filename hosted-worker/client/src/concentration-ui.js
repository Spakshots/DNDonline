import {activeConcentration, concentrationIncapacitated} from '/shared/concentration.js';
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const button=(label,click)=>{const b=el('button','',label);b.type='button';b.onclick=click;return b};
export function createConcentrationUI({request,getState,getSelf,isDM,canInteract}){
 const editor=el('details','condition-editor focus-editor'),summary=el('summary','','Concentration'),help=el('small','dm-help','Track one ongoing magic effect per token. Damage automatically creates a separate Constitution save. Spell effects themselves are adjudicated by the DM.'),form=el('div','focus-fields'),label=el('input'),expiry=el('input'),bonus=el('input');
 label.placeholder='Effect name';label.maxLength=80;label.setAttribute('aria-label','Concentration effect name');expiry.type='number';expiry.step=1;expiry.placeholder='Manual';expiry.setAttribute('aria-label','Concentration expires round');bonus.type='number';bonus.step=1;bonus.min=-10;bonus.max=30;bonus.placeholder='0';bonus.setAttribute('aria-label','NPC Constitution save bonus');
 const field=(name,input)=>{const l=el('label','',name);l.append(input);return l};
 const nameField=field('Effect',label),roundField=field('Ends at round',expiry),bonusField=field('CON save bonus',bonus);
 const status=el('small','dm-help');let selected=null,editorKey='',busy=false;
 const save=button('Start concentration',()=>{const id=selected;if(!id||busy)return;const effect=label.value.trim();if(!effect){label.focus();return}busy=true;syncEditor();request('board-concentration-set',{id,label:effect,expiresRound:expiry.value===''?null:Number(expiry.value),bonus:bonus.value===''?0:Number(bonus.value)},r=>{busy=false;if(r&&selected===id){editorKey='';syncEditor()}else syncEditor()})});
 const end=button('End concentration',()=>{if(!selected||busy)return;const id=selected;busy=true;syncEditor();request('board-concentration-end',{id},()=>{busy=false;editorKey='';syncEditor()})});
 form.append(nameField,roundField,bonusField);editor.append(summary,help,form,status,save,end);
 function syncEditor(){
  const state=getState(),o=state.objects.find(t=>t.id===selected),c=activeConcentration(o),round=state.round||0;
  editor.hidden=!isDM()||!o||o.type!=='token';
  if(editor.hidden)return;
  const key=JSON.stringify([selected,c?.label,c?.expiresRound,c?.bonus]);if(key!==editorKey){editorKey=key;label.value=c?.label??'';expiry.value=c?.expiresRound??'';bonus.value=c?.bonus??'0'}
  bonusField.hidden=!!o.ownerId;expiry.min=round+1;expiry.max=round+600;
  summary.textContent=c?'Concentration · '+c.label:'Concentration';
  status.textContent=c?.pending?'Save pending · DC '+c.pending.dc:c?'Concentrating · '+(c.expiresRound?'ends round '+c.expiresRound:'until ended'):round?'No active concentration.':'Start combat first.';
  save.textContent=c?'Replace effect':'Start concentration';
  save.disabled=busy||!round||!state.active||!!c?.pending||concentrationIncapacitated(o);
  end.hidden=!c;end.disabled=busy||!canInteract();
 }
 function select(id){if(selected!==id){selected=id;editorKey='';editor.open=false}syncEditor()}
 const panel=el('section','focus-panel');panel.hidden=true;panel.setAttribute('aria-label','Concentration checks');let panelKey='',pendingTimer,rolling=false;
 function render(){
  const state=getState(),dm=isDM(),self=getSelf(),objects=(state.objects||[]).filter(o=>activeConcentration(o)),pending=objects.filter(o=>o.concentration.pending),controllable=objects.filter(o=>dm||o.ownerId===self),visible=pending.length||controllable.length;
  panel.hidden=!state.active||!state.round||!visible;
  clearTimeout(pendingTimer);if(panel.hidden)return;
  const now=Date.now(),needs=pending.filter(o=>o.concentration.pending.availableAt>now).map(o=>o.concentration.pending.availableAt),key=JSON.stringify([dm,self,state.dmOnlyRolls,rolling,objects.map(o=>[o.id,o.label,o.ownerId,o.concentration,o.concentration.pending?.availableAt<=now])]);
  if(needs.length)pendingTimer=setTimeout(render,Math.max(30,Math.min(...needs)-now+30));
  if(key===panelKey)return;panelKey=key;panel.replaceChildren();
  const head=el('strong','',pending.length?'Concentration saves':'Concentration');panel.append(head);
  for(const o of [...pending,...controllable.filter(o=>!o.concentration.pending)]){const c=o.concentration,p=c.pending,own=dm||o.ownerId===self,row=el('div','focus-row'),name=el('div','focus-name');name.append(el('strong','',o.label||'Token'),el('small','',c.label+(p?' · '+p.damage+' damage · DC '+p.dc:c.expiresRound?' · Ends round '+c.expiresRound:' · Active')));row.append(name);
   if(p&&own){const actions=el('div','focus-actions'),mode=el('select');mode.setAttribute('aria-label','Concentration roll mode for '+o.label);for(const v of ['normal','advantage','disadvantage'])mode.add(new Option(v[0].toUpperCase()+v.slice(1),v));const roll=button('Roll CON save',()=>{if(rolling)return;const selectedMode=mode.value;rolling=true;render();request('board-concentration-save',{id:o.id,requestId:p.id,mode:selectedMode},()=>{rolling=false;render()})});roll.disabled=rolling||p.availableAt>now||!dm&&state.dmOnlyRolls||!canInteract();mode.disabled=roll.disabled;actions.append(mode,roll);row.append(actions)}
   else if(p)row.append(el('small','focus-wait','Waiting for '+(state.dmOnlyRolls?'DM':'save')));
   if(own){const drop=button('End',()=>{request('board-concentration-end',{id:o.id},()=>render())});drop.className='focus-end';drop.disabled=rolling||!canInteract();row.append(drop)}
   panel.append(row);
  }
 }
 return {editor,panel,select,syncEditor,render};
}
