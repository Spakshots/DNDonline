// Level adobe walls sit on a stepped stone foundation, not a skewed terrain
// tile. Draw as a separate depth-sorted sprite so rear trees and stashes
// cannot appear on top of the roof. Exact logical entrance stays unchanged.
import {hikePoint,hikeDepth} from './hike-projection.js';
import {TILE} from '/shared/map.js';
const pt=(x,y)=>({x,y});
const R=(c,color,x,y,w,h)=>{if(w<=0||h<=0)return;c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
const poly=(c,color,points)=>{c.fillStyle=color;c.beginPath();points.forEach((p,i)=>i?c.lineTo(Math.round(p.x),Math.round(p.y)):c.moveTo(Math.round(p.x),Math.round(p.y)));c.closePath();c.fill()};
export function waysideFacadePlan(p,b){
 const x=b.x*TILE,y=b.y*TILE,w=b.w*TILE,h=b.h*TILE;
 const ground=[hikePoint(p,x,y),hikePoint(p,x+w,y),hikePoint(p,x+w,y+h),hikePoint(p,x,y+h)],door=hikePoint(p,x+w/2,y+h+9);
 const left=Math.min(...ground.map(q=>q.x))+3,right=Math.max(...ground.map(q=>q.x))-13,top=door.y-48;
 const baseLeft=Math.max(door.y-3,ground[3].y),baseRight=Math.max(door.y-3,ground[2].y);
 const depth=Math.max(...[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([a,k])=>hikeDepth(p,a,k)))+.6;
 const bounds={x:Math.floor(left-6),y:Math.floor(top-32),width:Math.ceil(right-left+29),height:Math.ceil(Math.max(baseLeft,baseRight,door.y)-top+40),depth};
 return {ground,door,left,right,top,baseLeft,baseRight,depth,bounds};
}
export const waysideFacadeBounds=(p,b)=>waysideFacadePlan(p,b).bounds;
export function paintWaysideFacade(ctx,p,b,bounds=null){
 const q=waysideFacadePlan(p,b),ox=bounds?.x||0,oy=bounds?.y||0;
 const r=(color,x,y,w,h)=>R(ctx,color,x-ox,y-oy,w,h),pg=(color,ps)=>poly(ctx,color,ps.map(v=>pt(v.x-ox,v.y-oy)));
 const {left:l,right:h,top:t,baseLeft:bl,baseRight:br,door:d}=q,desert=p.profile?.sand;
 const colors=desert?{wall:'#d5ac73',lit:'#ead099',shade:'#987350',roof:'#c9a16a',edge:'#eac68a',dark:'#64503b',accent:'#b45c47',window:'#55483b'}:{wall:'#ab9d79',lit:'#d4c4a0',shade:'#776a57',roof:'#8f744f',edge:'#cfb786',dark:'#514438',accent:'#996450',window:'#4b493b'};
 // Receding face and terrace: roof top stays horizontal while masonry
 // foundation extends to the exact irregular hillside footprint below it.
 pg(colors.shade,[pt(h,t),pt(h+13,t-17),pt(h+13,br-18),pt(h,br)]);
 pg(colors.wall,[pt(l,t),pt(h,t),pt(h,br),pt(l,bl)]);
 pg(colors.dark,[pt(l,bl-5),pt(h,br-5),pt(h,br),pt(l,bl)]);
 const w=h-l;
 for(let y=t+10;y<Math.min(bl,br)-6;y+=7){r(colors.lit,l+2,y,w-4,1);for(let i=0;i<Math.floor(w/13);i++){const x=l+3+i*13+(Math.floor((y-t)/7)%2)*5;if(x<h-3)r(colors.shade,x,y,1,4)}}
 for(let i=0;i<5;i++)pg(colors.dark,[pt(h+2,t+11+i*7),pt(h+11,t-3+i*7),pt(h+11,t-2+i*7),pt(h+2,t+12+i*7)]);
 pg(colors.roof,[pt(l,t),pt(l+13,t-17),pt(h+13,t-17),pt(h,t)]);
 // Raised parapet with a shaded inner courtyard and small rooftop canopy.
 pg(colors.shade,[pt(l+5,t-4),pt(l+16,t-14),pt(h+8,t-14),pt(h-4,t-4)]);
 pg(colors.roof,[pt(l+10,t-5),pt(l+19,t-12),pt(h+4,t-12),pt(h-8,t-5)]);
 r(colors.dark,l-2,t-3,w+4,4);r(colors.edge,l-2,t-6,w+4,4);
 for(let x=l;x<h-4;x+=10)r(colors.edge,x,t-10,6,4);
 pg(colors.lit,[pt(l+1,t-6),pt(l+14,t-23),pt(l+14,t-18),pt(l+1,t-1)]);
 pg(colors.dark,[pt(h,t-5),pt(h+13,t-22),pt(h+13,t-17),pt(h,t)]);
 r(colors.shade,l+13,t-23,w+2,7);r(colors.edge,l+13,t-23,w+2,3);
 // An inset arched entry and two warm recessed windows, door centered
 // precisely at the actual F interaction. The sandstone arch has weight.
 const dx=d.x,dy=d.y-4;
 r(colors.shade,dx-9,dy-19,18,19);r(colors.lit,dx-7,dy-18,14,18);
 r(colors.dark,dx-5,dy-15,10,15);r(colors.dark,dx-3,dy-19,6,5);r(colors.window,dx-4,dy-14,8,13);r('#e4bd82',dx+2,dy-7,2,2);
 for(const wx of [l+15,h-15]){
  r(colors.shade,wx-7,t+13,14,16);r(colors.lit,wx-5,t+14,10,12);r(colors.window,wx-4,t+16,8,9);r('#d4aa6b',wx-3,t+17,6,7);r(colors.dark,wx,t+16,1,9);r(colors.lit,wx-6,t+28,12,2)
 }
 pg(colors.dark,[pt(dx-19,dy-23),pt(dx+19,dy-23),pt(dx+22,dy-16),pt(dx-22,dy-16)]);
 for(let i=0;i<8;i++)r(i%2?colors.lit:colors.accent,dx-19+i*4.8,dy-24,5,7);
 r(colors.edge,dx-21,dy-17,42,2);
 for(const a of [-19,19])r(colors.dark,dx+a,dy-16,2,15);
 r(colors.lit,dx-10,dy+1,20,2);r(colors.shade,dx-11,dy+3,22,2);
 return q;
}
