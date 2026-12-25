// The Crown Artisan Arcade's existing northwestern/northeastern prop tiles
// provide the real supports for a suspended festival garland. No new solid
// tiles or NPC behavior; flags remain above (not inside) the market stalls.
export const CROWN_FESTIVAL_ID='district:crown-arcade';
export const CROWN_FESTIVAL_ANCHORS=Object.freeze([{x:72,y:168,top:146},{x:568,y:168,top:146}]);
const palette=[0x9f526e,0x4f8090,0xc69c54,0x75649a,0x618a73];
const lerp=(a,b,t)=>a+(b-a)*t;
export function crownFestivalPlan(zone){
 if(zone?.id!==CROWN_FESTIVAL_ID||!CROWN_FESTIVAL_ANCHORS.every(a=>zone.props?.some(([x,y])=>x*16+8===a.x&&y*16+8===a.y)))return null;
 const [left,right]=CROWN_FESTIVAL_ANCHORS;
 return {left,right,flags:Array.from({length:19},(_,i)=>({t:(i+1)/20,color:palette[i%palette.length],phase:i*1.19,lantern:i%5===2}))};
}
export function crownFestivalFrame(plan,time,phase='day',weather='clear',reduced=false){
 if(!plan||!Number.isFinite(time))return [];
 const {left,right,flags}=plan,t=reduced?1200:time,night=phase==='night'||phase==='evening',strong=weather==='storm'||weather==='dust',out=[];
 const cordY=q=>Math.round(lerp(left.top,right.top,q)+Math.sin(Math.PI*q)*9),r=(x,y,w,h,color,alpha=1)=>out.push({x:Math.round(x),y:Math.round(y),w,h,color,alpha});
 // Two-tone silk rope, sampled at pixel scale along the actual sag line.
 for(let x=left.x;x<right.x;x+=3){const y=cordY((x-left.x)/(right.x-left.x));r(x,y,Math.min(3,right.x-x),2,0x665647,.95);r(x,y,Math.min(3,right.x-x),1,0xd6bd84,.85)}
 for(const flag of flags){const x=lerp(left.x,right.x,flag.t),y=cordY(flag.t)+1;
  const wind=reduced?0:Math.sin(t*.0032+flag.phase)*1.5+Math.sin(t*.0011-flag.phase)*(strong?3:1.2);
  if(flag.lantern){
   // Warm brass lanterns hang between pennants, visible in day and glow at dusk.
   const sway=Math.round(wind*.55),lx=x+sway;for(let k=0;k<4;k++)r(x+sway*k/4,y+k,1,1,0x776347);r(lx-3,y+4,7,2,0x775a42);r(lx-2,y+6,5,6,night?0xdca35c:0x9c8564);r(lx-1,y+7,3,4,night?0xffe5a2:0xe1c98d);r(lx-3,y+12,7,1,0x6e5542);
   if(night){r(lx-5,y+5,11,9,0xffcc7f,.10);r(lx-3,y+6,7,7,0xffdd94,.12+.10*Math.sin(t*.002+flag.phase)**2)}
  }else{
   // Each row narrows and tilts; folded seam remains visible in all phases.
   for(let k=0;k<10;k++){const w=Math.max(1,12-k),xx=x-w/2+wind*k/9;r(xx,y+k,w,1,flag.color,night?.92:1);if(k<8)r(xx+1,y+k,1,1,0xe6c79d,night?.25:.42)}
   r(x-6,y,12,1,0xead19d,.68);
  }
 }
 return out;
}
export function paintCrownFestival(g,plan,time,phase,weather,reduced){const frame=crownFestivalFrame(plan,time,phase,weather,reduced);for(const q of frame){g.fillStyle(q.color,q.alpha);g.fillRect(q.x,q.y,q.w,q.h)}return frame.length}
