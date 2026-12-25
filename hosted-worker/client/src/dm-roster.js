// Keep each player's roster controls mounted as live health, presence and
// status change. A refresh must never erase a DM's unsubmitted input.
import {renderPendingCheck} from './pending-check-ui.js';
const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node};
const action=(label,fn,cls,aria)=>{const b=el('button',cls,label);b.type='button';b.onclick=fn;if(aria)b.setAttribute('aria-label',aria);return b};
const module=(title,content)=>{const section=el('section','roster-module');section.append(el('small','roster-module-title',title),content);return section};
const intInput=(id,label,min,max,value)=>{const i=el('input');i.type='number';i.min=String(min);i.max=String(max);i.step='1';i.value=String(value);i.dataset.target=id;i.setAttribute('aria-label',label);return i};
export function createDMRoster({list,bar,status,getSelf,openCharacter,whisper,watch,locate,adjust,pendingSend,taxed}){
 const records=new Map();
 function make(p){
  let player=p,lastClasses='',lastTemp=null,tempDraft=false;
  const row=el('div','dm-party-row');row.dataset.player=p.id;
  const header=el('div','dm-party-head'),name=action(p.name,()=>openCharacter(player),'dm-character-link'),active=el('small');
  name.title='Open character sheet';header.append(name,active);
  const whisperButton=action('Whisper',()=>whisper(player.id),'whisper-inline'),watchButton=action('Watch',()=>watch(player.id),'whisper-inline');
  header.append(whisperButton,watchButton);row.append(header);
  const stats=el('p'),where=el('p','roster-location'),pending=el('div','dm-pending-check'),mapLink=action('',()=>locate?.(player),'roster-location-link');row.append(stats,where,pending);
  const settings=el('div','roster-settings'),hp=el('div','roster-stepper'),count=intInput(p.id,'HP adjustment for '+p.name,1,999,1);
  const adjustmentAmount=(input,max,unit)=>{const n=Number(input.value);if(input.value===''||!Number.isInteger(n)||n<1||n>max){status.textContent='Enter 1–'+max+' '+unit+'.';return null}return n};
  const hpAdjust=sign=>{const n=adjustmentAmount(count,999,'HP');if(n!==null)adjust({id:player.id,action:'health',delta:sign*n})};
  const damage=action('−',()=>hpAdjust(-1),'roster-minus','Damage '+p.name),heal=action('+',()=>hpAdjust(1),'roster-plus','Heal '+p.name);
  damage.title='Damage';heal.title='Heal';hp.append(damage,count,heal);settings.append(module('Adjust HP',hp));
  const levelRow=el('div','roster-stepper'),choice=el('select'),levelAmount=intInput(p.id+'-levels','Level adjustment for '+p.name,1,19,1);
  choice.setAttribute('aria-label','Class to lower for '+p.name);
  const levelAdjust=sign=>{const n=adjustmentAmount(levelAmount,19,'levels');if(n===null)return;const available=sign<0?Math.min(player.level-1,Math.max(0,((player.classes||{[player.className]:player.level})[choice.value]||0)-(choice.value===player.className?1:0))):Math.max(0,Math.min(20,player.maxLevel||20)-player.level);if(n>available){status.textContent=sign<0?'Only '+available+' levels can be removed from that class.':'Only '+available+' levels remain before the campaign cap.';return}adjust({id:player.id,action:sign<0?'level-down':'level',amount:n,...(sign<0?{className:choice.value}:{})})};
  const lower=action('−',()=>levelAdjust(-1),'roster-minus','Lower '+p.name+' level'),raise=action('+',()=>levelAdjust(1),'roster-plus','Raise '+p.name+' level');
  lower.title='Lower by entered amount';raise.title='Raise by entered amount';levelRow.append(lower,levelAmount,raise);
  const levels=module('Adjust level',levelRow),classLabel=el('label','roster-multiclass','Lower class');
  classLabel.append(choice);levels.append(classLabel);settings.append(levels);row.append(settings);
  const shield=el('details','roster-temp-hp');shield.dataset.player=p.id;
  const summary=el('summary'),shieldControls=el('div','roster-temp-controls'),buffer=intInput(p.id+'-temp','Temporary HP for '+p.name,0,999,p.tempHp||0);
  buffer.oninput=()=>{tempDraft=buffer.value!==String(lastTemp)};
  const apply=action('Set',()=>{const n=Number(buffer.value);if(buffer.value===''||!Number.isInteger(n)||n<0||n>999){status.textContent='Enter 0–999 temporary HP.';return}adjust({id:player.id,action:'temp-hp',value:n})});
  const tip=el('small','dm-help','Replace the buffer, never stack it. Set 0 to remove.');
  shieldControls.append(buffer,apply);shield.append(summary,shieldControls,tip);row.append(shield);
  const restrictions=el('div','roster-restrictions'),toggles=[];
  for(const [label,command,field,title] of [
   ['Free dice','dice-lock','diceLocked','Block free dice and ability previews. Combat actions remain available.'],
   ['Checks','check-lock','checkLocked','Block character-sheet checks, saving throws and skill rolls.']
  ]){
   const button=action('',()=>adjust({id:player.id,action:command,enabled:!player[field]}),'roster-switch','Lock '+label.toLowerCase()+' for '+p.name);
   button.setAttribute('role','switch');button.title=title;const track=el('i');track.setAttribute('aria-hidden','true');button.append(el('span',null,label),track);restrictions.append(button);toggles.push({button,field});
  }
  row.append(module('Roll restrictions',restrictions));
  const clear=action('Remove Bigot Tax',()=>adjust({id:player.id,action:'clear-conduct-tax'}),'secondary');clear.title='Remove remaining merchant surcharge and NPC avoidance';row.append(clear);
  function update(next,busy){
   player=next;name.textContent=next.name;active.textContent=next.active?'● Online':'○ Offline';const self=next.id===getSelf();whisperButton.hidden=self;watchButton.hidden=self||!next.active;
   stats.textContent=next.className+' · Level '+next.level+' · ♥ '+next.hp+' / '+next.maxHp+(next.tempHp?' · +'+next.tempHp+' THP':'');
   const loc=next.location?(next.active?'At ':'Last seen: ')+next.location:'';where.hidden=!loc;
   if(loc&&next.locationId&&locate){mapLink.textContent=loc+' · Map ›';mapLink.setAttribute('aria-label','Show '+next.name+' on map');mapLink.title='Open this location on the atlas';mapLink.disabled=busy;if(where.children[0]!==mapLink)where.replaceChildren(mapLink)}else where.textContent=loc;
   renderPendingCheck(pending,next,pendingSend);
   const choices=Object.entries(next.classes||{[next.className]:next.level}).filter(([cls,lv])=>cls!==next.className||lv>1),ck=JSON.stringify(choices);
   if(ck!==lastClasses){const previous=choice.value;choice.replaceChildren(...choices.map(([cls,lv])=>new Option(cls+' · Lv. '+lv,cls)));if(choices.some(([cls])=>cls===previous))choice.value=previous;lastClasses=ck}
   classLabel.hidden=choices.length<=1;lower.disabled=busy||!choices.length||next.level<=1;choice.disabled=lower.disabled;raise.disabled=busy||next.level>=Math.max(1,Math.min(20,next.maxLevel||20));
   const current=next.tempHp||0;summary.textContent='Temporary HP · '+current;
   // An external change refreshes a pristine field. Keep genuine drafts, but
   // once the submitted/current value matches the server, the draft is clean.
   if(!tempDraft||buffer.value===String(current)){if(buffer.value!==String(current))buffer.value=String(current);tempDraft=false}
   if(tempDraft&&lastTemp!==null&&lastTemp!==current)tip.textContent='Current buffer: '+current+'. Your unsaved value is retained.';
   if(!tempDraft)tip.textContent='Replace the buffer, never stack it. Set 0 to remove.';
   lastTemp=current;damage.disabled=heal.disabled=apply.disabled=busy;
   for(const {button,field} of toggles){button.setAttribute('aria-checked',String(!!next[field]));button.disabled=busy}
   clear.hidden=!taxed(next);clear.disabled=busy;if(!clear.hidden)clear.dataset.conductUntil=String(next.bigotTaxUntil);
  }
  return {row,update};
 }
 function render(roster,busy=false){
  const pendingCount=roster.reduce((n,p)=>n+Number(!!p.pendingCheck)+Number(!!p.pendingRegional),0);bar.textContent='Players ('+roster.length+')'+(pendingCount?' · '+pendingCount+' pending check'+(pendingCount===1?'':'s'):'');
  const sorted=[...roster].sort((a,b)=>Number(b.active)-Number(a.active)||a.name.localeCompare(b.name)),ids=new Set(sorted.map(p=>p.id));
  if(list.contains(document.activeElement)){
   const prior=new Map(Array.from(list.children,(n,i)=>[n.dataset.player,i]));sorted.sort((a,b)=>(prior.get(a.id)??Infinity)-(prior.get(b.id)??Infinity));
  }
  for(const [id,record] of records)if(!ids.has(id)){record.row.remove();records.delete(id)}
  if(!sorted.length){list.textContent='No characters have entered the realm yet.';return}
  if(!records.size)list.replaceChildren();
  for(let i=0;i<sorted.length;i++){
   const p=sorted[i];let record=records.get(p.id);if(!record){record=make(p);records.set(p.id,record)}
   record.update(p,busy);
   // Unchanged ordering leaves the focused input and open disclosure in place.
   if(list.children[i]!==record.row)list.insertBefore(record.row,list.children[i]||null);
  }
 }
 return {render};
}
