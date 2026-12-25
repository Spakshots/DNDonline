// DM-only location shortcuts. Selecting a map location opens existing editors;
// this menu never performs a teleport, queues an encounter or writes a change.
// A queued encounter may receive teleported adventurers at its exact rally
// site, but nobody may be moved to a different site or during active combat.
export function teleportBlockReason(state,id){
 const e=state?.encounter;
 if(state?.round||e?.phase==='active')return 'Finish combat before teleporting.';
 if(e?.phase!=='joining')return '';
 const key=e.queued?.rally?.key;
 if(!key)return 'Finish the encounter queue before teleporting.';
 const customRevision=state.environmentEditor?.revision;
 const dest=String(id||'');
 if(key.startsWith('custom:')){
  if(customRevision&&dest.startsWith('custom:')){const relative=dest.slice(7),prefix='custom:'+customRevision+':'+relative; if(key===prefix||key===prefix+':')return ''}
 }else if(key===dest)return '';
 return 'During this queue, teleport only to the encounter rally location.';
}
export function atlasActionItems(location,{canQueue=false,canEnvironment=false,canTownPlan=false,canObjective=false,teleportReason=''}={}){
 return [
  {id:'encounter',label:'Queue encounter',detail:canQueue?'Open encounter setup at this location.':'Unavailable during an encounter or at this location.',enabled:canQueue},
  {id:'teleport',label:'Teleport party',detail:teleportReason||'Choose the party and review before teleporting.',enabled:!teleportReason},
  ...(canObjective?[{id:'objective',label:'Create objective here',detail:'Prepare a private visit objective for review and assignment.',enabled:true}]:[]),
  ...(canEnvironment?[{id:'environment',label:'Weather & lighting',detail:'Open the local environment settings.',enabled:true}]:[]),
  ...(!location.id.startsWith('custom:')?[{id:'rename',label:'Rename location',detail:'Open the name editor.',enabled:true}]:[]),
  ...(canTownPlan?[{id:'town-plan',label:'View town plan',detail:'Preview the town layout without travelling.',enabled:true}]:[])
 ];
}
export function atlasMenuPosition(rect,viewport,x,y){
 const margin=8,w=Math.min(rect.width,Math.max(0,viewport.width-2*margin)),h=Math.min(rect.height,Math.max(0,viewport.height-2*margin));
 return {left:Math.max(margin,Math.min(x,viewport.width-w-margin)),top:Math.max(margin,Math.min(y,viewport.height-h-margin))};
}
export function bindAtlasContext(node,location,open){
 if(typeof open!=='function')return false;
 node.classList?.add('atlas-dm-target');node.setAttribute('aria-haspopup','menu');
 node.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();open(location,e,node)});
 node.addEventListener('keydown',e=>{
  if(e.key==='Enter'||e.key===' '||e.key==='ContextMenu'||e.key==='F10'&&e.shiftKey){e.preventDefault();e.stopImmediatePropagation();open(location,null,node)}
 });
 return true;
}
export function atlasActionsButton(location,open){
 const button=document.createElement('button');button.type='button';button.className='atlas-location-actions';button.textContent='Location actions';button.setAttribute('aria-haspopup','menu');button.setAttribute('aria-label','Location actions for '+location.label);
 button.onclick=e=>{e.stopPropagation?.();open(location,e,button)};return button;
}
export function setupAtlasContext({isDM,canQueue,canEnvironment,canTownPlan=()=>false,canObjective=()=>false,teleportReason=()=>'',perform}){
 const menu=document.createElement('aside');menu.id='atlas-dm-menu';menu.className='panel atlas-dm-context';menu.hidden=true;menu.setAttribute('role','menu');menu.setAttribute('aria-label','DM location actions');
 document.body.append(menu);let anchor=null,location=null,source=null;
 const close=(focus=false)=>{const focusTarget=anchor?.closest?.('.atlas-search-results[hidden]')?anchor.closest('.atlas-search')?.querySelector('input'):anchor;menu.hidden=true;if(focus&&focusTarget?.isConnected)focusTarget.focus({preventScroll:true});menu.replaceChildren();anchor=null;source=null;location=null};
 function open(next,event,trigger){
  if(!isDM()||!next?.id||!trigger?.isConnected)return false;
  close();anchor=trigger;location=next;source=trigger.closest('#exploration-panel,#custom-atlas-panel');if(!source||source.hidden){close();return false}
  const title=document.createElement('strong');title.className='atlas-dm-context-title';title.textContent=next.label;menu.append(title);
  for(const action of atlasActionItems(next,{canQueue:canQueue(next.id),canEnvironment:canEnvironment(next.id),canTownPlan:canTownPlan(next.id),canObjective:canObjective(next.id),teleportReason:teleportReason(next.id)})){
   const b=document.createElement('button');b.type='button';b.setAttribute('role','menuitem');b.disabled=!action.enabled;b.title=action.detail;b.textContent=action.label;
   b.onclick=()=>{if(!b.disabled&&isDM()&&location===next){close();perform(action.id,next)}};menu.append(b);
  }
  menu.style.left='8px';menu.style.top='8px';menu.hidden=false;
  const pos=trigger.getBoundingClientRect(),pointer=event&&(event.type==='contextmenu'||event.type==='click'&&event.detail>0),x=pointer?event.clientX:pos.left,y=pointer?event.clientY:pos.bottom+5;
  const {left,top}=atlasMenuPosition(menu.getBoundingClientRect(),{width:window.innerWidth,height:window.innerHeight},x,y);
  menu.style.left=left+'px';menu.style.top=top+'px';
  menu.querySelector('button:not(:disabled)')?.focus({preventScroll:true});return true
 }
 document.addEventListener('pointerdown',event=>{if(!menu.hidden&&!menu.contains(event.target))close()},true);
 document.addEventListener('keydown',event=>{
  if(menu.hidden)return;
  if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();close(true);return}
  if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
   event.preventDefault();event.stopImmediatePropagation();const buttons=[...menu.querySelectorAll('button:not(:disabled)')],index=buttons.indexOf(document.activeElement);
   if(buttons.length)buttons[event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowDown'?1:buttons.length-1)+buttons.length)%buttons.length].focus({preventScroll:true});
  }
 },true);
 const observer=new MutationObserver(()=>{if(!menu.hidden&&(!isDM()||!anchor?.isConnected||source?.hidden))close()});
 for(const id of ['exploration-panel','custom-atlas-panel']){const panel=document.getElementById(id);if(panel)observer.observe(panel,{attributes:true,attributeFilter:['hidden'],childList:true,subtree:true})}
 window.addEventListener('resize',()=>close());
 return {open,close,isOpen:()=>!menu.hidden};
}
