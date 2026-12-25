export function createSheetNavigation(entries){
 const nav=document.createElement('nav');nav.className='sheet-section-nav';nav.setAttribute('aria-label','Jump to character sheet section');
 for(const [label,section,controls] of entries){
  if(!section)continue;
  const button=document.createElement('button');button.type='button';button.textContent=label;button.setAttribute('aria-controls',typeof section==='function'?controls:section.id);
  if(typeof section==='function'){button.onclick=section;nav.append(button);continue;}
  const heading=section.querySelector('h3')||section;heading.tabIndex=-1;
  button.onclick=()=>{section.scrollIntoView({block:'start',behavior:'instant'});heading.focus({preventScroll:true})};
  nav.append(button);
 }
 return nav;
}
