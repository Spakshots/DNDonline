import {creatureJournalView} from '../../shared/creature-journal.js';
import {paintEnemy} from './enemy-art.js';
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
export function setupCreatureJournal(box,p,{showLocation}={}){
 const panel=make('details',undefined,'sheet-creature-journal'),summary=make('summary'),body=make('div',undefined,'creature-journal-list');panel.append(summary,body);
 panel.open=box.dataset.creatureLogFor===p.id&&box.dataset.creatureLogOpen==='true';box.dataset.creatureLogFor=p.id;
 panel.ontoggle=()=>{if(box.contains(panel))box.dataset.creatureLogOpen=String(panel.open)};
 let key='';
 function update(profile){
  const journal=creatureJournalView(profile),next=JSON.stringify(journal);if(next===key)return;key=next;summary.textContent='Creature journal · '+journal.discovered+'/'+journal.total;
  const header=make('small',journal.observed+' observed · '+journal.faced+' faced · '+journal.defeated+' party defeats','sheet-muted');body.replaceChildren(header);
  if(!journal.entries.length){body.append(make('p','No creatures recorded yet. Observe wildlife on the trail or join an encounter to begin your field journal.','sheet-muted'));return}
  for(const entry of journal.entries){
   const article=make('article',undefined,'creature-journal-row'),canvas=make('canvas');canvas.width=32;canvas.height=36;canvas.setAttribute('aria-hidden','true');const c=canvas.getContext('2d');if(c)paintEnemy(c,entry.preset,0);
   const text=make('div');text.append(make('strong',entry.name),make('small',entry.observed+' observed · '+entry.faced+' faced · '+entry.defeated+' party defeats'),make('small','Last seen: '+entry.terrain,'sheet-muted'));
   if(entry.lastSightingZone){const name=window.realmLocations?.[entry.lastSightingZone]||entry.lastSightingName;text.append(make('small','Last trail sighting: '+name,'sheet-muted'));if(showLocation){const button=make('button','Show sighting on map','quest-map-button');button.type='button';button.onclick=()=>showLocation(entry.lastSightingZone,entry.name+' · '+name,'Wildlife sighting');text.append(button)}}
   article.append(canvas,text);body.append(article)
  }
 }
 update(p);return {panel,update}
}
