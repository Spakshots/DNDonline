import {trailElevationProfile,trailHeight} from '/shared/trail-elevation.js';
import {TILE,COLS,ROWS} from '/shared/map.js';
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const tileIn=(list,x,y)=>list?.some(([tx,ty,w,h])=>x>=tx*TILE&&x<(tx+w)*TILE&&y>=ty*TILE&&y<(ty+h)*TILE);
// Shaded height fields and irregular contours, rendered directly onto the
// established ground layer (below players, props, landmarks, water and trees).
// The ridge silhouettes use exactly the same geometry as uphill movement.
export function paintTrailRelief(c,z){
 const p=trailElevationProfile(z);if(!p)return;
 const size=6,W=COLS*TILE,H=ROWS*TILE,interval=p.sand?12:p.snow?24:22;
 const sun=p.sand?'255,228,166':p.snow?'242,251,249':'215,232,209';
 const shade=p.sand?'106,66,24':p.snow?'52,91,117':'33,61,53';
 const bright=(alpha)=>'rgba('+sun+','+alpha.toFixed(3)+')',dark=(alpha)=>'rgba('+shade+','+alpha.toFixed(3)+')';
 const h=(x,y)=>trailHeight(p,x,y);
 for(let y=0;y<H;y+=size)for(let x=0;x<W;x+=size){
  const cx=x+size*.5,cy=y+size*.5;
  if(tileIn(z.water,cx,cy)||tileIn(z.bridges,cx,cy))continue;
  const wind=(h(cx+size,cy+size)-h(cx-size,cy-size))/(size*2*Math.SQRT2),height=h(cx,cy);
  // Soft, quantized strips keep a pixel-art look rather than a smooth gradient.
  const slope=clamp(Math.round(wind*(p.sand?5:3))/4,-1,1);
  const light=clamp(slope*.37,-.39,.37),contour=Math.floor((height-p.base)/interval);
  if(Math.abs(light)>.025){c.fillStyle=light>0?bright(light):dark(-light);c.fillRect(x,y,Math.min(size,W-x),Math.min(size,H-y))}
  // Crest edge and lee shadow: staggered, gentle lines run across the dunes
  // rather than cutting off at the trail pavement.
  const right=Math.floor((h(cx+size,cy)-p.base)/interval),down=Math.floor((h(cx,cy+size)-p.base)/interval);
  const strength=p.sand?.23:.31;
  if(contour!==right){c.fillStyle=right>contour?bright(strength):dark(strength);c.fillRect(x+size-2,y,2,Math.min(size,H-y))}
  if(contour!==down){c.fillStyle=down>contour?bright(strength):dark(strength);c.fillRect(x,y+size-2,Math.min(size,W-x),2)}
 }
}
