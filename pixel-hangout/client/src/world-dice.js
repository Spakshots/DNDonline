import {sound} from './audio.js';
import {ABILITIES} from '/shared/rules.js';
const $=id=>document.getElementById(id);
export function setupWorldDice(socket,getSelf,log){
 const menu=$('world-dice-menu'),button=$('world-dice-toggle'),input=$('world-dice-sides'),submit=$('world-dice-roll'),toasts=$('world-dice-toasts');let busy=false,dm=false;
 const checks=$('world-check-options'),checkToggle=$('world-check-toggle');
 const names=['Strength','Dexterity','Constitution','Intelligence','Wisdom','Charisma'];
 checkToggle.onclick=()=>{checks.hidden=!checks.hidden;checkToggle.setAttribute('aria-expanded',String(!checks.hidden));update()};
 ABILITIES.forEach((ability,i)=>{const b=document.createElement('button');b.type='button';b.textContent=names[i];b.onclick=()=>{if(busy||window.realmDiceLocked?.()||window.realmChecksLocked?.()||!getSelf())return;busy=true;update();socket.timeout(5000).emit('roll-check',{ability},(err,r)=>{busy=false;update();if(err||r?.error){$('world-dice-error').textContent=r?.error||'Check timed out';sound('error')}else hide()})};checks.append(b)});
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const update=()=>{checkToggle.disabled=busy||!!window.realmDiceLocked?.()||!!window.realmChecksLocked?.();for(const b of checks.children)b.disabled=checkToggle.disabled;const n=Number(input.value);submit.textContent='Roll d'+(Number.isInteger(n)&&n>=2&&n<=1000?n:'?');submit.disabled=busy||!!window.realmDiceLocked?.()||!Number.isInteger(n)||n<2||n>1000;if(window.realmDiceLocked?.())$('world-dice-error').textContent='The Dungeon Master has locked your free rolls.';else if($('world-dice-error').textContent==='The Dungeon Master has locked your free rolls.')$('world-dice-error').textContent=''};
 function hide(){checks.hidden=true;checkToggle.setAttribute('aria-expanded','false');menu.hidden=true;button.setAttribute('aria-expanded','false')}
 button.onclick=()=>{menu.hidden=!menu.hidden;button.setAttribute('aria-expanded',String(!menu.hidden));if(!menu.hidden)update()};
 document.addEventListener('click',e=>{if(!e.target.closest('#world-dice-menu,#world-dice-toggle'))hide()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){hide();button.focus()}});
 const privacy=$("world-dice-private");const visibility=$("world-dice-visibility");privacy.onchange=()=>{visibility.textContent=privacy.checked?"Only you see this die roll. Ability checks remain public.":"Everyone in your campaign sees the result.";sound("choose")};input.oninput=update;menu.querySelectorAll('[data-sides]').forEach(b=>b.onclick=()=>{input.value=b.dataset.sides;update()});
 $('world-dice-form').onsubmit=e=>{e.preventDefault();const n=Number(input.value);if(!getSelf()||busy||!Number.isInteger(n)||n<2||n>1000)return;busy=true;update();$('world-dice-error').textContent='';
  socket.timeout(5000).emit('world-dice',{sides:n,private:dm&&$('world-dice-private').checked},(err,r)=>{busy=false;update();if(err||r?.error){$('world-dice-error').textContent=r?.error||'Roll timed out';sound('error')}else hide()})
 };
 socket.on('board-state',state=>{dm=state.dm===true&&(!state.campaign||state.campaign.role==='host');$('world-dice-private-label').hidden=!dm;if(!dm){privacy.checked=false;visibility.textContent='Everyone in your campaign sees the result.'}update()});
 function rollToast({titleText,result,description,rollingText='Rolling…',min=1,max=20,suspenseful=false,equation=null,report=()=>{}}){
  const card=document.createElement('div');card.className='dice-toast panel'+(suspenseful?' suspenseful':'')+(equation?' check-toast':'');
  const title=document.createElement('strong');title.textContent=titleText;const die=document.createElement('div');die.className='dice-visual';const face=document.createElement('span');face.textContent=reduce?result:'?';die.append(face);
  const caption=document.createElement('small');caption.textContent=rollingText;const sparks=document.createElement('span');sparks.className='dice-sparks';sparks.textContent='✦  ✧  ✦';if(equation){const line=document.createElement('div');line.className='check-die-line';const calc=document.createElement('span');calc.className='check-equation';calc.textContent=(equation.modifier>=0?'+ ':'− ')+Math.abs(equation.modifier)+' = '+equation.total;line.append(die,calc);card.append(title,line,caption)}else card.append(title,die,caption);if(suspenseful&&!equation)card.append(sparks);toasts.prepend(card);while(toasts.children.length>4)toasts.lastChild.remove();
  const duration=suspenseful?2500:720,start=performance.now();let ended=false;
  function reveal(){if(ended)return;ended=true;face.textContent=result;die.classList.remove('rolling','slow');caption.textContent=description;if(equation){card.classList.add('check-revealed');card.setAttribute('aria-label',titleText+': '+result+(equation.modifier<0?' minus ':' plus ')+Math.abs(equation.modifier)+' equals '+equation.total)}if(suspenseful){card.classList.add('revealed');die.classList.add('landing')}report();sound(suspenseful?'dice-grand-land':'dice-land');setTimeout(()=>{card.classList.add('dice-out');setTimeout(()=>card.remove(),220)},suspenseful?3500:3200)}
  if(reduce){reveal();return}
  die.classList.add('rolling');sound(suspenseful?'dice-suspense':'dice-roll');
  function flicker(){if(ended)return;const progress=Math.min(1,(performance.now()-start)/duration);if(progress>=1){reveal();return}face.textContent=String(min+Math.floor(Math.random()*(max-min+1)));if(suspenseful&&progress>.66)die.classList.add('slow');setTimeout(flicker,suspenseful?Math.min(duration*(1-progress),55+330*progress*progress*progress):75)}
  flicker();setTimeout(reveal,duration);
 }
 socket.on('check-result',r=>{
  if(!r||!Number.isInteger(r.face)||r.face<1||r.face>20||!Number.isInteger(r.modifier)||r.total!==r.face+r.modifier)return;
  const name=String(r.name||'Adventurer').slice(0,96),label=String(r.label||'Check').slice(0,70),calc=r.face+(r.modifier<0?' − ':' + ')+Math.abs(r.modifier)+' = '+r.total;
  rollToast({titleText:name+' · '+label,result:r.face,description:'Check result',min:1,max:20,suspenseful:r.suspenseful===true,equation:{modifier:r.modifier,total:r.total},report:()=>log(name+' · '+label+': '+calc,true)})
 });
 socket.on('world-dice-result',r=>{
  if(!r||!Number.isInteger(r.sides)||r.sides<2||r.sides>1000||!Number.isInteger(r.result)||r.result<1||r.result>r.sides)return;
  const name=String(r.name||'Adventurer').slice(0,80);rollToast({titleText:(r.private?'Private · ':'')+name+' · d'+r.sides,result:r.result,description:'Rolled '+r.result,min:1,max:r.sides,suspenseful:r.suspenseful===true,report:()=>log((r.private?'Private · ':'')+name+' rolled '+r.result+' on d'+r.sides,true)});
 });
 socket.on('ability-dice-result',r=>{
  if(!r||!Array.isArray(r.dice)||!r.dice.length||r.dice.length>12||!Number.isInteger(r.sides)||!Number.isFinite(r.total))return;
  rollToast({titleText:String(r.character)+' · '+String(r.name),result:r.total,description:'['+r.dice.join(', ')+'] '+(r.bonus>=0?'+':'')+r.bonus+' · '+r.damageType+' · roll only',rollingText:'Rolling '+r.dice.length+'d'+r.sides+'…',min:r.dice.length,max:r.dice.length*r.sides,suspenseful:r.suspenseful===true,report:()=>log(r.character+' · '+r.name+' rolled '+r.total+' '+r.damageType+' (no target)',true)});
 });
 socket.on('board-roll',r=>{if(r?.suspenseful&&Array.isArray(r.dice)&&r.dice.length&&Number.isFinite(r.total))rollToast({titleText:(r.private?'Private DM':'Dungeon Master')+' · '+r.dice.length+'d'+r.sides,result:r.total,description:'['+r.dice.join(', ')+'] '+(r.modifier>=0?'+':'')+r.modifier,min:r.dice.length,max:r.dice.length*r.sides,suspenseful:true})});
 update();
}
