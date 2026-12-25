// Continuous shared height fields for the established trail map. They change the
// feel of traversing terrain without moving a gate, chest, NPC or saved player.
import {zoneInfo,TILE,COLS,ROWS} from './map.js';
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const TAU=2*Math.PI;
const relative=(u,c,w1,w2)=>Math.exp(-(((u-c)/(u<c?w1:w2))**2));
const ridge=(u,v,c,w1,w2,bow,height)=>height*relative(u,c+bow*v*v,w1,w2);
const rolling=(u,n,phase=0)=>(.5-.5*Math.cos(TAU*(u*n+phase)));
const sets=Object.freeze({
 'trail:1:2':['Sandstone escarpment','escarpment',115,90],
 'trail:1:3':['Crescent dunes','crescent',70,75],
 'trail:4':['Dune foothills','longitudinal',130,85],
 'trail:8':['Golden barchan dunes','crescent',80,105],
 'trail:8:1':['Oasis hummocks','hummock',75,40],
 'trail:8:2':['Wind-carved ridges','transverse',85,62],
 'trail:3:2':['Glacial moraine','moraine',550,210],
 'trail:3:3':['Frostpine ridge','ridge',760,185],
 'trail:4:3':['Snowcap saddle','saddle',610,140],
 'trail:7':['Frostpine foothills','ridge',750,95],
 'trail:10':['Pinefoot steps','terraced',750,175],
 'trail:10:1':['Crystal ledge','escarpment',925,175],
 'trail:10:2':['Cliffside switchbacks','switchback',1100,180],
 'trail:11':['Windward climb','ridge',1280,292],
 'trail:11:1':['Silver snowsteps','terraced',1572,292],
 'trail:11:2':['Cloudbreak ridge','switchback',1864,292],
 'trail:11:3':['Summit stairway','summit',2156,294]
});
const profileCache=new Map;
export function trailElevationProfile(zone){
 const id=typeof zone==='string'?zone:zone?.id;
 if(profileCache.has(id))return profileCache.get(id);
 const def=sets[id];if(!def)return null;
 const z=typeof zone==='string'?zoneInfo(zone):zone;
 if(!z?.trail)return null;
 const [name,kind,base,rise]=def,dir=z.ends?.[1]?.direction||'east',vertical=dir==='north'||dir==='south',reverse=dir==='north'||dir==='west';
 const profile=Object.freeze({id,name,kind,base,rise,vertical,reverse,sand:z.biome==='desert',snow:z.biome==='snow',ascending:z.mountain||kind==='ridge'||kind==='moraine'||kind==='saddle',bridges:z.bridges||[]});
 profileCache.set(id,profile);return profile;
}
function axes(p,x,y){
 const along=clamp((p.vertical?y/(ROWS*TILE):x/(COLS*TILE)),0,1);
 return [p.reverse?1-along:along,clamp((p.vertical?x/(COLS*TILE):y/(ROWS*TILE))*2-1,-1,1)];
}
// The end window keeps boundary height smooth and leaves the established gates
// at their normal elevations. Dunes are hills with gentler windward and steeper
// lee faces, whereas the higher snow routes have sustained ascent with shelves.
export function trailHeight(profile,x,y){
 if(!profile)return 0;
 const [u,v]=axes(profile,x,y),window=Math.sin(Math.PI*u)**2,h=profile.rise;
 let height=0;
 switch(profile.kind){
  case 'crescent':
   height=window*h*(ridge(u,v,.32,.17,.085,.12,.92)+ridge(u,v,.67,.13,.055,-.13,.62));break;
  case 'transverse':
   height=window*h*(.35+.65*rolling(u+.04*Math.sin(TAU*v),2.5));break;
  case 'hummock':
   height=h*window*(.38*relative(u,.25,.18,.2)*relative(v,-.43,.48,.48)+.80*relative(u,.68,.23,.18)*relative(v,.28,.65,.65));break;
  case 'longitudinal':
   height=h*window*(.6+.4*Math.cos(TAU*(v*.9+.1*Math.sin(u*TAU)))**2);break;
  case 'moraine':
   height=h*(u*.85+window*(.13+.19*rolling(u+.12*Math.sin(v*1.6),1.7)+.10*(1-v*v)*Math.sin(u*Math.PI)));break;
  case 'saddle':
   height=h*(u*.82+window*(.32+.18*Math.cos(v*Math.PI)+.12*Math.cos(u*TAU*2+v*.7)));break;
  case 'switchback':
   height=h*(u+(window*.065)*Math.sin(TAU*(u*3+.15*Math.sin(v*2.3))));break;
  case 'ridge':
   height=h*(u+window*(.12*Math.sin(u*TAU+v*.4)+.13*(1-Math.abs(v))));break;
  case 'terraced':
   height=h*(u+window*.075*Math.sin(TAU*(u*3+.085*Math.cos(v*2))));break;
  case 'summit':
   height=h*(u+window*(.055*Math.sin(TAU*u*4+v*.65)+.075*(1-v*v)));break;
  case 'escarpment':
   height=profile.sand?h*window*(.72*ridge(u,v,.48,.24,.10,.11,1)+.16*rolling(u,2)):h*(u+window*(.06*Math.sin(TAU*u*2)+.08*Math.abs(v)));break;
 }
 return profile.base+height;
}
function onBridge(p,x,y){
 return p.bridges.some(([tx,ty,w,h])=>x>=TILE*tx&&x<TILE*(tx+w)&&y>=TILE*ty&&y<TILE*(ty+h));
}
export function trailGrade(p,x,y,dx,dy){
 const length=Math.hypot(dx,dy);
 if(!p||!length||onBridge(p,x,y))return 0;
 const nx=dx/length,ny=dy/length;
 // A small symmetric probe is stable for tiny client frame steps and smooth
 // along contours, independent of packet latency or frame rate.
 return (trailHeight(p,x+nx*3,y+ny*3)-trailHeight(p,x-nx*3,y-ny*3))/6;
}
export function trailSpeedFactor(p,x,y,dx,dy){
 if(!p)return 1;
 const grade=trailGrade(p,x,y,dx,dy);
 // Downhill is not a speed exploit; only uphill has additional movement cost.
 // A steep face still remains fully traversable, never slower than 61%.
 return clamp(1/(1+Math.max(0,grade)*(p.sand?2.6:1.3)),.61,1);
}
export function trailMovementCost(p,x,y,nx,ny){
 const distance=Math.hypot(nx-x,ny-y);if(!Number.isFinite(distance)||distance>Math.hypot(COLS*TILE,ROWS*TILE))return Infinity;if(!p||distance===0)return distance;
 const steps=Math.ceil(distance/4),dx=(nx-x)/steps,dy=(ny-y)/steps;
 let cost=0;
 for(let i=0;i<steps;i++)cost+=distance/steps/trailSpeedFactor(p,x+dx*(i+.5),y+dy*(i+.5),dx,dy);
 return cost;
}
