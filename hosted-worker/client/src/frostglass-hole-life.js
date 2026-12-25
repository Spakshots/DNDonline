// Quiet movement just beneath the three real cut openings in Frostglass.
// Nothing here changes fishing bites, catch odds, terrain or collision.
const mod=(v,n)=>((v%n)+n)%n;
export function frostglassHolePlan(zone){
 if(zone?.districtStyle!=='frostglass-lake')return [];
 return (zone.water||[]).map(([tx,ty,w,h],i)=>({
  x:tx*16,y:ty*16,w:w*16,h:h*16,seed:tx*617+ty*283,period:11400+i*3100,
  color:i===1?0xb3a388:0x9ecbd1
 }));
}
export function frostglassHoleFrame(plan,time,phase='day',weather='clear',reduced=false){
 if(!Number.isFinite(time))return [];
 const out=[],visibility=weather==='blizzard'||weather==='storm'?.45:phase==='night'?.62:.92;
 for(const hole of plan||[]){
  const emit=(color,alpha,x,y,w,h)=>{
   const a=Math.max(hole.x+3,Math.round(x)),b=Math.max(hole.y+3,Math.round(y)),r=Math.min(hole.x+hole.w-3,Math.round(x+w)),d=Math.min(hole.y+hole.h-3,Math.round(y+h));
   if(r>a&&d>b&&alpha>.015)out.push({x:a,y:b,w:r-a,h:d-b,color,alpha:alpha*visibility});
  };
  const cx=hole.x+hole.w/2,cy=hole.y+hole.h/2;
  if(reduced){emit(0xb5d7d9,.24,cx-5,cy-3,10,1);continue}
  const age=mod(time+hole.seed,hole.period);
  // Narrow reflective bands ripple even when no creature is visible.
  const ripple=mod(time*.0011+hole.seed*.01,1);
  emit(0xb5d7d9,.18+.13*Math.sin(ripple*Math.PI),cx-6+5*ripple,cy-3,7,1);
  if(age>1050&&age<4700){
   const f=(age-1050)/3650,x=hole.x+2+f*(hole.w-4),side=hole.seed%2===0?1:-1;
   const sx=side>0?x:hole.x+hole.w-(x-hole.x),sy=cy+Math.round(Math.sin(f*6+hole.seed)*2),a=Math.sin(f*Math.PI)*.75;
   const draw=(color,dx,dy,w,h,alpha=a)=>emit(color,alpha,sx+(side>0?dx:-dx-w),sy+dy,w,h);
   draw(0x183f50,-4,-1,8,3);draw(hole.color,-3,-2,6,2);draw(hole.color,4,0,3,1);
   draw(0x6c99a7,-6,-2,3,3,a*.8);draw(0xd2ded2,2,-1,1,1,a*.9);
  }
  // Tiny isolated air bubbles, deliberately unlike the bite indicator.
  if(age>7600&&age<9000){
   const f=(age-7600)/1400,a=Math.sin(f*Math.PI)*.49,x=cx+(hole.seed%11)-5;
   emit(0xaed8de,a,x-2-f*2,cy-1,4+f*4,1);emit(0x74acbe,a*.55,x-1-f,cy+1,2+2*f,1);
  }
 }
 return out;
}
export function paintFrostglassHoles(g,plan,time,phase,weather,reduced){
 for(const q of frostglassHoleFrame(plan,time,phase,weather,reduced)){g.fillStyle(q.color,q.alpha);g.fillRect(q.x,q.y,q.w,q.h)}
}
