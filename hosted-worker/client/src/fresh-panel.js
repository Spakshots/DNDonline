// Opening a panel is a new viewing session; live refreshes must not steal
// focus or scroll while a player is reading.
export function resetPanelScroll(...elements){
 for(const el of elements){if(!el)continue;el.scrollTop=0;el.scrollLeft=0}
}
export function clearSecondarySearches(panel,primary){
 for(const field of panel?.querySelectorAll?.('input[type="search"]')||[]){
  if(field===primary||!field.value)continue;
  field.value='';field.dispatchEvent(new Event('input',{bubbles:true}));
 }
}
export function freshAtlasView({panel,viewport,zoom,input,resetSearch,render,focus=false}){
 zoom?.fit?.();resetPanelScroll(panel,viewport);resetSearch(input);clearSecondarySearches(panel,input);render?.();
 clearSecondarySearches(panel,input);resetSearch(input,{focus});resetPanelScroll(panel,viewport,...(panel?.querySelectorAll?.('.atlas-service-list')||[]),...(panel?.querySelectorAll?.('.atlas-experience-list')||[]));
}
