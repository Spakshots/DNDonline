// The existing Sunstone plaza is a huge sun-compass mosaic. Its ceramic
// inlays now catch the local sun in different directions; the animation is
// flat ground decoration, not a new obstruction or a source of rewards.
import {surfaceAt,canStand} from '../../shared/map.js';
import {TOWN_HERITAGE} from '../../shared/town-heritage.js';
const PHASES={morning:{ray:0,col:0xffedb2,ink:0xd0803c},day:{ray:2,col:0xfff7da,ink:0xc29547},evening:{ray:4,col:0xffc181,ink:0xc16b3c},night:{ray:null,col:0xbed3e6}};
export function sunCompassPlan(zone){
 if(zone?.id!=='sunstone')return null;
 const motif=zone.streetIdentity?.districts?.find(d=>d.kind==='sun-court');if(!motif)return null;
 const [tx,ty]=motif.center,cx=tx*16+8,cy=ty*16+8,heritage=TOWN_HERITAGE.sunstone;
 const safe=(x,y,w,h)=>[0,w].every(dx=>[0,h].every(dy=>canStand(x+dx,y+dy,zone.id)&&surfaceAt(zone.id,x+dx,y+dy)==='stone'&&Math.hypot(x+dx-heritage.x,y+dy-heritage.y)>11));
 const rays=[],rim=[];
 for(let k=0;k<8;k++){
  const theta=-k*Math.PI/4,dx=Math.cos(theta)/.78,dy=Math.sin(theta),points=[];
  for(let r=26;r<=53;r+=3){const x=Math.round(cx+dx*r-2),y=Math.round(cy+dy*r-2);if(safe(x,y,4,4))points.push({x,y,w:4,h:4,r})}
  rays.push(points);
  // A small piece of the exact outer ceramic ring on each compass heading.
  const rimX=Math.round(cx+dx*56-2),rimY=Math.round(cy+dy*56-2);
  if(safe(rimX,rimY,4,4))rim.push({heading:k,x:rimX,y:rimY,w:4,h:4});
 }
 return {cx,cy,rays,rim};
}
export function sunCompassFrame(plan,time,phase='day',weather='clear',reduced=false){
 if(!plan||!Number.isFinite(time))return [];
 const p=PHASES[phase]||PHASES.day,fade=weather==='dust'?.25:weather==='mist'?.42:weather==='rain'||weather==='storm'?.12:1,t=reduced?1300:time;
 const out=[],rect=(q,col,alpha)=>out.push({x:q.x,y:q.y,w:q.w,h:q.h,color:col,alpha:alpha*fade});
 if(p.ray===null){
  // After sunset the eight rim tiles retain a subtle cool reflection rather
  // than glowing at the same intensity as the daytime sundial.
  for(const q of plan.rim){const a=.25+.16*Math.sin(t*.001+q.heading*.81)**2;rect(q,p.col,a)}
 }else{
  const gleam=(t%4000)/4000*34+25;
  for(const q of plan.rays[p.ray]||[]){
   const wave=Math.max(0,1-Math.abs(q.r-gleam)/14);rect(q,p.ink,.38+.33*wave);rect({...q,x:q.x+1,y:q.y+1,w:2,h:2},p.col,.56+.42*wave);
  }
  // One glint follows the surrounding rim at a much slower cadence.
  const star=plan.rim.find(q=>q.heading===p.ray);
  if(star){rect(star,p.ink,.63);rect({...star,x:star.x+1,y:star.y+1,w:2,h:2},p.col,.58+.38*Math.sin(t*.0017)**2)}
 }
 return out;
}
export function paintSunCompass(g,plan,time,phase,weather,reduced){
 const frame=sunCompassFrame(plan,time,phase,weather,reduced);
 for(const q of frame){g.fillStyle(q.color,q.alpha);g.fillRect(q.x,q.y,q.w,q.h)}
 return frame.length;
}
