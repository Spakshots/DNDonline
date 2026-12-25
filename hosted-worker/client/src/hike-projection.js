// Presentation-only projection of established trail coordinates onto a scenic
// side-oblique mountain. All gameplay/collision/gates remain in logical x/y.
// The terrain's central altitude profile drives the screen climb; a small
// lateral relief component keeps the sloping plane invertible and readable.
import {trailElevationProfile,trailHeight} from '/shared/trail-elevation.js';
import {TILE,COLS,ROWS} from '/shared/map.js';
const cache=new Map,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),WIDTH=COLS*TILE,HEIGHT=ROWS*TILE;
function logical(p,along,cross){
 const forward=p.reverse?p.length-along:along;
 return p.vertical?{x:cross,y:forward}:{x:forward,y:cross}
}
function coordinates(p,x,y){
 const forward=p.vertical?y:x;
 return {along:p.reverse?p.length-forward:forward,cross:p.vertical?x:y}
}
function relativeHeight(p,along,cross){
 if(p.settlement)return 0;
 const q=logical(p,along,cross),center=logical(p,along,p.breadth*.5);
 const middle=trailHeight(p.profile,center.x,center.y),lateral=trailHeight(p.profile,q.x,q.y);
 return (middle-p.profile.base)+(lateral-middle)*.05;
}
export function hikeProjectionFor(zone){
 const id0=typeof zone==='string'?zone:zone?.id;
 if(id0==='skywatch'||id0==='lanternterrace'){
  if(cache.has(id0))return cache.get(id0);
  const p=Object.freeze({id:id0,settlement:true,length:WIDTH,breadth:HEIGHT,vertical:false,reverse:false,riseScale:0,alongScale:1.12,crossX:.13,crossY:.54,marginX:42,baseY:286,width:890,height:700,zoom:1.85,cameraLift:82});
  cache.set(id0,p);return p;
 }
 const profile=trailElevationProfile(zone);if(!profile)return null;
 const id=profile.id;if(cache.has(id))return cache.get(id);
 const length=profile.vertical?HEIGHT:WIDTH,breadth=profile.vertical?WIDTH:HEIGHT;
 // Vertical exaggeration makes the actual dune ridge or steep climb visible,
 // without reinterpreting world distance, speed or ability checks.
 const traverse=['trail:1:3','trail:3:3','trail:8:1','trail:10:1','trail:11:1','trail:11:2'].includes(id);
 // Alternate dramatic side-on inclines with wide, shallower traverses.
 // These preserve the authoritative altitude and route direction but the
 // camera looks across the exposed ridge instead of straight uphill.
 const riseScale=traverse?(profile.sand?1.45:Math.min(.83,175/profile.rise)):(profile.sand?3.45:Math.min(2.5,390/profile.rise));
 const alongScale=traverse?1.28:1.38,crossX=traverse?.12:.06,crossY=traverse?.58:.33,marginX=128,sky=232;
 const draft={id,profile,traverse,length,breadth,vertical:profile.vertical,reverse:profile.reverse,riseScale,alongScale,crossX,crossY,marginX};
 let min=Infinity,max=-Infinity;
 for(let i=0;i<=64;i++)for(let j=0;j<=8;j++){const v=-relativeHeight(draft,length*i/64,breadth*j/8)*riseScale+breadth*j/8*crossY;min=Math.min(min,v);max=Math.max(max,v)}
 const baseY=Math.ceil(sky-min),width=Math.ceil(marginX*2+length*alongScale+breadth*crossX),height=Math.ceil(baseY+max+170);
 const p=Object.freeze({...draft,baseY,width,height,zoom:traverse?2.05:2.2,cameraLift:traverse?54:74});cache.set(id,p);return p
}
export function hikePoint(p,x,y){
 if(!p)return {x,y};
 const {along,cross}=coordinates(p,x,y);
 return {x:p.marginX+along*p.alongScale+cross*p.crossX,
  y:p.baseY+cross*p.crossY-relativeHeight(p,along,cross)*p.riseScale}
}
export function hikeDepth(p,x,y){
 if(!p)return y;
 const {along,cross}=coordinates(p,x,y);
 return cross+along*.0001
}
// Keyboard and touch joystick follow the visible camera axes while packets
// still use the original route directions. Right moves along the climb,
// left comes back, up/down traverse depth so all original cross-path access
// (including caves, chests or buildings) remains available.
export function hikeInput(p,dx,dy){
 if(!p)return {dx,dy};
 const forward=p.reverse?-dx:dx;
 return p.vertical?{dx:dy,dy:forward}:{dx:forward,dy}
}
export function hikeDirection(p,facing){
 if(!p)return facing;
 const logicalDirs={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
 const dir=logicalDirs[facing];if(!dir)return 'down';
 const {dx,dy}=hikeInput(p,1,0),{dx:cx,dy:cy}=hikeInput(p,0,1);
 const a=dir[0]*dx+dir[1]*dy,c=dir[0]*cx+dir[1]*cy;
 return a===0?(c<0?'up':'down'):(a<0?'left':'right')
}
// Useful for screen-to-ground interaction and to verify the terrain cannot
// fold over itself. The x equation is linear; the y equation is monotone
// in cross even across steep dune faces.
export function hikeInverse(p,screenX,screenY){
 if(!p)return {x:screenX,y:screenY};
 if(!Number.isFinite(screenX)||!Number.isFinite(screenY))return null;
 const crossRangeLo=Math.max(0,(screenX-p.marginX-p.length*p.alongScale)/p.crossX),crossRangeHi=Math.min(p.breadth,(screenX-p.marginX)/p.crossX);
 if(crossRangeLo>crossRangeHi+1e-7)return null;
 let lo=crossRangeLo,hi=crossRangeHi;
 const at=c=>{const along=clamp((screenX-p.marginX-c*p.crossX)/p.alongScale,0,p.length),q=logical(p,along,c);return {q,screen:hikePoint(p,q.x,q.y)}};
 if(screenY<at(lo).screen.y-1||screenY>at(hi).screen.y+1)return null;
 for(let i=0;i<27;i++){const m=(lo+hi)*.5;if(at(m).screen.y<screenY)lo=m;else hi=m}
 return at((lo+hi)*.5).q
}
export function hikeAxes(p,x,y){return coordinates(p,x,y)}
export function hikeLogical(p,along,cross){return logical(p,along,cross)}
export function hikeVector(p,dx,dy){
 if(!p)return {dx,dy};
 const along=p.vertical?dy:dx,cross=p.vertical?dx:dy;
 return {dx:p.reverse?-along:along,dy:cross}
}
// Fill the viewport even on ultrawide or 4K screens. Never render the old
// top-down image beyond the scenic texture's camera bounds.
export function hikeZoom(p,width,height){return p?Math.max(p.zoom,width/p.width,height/p.height):null}
