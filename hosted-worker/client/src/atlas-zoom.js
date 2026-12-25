// Zoom is confined to the map viewport, never the enclosing modal. Native
// touch scrolling and keyboard scrolling are retained; mouse can drag empty
// terrain without intercepting towns, trails or DM context actions.
export function atlasZoomCenter(view,content,target=null){
 const w=view.width,h=view.height;
 return {left:Math.max(0,Math.min(content.width-w,(target?.x??content.width/2)-w/2)),top:Math.max(0,Math.min(content.height-h,(target?.y??content.height/2)-h/2))};
}
export function setupAtlasZoom({viewport,button,hint,raf=requestAnimationFrame}){
 let zoomed=false,drag=null;
 function update(){
  viewport.dataset.zoomed=String(zoomed);button.setAttribute('aria-pressed',String(zoomed));button.textContent=zoomed?'Fit map':'Zoom map';hint.hidden=!zoomed;
  if(zoomed){viewport.setAttribute('tabindex','0');viewport.setAttribute('aria-label','Zoomed world map, scroll or drag to pan')}
  else{viewport.removeAttribute('tabindex');viewport.removeAttribute('aria-label');viewport.scrollLeft=0;viewport.scrollTop=0}
 }
 function center(){
  if(!zoomed)return;const map=viewport.querySelector('svg'),here=map?.querySelector('.atlas-current');if(!map)return;
  const v=viewport.getBoundingClientRect(),m=map.getBoundingClientRect(),r=here?.getBoundingClientRect();
  const target=r?{x:r.left-m.left+r.width/2,y:r.top-m.top+r.height/2}:null;
  const p=atlasZoomCenter(v,m,target);viewport.scrollLeft=p.left;viewport.scrollTop=p.top;
 }
 function toggle(){zoomed=!zoomed;drag=null;update();if(zoomed)raf(center)}
 button.onclick=toggle;
 viewport.addEventListener('pointerdown',e=>{
  if(!zoomed||e.pointerType==='touch'||e.button!==0||e.target.closest?.('[role="button"]'))return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:viewport.scrollLeft,top:viewport.scrollTop,started:false};
 });
 viewport.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.started){if(Math.hypot(dx,dy)<5)return;drag.started=true;try{viewport.setPointerCapture(e.pointerId)}catch{}}
  e.preventDefault();viewport.scrollLeft=drag.left-dx;viewport.scrollTop=drag.top-dy;viewport.classList.add('atlas-panning');
 });
 const stop=()=>{drag=null;viewport.classList.remove('atlas-panning')};
 viewport.addEventListener('pointerup',stop);viewport.addEventListener('pointercancel',stop);viewport.addEventListener('lostpointercapture',stop);
 viewport.addEventListener('pointerleave',()=>{if(drag&&!drag.started)stop()});
 update();
 return {isZoomed:()=>zoomed,center,fit:()=>{if(zoomed)toggle()}};
}
