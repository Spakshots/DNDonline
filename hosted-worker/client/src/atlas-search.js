// Search the exact audience-visible atlas entries. The index is rebuilt from
// the supplied discovery set, never from unseen places or hidden DM notes.
import {bindAtlasContext} from './atlas-context.js';
const normalize=s=>String(s||'').normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function searchAtlasPlaces(entries,query,label,limit=7){
 const q=normalize(query);if(!q)return [];
 const tokens=q.split(' '),rank=s=>{
  const n=normalize(s);if(!n)return Infinity;if(n===q)return 0;if(n.startsWith(q))return 1;
  if(n.split(' ').some(t=>t.startsWith(q)))return 2;if(n.includes(q))return 3;
  if(tokens.every(t=>n.includes(t)))return 4;return Infinity
 };
 return entries.map(e=>{
  const name=label(e.id)||e.name,score=Math.min(rank(name),rank(e.name)+.25,rank(name+' '+e.kind)+2);
  return {...e,label:name,score}
 }).filter(e=>Number.isFinite(e.score)).sort((a,b)=>a.score-b.score||a.label.localeCompare(b.label)||a.id.localeCompare(b.id)).slice(0,limit);
}
export function bindAtlasSearch(root,entries,label,choose,dmContext=null){
 if(!root)return;
 const input=root.querySelector('input'),results=root.querySelector('.atlas-search-results'),status=root.querySelector('.atlas-search-status');
 if(!input||!results||!status)return;
 let matches=[];
 function paint(){
  matches=searchAtlasPlaces(entries,input.value,label);results.replaceChildren();
  const hasQuery=!!input.value.trim();results.hidden=!hasQuery;status.hidden=!hasQuery;
  if(!hasQuery)return;
  status.textContent=matches.length?matches.length+' matching place'+(matches.length===1?'':'s')+(matches.length===7?' · refine your search':''):'No matching known places.';
  for(const [index,e] of matches.entries()){
   const b=document.createElement('button');b.type='button';b.className='atlas-search-result';
   const name=document.createElement('strong'),kind=document.createElement('small');name.textContent=e.label;kind.textContent=e.kind;b.append(name,kind);
   const openDM=typeof dmContext==='function'?(location,event,trigger)=>{
    // Keep the selected button attached while the DM context is open. The
    // menu uses it as its anchor, but the query itself is cleared immediately.
    if(dmContext(location,event,trigger)!==false){input.value='';matches=[];results.hidden=true;status.hidden=true;}
   }:null;
   if(!bindAtlasContext(b,{id:e.id,label:e.label},openDM))b.onclick=()=>{choose(e);input.value='';paint()};
   b.addEventListener('keydown',event=>{
    if(!['ArrowDown','ArrowUp','Home','End','Escape'].includes(event.key))return;
    event.preventDefault();event.stopPropagation();
    if(event.key==='Escape'){input.focus?.({preventScroll:true});input.value='';paint();return}
    if(event.key==='ArrowUp'&&index===0){input.focus?.({preventScroll:true});return}
    const next=event.key==='Home'?0:event.key==='End'?matches.length-1:event.key==='ArrowDown'?Math.min(index+1,matches.length-1):index-1;
    results.children[next]?.focus?.({preventScroll:true})
   });
   results.append(b);
  }
 }
 input.oninput=paint;
 input.onkeydown=e=>{
  if(e.key==='Enter'&&matches.length){e.preventDefault();results.querySelector('button')?.click()}
  else if(e.key==='Escape'&&input.value){e.preventDefault();e.stopPropagation();input.value='';paint()}
  else if(e.key==='ArrowDown'&&matches.length){e.preventDefault();results.querySelector('button')?.focus()}
 };
 input.placeholder=dmContext?'Search all locations…':'Search discovered places…';
 paint();
}

// A fresh keyboard-driven map starts with an empty focused search; no
// software keyboard is opened when users simply click the map on a phone.
export function resetAtlasSearch(input,{focus=false}={}){
 if(!input)return;input.value='';input.oninput?.();if(focus)input.focus?.({preventScroll:true});
}
export function atlasTypingTarget(target){return !!target?.matches?.('input,select,textarea,[contenteditable=true]')}
