import {renderSkillTraining} from './skill-training.js';
import {CLASS_SKILLS,suggestCharacterTraining,suggestedBackground,validateCharacterTraining} from '/shared/rules.js';
const $=id=>document.getElementById(id);
const KEYS=['STR','DEX','CON','INT','WIS','CHA'],NAMES=['Strength','Dexterity','Constitution','Intelligence','Wisdom','Charisma'];
export function setupAbilityCreation({socket,form,sound,reduced,hasCharacter,enter}){
 let rolled=null,busy=false,joining=false,complete=false,values={},generation=0,training=null,trainingClass='',startLevel=1,trainingLevel=1;
 const panel=$('creation-roll-panel'),groups=$('roll-groups'),assign=$('roll-assign'),next=$('roll-next'),finish=$('roll-enter'),status=$('roll-status'),skillBox=$('roll-skills'),back=$('roll-back');
 function tell(message){status.textContent=message}
 function rpc(event,data={}){return new Promise((resolve,reject)=>socket.timeout(7000).emit(event,data,(err,r)=>err||r?.error?reject(Error(r?.error||'Connection timed out. Please retry.')):resolve(r)))}
 function empty(){groups.replaceChildren();for(let i=0;i<6;i++){const slot=document.createElement('div');slot.className='roll-group';slot.innerHTML='<small>ROLL '+(i+1)+'</small><strong>—</strong>';groups.append(slot)}}
 function showGroup(g,i){const slot=groups.children[i];slot.replaceChildren();const title=document.createElement('small');title.textContent='ROLL '+(i+1);const dice=document.createElement('div');dice.className='roll-dice';for(const [j,n] of g.dice.entries()){const d=document.createElement('span');d.className='roll-die'+(j===g.drop?' dropped':'');d.textContent=n;d.title=j===g.drop?'Dropped lowest die':'Kept die';dice.append(d)}const result=document.createElement('strong');result.textContent=g.score;slot.append(title,dice,result);slot.classList.add('reveal')}
 function currentClass(){return Object.hasOwn(CLASS_SKILLS,$('class').value)?$('class').value:'Fighter'}
 function drawTraining(){
  if(!skillBox)return;const cls=currentClass();if(!training||trainingClass!==cls||trainingLevel!==startLevel){training=suggestCharacterTraining(cls,suggestedBackground(cls),startLevel);trainingClass=cls;trainingLevel=startLevel}
  renderSkillTraining(skillBox,{cls,level:startLevel,selection:training,onChange:next=>{training=next;update()},play:sound})
 }
 function update(){
  const used=new Set(Object.values(values).filter(v=>v!==''));for(const select of assign.querySelectorAll('select'))for(const option of select.options)option.disabled=option.value!==''&&option.value!==select.value&&used.has(option.value);
  const assigned=!KEYS.some(k=>values[k]===undefined||values[k]==='')&&used.size===6;if(skillBox)skillBox.hidden=!complete;finish.disabled=busy||!complete||!assigned||!!(skillBox&&validateCharacterTraining(currentClass(),training,startLevel).error);
 }
 function showAssignment(){complete=true;next.hidden=true;finish.hidden=false;const luck=$('roll-luck'),l=rolled.luck;luck.hidden=false;luck.replaceChildren();const strong=document.createElement('strong');strong.textContent=l.total+' points · Percentile '+l.percentile.toFixed(1);const desc=document.createElement('small');desc.textContent=Math.abs(l.aboveAveragePercent).toFixed(1)+'% '+(l.aboveAveragePercent>=0?'above':'below')+' average ('+l.mean.toFixed(2)+'). Percentile compares the combined total with every possible 4d6-drop-lowest set, not other players.';luck.append(strong,desc);assign.hidden=false;assign.replaceChildren();for(const [i,key] of KEYS.entries()){const label=document.createElement('label');label.textContent=NAMES[i]+' ('+key+')';const select=document.createElement('select');select.setAttribute('aria-label',NAMES[i]);select.add(new Option('Assign a roll',''));rolled.scores.forEach((n,j)=>select.add(new Option(n+' · Roll '+(j+1),String(j))));select.value=values[key]??'';select.onchange=()=>{values[key]=select.value;update()};label.append(select);assign.append(label)}drawTraining();update()}
 // A pending request belongs to the visible creation attempt, not the next screen
 // the player opens. A late result can never replace a newer saved status.
 const current=id=>id===generation&&!panel.hidden&&!hasCharacter();
 function resetDisplay(){complete=false;next.hidden=false;next.disabled=true;finish.hidden=true;assign.hidden=true;if(skillBox)skillBox.hidden=true;$('roll-luck').hidden=true;empty();update()}
 async function reveal(r,animate,id){
  if(!current(id))return;
  if(rolled&&JSON.stringify(rolled.groups)!==JSON.stringify(r.groups)){values={};training=null}
  rolled=r;empty();
  for(const [i,g] of r.groups.entries()){if(animate&&!reduced)await new Promise(resolve=>setTimeout(resolve,220));if(!current(id))return;showGroup(g,i);if(animate)sound('choose')}
  if(current(id)){showAssignment();if(animate)sound('join')}
 }
 function settle(id){if(id!==generation)return;busy=false;next.disabled=false;update()}
 async function open(){
  if(hasCharacter()||joining||busy&&!panel.hidden)return;
  if(!socket.connected){$('connection').textContent='Reconnecting…';sound('error');return}
  const id=++generation;panel.hidden=false;busy=true;resetDisplay();tell('Checking saved rolls…');
  try{
   const r=await rpc('ability-status');if(id===generation&&hasCharacter()){panel.hidden=true;return}if(!current(id))return;
   startLevel=r.startLevel||1;
   if(r.roll)await reveal(r.roll,false,id);else{rolled=null;values={};training=null}
   if(current(id))tell(r.roll?'Assign each roll exactly once.':'')
  }catch(e){if(current(id)){tell(e.message);sound('error')}}
  finally{settle(id)}
 }
 form.addEventListener('submit',e=>{e.preventDefault();open()});
 next.onclick=async()=>{
  if(busy||complete||panel.hidden)return;
  const id=++generation;busy=true;next.disabled=true;update();tell('Rolling…');
  try{
   const r=await rpc('ability-roll');if(!current(id))return;
   startLevel=r.startLevel||startLevel;if(!r?.roll)throw Error('Could not roll scores. Please try again.');
   await reveal(r.roll,true,id);if(current(id))tell('Assign each roll exactly once.')
  }catch(e){if(current(id)){tell(e.message);sound('error')}}
  finally{settle(id)}
 };
 back.onclick=()=>{if(joining)return;generation++;busy=false;panel.hidden=true};
 finish.onclick=async()=>{
  if(busy||!complete||finish.disabled||panel.hidden)return;
  joining=busy=true;back.disabled=true;update();tell('Entering your realm…');
  try{const abilities=Object.fromEntries(KEYS.map(k=>[k,rolled.scores[Number(values[k])]]));const r=await rpc('join',{name:$('name').value,race:Number($('race').value),className:$('class').value,abilities,...(skillBox?{training}:{})});if(!r?.id)throw Error('Could not enter the realm.');panel.hidden=true;enter(r)}
  catch(e){tell(e.message);sound('error')}
  finally{joining=busy=false;back.disabled=false;update()}
 };
}
