// Preserve a live, discoverable list independently of the map's SVG and ledger.
// Search is confined to already visible entries; no undiscovered activity leaks.
export function filterExperiences(entries,query=''){
 const terms=String(query).toLowerCase().trim().split(/\s+/).filter(Boolean);
 return entries.filter(a=>terms.every(t=>[a.name,a.location,a.description,a.status,a.here?'here nearby at this location':''].join(' ').toLowerCase().includes(t)));
}
const views=new WeakMap(),make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
export function renderExperienceDirectory(container,entries,onSelect){
 container.hidden=!entries.length;let view=views.get(container);
 if(!view){const summary=make('summary'),input=make('input','atlas-service-search'),count=make('small','atlas-service-instructions'),list=make('div','atlas-experience-list');
  input.type='search';input.placeholder='Find fishing, healing, crafts…';input.setAttribute('aria-label','Search local experiences');input.autocomplete='off';count.setAttribute('role','status');
  container.replaceChildren(summary,input,count,list);container.open=entries.some(a=>a.here);
  view={summary,input,count,list,entries:[],key:null,select:null};views.set(container,view);input.addEventListener('input',()=>draw(view,false));
 }
 view.select=onSelect;const key=JSON.stringify(entries);if(view.key===key)return;
 if(!view.entries.length&&entries.some(a=>a.here))container.open=true;
 view.key=key;view.entries=entries;view.summary.textContent='Local experiences · '+entries.length;draw(view,true);
}
function draw(view,preserve){
 const {input,list,count,entries}=view,scroll=preserve?list.scrollTop||0:0;
 const focused=preserve&&list.contains?.(document.activeElement)?document.activeElement?.dataset?.experienceId:null;
 const filtered=filterExperiences(entries,input.value||'');count.textContent=filtered.length+' of '+entries.length+' known experiences';list.replaceChildren();let next=null;
 for(const a of filtered){const row=make('button','atlas-activity-row'),title=make('strong',null,a.name+' · '+a.location),status=make('small',null,(a.here?'Here · ':'')+a.status);row.type='button';row.dataset??={};row.dataset.experienceId=a.id+'|'+a.name;row.append(title,status);row.onclick=()=>view.select?.(a);list.append(row);if(row.dataset.experienceId===focused)next=row}
 if(!filtered.length)list.append(make('p','atlas-service-empty','No matching experiences. Try a different activity or place.'));
 if(focused)(next||input).focus?.({preventScroll:true});list.scrollTop=scroll;
}
