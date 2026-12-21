import {sound} from './audio.js';
const $=id=>document.getElementById(id);
export function setupWorldDice(socket,getSelf,log){
 const menu=$('world-dice-menu'),button=$('world-dice-toggle'),input=$('world-dice-sides'),submit=$('world-dice-roll'),toasts=$('world-dice-toasts');let busy=false;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const update=()=>{const n=Number(input.value);submit.textContent='Roll d'+(Number.isInteger(n)&&n>=2&&n<=1000?n:'?');submit.disabled=busy||!Number.isInteger(n)||n<2||n>1000};
 function hide(){menu.hidden=true;button.setAttribute('aria-expanded','false')}
 button.onclick=()=>{menu.hidden=!menu.hidden;button.setAttribute('aria-expanded',String(!menu.hidden));if(!menu.hidden)update()};
 document.addEventListener('click',e=>{if(!e.target.closest('#world-dice-menu,#world-dice-toggle'))hide()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){hide();button.focus()}});
 input.oninput=update;menu.querySelectorAll('[data-sides]').forEach(b=>b.onclick=()=>{input.value=b.dataset.sides;update()});
 $('world-dice-form').onsubmit=e=>{e.preventDefault();const n=Number(input.value);if(!getSelf()||busy||!Number.isInteger(n)||n<2||n>1000)return;busy=true;update();$('world-dice-error').textContent='';
  socket.timeout(5000).emit('world-dice',{sides:n},(err,r)=>{busy=false;update();if(err||r?.error){$('world-dice-error').textContent=r?.error||'Roll timed out';sound('error')}else hide()})
 };
 socket.on('world-dice-result',r=>{
  if(!r||!Number.isInteger(r.sides)||r.sides<2||r.sides>1000||!Number.isInteger(r.result)||r.result<1||r.result>r.sides)return;
  const name=String(r.name||'Adventurer').slice(0,80);const report=()=>log(name+' rolled '+r.result+' on d'+r.sides,true);
  const card=document.createElement('div');card.className='dice-toast panel';
  const title=document.createElement('strong');title.textContent=name+' · d'+r.sides;const die=document.createElement('div');die.className='dice-visual';const face=document.createElement('span');face.textContent=reduce?r.result:'?';die.append(face);
  const caption=document.createElement('small');caption.textContent=reduce?'Rolled '+r.result:'Rolling…';card.append(title,die,caption);toasts.prepend(card);
  // Every result goes in chat. Cap visible cards to keep the playfield usable.
  while(toasts.children.length>4)toasts.lastChild.remove();
  if(!reduce){
   die.classList.add('rolling');sound('dice-roll');const start=performance.now();
   const flicker=setInterval(()=>{face.textContent=String(1+Math.floor(Math.random()*r.sides));if(performance.now()-start>=720){clearInterval(flicker);face.textContent=r.result;die.classList.remove('rolling');caption.textContent='Rolled '+r.result;report();sound('dice-land')}},75)
  }else{report();sound('dice-land')};
  setTimeout(()=>{card.classList.add('dice-out');setTimeout(()=>card.remove(),220)},3900)
 });
 update();
}
