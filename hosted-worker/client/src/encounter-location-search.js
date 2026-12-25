import {searchAtlasPlaces} from './atlas-search.js';
// The DM's authoritative rally sites are the only source. Typing does not
// alter a saved selection until a matching result is explicitly chosen.
export function searchEncounterSites(sites,query){
 return searchAtlasPlaces(sites.filter(s=>s.id&&s.name),query,id=>sites.find(s=>s.id===id)?.name,6);
}
export function bindEncounterLocationSearch(root,choose){
 const input=root.querySelector('input'),results=root.querySelector('.atlas-search-results'),status=root.querySelector('.atlas-search-status');
 let sites=[],matches=[];
 function render(){
  const active=!!input.value.trim();matches=active?searchEncounterSites(sites,input.value):[];
  status.hidden=results.hidden=!active;results.replaceChildren();
  if(!active){status.textContent='';return}
  status.textContent=matches.length?matches.length+' matching location'+(matches.length===1?'':'s')+(matches.length===6?' · refine as needed':''):'No matching encounter locations. Your current selection is unchanged.';
  for(const site of matches){
   const b=document.createElement('button');b.type='button';b.className='atlas-search-result';b.textContent=site.label;
   b.onclick=()=>{choose(site);reset()};results.append(b)
  }
 }
 function reset(){input.value='';render()}
 input.oninput=render;
 input.onkeydown=e=>{
  if(e.key==='Enter'&&matches.length){e.preventDefault();results.firstElementChild?.click()}
  else if(e.key==='ArrowDown'&&matches.length){e.preventDefault();results.firstElementChild?.focus()}
  else if(e.key==='Escape'&&input.value){e.preventDefault();e.stopPropagation();reset()}
 };
 return {setSites(next){sites=Array.isArray(next)?next:[];render()},reset}
}
