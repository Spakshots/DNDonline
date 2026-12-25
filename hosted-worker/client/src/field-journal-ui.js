import {paintVistaPostcard} from './outdoor-vista-art.js';
import {VISTAS,vistaEntries} from '../../shared/vista-journal.js';
import {MONUMENT_LORE,monumentEntries} from '../../shared/monument-lore.js';
import {TOWN_HERITAGE} from '../../shared/town-heritage.js';
import {NATURALIST_SPECIES,naturalistEntries} from '../../shared/wildlife.js';
import {zoneInfo} from '../../shared/map.js';

// Only personal, previously recorded discoveries are listed. Preserve the
// associated world location, including a DM-authored display name, without
// inferring or exposing a previously undiscovered landmark.
export function fieldJournalView(profile,renamed={}){
 const entry=(q,id,kind)=>({id,kind,name:q.name,note:q.note,location:renamed?.[id]||zoneInfo(id)?.name||id,...(kind==='Scenic view'?{postcardKind:q.kind}:{})});
 const groups=[
  {key:'vistas',label:'Scenic views',total:Object.keys(VISTAS).length,entries:vistaEntries(profile).map(q=>entry(q,q.id,'Scenic view')),empty:'Visit a marked scenic lookout to record your first view.'},
  {key:'monuments',label:'Historic landmarks',total:Object.keys(MONUMENT_LORE).length+Object.keys(TOWN_HERITAGE).length,entries:monumentEntries(profile).map(q=>entry(q,q.id,'Historic landmark')),empty:'Study a trail monument or town heritage marker.'},
  {key:'naturalist',label:'Naturalist sightings',total:Object.keys(NATURALIST_SPECIES).length,entries:naturalistEntries(profile).map(q=>entry(q,q.zone,'Naturalist sighting')),empty:'Observe small wildlife beside the trails.'}
 ];
 const recorded=groups.reduce((sum,g)=>sum+g.entries.length,0);return {recorded,groups};
}
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
export function setupFieldJournal(box,p,{showLocation}={}){
 const panel=make('details',undefined,'sheet-field-journal'),summary=make('summary'),body=make('div',undefined,'quest-journal-body');panel.append(summary,body);
 const same=box.dataset.fieldLogFor===p.id;panel.open=same&&box.dataset.fieldLogOpen==='true';if(!same){box.dataset.fieldLogOpen='false';box.dataset.fieldGroups=''}box.dataset.fieldLogFor=p.id;
 const opened=new Set(same?(box.dataset.fieldGroups||'').split(',').filter(Boolean):[]),postcards=new Set(same?(box.dataset.fieldPostcards||'').split(',').filter(Boolean):[]);if(!same)box.dataset.fieldPostcards='';
 panel.ontoggle=()=>{if(box.contains(panel))box.dataset.fieldLogOpen=String(panel.open)};
 let key='';
 function update(profile){
  const model=fieldJournalView(profile,window.realmLocations),next=JSON.stringify(model);if(next===key)return;key=next;
  summary.textContent='Field journal · '+model.recorded+' recorded';
  body.replaceChildren();
  for(const g of model.groups){
   const group=make('details',undefined,'field-journal-group');group.open=opened.has(g.key);group.append(make('summary',g.label+' · '+g.entries.length+'/'+g.total));
   group.ontoggle=()=>{if(!box.contains(group))return;if(group.open)opened.add(g.key);else opened.delete(g.key);box.dataset.fieldGroups=[...opened].join(',')};
   if(!g.entries.length)group.append(make('p',g.empty,'sheet-muted'));
   for(const q of g.entries){
    const card=make('article',undefined,'quest-card');card.append(make('strong',q.name),make('small',q.location),make('p',q.note));
    const actions=make('div',undefined,'field-journal-actions');
    if(q.postcardKind){
     // A saved vista can be viewed from anywhere. Illustrations are rendered
     // once on demand, without calling the observation/reward handler.
     const view=make('button','View postcard','quest-map-button'),canvas=make('canvas',undefined,'field-journal-postcard');view.type='button';canvas.width=240;canvas.height=96;canvas.hidden=true;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Illustrated postcard: '+q.name);
     let painted=false;const toggle=show=>{canvas.hidden=!show;view.textContent=show?'Hide postcard':'View postcard';view.setAttribute('aria-expanded',String(show));if(show&&!painted){const ctx=canvas.getContext('2d');if(ctx){paintVistaPostcard(ctx,q.postcardKind,'day');painted=true}}if(show)postcards.add(q.id);else postcards.delete(q.id);box.dataset.fieldPostcards=[...postcards].join(',')};
     view.onclick=()=>toggle(canvas.hidden);toggle(postcards.has(q.id));actions.append(view);card.append(canvas);
    }
    if(showLocation){const button=make('button','Show on map','quest-map-button');button.type='button';button.setAttribute('aria-label','Show '+q.name+' on map');button.onclick=()=>showLocation(q.id,q.name+' · '+q.location,q.kind);actions.append(button)}
    if(actions.children.length)card.append(actions);group.append(card);
   }
   body.append(group);
  }
 }
 update(p);return {panel,update};
}
