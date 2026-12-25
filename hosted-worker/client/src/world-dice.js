import {pendingRulingCount,pendingInteractionCount,updateRulingBadge} from './ruling-badge.js';
import {fixedDamageEquation} from '../../shared/custom-abilities.js';
import {rulingNotificationPolicy,notificationLifetime} from './ruling-notification-policy.js';
import {realmNow} from './realm-clock.js';
import {sound} from './audio.js';
import {rollControlLocks,GLOBAL_ROLL_LOCK,FREE_ROLL_LOCK,CHECK_ROLL_LOCK} from './roll-control-lock.js';
import {diceEquation,equationText,battleRollStages,BATTLE_DICE_EVENTS,battlePresentationScope,battleEventInScope} from '/shared/dice-presentation.js';
import {ABILITIES} from '/shared/rules.js';
const $=id=>document.getElementById(id);
export function setupWorldDice(socket,getSelf,log,onBattleReveal=()=>{}){
 const menu=$('world-dice-menu'),button=$('world-dice-toggle'),input=$('world-dice-sides'),submit=$('world-dice-roll'),toasts=$('world-dice-toasts');let busy=false,dm=false,checkMode='normal',freeMode='normal';
 const checks=$('world-check-options'),checkToggle=$('world-check-toggle');
 const freeModes=document.createElement('div');freeModes.className='check-mode-bar world-free-modes';freeModes.setAttribute('role','group');freeModes.setAttribute('aria-label','General roll mode');
 for(const [value,label] of [['normal','Normal'],['advantage','Advantage'],['disadvantage','Disadvantage']]){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.mode=value;b.setAttribute('aria-pressed',String(value===freeMode));b.onclick=()=>{freeMode=value;for(const x of freeModes.children)x.setAttribute('aria-pressed',String(x.dataset.mode===value));update();sound('choose')};freeModes.append(b)
 }
 $('world-dice-mode-slot').append(freeModes);

 const modes=document.createElement('div');modes.className='check-mode-bar world-check-modes';modes.setAttribute('role','group');modes.setAttribute('aria-label','Check roll mode');
 for(const [value,label] of [['normal','Normal'],['advantage','Advantage'],['disadvantage','Disadvantage']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.mode=value;b.setAttribute('aria-pressed',String(value===checkMode));b.onclick=()=>{checkMode=value;for(const x of modes.children)x.setAttribute('aria-pressed',String(x.dataset.mode===value));sound('choose')};modes.append(b)}checks.append(modes);
 const names=['Strength','Dexterity','Constitution','Intelligence','Wisdom','Charisma'];
 checkToggle.onclick=()=>{checks.hidden=!checks.hidden;checkToggle.setAttribute('aria-expanded',String(!checks.hidden));update()};
 ABILITIES.forEach((ability,i)=>{const b=document.createElement('button');b.type='button';b.textContent=names[i];b.onclick=()=>{if(busy||currentLocks().check||!getSelf())return;busy=true;update();socket.timeout(5000).emit('roll-check',{ability,mode:checkMode},(err,r)=>{busy=false;update();if(err||r?.error){$('world-dice-error').textContent=r?.error||'Check timed out';sound('error')}else hide()})};checks.append(b)});
 let pendingRequest=null,pendingTimer=null;
 const promptBox=document.body?document.createElement('section'):null;
 if(promptBox){promptBox.className='panel requested-check';promptBox.hidden=true;promptBox.setAttribute('aria-live','polite');document.body.append(promptBox)}
 function renderRequest(r){const changed=!!r&&pendingRequest?.id!==r.id;pendingRequest=r;clearTimeout(pendingTimer);if(!promptBox)return;promptBox.replaceChildren();promptBox.hidden=!r||r.expiresAt<=realmNow(socket);if(promptBox.hidden)return;if(changed)sound('choose');
  const head=document.createElement('strong');head.textContent='Dungeon Master requested a roll';const label=document.createElement('p');label.textContent=r.label+(r.mode==='normal'?'':' · '+(r.mode==='advantage'?'Advantage':'Disadvantage'))+(Number.isInteger(r.dc)?' · DC '+r.dc:'');const row=document.createElement('div'),status=document.createElement('small');row.className='requested-check-actions';
  for(const [name,event] of [['Roll check','accept-check-request'],['Decline','decline-check-request']]){const b=document.createElement('button');b.type='button';b.textContent=name;if(event==='accept-check-request')b.className='primary';b.onclick=()=>{if(pendingRequest?.id!==r.id)return;for(const x of row.children)x.disabled=true;socket.timeout(5000).emit(event,{id:r.id},(err,res)=>{if(err||res?.error){status.textContent=res?.error||'Try again.';for(const x of row.children)x.disabled=false;return}if(pendingRequest?.id===r.id)renderRequest(null)})};row.append(b)}
  promptBox.append(head,label,row,status);pendingTimer=setTimeout(()=>{if(pendingRequest?.id===r.id)renderRequest(null)},Math.max(0,r.expiresAt-realmNow(socket)));
 }
 socket.on('check-request-state',renderRequest);
 socket.on('concentration-notice',r=>{if(r?.message)log(r.message,true)});
 socket.on('grapple-notice',r=>{if(r?.message)log(r.message,true)});
 socket.on('check-request-outcome',r=>{if(!r)return;log('DM · '+r.targetName+' · '+r.label+(r.declined?' declined':(r.delegated?' (DM rolled)':'')+': '+(r.automatic?'Automatic failure':r.total)+(Number.isInteger(r.dc)?' vs DC '+r.dc+' ('+(r.passed?'success':'failure')+')':'')),true)});
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 // Stable server event sequence guards against reconnect or duplicate listener delivery.
 const playedDice=new Set();
 const damageStatus=new Map();
 function setDamageStatus(id,message){if(typeof id!=='string'||!id)return;damageStatus.set(id,message);if(damageStatus.size>128)damageStatus.delete(damageStatus.keys().next().value);for(const card of toasts.children)if(card.dataset.damageRoll===id)card.refreshDamageCaption?.()}
 socket.on('board-damage-cancelled',r=>setDamageStatus(r?.damageRollId,r?.reason==='Encounter ended'?'Encounter ended · No damage rolled':'Damage cancelled by DM · No damage rolled'));

 function firstDice(r){if(!Number.isSafeInteger(r?.eventSeq))return true;if(playedDice.has(r.eventSeq))return false;playedDice.add(r.eventSeq);if(playedDice.size>256)playedDice.delete(playedDice.values().next().value);return true;}

 let rulings=[],rulingKey='',interactionRequests=null;const pendingRulings=new Set(),rollCards=new Map(),rulingChoices=new Map();
 let rulingDisplay=rulingNotificationPolicy();try{rulingDisplay=rulingNotificationPolicy(JSON.parse(localStorage.getItem('dnd-ruling-display')||'{}'))}catch{}
 const pref=document.createElement('div');pref.className='ruling-display-settings';const timed=document.createElement('button');timed.type='button';timed.title='Keep pending DM rolls visible until ruled, or dismiss after a timed delay.';const durationLabel=document.createElement('label');durationLabel.textContent='Duration (seconds)';const seconds=document.createElement('input');seconds.type='number';seconds.min='1';seconds.max='60';seconds.step='1';seconds.setAttribute('aria-label','Dice notification duration in seconds');durationLabel.append(seconds);pref.append(timed,durationLabel);$('dm-roll-rulings')?.before?.(pref);
 function updateRulingDisplay(){timed.textContent='Timed dice notifications · '+(rulingDisplay.timed?'On':'Off');timed.setAttribute('aria-pressed',String(rulingDisplay.timed));durationLabel.hidden=!rulingDisplay.timed;seconds.value=String(rulingDisplay.seconds)}
 function saveRulingDisplay(){try{localStorage.setItem('dnd-ruling-display',JSON.stringify(rulingDisplay))}catch{}updateRulingDisplay();for(const entry of rollCards.values())if(entry.revealed&&!entry.verdict&&!entry.expired)entry.reschedule?.()}
 timed.onclick=()=>{rulingDisplay={...rulingDisplay,timed:!rulingDisplay.timed};saveRulingDisplay()};seconds.onchange=()=>{rulingDisplay=rulingNotificationPolicy({timed:rulingDisplay.timed,seconds:seconds.value});saveRulingDisplay()};updateRulingDisplay();
 function trimDiceToasts(){while(toasts.children.length>4){const disposable=[...toasts.children].reverse().find(c=>c.dataset.rollContext!=='battle'&&c.dataset.pendingRuling!=='true');if(!disposable)break;disposable.remove()}}
 function protectRuling(card,active){if(active)card.dataset.pendingRuling='true';else delete card.dataset.pendingRuling}

 const rulingText=value=>value==='success'?'Success':'Failure';
 function rememberRuling(id,outcome){if(!['success','failure'].includes(outcome))return;rulingChoices.set(id,outcome);if(rulingChoices.size>128)rulingChoices.delete(rulingChoices.keys().next().value)}
 function rulingChoice(id){return rulingChoices.get(id)||rulings.find(r=>r.rollId===id)?.outcome||null}
 function updateRulingRow(row,id){
  const busy=pendingRulings.has(id),choice=rulingChoice(id);
  row.setAttribute('aria-busy',String(busy));
  for(const b of row.children){const selected=b.dataset.outcome===choice;b.setAttribute('aria-pressed',String(selected));b.disabled=busy||selected||!!choice&&!!rulings.find(r=>r.rollId===id)?.companionRuling}
  if(choice&&row.rulingStatus){row.rulingStatus.textContent='DM ruling: '+rulingText(choice);row.rulingStatus.dataset.outcome=choice}
 }
 function updateRulingBadges(){const count=pendingRulingCount(dm,rulings,rulingChoice);updateRulingBadge($('dm-party-toggle'),count,pendingInteractionCount(dm,interactionRequests,rulings));updateRulingBadge($('board-tool-toggle'),count)}
 function syncRulingRows(id){
  updateRulingBadges();
  for(const container of [toasts,$('dm-roll-ruling-list'),$('board-roll-ruling-list'),$('preview-roll-ruling-list')]){
   for(const row of container?.querySelectorAll('div')||[])if(row.dataset.rollRulingId===String(id))updateRulingRow(row,id)
  }
  renderPreviewRulings();
 }
 function submitRuling(id,outcome,buttons,status){
  if(!dm||pendingRulings.has(id)||!Number.isSafeInteger(id)||rulingChoice(id)===outcome)return;
  pendingRulings.add(id);syncRulingRows(id);
  socket.timeout(5000).emit('dm-roll-ruling',{rollId:id,outcome},(err,r)=>{
   pendingRulings.delete(id);
   if(err||r?.error){syncRulingRows(id);if(rulingChoice(id)!==outcome){status.textContent=r?.error||'Could not save ruling.';sound('error')}return}
   rememberRuling(id,r.outcome);syncRulingRows(id);sound('choose')
  });
 }
 function rulingControls(id,status){
  const row=document.createElement('div');row.className='roll-ruling-actions';row.dataset.rollRulingId=String(id);row.rulingStatus=status;const buttons=[];
  for(const outcome of ['success','failure']){const b=document.createElement('button');b.type='button';b.textContent=outcome==='success'?'Success':'Failure';b.dataset.outcome=outcome;b.onclick=()=>submitRuling(id,outcome,buttons,status);buttons.push(b);row.append(b)}
  updateRulingRow(row,id);return row;
 }
 // Host-only convenience, outside the server's player projection. Never
 // display a private roll here or a roll whose animation has not landed.
 function renderPreviewRulings(){
  const panel=$('preview-roll-rulings'),list=$('preview-roll-ruling-list'),summary=$('preview-roll-ruling-summary');
  if(!panel||!list||!summary)return;
  const pending=dm?rulings.filter(r=>!r.private&&Number.isSafeInteger(r.rollId)&&!rulingChoice(r.rollId)):[];
  summary.textContent='DM only · '+pending.length+' pending roll'+(pending.length===1?'':'s');
  const hide=!pending.length;
  if(hide&&panel.contains?.(document.activeElement)&&!$('board-player-preview')?.hidden)$('player-preview-close')?.focus({preventScroll:true});
  panel.hidden=hide;if(hide)panel.open=false;
  const existing=new Map([...list.children].map(c=>[c.dataset.rollHistoryId,c]));
  const keys=new Set(pending.map(r=>String(r.rollId)));
  for(const c of [...list.children])if(!keys.has(c.dataset.rollHistoryId))c.remove();
  for(const [i,r] of pending.entries()){
   const key=String(r.rollId);let card=existing.get(key);
   if(!card){card=document.createElement('div');card.className='roll-ruling-row';card.dataset.rollHistoryId=key;const name=document.createElement('strong'),status=document.createElement('small');card.append(name,status,rulingControls(r.rollId,status))}
   const [name,status,row]=card.children,rolling=rollCards.get(r.rollId)?.revealed===false;
   name.textContent=r.name+' · '+r.label+(rolling?'':' · '+(r.automatic?'Automatic failure':r.total));
   status.textContent=rolling?'Rolling…':'Awaiting DM ruling';updateRulingRow(row,r.rollId);if(rolling)for(const b of row.children)b.disabled=true;
   if(list.children[i]!==card)list.insertBefore(card,list.children[i]||null);
  }
 }
 function renderRulings(){
  const key=JSON.stringify([dm,rulings]);if(key===rulingKey){updateRulingBadges();return}rulingKey=key;for(const r of rulings)rememberRuling(r.rollId,r.outcome);updateRulingBadges();renderPreviewRulings();
  for(const id of ['dm-roll-ruling-list','board-roll-ruling-list']){
   const list=$(id);if(!list)continue;
   const summary=$((id==='dm-roll-ruling-list'?'dm':'board')+'-roll-rulings')?.querySelector?.('summary');
   const waiting=rulings.filter(r=>!r.outcome).length;if(summary)summary.textContent='Roll rulings'+(waiting?' · '+waiting+' pending':'');
   if(!dm){list.replaceChildren();continue}
   if(!rulings.length){list.replaceChildren();const message=document.createElement('small');message.textContent='General rolls and checks appear here.';list.append(message);continue}
   const existing=new Map([...list.children].filter(c=>c.dataset.rollHistoryId).map(c=>[c.dataset.rollHistoryId,c]));
   const ordered=[...rulings.filter(r=>!r.outcome),...rulings.filter(r=>r.outcome)];
   const keys=new Set(ordered.map(r=>String(r.rollId)));for(const c of [...list.children])if(!keys.has(c.dataset.rollHistoryId))c.remove();
   for(const [index,r] of ordered.entries()){
    const key=String(r.rollId);let card=existing.get(key);
    if(!card){card=document.createElement('div');card.className='roll-ruling-row';card.dataset.rollHistoryId=key;const name=document.createElement('strong'),status=document.createElement('small');card.append(name,status,rulingControls(r.rollId,status))}
    const [name,status,row]=card.children;name.textContent=(r.private?'Private · ':'')+r.name+' · '+r.label+' · '+(r.automatic?'Automatic failure':r.total);
    const outcome=rulingChoice(r.rollId);status.textContent=outcome?'DM ruling: '+rulingText(outcome):'Awaiting DM ruling';card.dataset.waiting=String(!outcome);updateRulingRow(row,r.rollId);
    if(list.children[index]!==card)list.insertBefore(card,list.children[index]||null);
   }
  }
 }
 function showRuling(r){
  if(!r||!Number.isSafeInteger(r.rollId)||!['success','failure'].includes(r.outcome))return;
  rememberRuling(r.rollId,r.outcome);syncRulingRows(r.rollId);const text='DM ruling: '+rulingText(r.outcome),active=rollCards.get(r.rollId);
  if(active&&active.card.isConnected!==false){protectRuling(active.card,false);active.verdict=r.outcome;active.result=r;if(active.revealed)active.update();return}
  if(!r.private)log(r.name+' · '+r.label+' ('+(r.automatic?'automatic failure':r.total)+') · '+text,true,'ruling:'+r.rollId);
  const card=document.createElement('div');card.className='dice-toast panel roll-verdict';if(r.private)card.dataset.privateRoll='true';card.dataset.outcome=r.outcome;const title=document.createElement('strong'),caption=document.createElement('small');title.textContent=text;caption.textContent=(r.private?'Private · ':'')+r.name+' · '+r.label+' · '+(r.automatic?'Automatic failure':r.total);card.append(title,caption);toasts.prepend(card);trimDiceToasts();setTimeout(()=>card.remove(),4200)
 }
 socket.on('roll-ruling-result',showRuling);

 let globalRollLock=false;
 const currentLocks=()=>rollControlLocks({global:globalRollLock,dice:window.realmPersonalDiceLocked?.()??window.realmDiceLocked?.(),checks:window.realmChecksLocked?.()});
 const locked=()=>!!currentLocks().free;
 const update=()=>{const {free,check}=currentLocks();checkToggle.disabled=busy||!!check;checkToggle.title=check;for(const b of checks.querySelectorAll('button')){b.disabled=checkToggle.disabled;b.title=check}
  const n=Number(input.value);submit.textContent='Roll '+(freeMode==='normal'?'':'2 × ')+'d'+(Number.isInteger(n)&&n>=2&&n<=1000?n:'?');for(const b of freeModes.children)b.disabled=busy||!!free;submit.disabled=busy||!!free||!Number.isInteger(n)||n<2||n>1000;submit.title=free;
  const error=$('world-dice-error');if(check)error.textContent=check;else if([GLOBAL_ROLL_LOCK,FREE_ROLL_LOCK,CHECK_ROLL_LOCK].includes(error.textContent))error.textContent=''
 };
 function hide(){freeMode='normal';for(const b of freeModes.children)b.setAttribute('aria-pressed',String(b.dataset.mode===freeMode));checkMode='normal';for(const b of modes.children)b.setAttribute('aria-pressed',String(b.dataset.mode===checkMode));checks.hidden=true;checkToggle.setAttribute('aria-expanded','false');menu.hidden=true;button.setAttribute('aria-expanded','false')}
 button.onclick=()=>{menu.hidden=!menu.hidden;button.setAttribute('aria-expanded',String(!menu.hidden));if(!menu.hidden)update()};
 document.addEventListener('click',e=>{if(!e.target.closest('#world-dice-menu,#world-dice-toggle'))hide()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){hide();button.focus()}});
 const privacy=$("world-dice-private");const visibility=$("world-dice-visibility");privacy.onchange=()=>{visibility.textContent=privacy.checked?"Only you see this die roll. Ability checks remain public.":"Everyone in your campaign sees the result.";sound("choose")};input.oninput=update;menu.querySelectorAll('[data-sides]').forEach(b=>b.onclick=()=>{input.value=b.dataset.sides;update()});
 $('world-dice-form').onsubmit=e=>{e.preventDefault();const n=Number(input.value);if(!getSelf()||busy||locked()||!Number.isInteger(n)||n<2||n>1000)return;busy=true;update();$('world-dice-error').textContent='';
  socket.timeout(5000).emit('world-dice',{sides:n,mode:freeMode,private:dm&&$('world-dice-private').checked},(err,r)=>{busy=false;update();if(err||r?.error){$('world-dice-error').textContent=r?.error||'Roll timed out';sound('error')}else hide()})
 };
 socket.on('board-state',state=>{const scope=battlePresentationScope(state);if(battleScope!==undefined&&scope!==battleScope)resetBattlePresentation();battleScope=scope;const wasDM=dm;dm=state.dm===true&&(!state.campaign||state.campaign.role==='host');globalRollLock=!!state.dmOnlyRolls&&!dm;rulings=dm&&Array.isArray(state.rollRulings)?state.rollRulings:[];interactionRequests=dm?{animalRequests:state.animalRequests,wildlife:state.wildlife,npcEncounters:state.npcEncounters}:null;renderRulings();for(const [id,entry] of rollCards){if(entry.card.isConnected===false){rollCards.delete(id);continue}const authoritative=rulings.find(r=>r.rollId===id);if(dm&&authoritative?.outcome&&!entry.verdict&&!entry.expired){protectRuling(entry.card,false);entry.verdict=authoritative.outcome;entry.result=authoritative;entry.update?.()}else if(dm&&entry.revealed&&!entry.verdict&&!authoritative){protectRuling(entry.card,false);if(!entry.expired){entry.expired=true;entry.expire?.()}}else if(wasDM!==dm){protectRuling(entry.card,dm&&!entry.verdict);entry.reschedule?.()}}$('world-dice-private-label').hidden=!dm;if(!dm){privacy.checked=false;visibility.textContent='Everyone in your campaign sees the result.'}update()});
 function rollToast({titleText,result,description,rollingText='Rolling…',min=1,max=20,suspenseful=false,equation=null,rollPair=null,battle=false,private:privateRoll=false,rollId=null,damageRollId=null,linger=null,report=()=>{},onReveal=()=>{},valid=()=>true}){
  const card=document.createElement('div');card.className='dice-toast panel'+(suspenseful?' suspenseful':'')+(equation?' check-toast':'');if(battle)card.dataset.rollContext='battle';if(privateRoll)card.dataset.privateRoll='true';if(damageRollId)card.dataset.damageRoll=damageRollId;
  const title=document.createElement('strong');title.textContent=(privateRoll?'Private · ':'')+titleText;const die=document.createElement('div');die.className='dice-visual';const face=document.createElement('span');face.textContent=reduce?result:'?';die.append(face);
  const extra=Array.isArray(rollPair)&&rollPair.length===2&&rollPair.every(x=>Number.isInteger(x)&&x>=1&&x<=max)&&rollPair.includes(result)?document.createElement('div'):null;
  let extraFace;if(extra){extra.className='dice-visual secondary-roll';extraFace=document.createElement('span');extraFace.textContent='?';extra.append(extraFace);extra.setAttribute('aria-hidden','true');card.classList.add('pair-roll')}
  let calc=null;const caption=document.createElement('small');caption.textContent=rollingText;const sparks=document.createElement('span');sparks.className='dice-sparks';sparks.textContent='✦  ✧  ✦';if(equation||extra){const line=document.createElement('div');line.className='check-die-line';line.append(die);if(extra)line.append(extra);if(equation){calc=document.createElement('span');calc.className='check-equation';calc.setAttribute('aria-hidden','true');line.append(calc)}card.append(title,line,caption)}else card.append(title,die,caption);if(suspenseful&&!equation)card.append(sparks);if(battle)toasts.querySelectorAll('[data-roll-context=battle]').forEach(c=>c.remove());protectRuling(card,dm&&Number.isSafeInteger(rollId)&&!rulingChoice(rollId));toasts.prepend(card);trimDiceToasts();
  const duration=suspenseful?2500:720,start=performance.now();let ended=false,removalTimer=null;
  function scheduleHide(ms){clearTimeout(removalTimer);card.classList.remove('dice-out');if(ms===null){removalTimer=null;return}removalTimer=setTimeout(()=>{card.classList.add('dice-out');removalTimer=setTimeout(()=>{card.remove();if(ruling&&rollCards.get(rollId)===ruling)rollCards.delete(rollId)},220)},ms)}

  let ruling=null;if(Number.isSafeInteger(rollId)){
   const status=document.createElement('small');status.className='roll-verdict-caption';let controls=null;
   ruling={card,revealed:false,verdict:rulingChoice(rollId),reschedule(){protectRuling(card,dm&&!ruling.verdict);scheduleHide(notificationLifetime({hasRuling:true,dm,outcome:ruling.verdict,settings:rulingDisplay,ordinary:linger??(suspenseful?3500:3200)}))},expire(){status.textContent='Ruling no longer available';if(controls)for(const b of controls.children)b.disabled=true;scheduleHide(4200)},update(){if(!ruling.revealed)return;if(ruling.verdict){status.textContent='DM ruling: '+rulingText(ruling.verdict);status.dataset.outcome=ruling.verdict;const r=ruling.result;if(r&&!r.private&&ruling.logged!==r.outcome){log(r.name+' · '+r.label+' ('+r.total+') · '+status.textContent,true,'ruling:'+rollId);ruling.logged=r.outcome}scheduleHide(4200)}else if(dm)status.textContent='DM: decide outcome';if(dm&&!controls){controls=rulingControls(rollId,status);card.append(controls)} }};
   rollCards.set(rollId,ruling);card.append(status);renderPreviewRulings();
  }

  function revealDescription(){return damageRollId&&damageStatus.get(damageRollId)||description}
  card.refreshDamageCaption=()=>{if(!ended)return;const text=revealDescription();caption.textContent=text;if(calc)card.setAttribute('aria-label',title.textContent+': '+equationText(result,equation.modifier,equation.total,equation.multiplier)+'. '+text)};
  function reveal(){if(ended)return;ended=true;if(!valid()){card.remove();if(ruling)rollCards.delete(rollId);return}face.textContent=result;die.classList.remove('rolling','slow');if(extra){extraFace.textContent=rollPair[0]===result?rollPair[1]:rollPair[0];extra.classList.remove('rolling','slow');card.classList.add('pair-picked')}const shownDescription=revealDescription();caption.textContent=shownDescription;if(calc){calc.textContent=equation.multiplier?equationText(result,equation.modifier,equation.total,equation.multiplier):(equation.modifier>=0?'+ ':'− ')+Math.abs(equation.modifier)+' = '+equation.total;calc.removeAttribute('aria-hidden');if(calc.textContent.length>12)calc.classList.add('wide-equation');card.classList.add('check-revealed');card.setAttribute('role','group');card.setAttribute('aria-label',title.textContent+': '+equationText(result,equation.modifier,equation.total,equation.multiplier)+'. '+shownDescription)}if(suspenseful){card.classList.add('revealed');die.classList.add('landing')}if(ruling){ruling.revealed=true;ruling.update();renderPreviewRulings()}report();if(reduce)sound(suspenseful?'dice-grand-land':'dice-land');onReveal();if(ruling)ruling.reschedule();else scheduleHide(linger??(suspenseful?3500:3200))}
  if(reduce){reveal();return}
  die.classList.add('rolling');if(extra)extra.classList.add('rolling');sound(suspenseful?'dice-suspense':'dice-roll');
  function flicker(){if(ended)return;if(!valid()){ended=true;card.remove();if(ruling)rollCards.delete(rollId);return}const progress=Math.min(1,(performance.now()-start)/duration);if(progress>=1){reveal();return}face.textContent=String(min+Math.floor(Math.random()*(max-min+1)));if(extra)extraFace.textContent=String(1+Math.floor(Math.random()*max));if(suspenseful&&progress>.66)die.classList.add('slow');if(extra&&suspenseful&&progress>.66)extra.classList.add('slow');setTimeout(flicker,suspenseful?Math.min(duration*(1-progress),55+330*progress*progress*progress):75)}
  flicker();setTimeout(reveal,duration);
 }
 socket.on('check-result',r=>{
  if(!firstDice(r)||!r)return;
  if(r.automatic===true){
   const name=String(r.name||'Adventurer').slice(0,96),label=String(r.label||'Check').slice(0,70),note=String(r.conditionNote||'Condition prevents the save').slice(0,140);
   const card=document.createElement('div'),title=document.createElement('strong'),outcome=document.createElement('strong'),caption=document.createElement('small'),status=document.createElement('small');
   card.className='dice-toast panel roll-verdict automatic-check';status.className='roll-verdict-caption';outcome.className='automatic-check-result';title.textContent=name+' · '+label;outcome.textContent='Automatic failure';caption.textContent=note+(Number.isInteger(r.dc)?' · DC '+r.dc:'');card.append(title,outcome,caption,status);card.setAttribute('role','status');protectRuling(card,dm&&Number.isSafeInteger(r.rollId)&&!rulingChoice(r.rollId));toasts.prepend(card);trimDiceToasts();
   let autoTimer=null;const autoHide=ms=>{clearTimeout(autoTimer);if(ms===null)return;autoTimer=setTimeout(()=>{card.remove();if(rollCards.get(r.rollId)===entry)rollCards.delete(r.rollId)},ms)};const entry={card,revealed:true,verdict:rulingChoice(r.rollId),expire(){status.textContent='Ruling no longer available';for(const row of card.children)if(row.className==='roll-ruling-actions')for(const b of row.children)b.disabled=true;autoHide(4200)},reschedule(){protectRuling(card,dm&&!entry.verdict&&Number.isSafeInteger(r.rollId));autoHide(notificationLifetime({hasRuling:Number.isSafeInteger(r.rollId),dm,outcome:entry.verdict,settings:rulingDisplay,ordinary:5000}))},update(){if(entry.verdict){status.textContent='DM ruling: '+rulingText(entry.verdict);status.dataset.outcome=entry.verdict;if(entry.logged!==entry.verdict){log(name+' · '+label+' · '+status.textContent,true,'ruling:'+r.rollId);entry.logged=entry.verdict}entry.reschedule()}}};
   if(Number.isSafeInteger(r.rollId)){rollCards.set(r.rollId,entry);renderPreviewRulings();if(dm){status.textContent='DM: decide outcome';card.append(rulingControls(r.rollId,status))}}
   entry.reschedule();
   log(name+' · '+label+': automatic failure ('+note+')',true);return
  }
  if(!Number.isInteger(r.face)||r.face<1||r.face>20||!Number.isInteger(r.modifier)||r.total!==r.face+r.modifier)return;
  const name=String(r.name||'Adventurer').slice(0,96),label=String(r.label||'Check').slice(0,70),calc=r.face+(r.modifier<0?' − ':' + ')+Math.abs(r.modifier)+' = '+r.total;
  const mode=r.mode||'normal',pair=mode!=='normal'&&Array.isArray(r.rolls)&&r.rolls.length===2&&r.rolls.every(n=>Number.isInteger(n)&&n>=1&&n<=20)&&r.face===(mode==='advantage'?Math.max(...r.rolls):Math.min(...r.rolls))?r.rolls:null;
  const type=pair?(mode==='advantage'?'Advantage':'Disadvantage'):'',detail=(pair?type+' · '+pair.join(' / ')+' · Kept '+r.face:'Check result')+(r.conditionNote?' · '+r.conditionNote:'')+(Number.isInteger(r.dc)?' · DC '+r.dc+' · '+(r.passed?'Success':'Failure'):'');
  rollToast({titleText:name+' · '+label,result:r.face,description:detail,min:1,max:20,suspenseful:r.suspenseful===true,equation:{modifier:r.modifier,total:r.total},rollPair:pair,rollId:r.rollId,report:()=>log(name+' · '+label+(type?' ('+type+')':'')+': '+calc+(r.conditionNote?' · '+r.conditionNote:''),true)})
 });
 socket.on('rest-die-result',r=>{
  if(!firstDice(r))return;  if(!r||![6,8,10,12].includes(r.die)||!Number.isInteger(r.natural)||r.natural<1||r.natural>r.die||!Number.isInteger(r.bonus)||!Number.isInteger(r.healed))return;
  const raw=r.natural+r.bonus;rollToast({titleText:(r.name?r.name+' · ':'')+'Short rest · d'+r.die,result:r.natural,min:1,max:r.die,equation:{modifier:r.bonus,total:raw},description:(raw<1?'Minimum 1 · ':'')+'Recovered '+r.healed+' HP',suspenseful:r.suspenseful===true});
 });
 socket.on('world-dice-result',r=>{
  if(!firstDice(r))return;  if(!r||!Number.isInteger(r.sides)||r.sides<2||r.sides>1000||!Number.isInteger(r.result)||r.result<1||r.result>r.sides)return;
  const name=String(r.name||'Adventurer').slice(0,80),mode=r.mode??'normal';
  const pair=['advantage','disadvantage'].includes(mode)&&Array.isArray(r.rolls)&&r.rolls.length===2&&r.rolls.every(n=>Number.isInteger(n)&&n>=1&&n<=r.sides)&&r.result===(mode==='advantage'?Math.max(...r.rolls):Math.min(...r.rolls))?r.rolls:null;
  if(mode!=='normal'&&!pair)return;
  const label=mode==='advantage'?'Advantage':'Disadvantage';
  rollToast({titleText:name+' · d'+r.sides,result:r.result,description:pair?label+' · '+pair.join(' / ')+' · Kept '+r.result:'Rolled '+r.result,min:1,max:r.sides,rollPair:pair,rollId:r.rollId,rollingText:pair?'Rolling with '+label.toLowerCase()+'…':'Rolling…',suspenseful:r.suspenseful===true,private:r.private===true});
 });
 socket.on('ability-dice-result',r=>{
  if(!firstDice(r))return;  if(!r)return;if(r.fixed===true&&Number.isInteger(r.total)){const title=String(r.character)+' · '+String(r.name),card=document.createElement('div');card.className='dice-toast panel roll-verdict';const heading=document.createElement('strong'),caption=document.createElement('small');heading.textContent=title;caption.textContent=(r.damageMultiplier?fixedDamageEquation(r.bonus,r.damageMultiplier):r.total)+' fixed '+String(r.damageType)+' · preview only';card.append(heading,caption);toasts.prepend(card);setTimeout(()=>card.remove(),3500);return}const calc=diceEquation(r.dice,r.sides,r.bonus,r.total,{minClamp:true,multiplier:r.damageMultiplier??1});if(!calc)return;
  const title=String(r.character)+' · '+String(r.name),desc=calc.breakdown+(calc.raw!==calc.actual?'Minimum 0 · ':'')+String(r.damageType)+' · roll only';
  rollToast({...calc,titleText:title,description:desc,rollingText:'Rolling '+r.dice.length+'d'+r.sides+'…',suspenseful:r.suspenseful===true,report:()=>log(title+': '+equationText(calc.result,r.bonus,calc.raw,r.damageMultiplier??1)+(calc.raw!==r.total?' (minimum 0)':'')+' · '+r.damageType,true)});
 });
 // One top-screen combat card at a time. Keep the hit result readable
 // before replacing it with damage, and release tabletop effects at reveal.
 const battleQueue=[];let battleBusy=false,battleEpoch=0,nextBattleTimer,battleScope;
 function resetBattlePresentation(){battleEpoch++;battleBusy=false;battleQueue.length=0;clearTimeout(nextBattleTimer);for(const card of toasts.querySelectorAll('[data-roll-context=battle]'))card.remove()}
 function playBattle(){
  if(battleBusy||!battleQueue.length)return;
  battleBusy=true;
  const {event,roll,stages}=battleQueue.shift(),epoch=battleEpoch,valid=()=>epoch===battleEpoch&&battleEventInScope(roll,battleScope);
  function run(i){
   if(!valid())return;
   const last=i===stages.length-1;
   rollToast({...stages[i],...(event==='board-attack-result'&&roll.awaitingDamage?{damageRollId:roll.damageRollId}:{}),valid,linger:last?3800:1400,onReveal:()=>{
    if(!last){nextBattleTimer=setTimeout(()=>run(i+1),1050);return}
    onBattleReveal(event,roll);
    const prefix=roll.private?'Private · ':'';
    if(event==='death-save-result')log(prefix+roll.name+' · Death save: '+roll.face+' · '+roll.outcome,true);
    if(event==='grapple-escape-result')log(prefix+roll.name+' · Escape ('+roll.skill+'): '+roll.total+' vs DC '+roll.dc+' · '+(roll.passed?'Escaped':'Still grappled'),true);
    if(event==='shove-save-result')log(prefix+roll.name+' · '+roll.ability+' save: '+roll.total+' vs DC '+roll.dc+' · '+roll.outcome,true);
    if(event==='concentration-save-result')log(prefix+roll.name+' · '+roll.effect+': '+roll.total+' vs DC '+roll.dc+' · '+(roll.passed?'Concentration maintained':'Concentration broken'),true);
    if(event==='first-aid-result')log(prefix+roll.name+' · First aid: '+roll.total+' vs DC 10 · '+(roll.passed?'Stable':'Failed'),true);
    nextBattleTimer=setTimeout(()=>{battleBusy=false;playBattle()},1200);
   }});
  }
  run(0);
 }
 for(const event of BATTLE_DICE_EVENTS)socket.on(event,roll=>{
  if(!firstDice(roll)||!battleEventInScope(roll,battleScope))return;
  if(event==='board-damage-result')setDamageStatus(roll?.damageRollId,'Damage roll submitted · Resolving…');
  const stages=battleRollStages(event,roll);
  if(!stages.length){if(event==='shove-save-result'&&roll.automatic)log(roll.name+' · '+roll.ability+' save automatically failed · '+roll.outcome,true);onBattleReveal(event,roll);return}
  if(battleQueue.length===12){const old=battleQueue.shift();onBattleReveal(old.event,old.roll)}
  battleQueue.push({event,roll,stages});playBattle();
 });
 socket.on('disconnect',()=>{
  renderRequest(null);for(const card of toasts.querySelectorAll('[data-pending-ruling=true]'))card.remove();rollCards.clear();pendingRulings.clear();rulingChoices.clear();rulings=[];interactionRequests=null;renderRulings();resetBattlePresentation();battleScope=undefined;
 });

 update();
 return {refreshLocks:update};
}
