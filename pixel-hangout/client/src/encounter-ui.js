import {ENEMY_PRESETS,difficultyStats,validateEncounter} from '/shared/encounter.js';
import {sound} from './audio.js';
const $=id=>document.getElementById(id);
const sliderIds=['encounter-difficulty','encounter-hp','encounter-defense','encounter-attack'];
const fields=[['hp','HP',1,999],['ac','AC',1,40],['attack','Hit bonus',-10,30],['damage','Damage bonus',-10,30],['die','Damage die',4,12],['range','Range (ft)',5,600],['speed','Speed (ft)',0,120]];
export function setupEncounters(socket,getSelf,showTable){
 let state={phase:'idle'},host=false,pending=false,dirty=true,loadedDraft=null,wasPhase='idle',wasId=null;
 const editor=$('encounter-editor'),banner=$('encounter-banner'),rows=$('encounter-enemies'),note=$('encounter-note');
 const readSliders=()=>sliderIds.map(id=>Number($(id).value));
 const sliders=()=>{for(const id of sliderIds)$(id+'-value').textContent=$(id).value};
 const status=(message,error=false)=>{note.textContent=message||'';note.classList.toggle('error',error);if(error)sound('error')};
 function button(text,fn){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;return b}
 function recalc(row){
  const result=difficultyStats(row.querySelector('[data-preset]').value,...readSliders());
  for(const [key] of fields)row.querySelector('[data-stat="'+key+'"]').value=result[key]
 }
 function markDirty(){dirty=true;$('encounter-queue').disabled=true}
 function addRow(value={}){
  if(rows.children.length>=20){status('Maximum 20 enemies.',true);return}
  const row=document.createElement('div');row.className='encounter-row';
  const header=document.createElement('div');header.className='encounter-row-head';
  const preset=document.createElement('select');preset.dataset.preset='true';preset.setAttribute('aria-label','Creature preset');for(const [k,v] of Object.entries(ENEMY_PRESETS))preset.add(new Option(v.name,k));preset.value=value.preset||'scout';
  const name=document.createElement('input');name.dataset.name='true';name.setAttribute('aria-label','Enemy name');name.maxLength=80;name.value=value.name||ENEMY_PRESETS[preset.value].name;
  const remove=button('×',()=>{if(rows.children.length<=1)return status('Keep at least one enemy.',true);row.remove();markDirty()});remove.setAttribute('aria-label','Remove enemy');header.append(preset,name,remove);row.append(header);
  const grid=document.createElement('div');grid.className='encounter-stat-grid';
  const initial=difficultyStats(preset.value,...readSliders());
  for(const [key,label,min,max] of fields){
   const wrapper=document.createElement('label');wrapper.textContent=label;let input;
   if(key==='die'){input=document.createElement('select');for(const die of [4,6,8,10,12])input.add(new Option('d'+die,die))}
   else{input=document.createElement('input');input.type='number';input.min=min;input.max=max;input.step=['range','speed'].includes(key)?5:1;input.required=true}
   input.dataset.stat=key;input.value=value[key]??initial[key];input.oninput=markDirty;wrapper.append(input);grid.append(wrapper)
  }
  row.append(grid);rows.append(row);
  name.oninput=markDirty;preset.onchange=()=>{name.value=ENEMY_PRESETS[preset.value].name;recalc(row);markDirty()};
 }
 function load(draft){
  $('encounter-name').value=draft?.name||'Forest ambush';
  ['difficulty','hpDifficulty','defenseDifficulty','attackDifficulty'].forEach((key,i)=>$(sliderIds[i]).value=draft?.[key]??5);sliders();rows.replaceChildren();
  for(const v of draft?.enemies||[{}])addRow(v);
  loadedDraft=draft?.id||null;dirty=!loadedDraft;$('encounter-queue').disabled=dirty;
  status(draft?'Saved draft loaded.':'Adjust the sliders or edit each creature’s numbers directly.')
 }
 function read(){
  const [difficulty,hpDifficulty,defenseDifficulty,attackDifficulty]=readSliders();
  return {name:$('encounter-name').value,difficulty,hpDifficulty,defenseDifficulty,attackDifficulty,enemies:[...rows.children].map(row=>({name:row.querySelector('[data-name]').value,preset:row.querySelector('[data-preset]').value,...Object.fromEntries(fields.map(([key])=>[key,Number(row.querySelector('[data-stat="'+key+'"]').value)]))}))}
 }
 function send(action,data,done){
  if(pending)return;pending=true;
  socket.timeout(6000).emit('encounter',{action,data},(err,r)=>{pending=false;if(err||r?.error){status(r?.error||'Connection timed out.',true);$('encounter-banner-status').textContent=r?.error||'Connection timed out.';return}sound('join');done?.(r)})
 }
 function openEditor(){if(!host||state.phase!=='idle')return;load(state.draft);editor.hidden=false}
 function close(){editor.hidden=true}
 $('encounter-close').onclick=close;$('encounter-add').onclick=()=>{addRow();markDirty()};
 $('encounter-name').oninput=markDirty;
 for(const id of sliderIds)$(id).oninput=()=>{sliders();for(const row of rows.children)recalc(row);markDirty();status('Difficulty applied to preset statistics. Adjust individual values as needed.')};
 $('encounter-save').onclick=()=>{const data=read(),check=validateEncounter(data);if(check.error)return status(check.error,true);
  send('save',data,()=>{dirty=false;status('Draft saved. Open the queue when ready.');$('encounter-queue').disabled=!loadedDraft})};
 $('encounter-queue').onclick=()=>{if(dirty||!loadedDraft)return status('Save your latest draft first.',true);send('queue',{draftId:loadedDraft},()=>{close()})};
 $('encounter-join').onclick=()=>send(state.joined?'leave':'join',{id:state.id});
 $('encounter-begin').onclick=()=>send('begin',{id:state.id},()=>showTable());
 $('encounter-enter').onclick=()=>showTable();
 $('encounter-reward').onclick=()=>send('victory',{id:state.id},()=>status('Victory rewards distributed.'));
 $('encounter-end').onclick=()=>send('end',{id:state.id},()=>{close()});
 function receive(view,isHost){
  state=view||{phase:'idle'};host=!!isHost;
  $('dm-encounter-open').hidden=!host;$('board-encounter-open').hidden=!host;
  $('dm-encounter-open').disabled=state.phase!=='idle';$('board-encounter-open').disabled=state.phase!=='idle';
  if(!host||state.phase!=='idle')close();
  if(state.draft?.id&&state.draft.id!==loadedDraft&&!editor.hidden){
   // A save response updates the authoritative draft ID before or shortly after ack.
   loadedDraft=state.draft.id;dirty=false;$('encounter-queue').disabled=false
  }
  banner.hidden=state.phase==='idle'||!getSelf();if(banner.hidden){wasPhase=state.phase;wasId=state.id;return}
  $('encounter-banner-name').textContent=state.name;
  $('encounter-banner-status').textContent=state.phase==='joining'?state.count+' ready · Difficulty '+state.difficulty:'Encounter underway · '+state.count+(state.count===1?' participant':' participants');
  $('encounter-join').hidden=state.phase!=='joining';$('encounter-join').textContent=state.joined?'Leave queue':'Join encounter';
  $('encounter-begin').hidden=!host||state.phase!=='joining';$('encounter-begin').disabled=state.count<1;
  $('encounter-reward').hidden=!host||state.phase!=='active'||!state.victoryReady;$('encounter-end').hidden=!host;$('encounter-end').textContent=state.phase==='joining'?'Cancel queue':'End encounter';
  $('encounter-enter').hidden=state.phase!=='active'||(!state.joined&&!host);
  if(state.phase==='active'&&state.joined&&wasPhase==='joining'&&wasId===state.id)showTable();
  wasPhase=state.phase;wasId=state.id;
 }
 return {receive,openEditor,close,refresh(){receive(state,host)},isOpen:()=>!editor.hidden};
}
