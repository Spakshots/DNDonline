// A DM player preview is a modal layer, not a second interactive board.
// Preserve any pre-existing hidden/inert state and restore it exactly.
export function createPreviewIsolation(elements=[]){
 const targets=elements.filter(Boolean);let previous=null;
 return {
  activate(){
   if(previous)return;
   previous=targets.map(el=>({el,inert:el.inert,hidden:el.getAttribute('aria-hidden')}));
   for(const {el} of previous){el.inert=true;el.setAttribute('aria-hidden','true')}
  },
  restore(){
   if(!previous)return;
   for(const {el,inert,hidden} of previous){
    el.inert=inert;
    if(hidden===null)el.removeAttribute('aria-hidden');else el.setAttribute('aria-hidden',hidden);
   }
   previous=null;
  }
 };
}
