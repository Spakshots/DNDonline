// Shared-clock decorative life on the water. No creatures are added to the
// collision map, battle roster, inventory, or campaign state.
import {paintFerryCoastline} from './ferry-coastline.js';
const DURATION=8000,TAU=Math.PI*2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mod=(x,n)=>((x%n)+n)%n;
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>16;return h>>>0};
export function marinePassage(trip,now){
 if(!trip||trip.zone!=='ferry:gullrock'||!['emberhaven','gullrock'].includes(trip.origin)||!Number.isFinite(trip.arriveAt)||!Number.isFinite(now))return null;
 const elapsed=now-(trip.arriveAt-DURATION);if(elapsed<0||elapsed>=DURATION)return null;
 const p=elapsed/DURATION,side=trip.origin==='emberhaven'?1:-1,draw=hash(trip.origin+':'+Math.floor(trip.arriveAt))%18;
 const animal=draw===0?'whale':draw<7?'dolphins':null;
 // Marine visitors move alongside the same direction as the active crossing,
 // but stay well clear of both hull and the boarding walkways.
 const k=clamp((p-.18)/.65,0,1),center=side>0?128+384*k:512-384*k;
 return {id:trip.origin+':'+trip.arriveAt,p,side,animal:elapsed>=1450&&elapsed<6900?animal:null,center,k};
}
const R=(g,c,a,x,y,w,h)=>{if(w>0&&h>0){g.fillStyle(c,clamp(a,0,1));g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}};
const oval=(g,c,a,x,y,w,h)=>{g.fillStyle(c,clamp(a,0,1));g.fillEllipse(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
function waterWake(g,p,side,time,reduced){
 // Two thin light foam lines trace the wooden hull. A fan of ripples follows
 // the stern with progressively less intensity. All y stay off the deck.
 const t=reduced?0:time*.001;
 for(const y of [153,330])for(let i=0;i<32;i++){
  const x=mod(35+i*19-side*t*30,620)+10,a=(.19+.24*Math.sin(t*4+i)**2)*Math.min(1,Math.sin(Math.PI*p)*1.9);
  R(g,0xe1f1d6,a,x,y+(i%4)*3*(y===330?1:-1),4+i%7*2,1);
 }
 const stern=side>0?89:551;
 for(let i=0;i<12;i++){
  const s=mod(i/12+t*.45,1),x=stern-side*s*65,y1=151-18*s,y2=331+18*s,a=.42*(1-s);
  R(g,0xcbede0,a,x-3,y1,5+i%4,2);R(g,0xdcefd7,a,x-3,y2,5+i%4,2);
 }
}
// Night-only blue tide. Bioluminescent plankton flare in the disturbed
// surface of the wake, not over the deck or behind a random solid shape.
export function paintBlueTide(g,p,now,reduced=false){
 if(!p||!Number.isFinite(p.p)||p.p<=0||p.p>=1)return;
 const envelope=Math.min(1,Math.sin(Math.PI*p.p)*1.85),motion=reduced?0:now*.00053;
 for(let i=0;i<42;i++){
  const k=mod(i*.137+(reduced?.2:motion),1),local=116+i*37%410;
  const x=p.side>0?local-k*34:640-local+k*34,y=339+i*23%36+Math.round(k*7),gain=(.23+.57*Math.sin(k*Math.PI)**2)*envelope;
  const color=i%4===0?0x91eee4:i%4===1?0x51cfef:0x428fc9;
  // A short spreading ripple with a bright salt-sized center. Sparse
  // flickers taper toward the open ocean instead of creating a neon slab.
  R(g,color,gain*.30,x-3,y,7,2);R(g,color,gain,x,y,2+i%2,1);if(i%7===0)R(g,0xa5f2e8,gain*.63,x+2,y-1,1,1);
 }
}
function dolphin(g,x,y,phase,side,a,night,reduced){
 const h=reduced?8:Math.max(0,Math.sin(phase))*20;if(h<2)return;
 const yy=y-h,body=night?0x416278:0x668c9e,light=night?0x7892a0:0xa6c2ca;
 const draw=(c,dx,dy,w,h)=>R(g,c,a,x+(side>0?dx:-dx-w),yy+dy,w,h);
 oval(g,0xc2e8e0,a*.38,x,y+2,23,5);
 draw(body,-8,-3,16,6);draw(body,-5,-6,11,4);draw(body,7,-1,7,3);draw(body,-14,-2,6,2);
 draw(body,-17,-4,5,2);draw(body,-16,1,5,2);draw(body,-3,-10,3,5);draw(body,-1,-8,3,3);draw(light,-4,2,11,2);
 draw(0x1c3f48,8,-2,1,1);
 for(let i=0;i<4;i++){const q=mod(phase/TAU+i*.24,1);R(g,0xe3f4dc,a*(1-q)*.5,x+side*(i*5-12),y-3*q,2,1);}
}
function whale(g,x,y,k,side,a,night,reduced){
 const light=night?0x6d8796:0x84a9b0,body=night?0x2d5363:0x547a83,dark=night?0x203f53:0x355f70;
 const rise=reduced?.8:Math.sin(Math.PI*k),h=rise*10,yy=y-h;
 const draw=(c,dx,dy,w,h)=>R(g,c,a,x+(side>0?dx:-dx-w),yy+dy,w,h);
 oval(g,0xc9e8d5,a*.32,x,y+3,76,10);oval(g,0x234c58,a*.31,x,y+1,68,9);
 draw(body,-26,-5,55,8);draw(body,-17,-10,40,7);draw(body,-6,-13,21,4);draw(light,-14,-10,24,2);draw(light,14,-4,14,2);draw(dark,-36,-2,12,4);
 draw(dark,-43,-6,10,4);draw(body,-43,0,9,4);draw(body,-12,2,12,4);draw(dark,-18,4,10,3);draw(dark,23,-4,2,2);
 // A brief blowhole spray, rendered as water droplets rather than an
 // invented animal sound or a noisy notification.
 if(k<.60||reduced)for(let i=0;i<9;i++){const f=reduced?.4:mod(k*1.8+i*.11,1);
  R(g,0xdceee4,a*(1-f)*.65,x+side*5+Math.sin(i*2.4)*f*11,yy-13-f*17,2+i%2,2);
 }
}
export function paintFerryMarine(g,trip,now,phase='day',reduced=false){
 const p=marinePassage(trip,now);if(!p)return null;
 paintFerryCoastline(g,p,phase,reduced);waterWake(g,p.p,p.side,now,reduced);if(phase==='night')paintBlueTide(g,p,now,reduced);if(!p.animal)return p;
 const a=clamp(Math.min((p.k+.01)*4,(1-p.k+.01)*4),0,1),night=phase==='night',x=p.center;
 if(p.animal==='whale')whale(g,x,368,p.k,p.side,a,night,reduced);
 else for(let i=0;i<3;i++)dolphin(g,x-p.side*i*29,355+i*11,now*.0032-i*.85,p.side,a,night,reduced);
 return p;
}
