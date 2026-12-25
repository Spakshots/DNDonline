import {CHRONICLE_LIMIT} from '../../shared/battle-chronicle.js';
import {gearInfo} from '/shared/equipment.js';
import {itemLabel} from './item-icons.js';
import {hitRate} from './victory-summary.js';
const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node};
export function setupBattleChronicle(box,p){
 const panel=el('details',undefined,'sheet-creature-journal sheet-battle-chronicle'),summary=el('summary'),body=el('div',undefined,'battle-chronicle-list');
 panel.open=box.dataset.battleLogFor===p.id&&box.dataset.battleLogOpen==='true';box.dataset.battleLogFor=p.id;
 panel.ontoggle=()=>{if(box.contains(panel))box.dataset.battleLogOpen=String(panel.open)};panel.append(summary,body);
 let key='';
 function update(profile){
  const records=Array.isArray(profile.battleChronicle)?profile.battleChronicle.slice(0,CHRONICLE_LIMIT):[],next=JSON.stringify(records);if(next===key)return;key=next;
  summary.textContent='Battle chronicle · '+records.length;
  const open=new Set([...body.querySelectorAll('details[open]')].map(n=>n.dataset.encounterId));
  body.replaceChildren(el('small','Your last '+CHRONICLE_LIMIT+' completed victories, including your own contributions.','sheet-muted'));
  if(!records.length){body.append(el('p','Complete an encounter to begin your chronicle.','sheet-muted'));return}
  for(const v of records){
   const card=el('details',undefined,'battle-chronicle-card');card.dataset.encounterId=v.id;card.open=open.has(v.id);
   const heading=el('summary');heading.append(el('strong',v.name),el('small','Difficulty '+v.rating+'/10 · '+v.rounds+' '+(v.rounds===1?'round':'rounds')));
   const stats=el('div',undefined,'battle-chronicle-stats');
   for(const [label,value] of [['Damage',v.damage],['Taken',v.taken],['Healing',v.healing],['Support',v.support],['Defeats',v.defeats],['Accuracy',hitRate(v.hits,v.misses)]]){const cell=el('div');cell.append(el('strong',String(value??0)),el('small',label));stats.append(cell)}
   const meta=el('small',(Number.isFinite(v.at)?new Date(v.at).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})+' · ':'')+v.partySize+' '+(v.partySize===1?'adventurer':'adventurers')+(v.partial?' · partial stats':''),'sheet-muted');
   const rewards=el('div',undefined,'battle-chronicle-rewards');if(v.claimed){rewards.append(itemLabel('xp','+'+v.xp+' XP'),itemLabel('gold','+'+v.gold+' GP'));for(const k of v.gear||[]){const info=gearInfo(k);if(info){const item=itemLabel(k,info.name);item.dataset.rarity=info.rarity||'common';rewards.append(item)}}}else rewards.append(el('small','Victory closed without distributed rewards.','sheet-muted'));
   card.append(heading,meta,stats,rewards);body.append(card)
  }
 }
 update(p);return {panel,update}
}
