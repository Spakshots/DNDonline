import {RACES} from '/shared/races.js';
import {drawCharacter} from './art.js';
import {gearInfo} from '/shared/equipment.js';
import {itemLabel} from './item-icons.js';
import {victoryMvp,victoryCardStats} from './victory-summary.js';
import {victoryTheme} from './victory-theme.js';
import {createVictoryAwardState} from './victory-award-state.js';
const $=id=>document.getElementById(id);
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
export function setupVictoryReport({award,onDismiss=()=>{}}){
 const panel=$('board-victory-report'),button=$('board-victory-open'),close=$('victory-report-close'),content=$('victory-report-content'),awardButton=$('victory-report-award');
 let report=null,host=false,final=false,timer=null,key='',seen=new Set();
 const awardState=createVictoryAwardState(),notice=el('small');notice.id='victory-award-status';notice.setAttribute('role','status');notice.hidden=true;awardButton.parentElement.append(notice);
 const returnButton=el('button','Return to realm');returnButton.type='button';returnButton.className='primary victory-return';returnButton.hidden=true;awardButton.parentElement.append(returnButton);
 const mvpRule=el('p');mvpRule.className='victory-mvp-rule';content.before(mvpRule);
 const receipts=el('details');receipts.className='victory-receipts';receipts.hidden=true;
 const receiptHeading=el('summary','Reward receipts'),receiptRows=el('div');receiptRows.className='victory-receipt-list';receipts.append(receiptHeading,receiptRows);content.after(receipts);
 function show(){if(!report||$('board-shell').hidden)return;clearTimeout(timer);seen.add(report.id);panel.hidden=false;render();close.focus({preventScroll:true})}
 function hide(){clearTimeout(timer);panel.hidden=true}
 button.onclick=show;function dismiss(){const id=report?.id;hide();onDismiss(id)}close.onclick=returnButton.onclick=dismiss;
 function syncAward(){
  const v=awardState.view();awardButton.hidden=final||!host||!report||report.claimed;returnButton.hidden=!final;awardButton.disabled=v.busy;
  awardButton.textContent=v.busy?'Distributing…':'Distribute rewards';
  notice.hidden=!host||(!v.error&&!v.status);notice.textContent=host?(v.error||v.status):'';notice.classList.toggle('error',!!v.error);
 }
 awardButton.onclick=()=>{
  if(!host)return;const ticket=awardState.begin();if(!ticket)return;
  syncAward();award(message=>{awardState.complete(ticket,message);syncAward()});
 };
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();dismiss()}});
 function render(){
  if(!report)return;
  const next=JSON.stringify([report,host]);if(next===key)return;key=next;
  const theme=victoryTheme(report.terrain);for(const [key,value] of Object.entries(theme))panel.style.setProperty('--victory-'+key,value);panel.dataset.terrain=report.terrain||'map';
  $('victory-report-title').textContent=report.name;
  $('victory-report-meta').textContent='Difficulty '+report.rating+'/10 · '+report.rounds+' '+(report.rounds===1?'round':'rounds')+' · '+report.party.length+' adventurers';
  $('victory-report-partial').hidden=!report.partial;content.replaceChildren();
  const mvp=victoryMvp(report.party),winners=new Set(mvp.ids);
  mvpRule.textContent=mvp.ids.length?(report.partial?'MVP · Highest recorded damage done':'MVP · Most damage done')+(mvp.tied?' · Tie':''):'MVP · No damage recorded';
  receiptRows.replaceChildren();receipts.hidden=!report.claimed;
  receiptHeading.textContent='Reward receipts · '+report.party.length+' '+(report.party.length===1?'adventurer':'adventurers');
  for(const p of report.party){
   const card=el('article');card.className='victory-member';const winner=winners.has(p.id);if(winner)card.classList.add('victory-mvp');
   const head=el('header'),portrait=el('canvas');portrait.width=32;portrait.height=36;portrait.setAttribute('aria-hidden','true');const ctx=portrait.getContext('2d');if(ctx)drawCharacter(ctx,RACES[p.race]||RACES[0],'down',0,0,true);
   const identity=el('div');identity.className='victory-identity';identity.append(el('strong',p.name));head.append(portrait,identity);
   if(winner){const badge=el('span',mvp.tied?'Co-MVP':'MVP');badge.className='victory-mvp-badge';badge.title='Most damage done'+(report.partial?' (recorded)':'');head.append(badge)}
   const stats=el('div');stats.className='victory-stats';
   for(const {label,value,title} of victoryCardStats(p)){const metric=el('div');if(title)metric.title=title;metric.append(el('strong',value),el('small',label));stats.append(metric)}
   card.append(head,stats);content.append(card);
   if(report.claimed){const row=el('div');row.className='victory-receipt-row';const reward=el('div');reward.className='victory-member-reward';reward.append(itemLabel('xp','+'+(p.xp??0)+' XP'),itemLabel('gold','+'+(p.gold??0)+' GP'));for(const key of p.gear||[]){const info=gearInfo(key),item=itemLabel(key,info?.name||key);item.dataset.rarity=info?.rarity||'common';reward.append(item)}row.append(el('strong',p.name),reward);receiptRows.append(row)}
  }
  $('victory-report-rewards').textContent=report.claimed?'Rewards distributed':report.rewardPreview.xp+' XP · '+report.rewardPreview.gold+' GP per adventurer'+(report.rewardPreview.dropChance?' · 50% item chance per enemy each'+(report.rewardPreview.legendaryChance?' · '+report.rewardPreview.legendaryChance+'% Legendary boss chance':''):report.rewardPreview.legendaryChance?' · '+report.rewardPreview.legendaryChance+'% Legendary chance each':'');
  syncAward();
 }
 function receive(next,isHost){
  host=isHost;awardState.receive(next);if(!next){if(report&&!report.claimed)seen.delete(report.id);report=null;key='';hide();button.hidden=true;return}
  const changed=report?.id!==next.id;if(changed)receipts.open=false;report=next;button.hidden=false;render();syncAward();
  if(changed&&!seen.has(next.id)){clearTimeout(timer);timer=setTimeout(show,14000)}
 }
 function reveal(delay=5500){if(report&&!seen.has(report.id)){clearTimeout(timer);timer=setTimeout(show,Math.max(100,Math.min(15000,Number(delay)||5500)))}}
 return {receive,reveal,hide,show,setFinal(value){final=!!value;syncAward()}}
}
