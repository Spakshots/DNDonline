// A pinned atlas route may add three small ground-level arrows for its next
// actual gate. No automatic movement, location discovery, or server changes.
import {COLS,ROWS,TILE,canStand,zoneInfo} from '/shared/map.js';
const STEP=8,W=COLS*TILE/STEP,H=ROWS*TILE/STEP,N=W*H;
const point=i=>({x:i%W*STEP+STEP/2,y:Math.floor(i/W)*STEP+STEP/2});
const index=(x,y)=>y*W+x;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clear=(zone,a,b)=>{
 const d=distance(a,b),n=Math.max(1,Math.ceil(d/3));
 for(let i=0;i<=n;i++)if(!canStand(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,zone))return false;
 return true
};
export function routeField(zone,gate){
 const info=zoneInfo(zone);
 if(!info||info.transport||!gate||![gate.x,gate.y].every(Number.isFinite)||!canStand(gate.x,gate.y,zone))return null;
 const valid=new Uint8Array(N),road=new Uint8Array(N),cost=new Int32Array(N).fill(-1),next=new Int32Array(N).fill(-1),buckets=[];
 // Build once per zone + physical gate. The field favors roads, bridges,
 // ladder lanes and walkable rooms, but never makes a cosmetic road solid.
 for(let i=0;i<N;i++){const p=point(i);valid[i]=Number(canStand(p.x,p.y,zone));if(!valid[i])continue;
  const tx=Math.floor(p.x/TILE),ty=Math.floor(p.y/TILE);
  road[i]=Number((info.paths||[]).some(([x,y,w,h])=>tx>=x&&tx<x+w&&ty>=y&&ty<y+h)||info.biome==='interior'||info.cave||info.elevated||info.ruinStyle)
 }
 const push=(i,d)=>{(buckets[d]??=[]).push(i)};
 // The last short segment must physically reach the chosen interaction;
 // no routing towards another arbitrary nearby door.
 for(let i=0;i<N;i++)if(valid[i]){const p=point(i);if(distance(p,gate)<=12&&clear(zone,p,gate)){const d=Math.ceil(distance(p,gate)/STEP)*2;cost[i]=d;next[i]=-2;push(i,d)}}
 if(!buckets.some(Boolean))return null;
 for(let d=0;d<buckets.length;d++)for(const i of buckets[d]||[]){
  if(cost[i]!==d)continue;
  const x=i%W,y=Math.floor(i/W),p=point(i);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=W||yy>=H)continue;
   const j=index(xx,yy),score=d+(road[j]?2:4);
   if(!valid[j]||cost[j]>=0&&cost[j]<=score||!clear(zone,p,point(j)))continue;
   cost[j]=score;next[j]=i;push(j,score)
  }
 }
 return {zone,gate:{x:gate.x,y:gate.y},cost,next};
}
export function routePath(field,from,maxSteps=100){
 if(!field||!from||![from.x,from.y].every(Number.isFinite)||!canStand(from.x,from.y,field.zone))return [];
 if(distance(from,field.gate)<18)return [];
 const x=Math.floor(from.x/STEP),y=Math.floor(from.y/STEP);
 let best=-1,score=Infinity;
 for(let yy=Math.max(0,y-1);yy<=Math.min(H-1,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(W-1,x+1);xx++){
  const i=index(xx,yy),p=point(i),d=distance(from,p);
  if(field.cost[i]<0||d>14||!clear(field.zone,from,p))continue;
  const c=field.cost[i]+d/STEP*2;if(c<score){best=i;score=c}
 }
 if(best<0)return [];
 const path=[{x:from.x,y:from.y}];let i=best;
 for(let count=0;count<maxSteps&&i>=0;count++){
  const p=point(i);if(distance(path.at(-1),p)>0.1)path.push(p);
  const n=field.next[i];if(n===-2){path.push(field.gate);break}if(n<0||field.cost[n]>=field.cost[i])break;i=n;
 }
 return path
}
export function routeChevrons(path,project=(x,y)=>({x,y})){
 // Three nearby arrowheads at 18/34/50 world pixels, not a sea of dots.
 let travelled=0,target=18;const out=[];
 for(let i=1;i<path.length&&out.length<3;i++){
  const a=path[i-1],b=path[i],len=distance(a,b);if(len<.1)continue;
  while(travelled+len>=target&&out.length<3){
   const k=(target-travelled)/len,x=a.x+(b.x-a.x)*k,y=a.y+(b.y-a.y)*k,p=project(x,y),q=project(b.x,b.y),r=project(a.x,a.y),dx=q.x-r.x,dy=q.y-r.y,d=Math.hypot(dx,dy);
   if(d>.1)out.push({x:p.x,y:p.y,dx:dx/d,dy:dy/d});
   target+=16;
  }
  travelled+=len
 }
 return out
}
export function paintRouteChevrons(g,arrows){
 for(const p of arrows){
  // Short double-stroke pixel arrows with dark edging read on gold sand,
  // pale snow, green turf and dark cavern floors without an animated glow.
  for(const [color,alpha,size] of [[0x27382e,.85,3],[0xf4d899,.88,1.5]]){
   g.fillStyle(color,alpha);
   for(let i=0;i<5;i++)for(const sign of [-1,1]){
    const x=p.x-p.dx*i*.9-p.dy*i*.65*sign,y=p.y-p.dy*i*.9+p.dx*i*.65*sign;
    g.fillRect(Math.round(x-size/2),Math.round(y-size/2),size,size)
   }
  }
 }
}
