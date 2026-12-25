// The solar reliquary is lit by a narrow high oculus. A clipped, slowly
// drifting shaft catches the existing sun disc; dust only glints inside the
// real walkable room. No gameplay affordance, collision or audio changes.
const LIGHT={
 morning:{color:0xffd2a0,core:0xffedc1,alpha:.23,angle:-46},
 day:{color:0xffe3ab,core:0xfff4ca,alpha:.30,angle:0},
 evening:{color:0xffbd7f,core:0xffe1ad,alpha:.22,angle:46},
 night:{color:0xa7b8de,core:0xc6d6ef,alpha:.105,angle:19}
};
const mod=(a,b)=>((a%b)+b)%b;
export function sunChamberLightPlan(zone){
 if(zone?.ruinStyle!=='vault')return null;
 return {paths:zone.paths.map(q=>q.slice()),oculus:{x:328,y:88},disc:{x:328,y:231}};
}
export function sunChamberLightFrame(plan,time=0,phase='day',weather='clear',reduced=false){
 if(!plan||!Number.isFinite(time))return [];
 const p=LIGHT[phase]||LIGHT.day,t=reduced?0:time,weatherScale=['rain','storm','sandstorm','blizzard'].includes(weather)?.56:1;
 const result=[],{oculus,disc}=plan;
 // Emit horizontal spans clipped along the same 16px tile rectangles that
 // define the real floor; merging adjacent segments avoids seams in the shaft.
 function emit(color,alpha,x,y,w,h=2){
  if(w<=0||alpha<=0)return;
  const iy=Math.round(y),ix=Math.round(x),ir=Math.round(x+w);
  // Split each 2px step at the tile boundary rather than spilling over masonry.
  for(let yy=iy;yy<iy+h;yy++){
   const spans=plan.paths.filter(([,b,,d])=>yy>=b*16&&yy<(b+d)*16)
     .map(([a,,c])=>[Math.max(ix,a*16+1),Math.min(ir,(a+c)*16-1)]).filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]);
   let start=null,end=null;
   for(const [a,b] of spans){
    if(start===null){start=a;end=b;continue}
    if(a<=end+1){end=Math.max(end,b);continue}
    result.push({color,alpha:alpha*weatherScale,x:start,y:yy,w:end-start,h:1});start=a;end=b;
   }
   if(start!==null)result.push({color,alpha:alpha*weatherScale,x:start,y:yy,w:end-start,h:1});
  }
 }
 const sway=reduced?0:Math.sin(t*.00016)*6,angle=p.angle+sway;
 const beam=y=>{const f=(y-oculus.y)/(disc.y-oculus.y);return {cx:oculus.x+angle*f,span:8+f*24,f}};
 for(let y=oculus.y;y<disc.y+8;y+=3){
  const {cx,span,f}=beam(y),a=p.alpha*(.26+.22*f);
  emit(p.color,a,cx-span,y,span*2,3);
  emit(p.core,a*.83,cx-span*.43,y,span*.86,3);
  // A few subtle light bands change across the floor, not a repeating
  // ladder of opaque stripes across the room.
  if(mod(y+Math.floor(t/170),27)<4)emit(p.core,a*.45,cx-span*.72,y,span*1.44,1);
 }
 // Broad ellipse on the tile mosaic; only a soft reflection reaches the
 // sun motif, shifting east/west with time of day.
 for(let y=-18;y<=18;y+=2){
  const width=39*Math.sqrt(Math.max(0,1-(y/19)**2));
  emit(p.color,p.alpha*.48*(1-Math.abs(y)/23),disc.x+angle-width,disc.y+y,width*2,2);
 }
 if(!reduced&&phase!=='night')for(let i=0;i<15;i++){
  const f=mod(i*.173+t*.000047,1),y=oculus.y+8+f*138,{cx,span}=beam(y);
  const x=cx+Math.sin(i*3.8+t*.0009)*span*.65;
  emit(p.core,.15+.19*Math.sin(f*Math.PI),x,y,1+(i%5===0?1:0),1);
 }
 return result;
}
export function paintSunChamberLight(g,plan,time,phase,weather,reduced){
 for(const q of sunChamberLightFrame(plan,time,phase,weather,reduced)){g.fillStyle(q.color,q.alpha);g.fillRect(q.x,q.y,q.w,q.h)}
}
