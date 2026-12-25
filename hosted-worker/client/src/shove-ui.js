import {CREATURE_SIZES,creatureSize,shoveDifficulty} from '/shared/shove.js';
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const option=(label,value)=>new Option(label,value),label=(name,control)=>{const n=el('label','',name);n.append(control);return n};
const makeSelect=(name,values)=>{const n=el('select');n.setAttribute('aria-label',name);n.replaceChildren(...values.map(([value,label])=>option(label,value)));return n};
function number(name,min,max){const n=el('input');n.type='number';n.min=min;n.max=max;n.setAttribute('aria-label',name);return n}
export function createShoveProfileUI({request,getState,isDM,canInteract}){
 const wrap=el('details','condition-editor shove-profile'),summary=el('summary','','Creature size & control saves'),help=el('small','dm-help','Creature size is independent of the visual sprite. Monster saving bonuses default to zero; suggested unarmed-control DC uses its attack bonus.');
 const size=makeSelect('Creature size',[['','Automatic'],...CREATURE_SIZES.map(v=>[v,v])]),npc=el('div','shove-npc-profile'),str=number('Monster Strength save bonus',-10,30),dex=number('Monster Dexterity save bonus',-10,30),dc=number('Monster unarmed-control DC',1,40);dc.placeholder='Auto';
 npc.append(label('STR save',str),label('DEX save',dex),label('Control DC',dc));const save=el('button','','Save creature profile');save.type='button';let selected=null,busy=false,profileKey='';
 function sync(){const b=getState(),o=b.objects.find(o=>o.id===selected&&o.type==='token');wrap.hidden=!o||!isDM();if(wrap.hidden)return;
  const k=JSON.stringify([o.id,o.creatureSize,o.shoveStr,o.shoveDex,o.shoveDC,o.ownerId]);if(k!==profileKey){profileKey=k;size.value=o.creatureSize||'';str.value=o.shoveStr??0;dex.value=o.shoveDex??0;dc.value=o.shoveDC??''}
  summary.textContent='Creature profile · '+creatureSize(o);npc.hidden=!!o.ownerId;save.disabled=busy||!canInteract()||!!b.pendingShove
 }
 save.onclick=()=>{if(save.disabled||!selected||!size.checkValidity()||!npc.hidden&&(!str.checkValidity()||!dex.checkValidity()||!dc.checkValidity()))return;busy=true;sync();request('board-update',{action:'token-shove-profile',id:selected,size:size.value||null,str:Number(str.value),dex:Number(dex.value),dc:dc.value===''?null:Number(dc.value)},()=>{busy=false;sync()})};
 wrap.append(summary,help,label('Size',size),npc,save);return {wrap,select(id){if(id!==selected){selected=id;profileKey='';wrap.open=false}sync()},sync}
}
export function createShoveUI({request,getState,getSelf,isDM,canInteract}){
 const choose=el('div','combat-shove-choice'),effect=makeSelect('Shove effect',[['push','Push 5 ft'],['prone','Knock prone']]);choose.append(label('Shove',effect));choose.hidden=true;
 const panel=el('section','combat-shove-pending'),heading=el('strong'),text=el('small','dm-help'),controls=el('div','shove-save-controls'),ability=makeSelect('Shove saving throw',[['STR','Strength save'],['DEX','Dexterity save']]),mode=makeSelect('Shove save roll mode',[['normal','Normal'],['advantage','Advantage'],['disadvantage','Disadvantage']]),roll=el('button','primary','Roll save'),cancel=el('button','','Cancel shove');roll.type=cancel.type='button';panel.setAttribute('aria-label','Pending shove');panel.append(heading,text,controls);controls.append(ability,mode,roll,cancel);panel.hidden=true;let busy=false,key='';
 function sync(){
  const b=getState(),q=b.pendingShove,dm=isDM();panel.hidden=!q;if(!q)return;
  if(key!==q.id){key=q.id;ability.value='STR';mode.value='normal'}
  const target=b.objects.find(o=>o.id===q.targetId),allowed=dm||target?.ownerId===getSelf()&&!b.dmOnlyRolls;
  panel.setAttribute('aria-label','Pending '+(q.effect==='grapple'?'grapple':'shove'));heading.textContent=q.attacker+' attempted to '+(q.effect==='grapple'?'grapple':q.effect==='push'?'push':'knock prone')+' '+q.target;cancel.textContent='Cancel '+(q.effect==='grapple'?'grapple':'shove');
  text.textContent=q.target+' chooses Strength or Dexterity · DC '+q.dc+(allowed?'':' · Waiting for defender or DM');
  const saveKind=q.effect==='grapple'?'Grapple':'Shove';ability.setAttribute('aria-label',saveKind+' saving throw');mode.setAttribute('aria-label',saveKind+' save roll mode');ability.hidden=mode.hidden=roll.hidden=!allowed;cancel.hidden=!dm;roll.disabled=busy||!allowed||!canInteract();ability.disabled=mode.disabled=roll.disabled;cancel.disabled=busy||!dm||!canInteract()
 }
 roll.onclick=()=>{const q=getState().pendingShove;if(!q||roll.disabled)return;busy=true;sync();request('board-shove-save',{id:q.id,ability:ability.value,mode:mode.value},()=>{busy=false;sync()})};
 cancel.onclick=()=>{const q=getState().pendingShove;if(!q||cancel.disabled)return;busy=true;sync();request('board-shove-cancel',{id:q.id},()=>{busy=false;sync()})};
 return {choose,effect,panel,sync,reset(){effect.value='push'}};
}
