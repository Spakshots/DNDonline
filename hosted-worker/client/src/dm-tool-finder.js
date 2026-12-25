const terms=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().match(/[a-z0-9]+/g)||[];
export function matchesTool(query,name,keywords=''){
 const words=terms(name+' '+keywords);
 return terms(query).every(needle=>words.some(word=>word.startsWith(needle)));
}

export function setupDMToolFinder(panel){
 const input=panel.querySelector('#dm-tool-search'),status=panel.querySelector('#dm-tool-search-status'),clear=panel.querySelector('#dm-tool-clear');
 const groups=Array.from(panel.querySelectorAll('[data-tool-group]'));
 function render(){
  const query=input.value.trim();let count=0;
  for(const group of groups){
   let groupCount=0;
   for(const item of group.querySelectorAll('[data-tool-finder]')){
    const matched=matchesTool(query,item.dataset.toolTitle||item.textContent,item.dataset.toolFinder);
    item.classList.toggle('tool-not-matched',!matched);
    if(matched)groupCount++;
   }
   group.hidden=groupCount===0;count+=groupCount;
  }
  const message=query?(count===0?'No matching tools.':count===1?'1 matching tool.':count+' matching tools.'):'';
  if(status.textContent!==message)status.textContent=message;
  clear.hidden=query.length===0;
 }
 input.addEventListener('input',render);
 clear.addEventListener('click',()=>{input.value='';render();input.focus({preventScroll:true})});
 render();
 return {reset(){input.value='';render();panel.scrollTop=0}};
}
