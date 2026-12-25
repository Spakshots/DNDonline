import {gearInfo,RARITIES} from '/shared/equipment.js';
import {itemIcon,itemDetails} from './item-icons.js';
import {victoryTheme} from './victory-theme.js';
// Uses the already existing rarity sounds. No new music/audio is synthesized.
export function setupEncounterLootReveal({sound,onAdvance}){
 const panel=document.createElement('section');panel.id='encounter-loot-reveal';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Encounter reward');
 const atmosphere=document.createElement('div');atmosphere.className='encounter-loot-atmosphere';atmosphere.setAttribute('aria-hidden','true');
 const aura=document.createElement('div');aura.className='encounter-loot-aura';aura.setAttribute('aria-hidden','true');
 const sparks=document.createElement('div');sparks.className='encounter-loot-sparks';sparks.setAttribute('aria-hidden','true');
 for(let i=0;i<24;i++){const spark=document.createElement('i'),angle=i*2.399963,spread=.8+(i%5)*.075;spark.style.setProperty('--sx',(50+Math.cos(angle)*44*spread)+'%');spark.style.setProperty('--sy',(50+Math.sin(angle)*41*spread)+'%');spark.style.setProperty('--delay',((i%7)*.07)+'s');spark.style.setProperty('--size',(i%5===0?9:i%3===0?6:3)+'px');sparks.append(spark)}
 const copy=document.createElement('div');copy.className='encounter-loot-copy';
 const heading=document.createElement('p');heading.className='encounter-loot-heading';heading.textContent='Item acquired!';
 const icon=document.createElement('div');icon.className='encounter-loot-icon';
 const rarity=document.createElement('p');rarity.className='encounter-loot-rarity';
 const name=document.createElement('h2'),stats=document.createElement('p');stats.className='encounter-loot-stats';
 const next=document.createElement('button');next.type='button';next.className='primary encounter-loot-next';
 const progress=document.createElement('small');progress.className='encounter-loot-progress';
 const review=document.createElement('button');review.type='button';review.className='encounter-loot-review';review.hidden=true;review.textContent='Review or recover first';
 copy.append(heading,icon,rarity,name,stats,progress,next,review);atmosphere.append(aura,sparks);panel.append(atmosphere,copy);document.body.append(panel);
 let key='',current=null,waitTimer=null;
 function enable(v){next.disabled=true;waitTimer=setTimeout(()=>{if(current===v){next.disabled=false;next.focus({preventScroll:true})}},matchMedia('(prefers-reduced-motion: reduce)').matches?0:650)}
 function hide(){clearTimeout(waitTimer);waitTimer=null;panel.hidden=true;panel.classList.remove('reveal');current=null;key=''}
 function display(v){
  const k=v.id+':'+v.kind+':'+v.index;if(key===k)return;clearTimeout(waitTimer);current=v;key=k;review.hidden=true;panel.scrollTop=0;panel.scrollLeft=0;
  if(v.kind==='waiting'){panel.dataset.stage='waiting';panel.dataset.rarity='';panel.style.setProperty('--loot-accent',victoryTheme(v.terrain).accent);heading.textContent='Victory!';icon.replaceChildren();icon.hidden=true;rarity.textContent=v.distributing?'Distributing rewards':'Awaiting the Dungeon Master';name.textContent=v.name||'The party prevailed';stats.textContent=v.distributing?'Your rewards and final statistics are being prepared.':'Your personal loot and final stats will appear as soon as the DM finishes victory.';progress.textContent='';next.textContent='Return to battle';panel.hidden=false;panel.classList.remove('reveal');next.disabled=false;next.focus({preventScroll:true});return}
  if(v.kind==='announce'){
   panel.dataset.stage='announce';panel.dataset.rarity='';panel.style.setProperty('--loot-accent',victoryTheme(v.terrain).accent);
   heading.textContent='Victory!';icon.replaceChildren();icon.hidden=true;rarity.textContent='Encounter defeated';name.textContent=v.name||'The party prevailed';stats.textContent=v.canFinish?'Award the configured rewards and finish, or review the battle first.':'The battle is won.';progress.textContent='';next.textContent=v.canFinish?'Award rewards & continue':'Continue';review.hidden=!v.canFinish;panel.hidden=false;panel.classList.remove('reveal');void panel.offsetWidth;panel.classList.add('reveal');enable(v);return;
  }
  panel.dataset.stage='loot';heading.textContent='Item acquired!';icon.hidden=false;
  const info=gearInfo(v.item);if(!info){onAdvance(v.id,v.index,v.kind);return}
  const type=RARITIES[info.rarity]||RARITIES.common;panel.dataset.rarity=info.rarity||'common';panel.style.setProperty('--loot-accent',type.color);
  icon.replaceChildren(itemIcon(v.item));rarity.textContent=type.label;name.textContent=info.name;stats.textContent=info.slot==='weapon'?'1d'+info.die+' damage die · +'+info.bonus+' rarity bonus'+(info.range>5?' · '+info.range+' ft range':''):info.slot==='shield'?'+'+(info.ac+info.bonus)+' Armor Class with shield training':info.slot==='armor'?'Base Armor Class '+(info.ac+info.bonus)+(info.category==='light'?' + Dexterity modifier':info.category==='medium'?' + Dexterity (max +2)':''):itemDetails(v.item)[0];if(info.description)stats.textContent+=' · '+info.description;progress.textContent=v.count>1?'Item '+(v.index+1)+' of '+v.count:'Added to your inventory';
  next.textContent=v.index+1<v.count?'Reveal next item':'View victory stats';panel.hidden=false;panel.classList.remove('reveal');
  // A level-up from the same XP award may still be showing. Let that existing
  // celebration finish before starting the item animation and sound.
  next.disabled=true;
  function begin(){if(current!==v)return;const level=document.getElementById('level-celebration');if(level&&!level.hidden){waitTimer=setTimeout(begin,100);return}void panel.offsetWidth;panel.classList.add('reveal');sound(info.rarity==='common'?'join':'loot-'+info.rarity);enable(v)}
  begin();
 }
 next.onclick=()=>{if(current&&!next.disabled){const v=current;next.disabled=true;onAdvance(v.id,v.index,v.kind,v.canFinish?'award':'continue')}};
 review.onclick=()=>{if(current?.kind==='announce'&&current.canFinish){const v=current;onAdvance(v.id,v.index,v.kind,'review')}};
 panel.addEventListener('keydown',e=>{if(e.key==='Tab'){e.preventDefault();if(!review.hidden&&document.activeElement===next)review.focus();else next.focus()}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(!review.hidden)review.click();else if(!next.disabled)next.click()}});
 return {display,hide,isOpen:()=>!panel.hidden};
}
