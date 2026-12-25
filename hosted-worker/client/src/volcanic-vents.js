// A few steam vents sit on the actual molten river, never on a bridge or
// walkway. Wisps rise irregularly in soft, broken pixel clusters rather
// than blocking the arena or painting rectangle-shaped fog.
const T=16,mod=(n,q)=>((n%q)+q)%q;
const contains=(rects,x,y)=>(rects||[]).some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);
const hash=(x,y)=>Math.imul(x+719,73856093)^Math.imul(y+131,19349663);
export function volcanicVentPlan(zone){
 if(!Array.isArray(zone?.lava)||!zone.lava.length)return [];
 const cells=new Map();
 for(const [a,b,w,h] of zone.lava)for(let x=a;x<a+w;x++)for(let y=b;y<b+h;y++)if(!contains(zone.bridges,x,y)){
  // An open edge toward basalt, keeping a gap from both bridge crossings.
  if([[1,0],[-1,0],[0,1],[0,-1]].every(([dx,dy])=>contains(zone.lava,x+dx,y+dy)))continue;
  if([[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0]].some(([dx,dy])=>contains(zone.bridges,x+dx,y+dy)))continue;
  cells.set(x+','+y,{tx:x,ty:y,x:x*T+8,y:y*T+8,seed:hash(x,y)>>>0});
 }
 const vents=[];
 for(const cell of [...cells.values()].sort((a,b)=>a.seed-b.seed)){
  if(vents.some(p=>Math.hypot(p.x-cell.x,p.y-cell.y)<75))continue;
  vents.push({...cell,period:6800+cell.seed%7700,offset:cell.seed%12300});
  if(vents.length===6)break;
 }
 return vents;
}
export function volcanicVentFrame(vents,time,reduced=false,project=(x,y)=>({x,y})){
 if(reduced||!Number.isFinite(time))return [];
 const rows=[];
 const emit=(color,alpha,x,y,w,h)=>{if(alpha>.015)rows.push({color,alpha,x:Math.round(x),y:Math.round(y),w,h})};
 for(const v of vents||[]){
  const p=project(v.x,v.y),age=mod(time+v.offset,v.period);
  if(age>=2450)continue;
  // Tiny heat shimmer above the vent before each plume rises.
  for(let j=0;j<3;j++){const q=mod(age/960+j*.23,1),a=(1-q)*.16,x=p.x+Math.sin(q*6+j)*3;emit(0xffb061,a,x-5,ySafe(p.y-2-q*8,p.y),9,1);}
  for(let i=0;i<4;i++){
   const q=(age-i*270)/1380;if(q<0||q>1)continue;
   const rise=7+q*(32+i*2),x=p.x+Math.sin(q*5+i+v.seed%9)*(1+q*4)+q*8,y=p.y-rise;
   const a=Math.sin(q*Math.PI)*.32*(1-i*.08),w=4+q*6;
   emit(0xc9c0b1,a,x-w*.5,y,w,3);
   emit(0xe2cbb1,a*.65,x-w*.2,y-2,w*.65,2);
   emit(0xbfa89a,a*.5,x-w*.7,y+2,w*.7,1);
  }
 }
 return rows;
}
const ySafe=(y,base)=>Math.min(base,y);
export function paintVolcanicVents(g,vents,time,reduced,project){
 for(const q of volcanicVentFrame(vents,time,reduced,project)){g.fillStyle(q.color,q.alpha);g.fillRect(q.x,q.y,q.w,q.h)}
}
