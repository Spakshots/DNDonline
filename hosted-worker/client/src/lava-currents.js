// A pixel-scale moving surface follows Cinderfall's real exposed lava cells.
// Continuous runs stop at the banks and bridges; neither decorative flow nor
// crust fragments alter collisions, inventory, traversal or sound.
import {TILE,COLS,ROWS} from '../../shared/map.js';
const inside=(rects,x,y)=>(rects||[]).some(([a,b,w,h])=>x>=a&&y>=b&&x<a+w&&y<b+h);
const mod=(n,p)=>(n%p+p)%p,hash=(x,y)=>((Math.imul(x+13,73856093)^Math.imul(y+43,19349663))>>>0);
export function lavaCurrentPlan(zone){
 if(zone?.id!=='district:cinderfall-forge'||!zone.lava?.length)return null;
 const runs=[];
 for(let y=0;y<ROWS;y++){
  let start=-1;
  for(let x=0;x<=COLS;x++){
   const molten=x<COLS&&inside(zone.lava,x,y)&&!inside(zone.bridges,x,y)&&!inside(zone.cliffs,x,y)&&!inside(zone.paths,x,y);
   if(molten&&start<0)start=x;
   if(!molten&&start>=0){const width=(x-start)*TILE-8;if(width>=16)runs.push({left:start*TILE+4,right:x*TILE-4,top:y*TILE+4,bottom:(y+1)*TILE-4,seed:hash(start,y)});start=-1}
  }
 }
 return runs.length?runs:null;
}
export function lavaCurrentFrame(plan,time,phase='day',weather='clear',reduced=false){
 if(!plan||!Number.isFinite(time))return [];
 const t=reduced?1600:time,night=phase==='night'||phase==='evening',muted=['storm','dust','blizzard'].includes(weather)?.58:1,out=[];
 const emit=(q,x,y,w,h,color,alpha)=>{const xx=Math.max(q.left,Math.round(x)),ex=Math.min(q.right,Math.round(x+w)),yy=Math.max(q.top,Math.round(y)),ey=Math.min(q.bottom,Math.round(y+h));if(ex>xx&&ey>yy)out.push({x:xx,y:yy,w:ex-xx,h:ey-yy,color,alpha:alpha*muted});};
 for(const q of plan){
  const span=q.right-q.left,shift=18+q.seed%23,speed=.012+(q.seed%5)*.0025;
  for(let i=0;i<Math.max(1,Math.ceil(span/shift));i++){
   const x=q.left+mod(i*shift+t*speed+q.seed%41,span),wave=Math.sin(t*.0018+i*1.7+q.seed%13),y=q.top+2+Math.round(wave*2),len=9+(q.seed+i*7)%13,a=.35+.20*(.5+.5*wave);
   emit(q,x-4,y,len+5,3,0xbb462a,.34);emit(q,x,y,len,2,0xe98336,a);emit(q,x+3,y,Math.max(3,len-7),1,night?0xffd16e:0xffbb56,a*.9);
   // Small cooling flakes drift on the same current, never a solid obstacle.
   if((i+q.seed)%5===0){const cx=x+len+5,cy=q.bottom-3;emit(q,cx,cy,7,3,0x733431,.37);emit(q,cx+2,cy+1,4,1,0xf29a42,.46)}
  }
 }
 return out;
}
export function paintLavaCurrents(g,plan,time,phase,weather,reduced){const frame=lavaCurrentFrame(plan,time,phase,weather,reduced);for(const q of frame){g.fillStyle(q.color,q.alpha);g.fillRect(q.x,q.y,q.w,q.h)}return frame.length}
