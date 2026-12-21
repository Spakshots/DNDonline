import {sound} from './audio.js';
import {diceEquation,equationText} from '/shared/dice-presentation.js';
import {ABILITIES} from '/shared/rules.js';
const $=id=>document.getElementById(id);
export function setupWorldDice(socket,getSelf,log){
 const menu=$('world-dice-menu'),button=$('world-dice-toggle'),input=$('world-dice-sides'),submit=$('world-dice-roll'),toasts=$('world-dice-toasts');let busy=false,dm=false,checkMode='normal';
 const checks=$('world-check-options'),checkToggle=$('world-check-toggle');
 const modes=document.createElement('div');modes.className='check-mode-bar world-check-modes';modes.setAttribute('role','group');modes.setAttribute('aria-label','Check roll mode');
 for(const [value,label] of [['normal','Normal'],['advantage','Advantage'],['disadvantage','Disadvantage']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.mode=value;b.setAttribute('aria-pressed',String(value===checkMode));b.onclick=()=>{checkMode=value;for(const x of modes.children)x.setAttribute('aria-pressed',String(x.dataset.mode===value));sound('choose')};modes.append(b)}checks.append(modes);
 const names=['Strength','Dexterity','Constitution','Intelligence','Wisdom','Charisma'];
 checkToggle.onclick=()=>{checks.hidden=!checks.hidden;checkToggle.setAttribute('aria-expanded',String(!checks.hidden));update()};
 ABILITIES.forEach((ability,i)=>{const b=document.createElement('button');b.type='button';b.textContent=names[i];b.onclick=()=>{if(busy||window.realmDiceLocked?.()||window.realmChecksLocked?.()||!getSelf())return;busy=true;update();socket.timeout(5000).emit('roll-check',{ability,mode:checkMode},(err,r)=>{busy=false;update();if(err||r?.error){$('world-dice-error').textContent=r?.error||'Check timed out';sound('error')}else hide()})};checks.append(b)});
 let pendingRequest=null,pendingTimer=null;
 const promptBox=document.body?document.createElement('section'):null;
 if(promptBox){promptBox.className='panel requested-check';promptBox.hidden=true;promptBox.setAttribute('aria-live','polite');document.body.append(promptBox)}
 function renderRequest(r){const changed=!!r&&pendingRequest?.id!==r.id;pendingRequest=r;clearTimeout(pendingTimer);if(!promptBox)return;promptBox.replaceChildren();promptBox.hidden=!r||r.expiresAt<=Date.now();if(promptBox.hidden)return;if(changed)sound('choose');
  const head=document.createElement('strong');head.textContent='Dungeon Master requested a roll';const label=document.createElement('p');label.textContent=r.label+(r.mode==='normal'?'':' · '+(r.mode==='advantage'?'Advantage':'Disadvantage'))+(Number.isInteger(r.dc)?' · DC '+r.dc:'');const row=document.createElement('div'),status=document.createElement('small');row.className='requested-check-actions';
  for(const [name,event] of [['Roll check','accept-check-request'],['Decline','decline-check-request']]){const b=document.createElement('button');b.type='button';b.textContent=name;if(event==='accept-check-request')b.className='primary';b.onclick=()=>{if(pendingRequest?.id!==r.id)return;for(const x of row.children)x.disabled=true;socket.timeout(5000).emit(event,{id:r.id},(err,res)=>{if(err||res?.error){status.textContent=res?.error||'Try again.';for(const x of row.children)x.disabled=false;return}if(pendingRequest?.id===r.id)renderRequest(null)})};row.append(b)}
  promptBox.append(head,label,row,status);pendingTimer=setTimeout(()=>{if(pendingRequest?.id===r.id)renderRequest(null)},Math.max(0,r.expiresAt-Date.now()));
 }
 socket.on('check-request-state',renderRequest);socket.on('disconnect',()=>renderRequest(null));
 socket.on('check-request-outcome',r=>{if(!r)return;log('DM · '+r.targetName+' · '+r.label+(r.declined?' declined':': '+r.total+(Number.isInteger(r.dc)?' vs DC '+r.dc+' ('+(r.passed?'success':'failure')+')':'')),true)});
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const update=()=>{checkToggle.disabled=busy||!!window.realmDiceLocked?.()||!!window.realmChecksLocked?.();for(const b of checks.querySelectorAll('button'))b.disabled=checkToggle.disabled;const n=Number(input.value);submit.textContent='Roll d'+(Number.isInteger(n)&&n>=2&&n<=1000?n:'?');submit.disabled=busy||!!window.realmDiceLocked?.()||!Number.isInteger(n)||n<2||n>1000;if(window.realmDiceLocked?.())$('world-dice-error').textContent='The Dungeon Master has locked your free rolls.';else if($('world-dice-error').textContent==='The Dungeon Master has locked your free rolls.')$('world-dice-error').textContent=''};
 function hide(){checkMode='normal';for(const b of modes.children)b.setAttribute('aria-pressed',String(b.dataset.mode===checkMode));checks.hidden=true;checkToggle.setAttribute('aria-expanded','false');menu.hidden=true;button.setAttribute('aria-expanded','false')}
 button.onclick=()=>{menu.hidden=!menu.hidden;button.setAttribute('aria-expanded',String(!menu.hidden));if(!menu.hidden)update()};
 document.addEventListener('click',e=>{if(!e.target.closest('#world-dice-menu,#world-dice-toggle'))hide()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){hide();button.focus()}});
 const privacy=$("world-dice-private");const visibility=$("world-dice-visibility");privacy.onchange=()=>{visibility.textContent=privacy.checked?"Only you see this die roll. Ability checks remain public.":"Everyone in your campaign sees the result.";sound("choose")};input.oninput=update;menu.querySelectorAll('[data-sides]').forEach(b=>b.onclick=()=>{input.value=b.dataset.sides;update()});
 $('world-dice-form').onsubmit=e=>{e.preventDefault();const n=Number(input.value);if(!getSelf()||busy||!Number.isInteger(n)||n<2||n>1000)return;busy=true;update();$('world-dice-error').textContent='';
  socket.timeout(5000).emit('world-dice',{sides:n,private:dm&&$('world-dice-private').checked},(err,r)=>{busy=false;update();if(err||r?.error){$('world-dice-error').textContent=r?.error||'Roll timed out';sound('error')}else hide()})
 };
 socket.on('board-state',state=>{dm=state.dm===true&&(!state.campaign||state.campaign.role==='host');$('world-dice-private-label').hidden=!dm;if(!dm){privacy.checked=false;visibility.textContent='Everyone in your campaign sees the result.'}update()});
 function rollToast({titleText,result,description,rollingText='Rolling…',min=1,max=20,suspenseful=false,equation=null,rollPair=null,instant=false,report=()=>{},onReveal=()=>{}}){
  const card=document.createElement('div');card.className='dice-toast panel'+(suspenseful?' suspenseful':'')+(equation?' check-toast':'');
  const title=document.createElement('strong');title.textContent=titleText;const die=document.createElement('div');die.className='dice-visual';const face=document.createElement('span');face.textContent=reduce?result:'?';die.append(face);
  const extra=Array.isArray(rollPair)&&rollPair.length===2&&rollPair.every(x=>Number.isInteger(x)&&x>=1&&x<=20)&&rollPair.includes(result)?document.createElement('div'):null;
  let extraFace;if(extra){extra.className='dice-visual secondary-roll';extraFace=document.createElement('span');extraFace.textContent='?';extra.append(extraFace);extra.setAttribute('aria-hidden','true');card.classList.add('pair-roll')}
  const caption=document.createElement('small');caption.textContent=rollingText;const sparks=document.createElement('span');sparks.className='dice-sparks';sparks.textContent='✦  ✧  ✦';if(equation){const line=document.createElement('div');line.className='check-die-line';const calc=document.createElement('span');calc.className='check-equation';calc.textContent=(equation.modifier>=0?'+ ':'− ')+Math.abs(equation.modifier)+' = '+equation.total;if(calc.textContent.length>12)calc.classList.add('wide-equation');line.append(die);if(extra)line.append(extra);line.append(calc);card.append(title,line,caption)}else card.append(title,die,caption);if(suspenseful&&!equation)card.append(sparks);toasts.prepend(card);while(toasts.children.length>4)toasts.lastChild.remove();
  const duration=suspenseful?2500:720,start=performance.now();let ended=false;
  function reveal(){if(ended)return;ended=true;face.textContent=result;die.classList.remove('rolling','slow');if(extra){extraFace.textContent=rollPair[0]===result?rollPair[1]:rollPair[0];extra.classList.remove('rolling','slow');card.classList.add('pair-picked')}caption.textContent=description;if(equation){card.classList.add('check-revealed');card.setAttribute('aria-label',titleText+': '+result+(equation.modifier<0?' minus ':' plus ')+Math.abs(equation.modifier)+' equals '+equation.total)}if(suspenseful){card.classList.add('revealed');die.classList.add('landing')}report();sound(suspenseful?'dice-grand-land':'dice-land');onReveal();setTimeout(()=>{card.classList.add('dice-out');setTimeout(()=>card.remove(),220)},suspenseful?3500:3200)}
  if(reduce||instant){reveal();return}
  die.classList.add('rolling');if(extra)extra.classList.add('rolling');sound(suspenseful?'dice-suspense':'dice-roll');
  function flicker(){if(ended)return;const progress=Math.min(1,(performance.now()-start)/duration);if(progress>=1){reveal();return}face.textContent=String(min+Math.floor(Math.random()*(max-min+1)));if(extra)extraFace.textContent=String(1+Math.floor(Math.random()*20));if(suspenseful&&progress>.66)die.classList.add('slow');if(extra&&suspenseful&&progress>.66)extra.classList.add('slow');setTimeout(flicker,suspenseful?Math.min(duration*(1-progress),55+330*progress*progress*progress):75)}
  flicker();setTimeout(reveal,duration);
 }
 socket.on('check-result',r=>{
  if(!r||!Number.isInteger(r.face)||r.face<1||r.face>20||!Number.isInteger(r.modifier)||r.total!==r.face+r.modifier)return;
  const name=String(r.name||'Adventurer').slice(0,96),label=String(r.label||'Check').slice(0,70),calc=r.face+(r.modifier<0?' − ':' + ')+Math.abs(r.modifier)+' = '+r.total;
  const mode=r.mode||'normal',pair=mode!=='normal'&&Array.isArray(r.rolls)&&r.rolls.length===2&&r.rolls.every(n=>Number.isInteger(n)&&n>=1&&n<=20)&&r.face===(mode==='advantage'?Math.max(...r.rolls):Math.min(...r.rolls))?r.rolls:null;
  const type=pair?(mode==='advantage'?'Advantage':'Disadvantage'):'',detail=(pair?type+' · '+pair.join(' / ')+' · Kept '+r.face:'Check result')+(Number.isInteger(r.dc)?' · DC '+r.dc+' · '+(r.passed?'Success':'Failure'):'');
  rollToast({titleText:name+' · '+label,result:r.face,description:detail,min:1,max:20,suspenseful:r.suspenseful===true,equation:{modifier:r.modifier,total:r.total},rollPair:pair,report:()=>log(name+' · '+label+(type?' ('+type+')':'')+': '+calc,true)})
 });
 socket.on('world-dice-result',r=>{
  if(!r||!Number.isInteger(r.sides)||r.sides<2||r.sides>1000||!Number.isInteger(r.result)||r.result<1||r.result>r.sides)return;
  const name=String(r.name||'Adventurer').slice(0,80);rollToast({titleText:(r.private?'Private · ':'')+name+' · d'+r.sides,result:r.result,description:'Rolled '+r.result,min:1,max:r.sides,suspenseful:r.suspenseful===true});
 });
 socket.on('ability-dice-result',r=>{
  if(!r)return;const calc=diceEquation(r.dice,r.sides,r.bonus,r.total,{minClamp:true});if(!calc)return;
  const title=String(r.character)+' · '+String(r.name),desc=calc.breakdown+(calc.raw!==calc.actual?'Minimum 0 · ':'')+String(r.damageType)+' · roll only';
  rollToast({...calc,titleText:title,description:desc,rollingText:'Rolling '+r.dice.length+'d'+r.sides+'…',suspenseful:r.suspenseful===true,report:()=>log(title+': '+equationText(calc.result,r.bonus,calc.raw)+(calc.raw!==r.total?' (minimum 0)':'')+' · '+r.damageType,true)});
 });
 socket.on('board-roll',r=>{
  if(!r)return;const calc=diceEquation(r.dice,r.sides,r.modifier,r.total);if(!calc)return;
  rollToast({...calc,titleText:(r.private?'Private DM':'Dungeon Master')+' · '+r.dice.length+'d'+r.sides,description:calc.breakdown+'Roll result',rollingText:'Rolling '+r.dice.length+'d'+r.sides+'…',suspenseful:r.suspenseful===true});
 });
 socket.on('board-attack-result',r=>{
  if(!r)return;const suspenseful=r.suspenseful===true,title=String(r.attack)+' · '+String(r.weapon||'Attack');
  function damageRoll(){
   const raw=r.kind==='heal'?r.rawHealing:r.damage,calc=diceEquation(r.damageDice,r.damageSides,r.damageBonus,raw,{minClamp:true});
   if(!calc){
    if(r.kind!=='heal'&&r.hit&&Array.isArray(r.damageDice)&&r.damageDice.length===0&&Number.isInteger(r.damageBonus)&&Number.isInteger(r.damage))rollToast({titleText:title+' · Damage',description:'Fixed '+r.damage+' damage',result:0,min:0,max:0,equation:{modifier:r.damageBonus,total:r.damageBonus},instant:true,suspenseful:false});
    return
   }
   const applied=r.kind==='heal'?' · '+r.healing+' HP restored':' · '+r.remaining+' HP remaining';
   rollToast({...calc,titleText:title+(r.kind==='heal'?' · Healing':' · Damage'),description:calc.breakdown+(calc.raw!==calc.actual?'Minimum 0 · ':'')+(r.damageType||'damage')+applied,rollingText:'Rolling '+r.damageDice.length+'d'+r.damageSides+'…',suspenseful,report:()=>log(title+' · '+(r.kind==='heal'?r.healing+' HP restored':r.damage+' damage'),true)});
  }
  if(r.kind==='heal'){damageRoll();return}
  if(!Number.isInteger(r.natural)||r.natural<1||r.natural>20||!Number.isInteger(r.bonus)||r.total!==r.natural+r.bonus)return;
  rollToast({titleText:title+' · To hit',result:r.natural,min:1,max:20,equation:{modifier:r.bonus,total:r.total},rollPair:r.mode!=='normal'?r.rolls:null,description:(r.mode==='normal'?'':r.mode+' ['+r.rolls.join(', ')+'] · ')+(r.critical?'Critical hit':r.hit?'Hit':'Miss')+' · AC '+r.ac,suspenseful,onReveal:()=>{if(r.hit)setTimeout(damageRoll,200);else log(title+' · miss ('+r.total+' vs AC '+r.ac+')',true)}});
 });
 update();
}
