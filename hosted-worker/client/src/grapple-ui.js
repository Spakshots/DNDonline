import {hasCondition} from '/shared/conditions.js';
import {tokenDistance,heldGrappleTargets,grappleMoveSurcharge} from '/shared/tabletop-tokens.js';
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const button=(label,fn)=>{const b=el('button','',label);b.type='button';b.onclick=fn;return b};
export function createGrappleUI({request,getState,getSelf,isDM,canInteract,onCarryChange=()=>{}}){
 const editor=el('details','condition-editor grapple-editor'),summary=el('summary','','Linked grapple'),help=el('small','dm-help','Link a grapple after the DM adjudicates it. A linked target can attempt Athletics or Acrobatics to escape; separating the tokens or incapacitating the grappler ends the hold.');
 const fields=el('div','grapple-fields'),source=el('select'),dc=el('input'),reach=el('select'),status=el('small','dm-help'),label=(name,control)=>{const l=el('label','',name);l.append(control);return l};
 source.setAttribute('aria-label','Grappler');dc.type='number';dc.min=1;dc.max=40;dc.placeholder='Auto';dc.setAttribute('aria-label','Grapple escape DC');reach.setAttribute('aria-label','Grapple reach');for(const n of [5,10,15,20,25,30])reach.add(new Option(n+' ft',String(n)));fields.append(label('Grappler',source),label('Escape DC',dc),label('Reach',reach));
 const hint=el('small','dm-help','Auto DC uses a player’s Strength and proficiency, or the NPC attack bonus as a suggested DC. Set an exact value if needed.');
 let selected=null,editorKey='',optionsKey='',busy=false;
 const save=button('Link grapple',()=>{if(busy||!selected||!source.value)return;busy=true;sync();request('board-update',{action:'token-grapple',id:selected,sourceId:source.value,dc:dc.value===''?null:Number(dc.value),reach:Number(reach.value)},()=>{busy=false;editorKey='';sync()})});
 const clear=button('Release target',()=>{if(busy||!selected)return;busy=true;sync();request('board-update',{action:'token-grapple',id:selected,sourceId:null},()=>{busy=false;editorKey='';sync()})});
 editor.append(summary,help,fields,hint,status,save,clear);
 function sync(){
  const state=getState(),o=state.objects.find(q=>q.id===selected&&q.type==='token'),link=o?.grapple;
  editor.hidden=!isDM()||!o;if(editor.hidden)return;
  const key=JSON.stringify([selected,link]);if(key!==editorKey){editorKey=key;source.value=link?.sourceId||'';dc.value=link?.dc??'';reach.value=String(link?.reach??5);optionsKey=''}
  const choices=state.objects.filter(q=>q.type==='token'&&q.id!==selected&&q.hp!==0).map(q=>{const distance=tokenDistance(o,q,state.grid||24);return{id:q.id,label:(q.label||'Token')+' · '+distance+' ft',distance}}).sort((a,b)=>a.distance-b.distance);
  const choicesKey=JSON.stringify(choices);if(choicesKey!==optionsKey){optionsKey=choicesKey;const value=source.value||link?.sourceId||'';source.replaceChildren(new Option('Choose grappler',''));for(const q of choices)source.add(new Option(q.label,q.id));source.value=choices.some(q=>q.id===value)?value:''}
  summary.textContent=link?'Linked grapple · DC '+link.dc:'Linked grapple';status.textContent=link?'Active · '+(state.objects.find(q=>q.id===link.sourceId)?.label||'Grappler'):hasCondition(o,'Grappled')?'Unlinked condition. Link a source to enable the escape action.':'No active grapple.';
  save.disabled=busy||!state.active||!state.round||!source.value||!canInteract();save.textContent=link?'Update grapple':'Link grapple';clear.hidden=!hasCondition(o,'Grappled');clear.disabled=busy||!canInteract();
 }
 source.onchange=sync;
 function select(id){if(selected!==id){selected=id;editorKey='';optionsKey='';editor.open=false}sync()}
 const combat=el('div','combat-grapple-controls'),escape=el('div','grapple-escape'),skill=el('select'),mode=el('select'),bonus=el('input'),release=el('div','grapple-release'),releaseTarget=el('select');
 combat.hidden=true;escape.hidden=true;release.hidden=true;
 const carryWrap=el('label','grapple-carry'),carry=el('input'),carryLabel=el('span');
 carry.type='checkbox';carry.checked=true;carry.setAttribute('aria-label','Move with grappled creatures');carryWrap.title='Move the visible held creatures along with your token; release or uncheck to move alone.';carryWrap.append(carry,carryLabel);carryWrap.hidden=true;
 let carryKey='';carry.onchange=()=>{render(current,currentBlocked);onCarryChange()};
 skill.setAttribute('aria-label','Grapple escape skill');for(const q of ['Athletics','Acrobatics'])skill.add(new Option(q,q));
 bonus.type='number';bonus.min='-10';bonus.max='30';bonus.value='0';bonus.setAttribute('aria-label','Monster escape skill modifier');bonus.title='DM-selected Athletics or Acrobatics bonus for this monster';bonus.hidden=true;mode.setAttribute('aria-label','Grapple escape roll mode');for(const q of ['normal','advantage','disadvantage'])mode.add(new Option(q[0].toUpperCase()+q.slice(1),q));
 releaseTarget.setAttribute('aria-label','Grappled target to release');combat.setAttribute('role','group');combat.setAttribute('aria-label','Grapple controls');let current=null,currentBlocked=false,releaseKey='',escapeBusy=false,releaseBusy=false,lastActor=null;
 const roll=button('Escape grapple',()=>{if(!current||escapeBusy||roll.disabled)return;const id=current.id,chosenSkill=skill.value,chosenMode=mode.value,modifier=Number(bonus.value);if(!current.ownerId&&(!Number.isInteger(modifier)||modifier< -10||modifier>30)){bonus.reportValidity();return}escapeBusy=true;render(current,currentBlocked);request('board-grapple-escape',{id,skill:chosenSkill,mode:chosenMode,...(!current.ownerId?{bonus:modifier}:{})},()=>{escapeBusy=false;render(current,currentBlocked)})});
 const drop=button('Release',()=>{if(!releaseTarget.value||releaseBusy||drop.disabled)return;releaseBusy=true;render(current,currentBlocked);request('board-grapple-release',{id:releaseTarget.value},()=>{releaseBusy=false;render(current,currentBlocked)})});
 escape.append(skill,mode,bonus,roll);release.append(releaseTarget,drop);combat.append(escape,release,carryWrap);
 function render(actor,blocked=false){
  current=actor;currentBlocked=blocked;const state=getState(),dm=isDM(),own=actor&&(dm||actor.ownerId===getSelf()),link=actor?.grapple,spent=actor&&(actor.attackRound||0)>=state.round;
  const held=own?state.objects.filter(q=>q.grapple?.sourceId===actor.id&&hasCondition(q,'Grappled')):[];
  if(lastActor!==actor?.id){lastActor=actor?.id;bonus.value='0'}bonus.hidden=!dm||!!actor?.ownerId;escape.hidden=!own||!link||!hasCondition(actor,'Grappled');release.hidden=!held.length;const visibleHeld=actor?.ownerId===getSelf()?heldGrappleTargets(state,actor):[];
  const newCarryKey=JSON.stringify([actor?.id,visibleHeld.map(t=>t.id).sort()]);if(carryKey!==newCarryKey){carryKey=newCarryKey;carry.checked=true}
  carryWrap.hidden=!visibleHeld.length;carry.disabled=blocked||!canInteract();
  const extra=grappleMoveSurcharge(actor,visibleHeld);
  carryLabel.textContent='Carry '+(visibleHeld.length===1?'target':visibleHeld.length+' targets')+(extra?' · 2× walk cost':' · no extra cost');
  combat.hidden=escape.hidden&&release.hidden&&carryWrap.hidden;
  roll.textContent=link?'Escape · DC '+link.dc:'Escape grapple';roll.disabled=blocked||escapeBusy||spent||actor?.hp===0||!canInteract()||!dm&&state.dmOnlyRolls;skill.disabled=mode.disabled=bonus.disabled=roll.disabled;
  const key=JSON.stringify(held.map(q=>[q.id,q.label]));if(key!==releaseKey){releaseKey=key;const previous=releaseTarget.value;releaseTarget.replaceChildren(...held.map(q=>new Option(q.label||'Token',q.id)));releaseTarget.value=held.some(q=>q.id===previous)?previous:held[0]?.id||''}
  drop.disabled=releaseBusy||!canInteract()||!held.length;releaseTarget.disabled=drop.disabled;
 }
 return {editor,combat,select,sync,render,carryTargets(actor){return actor?.ownerId===getSelf()&&carry.checked&&!carryWrap.hidden?heldGrappleTargets(getState(),actor):[]}}
}
