// Visual only. The grid anchor, hit testing and authoritative movement never
// shift when a token falls, crawls, or gets back up.
const clamp=n=>Math.max(0,Math.min(1,n));
const easing=t=>{const x=clamp(t);return x*x*(3-2*x)};
const sample=(p,t)=>p.from+(p.to-p.from)*easing((t-p.at)/p.duration);
export function createBattlePostureTracker(){
 const poses=new Map();
 return {sample(id,down,now,reduced=false){
  const target=down?1:0;if(!id)return {progress:target,changed:false};
  let p=poses.get(id),changed=false;
  if(!p){p={from:target,to:target,at:now,duration:1};poses.set(id,p)}
  else if(p.to!==target){p={from:reduced?p.to:sample(p,now),to:target,at:now,duration:target?240:340};poses.set(id,p);changed=true}
  if(reduced){p.from=target;p.to=target;return {progress:target,changed}}
  return {progress:clamp(sample(p,now)),changed}
 },prune(ids){const valid=new Set(ids);for(const id of poses.keys())if(!valid.has(id))poses.delete(id)},clear(){poses.clear()}}
}
// Preserve the upright sprite's original bounds while moving smoothly onto
// the ground. At full prone, the pixel-art rotation is exactly 90 degrees.
export function proneSpriteGeometry(width,height,footY,progress){
 const p=clamp(progress),angle=Math.PI*.5*p,c=Math.cos(angle),s=Math.sin(angle);
 const boundW=width*c+height*s,boundH=height*c+width*s;
 const bottom=footY+(height-width)*(1-p);
 return {angle,centerY:bottom-boundH/2,boundW,boundH,top:bottom-boundH}
}
export function bossPostureScale(progress){const p=clamp(progress);return {sx:1+.08*p,sy:1-.36*p,tilt:-.10*p}}
