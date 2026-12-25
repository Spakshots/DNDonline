// The ice is a mirror, not liquid water. Subtle broken daylight and aurora
// bands move over the original Frostglass ice, never across boats, planks,
// fishing holes, or snowy shoreline. No collision or gameplay changes.
import {frostglassIceTile,COLS,ROWS,TILE} from '/shared/map.js';
const hit=(r,x,y,pad=0)=>(r||[]).some(([a,b,w,h])=>x>=a-pad&&x<a+w+pad&&y>=b-pad&&y<b+h+pad);
const hash=(x,y)=>(Math.imul(x+85,73856093)^Math.imul(y+191,19349663))>>>0;
const wave=(v,width)=>Math.exp(-((v/width)**2));
export function frostglassReflectionPlan(z){
 if(z?.districtStyle!=='frostglass-lake')return null;
 const cells=[];
 for(let y=1;y<ROWS-1;y++)for(let x=1;x<COLS-1;x++){
  if(![[0,0],[0,1],[0,-1],[1,0],[-1,0]].every(([a,b])=>frostglassIceTile(x+a,y+b))||hit(z.paths,x,y)||hit(z.water,x,y,1)||z.buildings?.some(b=>hit([[b.x,b.y,b.w,b.h]],x,y,1)))continue;
  cells.push({x,y,seed:hash(x,y)});
 }
 return cells;
}
export function frostglassReflectionFrame(plan,time,phase='day',weather='clear',reduced=false){
 if(!plan||!Number.isFinite(time))return [];
 const t=reduced?0:time*.00023,visibility=weather==='blizzard'||weather==='storm'?.24:weather==='snow'||weather==='mist'?.67:1,night=phase==='night',dusk=phase==='morning'||phase==='evening',rows=[];
 for(const cell of plan){
  const {x,y,seed}=cell,px=x*TILE,py=y*TILE;
  for(let i=0;i<4;i++){
   const sx=2+((seed>>>(i*5))%4),sy=1+i*4,w=Math.min(TILE-sx-1,7+((seed>>>(i*3+8))%6)),cx=px+sx+w*.5,cy=py+sy,grain=.65+((seed>>>(i*4+11))%7)/20;
   // Wide gently folded arcs. They reflect the snowy summit's aurora at
   // night, low sun at dawn/dusk, and cold diffuse light by day.
   const a=wave(cy-(166+.12*(cx-320)+30*Math.sin(cx*.012+t)+13*Math.sin(cx*.026-t*.6)),21);
   const b=wave(cy-(273-.09*(cx-320)+34*Math.sin(cx*.009+t*.6)-13*Math.sin(cx*.021+t)),26);
   const folds=.68+.32*Math.sin(cx*.035-t*.8)**2;
   let color,alpha;
   if(night){color=a>b?0x4cdbad:0xbb8fe5;alpha=Math.max(a*.46,b*.38)*folds*grain}
   else if(dusk){color=a>b?(phase==='morning'?0xffd6a4:0xe4a9bd):0xb7c9e8;alpha=Math.max(a*.17,b*.12)*grain}
   else{color=a>b?0xd0eced:0x97cdd5;alpha=Math.max(a*.105,b*.085)*grain}
   alpha*=visibility;if(alpha<.022)continue;
   rows.push({x:px+sx,y:py+sy,w,h:night?3:2,color,alpha});
   if((seed+i)%9===0&&alpha>.07)rows.push({x:px+sx+2,y:py+sy+1,w:Math.max(1,w-4),h:1,color:night?0xc3eee0:dusk?0xf4dfcf:0xf4fcf3,alpha:alpha*.53});
  }
 }
 return rows;
}
export function paintFrostglassReflections(g,plan,time,phase,weather,reduced=false){
 const rows=frostglassReflectionFrame(plan,time,phase,weather,reduced);for(const q of rows){g.fillStyle(q.color,q.alpha);g.fillRect(q.x,q.y,q.w,q.h)}
 return rows.length;
}
