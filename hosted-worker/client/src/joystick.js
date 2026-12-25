// Shared touch thumbstick. The same captured pointer owns a drag until
// release/cancellation. An 8-way world stick uses the existing normalized
// movement path; a tabletop stick snaps to a cardinal grid step.
export function stickVector(dx,dy,radius,{cardinal=false,deadZone=.20}={}){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||!(radius>0))return {x:0,y:0,dirs:[]};
 const length=Math.hypot(dx,dy),scale=length>radius?radius/length:1;
 if(length<=radius*deadZone)return {x:dx,y:dy,dirs:[]};
 const sector=Math.round(Math.atan2(dy,dx)/(cardinal?Math.PI/2:Math.PI/4));
 const angle=sector*(cardinal?Math.PI/2:Math.PI/4);
 const h=Math.round(Math.cos(angle)),v=Math.round(Math.sin(angle));
 return {x:dx*scale,y:dy*scale,dirs:[...(h?[h>0?'right':'left']:[]),...(v?[v>0?'down':'up']:[])]};
}
export function bindJoystick(root,{onChange,onRepeat,cardinal=false,enabled=()=>true,interval=260,win=window,doc=document}){
 let pointer=null,dirs=[],timer=null,fallbackCapture=false;
 const knob=root.querySelector('.joystick-knob');
 const draw=(x,y)=>{knob.style.setProperty('--stick-x',x+'px');knob.style.setProperty('--stick-y',y+'px')};
 function clearTimer(){if(timer!==null)win.clearInterval(timer);timer=null}
 function stop(){
  clearTimer();const previous=pointer;pointer=null;fallbackCapture=false;dirs=[];draw(0,0);root.classList.remove('held');onChange([]);
  // Some touch browsers cancel capture while a panel is collapsing. Reset
  // first so a release exception/lost-capture event cannot leave a direction stuck.
  if(previous!==null)try{if(root.hasPointerCapture?.(previous))root.releasePointerCapture?.(previous)}catch{}
 }
 function update(event){
  if(!enabled()){stop();return}
  const rect=root.getBoundingClientRect();
  if(rect.width<=0||rect.height<=0){stop();return}
  const radius=Math.min(rect.width,rect.height)*.29;
  const v=stickVector(event.clientX-rect.left-rect.width/2,event.clientY-rect.top-rect.height/2,radius,{cardinal});
  draw(v.x,v.y);if(v.dirs.join()===dirs.join())return;dirs=v.dirs;
  clearTimer();onChange(dirs);
  if(dirs.length&&onRepeat)timer=win.setInterval(()=>{if(!enabled())stop();else if(dirs.length)onRepeat(dirs)},interval);
 }
 root.addEventListener('pointerdown',event=>{
  if(event.button!==0||pointer!==null||!enabled())return;
  event.preventDefault();pointer=event.pointerId;fallbackCapture=false;
  try{if(typeof root.setPointerCapture!=='function')fallbackCapture=true;else{root.setPointerCapture(pointer);fallbackCapture=typeof root.hasPointerCapture==='function'&&!root.hasPointerCapture(pointer)}}catch{fallbackCapture=true}
  root.classList.add('held');update(event);
 });
 root.addEventListener('pointermove',event=>{if(event.pointerId===pointer){event.preventDefault();update(event)}});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(name,event=>{if(event.pointerId===pointer)stop()});
 // Older/interrupting touch environments may not capture the active pointer.
 // Follow only that pointer at window level, including release outside the stick.
 win.addEventListener('pointermove',event=>{if(fallbackCapture&&event.pointerId===pointer)update(event)});
 for(const name of ['pointerup','pointercancel'])win.addEventListener(name,event=>{if(fallbackCapture&&event.pointerId===pointer)stop()});
 win.addEventListener('blur',stop);doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stop()});
 return {stop};
}

// Merge map navigation inputs without double-counting matching directions.
// Releasing a pointer cannot erase a concurrently held keyboard direction.
export function mapMovement(keys,stick){
 const on=(letter,arrow,dir)=>Number(keys.has(letter)||keys.has(arrow)||stick.has(dir));
 return {dx:on('d','arrowright','right')-on('a','arrowleft','left'),dy:on('s','arrowdown','down')-on('w','arrowup','up')};
}
