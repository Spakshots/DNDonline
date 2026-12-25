// Emberhaven's plaza is a flush, walkable mosaic with a shallow ornamental
// pool. The actual painted basin anchors this water animation; no collision,
// player depth, reward or shared state changes.
export const HARBOR_FOUNTAIN=Object.freeze({x:320,y:212,basin:12});
const mod=(t,p)=>(t%p+p)%p,light={morning:0xd8efd2,day:0xe8f4d9,evening:0xffd1a1,night:0xa0dad7};
export function harborFountainPlan(zone){return zone?.id==='emberhaven'?HARBOR_FOUNTAIN:null}
export function harborFountainFrame(plan,time,phase='day',weather='clear',reduced=false){
 if(!plan||!Number.isFinite(time))return [];
 const {x,y,basin}=plan,t=reduced?940:time,colour=light[phase]||light.day,night=phase==='night',weatherDim=['storm','blizzard','dust'].includes(weather)?.42:['rain','mist'].includes(weather)?.65:1,out=[];
 const pixel=(dx,dy,w,h,col,a)=>{const xx=Math.round(dx),yy=Math.round(dy);if([xx,xx+w].every(px=>[yy,yy+h].every(py=>Math.abs(px)<=basin&&Math.abs(py)<=basin&&Math.abs(px)+Math.abs(py)<=basin+5)))out.push({x:x+xx,y:y+yy,w,h,color:col,alpha:a*weatherDim})};
 // Cross-fading segmented concentric wave fronts, reflected light along the
 // upper edges and a small four-way trickle flowing from the existing nozzle.
 for(let k=0;k<3;k++){
  const q=mod(t/1750+k/3,1),r=Math.round(4+q*7),a=(1-q)*.58+.09;
  for(const side of [-1,1]){pixel(-2,side*r,4,1,colour,a);pixel(side*r,-2,1,4,colour,a*.66);pixel(side*Math.round(r*.72),Math.round(r*.72),1,1,colour,a*.56)}
 }
 for(let i=0;i<4;i++){
  const f=mod(t/740+i*.19,1),angle=i*Math.PI/2,dx=Math.cos(angle)*f*7,dy=Math.sin(angle)*f*7;
  pixel(dx,dy,1,2,0xe3faf0,(night?.44:.72)*(1-f*.65));
 }
 // Warm sunset flecks drift across the turquoise basin; nighttime is cool
 // and subdued, never a bright particle cloud projected over the plaza.
 for(let i=0;i<5;i++){
  const dx=-8+mod(t*.004+i*3.4,16),dy=-5+(i*7)%11;
  if(Math.abs(dx)<3&&Math.abs(dy)<3)continue;
  pixel(dx,dy,2,1,colour,(night?.14:.26)*(.5+.5*Math.sin(t*.0018+i*1.7)**2));
 }
 return out;
}
export function paintHarborFountain(g,plan,time,phase,weather,reduced){const frame=harborFountainFrame(plan,time,phase,weather,reduced);for(const q of frame){g.fillStyle(q.color,q.alpha);g.fillRect(q.x,q.y,q.w,q.h)}return frame.length}
