import {MAIM_KINDS,MAIM_LIMITS,defaultMaimTable} from '/shared/maim.js';
import {sound} from './audio.js';
const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e};
const button=(label,fn)=>{const e=el('button',label);e.type='button';e.onclick=fn;return e};
export function setupMaim(socket,{onProfile,onOpen,onClose,log}){
 const openButton=document.getElementById('dm-maim-open'),panel=document.getElementById('dm-maim-panel'),body=document.getElementById('dm-maim-body'),status=document.getElementById('dm-maim-status');
 const prompt=document.getElementById('maim-player-prompt'),reveal=document.getElementById('maim-reveal');
 let settings=null,host=false,epoch=0,pending=false,profile=null,rollQueue=[],playing=false;
 const seenMaimEvents=new Set();
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const send=(evt,data,done)=>socket.timeout(8500).emit(evt,data,(err,r)=>done(err?r?.error||'Connection timed out.':r?.error||'',r));
 function refresh(p){
  profile=p;const show=!!p?.maim?.pending;prompt.hidden=!show;
  if(show){const b=prompt.querySelector('[data-maim-roll]'),locked=window.realmGlobalRollLock?.();b.textContent=locked?'DM will roll':'Roll d'+p.maim.sides;b.disabled=!!locked||pending}
 }
 function act(action){if(pending||!profile?.maim?.pending)return;pending=true;prompt.querySelectorAll('button').forEach(b=>b.disabled=true);
  send('maim-action',{action,pendingId:profile.maim.pendingId},(error,r)=>{pending=false;prompt.querySelectorAll('button').forEach(b=>b.disabled=false);prompt.querySelector('[role=status]').textContent=error;if(error){refresh(profile);sound('error');return}if(r?.profile)onProfile(r.profile);refresh(r?.profile||profile)})}
 prompt.querySelector('[data-maim-roll]').onclick=()=>act('roll');prompt.querySelector('[data-maim-skip]').onclick=()=>act('skip');
 function edit(){
  body.replaceChildren();if(!settings)return;
  const enabled=el('input');enabled.type='checkbox';enabled.checked=settings.enabled;const enableLabel=el('label','Offer a roll when players drop to 0 HP');enableLabel.className='maim-enable';enabled.setAttribute('role','switch');enableLabel.prepend(enabled);
  const sides=el('input');sides.type='number';sides.min=2;sides.max=100;sides.value=settings.sides;
  const sizeLabel=el('label','Die sides');sizeLabel.className='maim-size';sizeLabel.append(sides);
  const guide=el('p','Each face applies a reduction, never a new stat value. Max HP, movement and carrying capacity use percentages; attack rolls and armor class deduct points. Effects linger until the DM removes them. Existing effects stay when you edit the table. Maim does not restore HP or replace death saves.');guide.className='dm-help';
  const rows=el('div');rows.className='maim-table-rows';const layout=el('div');layout.className='maim-table-toolbar';layout.append(enableLabel,sizeLabel,button('Apply die size',()=>{
   const n=Number(sides.value);if(!Number.isInteger(n)||n<2||n>100){status.textContent='Choose 2 to 100 sides.';return}
   const previous=settings.rows;settings={enabled:enabled.checked,sides:n,rows:defaultMaimTable(n).rows.map((v,i)=>previous[i]||v)};edit();
  }),button('Load default outcomes',()=>{
   const n=Number(sides.value);if(!Number.isInteger(n)||n<2||n>100){status.textContent='Choose 2 to 100 sides.';return}
   settings={...defaultMaimTable(n),enabled:enabled.checked};edit();status.textContent='Default outcomes loaded. Save to apply them.';
  }));
  enabled.onchange=()=>settings.enabled=enabled.checked;
  for(const [i,r] of settings.rows.entries()){
   const row=el('div'),face=el('span',String(i+1)),name=el('input'),kind=el('select'),value=el('input'),amount=el('div'),minus=el('span','−'),unit=el('span');amount.className='maim-penalty';amount.append(minus,value,unit);row.className='maim-table-row';
   name.maxLength=64;name.value=r.name;name.setAttribute('aria-label','Face '+(i+1)+' name');name.oninput=()=>r.name=name.value;
   for(const [k,label] of Object.entries(MAIM_KINDS))kind.add(new Option(label,k));kind.value=r.kind;kind.setAttribute('aria-label','Face '+(i+1)+' effect');
   value.type='number';value.oninput=()=>r.value=Number(value.value);function limits(){const none=r.kind==='none',percent=['health','speed','carry'].includes(r.kind);minus.textContent=none?'':'−';unit.textContent=none?'':percent?'%':'pts';value.setAttribute('aria-label','Face '+(i+1)+' '+(none?'no penalty':percent?'percentage reduction':'point deduction'));value.min=none?0:1;value.max=MAIM_LIMITS[r.kind];value.disabled=none;value.value=r.value}limits();
   kind.onchange=()=>{r.kind=kind.value;r.value=r.kind==='none'?0:r.kind==='attack'||r.kind==='defense'?1:10;limits()};row.append(face,name,kind,amount);rows.append(row)
  }
  const save=button('Save Maim Table',()=>{if(Number(sides.value)!==settings.sides){status.textContent='Apply the new die size before saving.';return}save.disabled=true;
   send('dm-maim',{action:'save',table:settings},(error,r)=>{save.disabled=false;status.textContent=error||r.message;if(!error){settings=r.table;sound('join')}else sound('error')})});save.className='primary';body.append(guide,layout,rows,save)
 }
 function open(){if(!host)return;const id=++epoch;onOpen();panel.hidden=false;body.replaceChildren();status.textContent='Loading Maim Table…';send('dm-maim',{action:'load'},(error,r)=>{if(id!==epoch)return;status.textContent=error;if(!error){settings=r.table;edit()}})}
 function close(){epoch++;panel.hidden=true;onClose()}
 openButton.onclick=open;document.getElementById('dm-maim-close').onclick=close;
 socket.on('board-state',s=>{host=s.dm===true&&(!s.campaign||s.campaign.role==='host');openButton.hidden=!host;refresh(profile);if(!host){epoch++;panel.hidden=true}});
 socket.on('disconnect',()=>refresh(null));
 function play(){
  if(playing||!rollQueue.length)return;playing=true;const r=rollQueue.shift();
  const title=el('strong',r.name+' · Maim Table'),size=el('small','d'+r.sides+' · Lingering injury'),die=el('div',reduce?String(r.face):'?'),detail=el('p','Rolling…');die.className='maim-die';detail.setAttribute('role','status');
  reveal.replaceChildren(title,size,die,detail);reveal.hidden=false;
  let timer,start=performance.now();const duration=3800;
  function finish(){clearTimeout(timer);die.classList.remove('rolling');die.classList.add('maim-land');die.textContent=String(r.face);detail.textContent=r.outcome+' · '+r.description;if(reduce)sound('maim-land');log(r.name+' · Maim d'+r.sides+': '+r.face+' · '+r.outcome,true);
   setTimeout(()=>{reveal.hidden=true;playing=false;play()},4300)}
  if(reduce){finish();return}
  sound('maim-build');die.classList.add('rolling');function tick(){const p=Math.min(1,(performance.now()-start)/duration);if(p===1){finish();return}die.textContent=String(1+Math.floor(Math.random()*r.sides));die.style.animationDuration=(.15+p*p*.56)+'s';timer=setTimeout(tick,Math.min(duration*(1-p),52+p*p*320))}tick()
 }
 socket.on('maim-result',r=>{
  if(!Number.isInteger(r?.face)||!Number.isInteger(r.sides)||r.face<1||r.face>r.sides||r.sides>100)return;
  // Unlike an ordinary dice toast, Maim holds a sequential cinematic queue.
  // A replayed server event must not wait in that queue and play twice later.
  if(Number.isSafeInteger(r.eventSeq)){
   if(seenMaimEvents.has(r.eventSeq))return;
   seenMaimEvents.add(r.eventSeq);if(seenMaimEvents.size>256)seenMaimEvents.delete(seenMaimEvents.values().next().value);
  }
  if(rollQueue.length<8)rollQueue.push(r);play()
 });
 return {refresh,close,isOpen:()=>!panel.hidden}
}
