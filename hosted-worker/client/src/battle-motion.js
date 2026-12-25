// Render-only interpolation: combat positions, movement budgets, collision and
// authorization always use the server's grid coordinates. Polling the same
// position never restarts an animation.
const clamp=n=>Math.min(1,Math.max(0,n));
const mix=(a,b,t)=>a+(b-a)*t;
const same=(a,b)=>Math.abs(a.x-b.x)<1e-8&&Math.abs(a.y-b.y)<1e-8;
function point(p,now){
 const progress=clamp((now-p.at)/p.duration),ease=progress*progress*(3-2*progress);
 return {x:mix(p.from.x,p.to.x,ease),y:mix(p.from.y,p.to.y,ease),moving:progress<1&&!same(p.from,p.to),facing:p.facing};
}
const direction=(a,b)=>Math.abs(b.x-a.x)>Math.abs(b.y-a.y)?b.x>=a.x?'right':'left':b.y>=a.y?'down':'up';
export function createBattleMotion(){
 const tracks=new Map();let scope;
 function clear(){tracks.clear();scope=undefined}
 function visual(objects,now,{grid=24,key='',reduced=false,blocked=()=>false}={}){
  if(key!==scope){tracks.clear();scope=key}
  const visible=new Set();
  const result=objects.map(o=>{
   if(o.type!=='token'||!Number.isFinite(o.x)||!Number.isFinite(o.y))return o;
   visible.add(o.id);const end={x:o.x,y:o.y};let p=tracks.get(o.id);
   // A reappearing token never animates from a hidden earlier position.
   if(!p||p.hidden!==!!o.hidden||p.owner!==o.ownerId||reduced){
    p={from:end,to:end,at:now,duration:1,facing:o.facing||'down',hidden:!!o.hidden,owner:o.ownerId};tracks.set(o.id,p);
   }else if(!same(p.to,end)){
    const current=point(p,now),cells=Math.max(Math.abs(end.x-p.to.x),Math.abs(end.y-p.to.y))*grid;
    const animate=cells<=4.001&&!blocked(current,end,o);
    p={from:animate?current:end,to:end,at:now,duration:animate?Math.min(380,140+cells*45):1,facing:animate?direction(current,end):'down',hidden:!!o.hidden,owner:o.ownerId};tracks.set(o.id,p);
   }
   const visual=point(p,now);
   if(!visual.moving&&same(visual,end))return o;
   return {...o,...visual};
  });
  for(const id of tracks.keys())if(!visible.has(id))tracks.delete(id);
  return result
 }
 // Preserve a confirmed drag endpoint without replaying the path. Used only
 // for a pending local preview; never changes gameplay state.
 function settle(id,end,now){const p=tracks.get(id);if(p)tracks.set(id,{...p,from:end,to:end,at:now,duration:1})}
 return {visual,clear,settle}
}
