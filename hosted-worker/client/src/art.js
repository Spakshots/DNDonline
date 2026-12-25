import {CROWN_FESTIVAL_ANCHORS} from './crown-festival.js';
import {HARBOR_FOUNTAIN} from './harbor-fountain.js';
import {paintSeaArch} from './gullrock-arch-art.js';
import {cavernMineral,caveWallVeinPixels} from './cave-minerals.js';
import {regionalTreeStyle,paintRegionalTree} from './regional-tree-art.js';
import {bridgePixels} from './bridge-architecture.js';
import {paintThermalSprings} from './thermal-springs-art.js';
import {paintLandRideFrame} from './land-transport-art.js';
import {paintSettlementProp} from './settlement-props.js';
import {paintSettlementIdentity} from './settlement-identity-art.js';
import {paintSettlementBuilding} from './settlement-architecture.js';
import {gearInfo} from '/shared/equipment.js';
import {paintTrailRelief} from './trail-relief-art.js';
import {trailFloraPlan,paintTrailFlora} from './trail-flora.js';
import {paintTrailMonument} from './trail-monuments.js';
import { RACES } from '/shared/races.js';
import { TILE, COLS, ROWS, PIERS, PROPS, BUILDINGS, TREES, zoneInfo, interactions, interiorDesign, interiorContainsTile, interiorLighting, gullrockBeachTile, frostglassIceTile } from '/shared/map.js';
export const FRAME_W=32, FRAME_H=36;
const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(0,Math.round(w)),Math.max(0,Math.round(h)))};
const poly=(c,color,points)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()};
const shade=(hex,f)=>{
 const v=hex.replace('#',''); if(v.length!==6)return hex;
 return '#'+[0,2,4].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(v.slice(i,i+2),16)*f))).toString(16).padStart(2,'0')).join('');
};
const rng=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const within=(a,x,y)=>a.some(([l,t,w,h])=>x>=l&&x<l+w&&y>=t&&y<t+h);
const tileRect=(c,col,[x,y,w,h])=>rect(c,col,x*TILE,y*TILE,w*TILE,h*TILE);
function leaf(c,x,y,seed,scale=1,canopy=false){
 const r=rng(seed), p=(col,a,b,w,h)=>rect(c,col,x+a*scale,y+b*scale,w*scale,h*scale);
 if(!canopy){p('#133530',-9,0,18,4);p('#6c5137',-1,-9,2,11)}
 for(let i=0;i<28;i++){const a=Math.floor(r()*17)-8,b=-Math.floor(r()*12)-4; if((a*a)/64+((b+10)*(b+10))/50>1.3)continue;p(['#1b4936','#235d43','#30764c','#4f9151','#6b9e53'][i%5],a,b,4,3)}
 p('#8dbb6b',-4,-13,4,1);
}
function palm(c,x,y,scale=1){
 const p=(col,a,b,w,h)=>rect(c,col,x+a*scale,y+b*scale,w*scale,h*scale);
 p('#183e35',-10,0,20,4);p('#684b32',-2,-25,5,26);p('#b88c59',-1,-24,2,24);
 for(let n=-20;n<0;n+=4)p('#533d31',-2,n,5,1);
 const fronds=[[-15,-27,-8,-33],[9,-28,17,-32],[-18,-21,-10,-25],[9,-24,18,-20],[-10,-34,-4,-37],[4,-37,10,-32]];
 for(const [a,b,d,e] of fronds){poly(c,'#164a39',[[x,y-28*scale],[x+a*scale,y+b*scale],[x+d*scale,y+e*scale],[x+2*scale,y-31*scale]]);p('#4d9860',a,b,5,2)}
 p('#82b36d',-4,-29,8,3);p('#b28a4e',-3,-25,5,3);
}
// Regional silhouettes keep the existing server footprint and south-facing
// doorway, so a visual upgrade cannot strand saved characters or block doors.
export function architectureVariant(h,biome,region=''){
 const name=(h.name||'').toLowerCase(),kind=h.kind||'';
 if(region==='skywatch'||region==='lanternterrace'||biome==='dungeon')return 'cliff';
 if(region.startsWith('trail:'))return 'shack';
 if(biome==='desert'&&(kind==='hall'||kind==='temple'||/palace|temple|tomb|pyramid/.test(name)))return 'pyramid';
 if((region==='highspire'||biome==='city')&&(kind==='hall'||/citadel|castle|crown chapel/.test(name)))return 'castle';
 if(biome==='coast'&&(kind==='home'||/harbor house|fishmonger|keeper cottage|seafarer inn/.test(name)))return 'shack';
 if(/watchtower|observatory|witch tower/.test(name))return 'tower';
 return 'house'
}
function drawExteriorVariant(c,h,variant,biome){
 const x=h.x*TILE,y=h.y*TILE,w=h.w*TILE,H=h.h*TILE,m=Math.floor(w/2),p=(color,a,b,ww,hh)=>rect(c,color,x+a,y+b,ww,hh),P=(color,pts)=>poly(c,color,pts.map(([a,b])=>[x+a,y+b]));
 const stone=biome==='snow'?'#819b9d':'#85877c',light=biome==='snow'?'#c7d6d6':'#c8c7af',shadow='#394842';
 const door=(wood='#805b3e')=>{p('#282e29',m-10,H-23,20,23);p(wood,m-7,H-20,14,19);for(let i=-5;i<7;i+=4)p('#382e26',m+i,H-18,1,17);p('#e3b86a',m+3,H-10,2,3);p('#d7b583',m-13,H-3,26,3)};
 const lamp=(a,b)=>{p('#4a4130',a-2,b-2,7,10);p('#c38a47',a,b,3,6);p('#ffda87',a+1,b+1,1,3)};
 p('#51483b',4,H-2,w-3,3);
 if(variant==='castle'){
  p(shadow,0,5,w,H-5);p(stone,3,10,w-6,H-13);p(light,4,10,w-8,3);
  for(let yy=16;yy<H-5;yy+=9)for(let xx=5+(yy%18?6:0);xx<w-7;xx+=14){p(shadow,xx,yy,12,2);p(light,xx+1,yy+2,10,2)}
  for(const a of [1,w-22]){p('#505d57',a,1,21,H-4);p(stone,a+2,3,17,H-7);p(light,a+2,3,3,H-7);for(let yy=12;yy<H-8;yy+=11)p(shadow,a+3,yy,15,1);p('#252d2d',a+8,Math.floor(H*.32),4,13)}
  for(let a=1;a<w-5;a+=11){p(shadow,a,0,8,12);p(light,a+1,0,6,3)}
  p('#525c55',m-14,H-30,28,30);p(light,m-13,H-30,26,4);door('#755440');
  for(const a of [m-21,m+15]){p('#573e42',a,14,6,22);P('#8d5851',[[a,14],[a+6,14],[a+3,39]]);p('#e9c789',a+2,20,2,6);lamp(a+1,H-25)}
 }else if(variant==='pyramid'){
  const tiers=Math.max(5,Math.floor(H/10)),sand=biome==='jungle'?['#687b55','#7f9461','#97a576','#adbd88']:['#d7ab65','#e2be78','#ead096','#f1d99c'];
  for(let k=0;k<tiers;k++){
   const ww=Math.max(11,w-5-k*(w-14)/tiers),xx=(w-ww)/2,yy=H-5-k*(H-8)/tiers,depth=(H-8)/tiers+2;
   p('#997343',xx-1,yy-depth,ww+2,depth);p(sand[k%4],xx,yy-depth,ww,depth-2);p('#f8dfa6',xx+1,yy-depth,ww-2,2);p('#bd9256',m,yy-depth+2,ww*.5,depth-4);
   for(let a=xx+7;a<xx+ww-4;a+=12)p('#b18a4f',a,yy-depth+3,1,Math.max(1,depth-5));
  }
  p('#e0b96b',m-5,2,10,3);p('#f3e0b0',m-3,1,6,1);
  for(let k=0;k<5;k++){p('#a77c45',m-11-k*2,H-4-k*2,22+k*4,2)}
  p('#8c673e',m-13,H-28,26,28);p('#e6c88c',m-12,H-28,24,4);p('#251c20',m-7,H-24,14,24);p('#493b32',m-5,H-21,3,20);lamp(m-19,H-17);lamp(m+15,H-17)
 }else if(variant==='cliff'){
  const cols=biome==='snow'?['#51656a','#708789','#a3b3b2']:['#4a5047','#707569','#a5a390'];
  P(cols[0],[[0,H],[2,H*.51],[0,H*.29],[7,12],[w*.16,4],[w*.29,0],[w*.42,10],[w*.55,2],[w*.72,6],[w*.84,1],[w-8,13],[w,H*.32],[w-3,H*.67],[w,H]]);
  P(cols[1],[[3,H-4],[5,H*.45],[3,H*.29],[w*.18,9],[w*.28,6],[w*.43,14],[w*.55,6],[w*.73,10],[w*.84,5],[w-4,H*.32],[w-8,H*.67],[w-4,H-4]]);
  P(cols[0],[[4,H*.49],[w*.25,H*.32],[w*.4,H*.4],[w*.27,H*.62],[3,H*.72]]);P(cols[2],[[w*.58,H*.13],[w*.74,H*.09],[w*.79,H*.27],[w*.68,H*.33],[w*.55,H*.31]]);P(cols[0],[[w*.75,H*.48],[w-6,H*.36],[w-8,H*.66],[w*.78,H*.6],[w*.68,H*.67]]);
  for(let a=6;a<w-5;a+=11){const yy=(a*17)%Math.max(10,H*.4)+8;P(cols[2],[[a,yy],[a+6,yy-3],[a+9,yy+7],[a+3,yy+12]]);p(cols[0],a,yy+12,8,2)}
  P('#27312d',[[m-18,H],[m-18,H-23],[m-10,H-37],[m+9,H-37],[m+18,H-23],[m+18,H]]);
  P('#111f21',[[m-13,H],[m-13,H-20],[m-7,H-30],[m+7,H-30],[m+13,H-20],[m+13,H]]);
  p('#514943',m-14,H-5,28,5);lamp(m-24,H-24);lamp(m+20,H-24);
  if(biome==='snow'){for(let a=3;a<w-7;a+=11)p('#d9e5df',a,3+(a%5),8,4)}
 }else if(variant==='shack'){
  const wood=h.roof||'#99724f';p('#463c31',2,H-26,w-4,26);p('#bd9b69',5,H-24,w-10,21);
  for(let a=7;a<w-6;a+=8){p('#805d3d',a,H-23,2,21);p('#d5bc89',a+2,H-23,1,21)}
  P('#74583b',[[0,H-25],[m,0],[w,H-25]]);P('#c0a16b',[[3,H-26],[m,4],[w-3,H-26]]);
  for(let yy=10;yy<H-26;yy+=5){const q=yy/(H-26),a=m-q*(m-3);p('#866c46',a,yy,2*q*(m-3),1);p('#e1c690',a,yy+1,2*q*(m-3),1)}
  p(wood,1,H-28,w-2,5);p('#4e4635',0,H-25,w,3);door('#7b6448');
  for(const a of [9,w-21]){p('#384d4b',a,H-20,12,11);p('#9fc6b6',a+2,H-18,8,7);p('#584d38',a+5,H-19,2,9)}
  p('#7e6042',0,H-5,w,5);lamp(m+13,H-19);
 }else if(variant==='tower'){
  const a=Math.floor(w*.18),width=w-2*a;
  p('#334346',a,2,width,H-2);p(stone,a+3,5,width-6,H-8);p(light,a+5,5,4,H-12);
  for(let yy=9;yy<H-5;yy+=7)p(shadow,a+5,yy,width-10,1);
  P('#364048',[[a-7,15],[m,0],[w-a+7,15]]);P('#71888b',[[a-3,13],[m,2],[w-a+3,13]]);
  p('#243435',m-4,H*.36,8,13);p('#e7b56b',m-2,H*.36+2,4,6);door();
 }
}
function building(c,h,n,biome='coast',region=''){
 // Authored regional architecture is preferred for permanent named buildings;
 // generated campaign structures and trail wayside huts retain their fallback.
 if(paintSettlementBuilding(c,h,biome,region,n))return;
 const variant=architectureVariant(h,biome,region);if(variant!=='house'){drawExteriorVariant(c,h,variant,biome);return}
 const x=h.x*TILE,y=h.y*TILE,w=h.w*TILE,H=h.h*TILE,base=y+H,wall=28;
 const roof=biome!=='coast'?h.roof:['#b95d43','#cc7651','#a24d3a','#a76a43','#d5a45c','#c4794e','#ad553f','#d9ae72'][n];
 const p=(col,a,b,ww,hh)=>rect(c,col,x+a,y+b,ww,hh);
 p('#173a30aa',3,4,w,H+4);p('#382a2d',0,0,w,H);
 p('#817d62',1,H-wall-1,w-2,wall);
 p(({snow:'#cdd5d3',swamp:'#afab9f',jungle:'#d3bb8c',desert:'#f3d6a5'})[biome]||'#e6c493',3,H-wall+2,w-6,wall-5);p('#caa474',3,H-5,w-6,3);
 // stone plaster and masonry
 for(let b=H-wall+4;b<H-5;b+=6) for(let a=5+(b%12?4:0);a<w-7;a+=11){p('#b99370',a,b,7,1);p('#efd6aa',a,b+1,6,1)}
 // tiled hipped roof, terracotta ribs and eaves
 p(shade(roof,.71),1,1,w-2,H-wall+1);p(roof,4,3,w-8,H-wall-5);
 for(let b=5;b<H-wall-4;b+=5){p(shade(roof,.65),4,b+4,w-8,1);p(shade(roof,1.16),5,b,w-10,1);
  for(let a=5+(b%10===0?4:0);a<w-6;a+=8){p(shade(roof,.72),a,b+1,1,3);p(shade(roof,1.08),a+1,b+1,2,2)}
 }
 p(shade(roof,.6),0,H-wall-1,w,4);p('#dfb77f',2,H-wall+3,w-4,1);
 p(shade(roof,1.32),5,3,w-10,2);p(shade(roof,.82),w-5,4,3,H-wall-7);
 // chimney, vines and arched doorway
 p('#9d8969',w-15,4,8,13);p('#5d4938',w-17,3,12,3);p('#ded1ac',w-14,7,3,8);
 const mid=Math.floor(w/2);
 p('#76513b',mid-9,H-24,18,23);p('#a77c51',mid-7,H-26,14,3);p('#3d302c',mid-6,H-21,12,18);p('#775240',mid-4,H-20,3,16);p('#d9b46a',mid+3,H-11,1,2);
 for(const a of [11,w-24]){p('#876c50',a-1,H-23,13,15);p('#3a4142',a,H-22,11,12);p('#efb879',a+2,H-20,7,8);p('#8e674c',a+5,H-21,1,10);p('#8e674c',a+1,H-16,9,1);p('#ead2a4',a-2,H-9,15,2);p('#f9d49a',a+2,H-20,2,3)}
 p('#c59b67',mid-12,H-3,24,3);
 for(let vine=0;vine<9;vine++){const a=4+(vine%3)*2,b=H-4-vine*3;p('#315f45',a,b,4,3);p('#73a765',a+2,b,2,1);if(vine%3===0)p('#d78286',a+3,b,2,2)}
 if(n===2){ // civic hall: arched colonnade and decorative pediment
  p('#a08355',5,H-wall-5,w-10,7);p('#ead1a7',8,H-wall-6,w-16,5);
  for(let a=9;a<w-6;a+=17){p('#857359',a,H-wall+4,6,20);p('#f1ddba',a+1,H-wall+4,4,18);p('#b89d73',a-1,H-6,8,3);p('#f6dfbc',a-1,H-wall+3,8,3)}
  p('#eacfa9',mid-21,5,42,10);poly(c,'#e7c994',[[x+mid-24,y+10],[x+mid,y-3],[x+mid+24,y+10]]);p('#885a42',mid-6,5,12,3);p('#c19b64',mid-2,2,4,6)
 }
 if(n===3){ // smithy: slate stone, forge vent, iron sign
  p('#845343',12,H-wall+7,15,16);p('#393c35',14,H-wall+9,11,13);p('#da854b',16,H-wall+16,7,5);p('#f1c16d',18,H-wall+15,3,6);
  p('#6d7a6c',w-25,5,20,19);p('#bcaa84',w-27,4,24,3);p('#4a403b',w-22,8,14,4);p('#4c4941',3,H-7,12,4)
 }
 if(biome==='snow'){p('#e2eced',4,3,w-8,4);for(let a=5;a<w-10;a+=13)p('#c4d7dc',a,7,9,2)}
 if(n===0){p('#e2d4b6',mid-10,0,20,19);p('#9e674c',mid-12,0,24,3);p('#3d5150',mid-4,6,8,9);p('#d8ac64',mid-2,7,4,6);p('#734f39',mid-1,-1,2,8)}
 if(n===1||n===5){p('#6e4936',mid-17,H-33,34,6);p(n===1?'#debd72':'#83b9aa',mid-15,H-32,30,4);for(let a=mid-15;a<mid+15;a+=6)p('#f9e3c1',a,H-32,3,4)}
 // Each regional architecture uses its own materials and silhouette.
 if(biome==='snow'){
  // Slate/stone lodge with packed snow, broad eaves, icy ledges and warm shuttered windows.
  for(let a=4;a<w-5;a+=9){const drift=5+(a*7%9);p('#f1f3e8',a,4,9,drift);p('#b9c7c5',a,4+drift,9,2)}
  p('#dae5df',3,H-wall-4,w-6,5);for(let a=5;a<w-4;a+=8){const drip=3+a%5;p('#c2d5d2',a,H-wall+1,2,drip);p('#f1f4eb',a,H-wall,1,drip)}
  for(const a of [11,w-24]){p('#655950',a-4,H-23,4,15);p('#655950',a+11,H-23,4,15);p('#f2b865',a+2,H-20,7,8);p('#8b5e42',a+5,H-20,1,8)}
  if(/observatory/i.test(h.name)){const cy=Math.max(10,Math.floor((H-wall)/2));poly(c,'#293b40',[[x+mid-25,y+cy+13],[x+mid-25,y+cy-1],[x+mid-15,y+cy-17],[x+mid+15,y+cy-17],[x+mid+25,y+cy-1],[x+mid+25,y+cy+13]]);poly(c,'#b4c8bf',[[x+mid-21,y+cy+9],[x+mid-21,y+cy],[x+mid-14,y+cy-13],[x+mid+14,y+cy-13],[x+mid+21,y+cy],[x+mid+21,y+cy+9]]);p('#f0e4bd',mid+2,cy-14,5,22);p('#4d615d',mid-2,cy-14,4,22)}
 }else if(biome==='desert'){
  // Flat sandstone terraces, fabric canopies and raised adobe parapets.
  p('#d2a46e',4,4,w-8,H-wall-5);p('#efcf98',6,6,w-12,H-wall-9);
  for(let b=7;b<H-wall-5;b+=8)for(let a=7+(b%2)*3;a<w-9;a+=12)p('#e4bb82',a,b,8,2);
  p('#c18a58',0,1,w,5);p('#f8e2b4',2,1,w-4,2);p('#b17a50',0,H-wall-1,w,5);
  if(h.kind==='shop'){for(let a=7;a<w-7;a+=9){p((a%18===7?'#a95344':'#e9c17e'),a,H-wall-7,9,12);p('#77563a',a,H-wall+5,9,2)}}
  if(h.kind==='temple'||h.kind==='hall'){const cy=Math.max(9,Math.floor((H-wall)/2));poly(c,'#b48955',[[x+mid-20,y+cy+13],[x+mid-20,y+cy-3],[x+mid-12,y+cy-13],[x+mid+12,y+cy-13],[x+mid+20,y+cy-3],[x+mid+20,y+cy+13]]);poly(c,'#e7c382',[[x+mid-17,y+cy+10],[x+mid-17,y+cy],[x+mid-10,y+cy-10],[x+mid+10,y+cy-10],[x+mid+17,y+cy],[x+mid+17,y+cy+10]]);p('#f5ddb0',mid-9,cy-11,18,3)}
 }else if(biome==='jungle'){
  // Woven thatch, bamboo ribs and leafy roof overgrowth.
  for(let b=4;b<H-wall-4;b+=5){p('#756347',5,b,w-10,3);for(let a=5;a<w-7;a+=4)p((a+b)%3?'#b49660':'#8f774e',a,b,2,3)}
  p('#574831',4,H-wall-2,w-8,4);for(let a=8;a<w-7;a+=15){p('#7e6846',a,H-wall+5,3,20);p('#c3a876',a+1,H-wall+6,1,17)}
  for(let a=3;a<w-6;a+=13){p('#436344',a,2,9,4);p('#79904b',a+2,3,4,3)}
 }else if(biome==='swamp'){
  // Weathered dark timber, reed roof, warm lamps on the front wall.
  for(let a=4;a<w-4;a+=6){p('#514953',a,5,3,H-wall-8);p('#8a7b83',a+3,5,1,H-wall-8)}
  for(let a=5;a<w-5;a+=8){p('#62574d',a,H-wall+5,2,19);p('#a19879',a+2,H-wall+5,1,19)}
  for(const a of [4,w-9]){p('#393b35',a,H-24,6,10);p('#e5af61',a+1,H-22,4,6);p('#f8db96',a+2,H-21,2,4)}
 }

}
export function drawTree(c,x,y,type,seed=7,zone=null,tile=null){
 if(paintRegionalTree(c,x,y,regionalTreeStyle(zone,type,tile),seed))return;
 if(type==='pine'){
    rect(c,'#394d50',x-12,y-1,24,4);rect(c,'#6c5347',x-2,y-15,4,16);
    for(let i=0;i<4;i++){
      const cy=y-37+i*8,ww=6+i*5;poly(c,'#294950',[[x,cy-6],[x-ww,cy+12],[x+ww,cy+12]]);
      poly(c,'#527f77',[[x,cy-5],[x-ww+3,cy+9],[x+ww-3,cy+9]]);
      rect(c,'#d3e3df',x-ww+4,cy+5,ww,2);rect(c,'#a3c2bf',x+1,cy+6,ww/2,2)
    }
  }else if(type==='desert'){
    rect(c,'#ac895c',x-7,y,14,3);rect(c,'#548050',x-3,y-29,6,30);rect(c,'#7fa85c',x-2,y-28,2,27);rect(c,'#476745',x-10,y-21,5,12);rect(c,'#548050',x-10,y-9,10,4);rect(c,'#548050',x+4,y-17,8,5);rect(c,'#548050',x+8,y-23,4,8);
  }else if(type==='jungle'||type==='willow'){
    const tint=type==='willow'?['#263f48','#41575c','#667f71']:['#1d4e3c','#2c7050','#599a59'];
    rect(c,'#193431',x-18,y,36,4);rect(c,'#705137',x-3,y-30,7,30);rect(c,'#ac8050',x-2,y-24,2,22);
    const rr=rng(seed+50);
    for(let i=0;i<65;i++){let xx=Math.floor(rr()*39)-19,yy=Math.floor(rr()*29)-40;if(xx*xx/361+(yy+27)*(yy+27)/196>1.12)continue;rect(c,tint[i%3],x+xx,y+yy,4+Math.floor(rr()*5),3+Math.floor(rr()*3))}
    for(let i=0;i<8;i++){const xx=x-16+i*4,yy=y-14+(i%3)*2;rect(c,tint[1],xx,yy,2,7+i%3);rect(c,tint[2],xx,yy,1,4)}
  }else if(type==='palm'){
  palm(c,x,y,1.25);
  // a second layer of fronds with split, serrated edges
  for(const [a,b] of [[-17,-34],[-20,-28],[-14,-39],[12,-40],[18,-31],[20,-25]]){rect(c,'#397850',x+a,y+b,5,2);rect(c,'#79aa61',x+a+1,y+b,3,1)}
 }else{
  rect(c,'#2e4835',x-15,y,31,4);rect(c,'#806343',x-3,y-23,6,24);rect(c,'#baa378',x-1,y-21,2,19);
  leaf(c,x-7,y-16,seed,1.5,true);leaf(c,x+7,y-17,seed+3,1.5,true);leaf(c,x,y-23,seed+4,1.6,true);
  for(let i=0;i<8;i++){const xx=x-13+(i*7)%25,yy=y-30+(i*9)%17;rect(c,'#a8bc76',xx,yy,2,1);if(i%3===0)rect(c,'#d7b46b',xx,yy+2,1,2)}
 }
}
export function paintMap(c, includeTrees=true){
 const W=COLS*TILE,H=ROWS*TILE,r=rng(7291);
 rect(c,'#42694c',0,0,W,H);rect(c,'#d3b482',0,21*TILE,W,2*TILE);rect(c,'#246a69',0,23*TILE,W,7*TILE);
 // grass and wildflowers, carefully below buildings and walkable paths
 for(let i=0;i<3800;i++){const x=Math.floor(r()*W),y=Math.floor(r()*21*TILE);rect(c,['#385c43','#517552','#5d8052','#739160','#2b563e'][i%5],x,y,1+Math.floor(r()*3),1+Math.floor(r()*2))}
 for(let i=0;i<400;i++){const x=Math.floor(r()*W),y=Math.floor(r()*21*TILE);rect(c,i%3?'#96ac68':'#d1ba70',x,y,1,1)}
 // sand, beach foam and turquoise shaded water
 for(let j=0;j<7;j++)rect(c,['#9cb1a0','#6da69b','#4e9992','#34847e','#277470','#246b70','#235b68'][j],0,368+j*16,W,16);
 for(let i=0;i<430;i++){const x=Math.floor(r()*W),y=366+Math.floor(r()*114);rect(c,['#76b7a9','#3e8f8a','#4aa39a','#b3d8ba'][i%4],x,y,2+Math.floor(r()*12),1)}
 for(let x=0;x<W;x+=3){const yy=365+Math.round(2*Math.sin(x*.06));rect(c,'#e6d9ac',x,yy,3,2);rect(c,'#83c0b1',x,yy+3,3,1)}
 for(let i=0;i<650;i++){const x=Math.floor(r()*W),y=336+Math.floor(r()*29);rect(c,i%3?'#b49c72':'#efcb8e',x,y,1+Math.floor(r()*2),1)}
 const harbor=zoneInfo('emberhaven');paintSettlementIdentity(c,harbor);
 // mosaic plaza and fountain in the original walkable center: flat decoration, no new collision.
 const {x:cx,y:cy}=HARBOR_FOUNTAIN;rect(c,'#9f9372',cx-27,cy-27,54,54);rect(c,'#dcc69b',cx-25,cy-25,50,50);
 for(let a=-23;a<=23;a+=4)for(let b=-23;b<=23;b+=4){const border=Math.max(Math.abs(a),Math.abs(b));rect(c,border>=19?(a+b)%8?'#59796e':'#dfc89e':(a+b)%8?'#b29a67':'#d5bd91',cx+a,cy+b,3,3)}
 for(let q=0;q<5;q++){const radius=15-q*3;poly(c,['#695e4a','#e9d3a7','#78a5a0','#3e8382','#a5d4c1'][q],[[cx-radius,cy-6],[cx-6,cy-radius],[cx+6,cy-radius],[cx+radius,cy-6],[cx+radius,cy+6],[cx+6,cy+radius],[cx-6,cy+radius],[cx-radius,cy+6]])}
 // Sea-glass compass petals around the shallow pool, with little brass
 // drain grates and teal shell tiles along the four corners. These are
 // flush mosaic tiles rather than decorative obstacles.
 for(const [dx,dy] of [[-19,0],[19,0],[0,-19],[0,19]]){rect(c,'#725e48',cx+dx-3,cy+dy-3,6,6);rect(c,'#56867c',cx+dx-2,cy+dy-2,4,4);rect(c,'#c2e0c2',cx+dx-1,cy+dy-2,2,2)}
 for(const [dx,dy] of [[-18,-18],[18,-18],[-18,18],[18,18]]){rect(c,'#486e68',cx+dx-2,cy+dy-2,5,5);rect(c,'#dec994',cx+dx-1,cy+dy-1,3,3);rect(c,'#b3d2bf',cx+dx,cy+dy,1,1)}
 rect(c,'#a58a5e',cx-4,cy-4,8,8);rect(c,'#e5d6b1',cx-3,cy-3,6,6);rect(c,'#508b85',cx-2,cy-2,4,4);rect(c,'#d4ece0',cx-1,cy-1,2,2);
 for(const p of PIERS){tileRect(c,'#4d4834',p);const [x,y,w,h]=p.map(v=>v*TILE);rect(c,'#95714b',x+1,y,w-2,h);for(let b=0;b<h;b+=5){rect(c,'#4c4032',x,y+b,w,1);rect(c,'#b98d59',x+2,y+b+1,w-4,1)}for(let b=0;b<h;b+=13){rect(c,'#6a4e36',x-1,y+b,3,5);rect(c,'#6a4e36',x+w-2,y+b,3,5)}}
 for(const x of [190,420]){poly(c,'#352d2b',[[x,419],[x+48,419],[x+42,430],[x+8,432]]);rect(c,'#a4754b',x+6,421,35,5);rect(c,'#6f4c33',x+23,383,2,38);poly(c,'#e7d1a1',[[x+26,386],[x+42,415],[x+26,415]]);poly(c,'#a99578',[[x+22,391],[x+10,415],[x+22,415]])}
 // edge stone walls behind dense Mediterranean jungle, not on traversable paths.
 for(const p of [[0,0,40,1],[0,1,1,22],[39,1,1,22]])tileRect(c,'#686f57',p);
 for(let x=0;x<W;x+=12){rect(c,'#92977a',x,0,10,5);rect(c,'#3d5a46',x+10,0,2,15)}
 for(let x=12;x<W;x+=19){leaf(c,x,22,Math.floor(r()*9999),1.2);if(x%3===0)palm(c,x,21,1)}
 for(let i=0;i<18;i++){leaf(c,12,32+i*18,i+33,1.3);leaf(c,628,32+i*18,i+25,1.3)}
 // clusters in existing free greenspace, visually low foliage only away from collision
 for(let i=0;i<160;i++){let tx=Math.floor(r()*38)+1,ty=Math.floor(r()*20)+1;
  if(within(harbor.paths,tx,ty)||BUILDINGS.some(b=>tx>=b.x-1&&tx<b.x+b.w+1&&ty>=b.y-1&&ty<b.y+b.h+1))continue;
  const x=tx*TILE+8,y=ty*TILE+8;rect(c,'#2c6543',x-3,y,7,4);rect(c,'#7da76b',x-1,y-2,3,3);if(i%3===0)rect(c,'#e1a684',x,y-2,2,2)
 }
 BUILDINGS.forEach((b,i)=>building(c,b,i,'coast','emberhaven'));
 PROPS.forEach(([tx,ty],i)=>paintSettlementProp(c,'emberhaven',tx,ty,i));
 if(includeTrees)TREES.forEach(([tx,ty,type],i)=>drawTree(c,tx*TILE+8,ty*TILE+12,type,i*17+4,harbor,[tx,ty]));
 // palms and ornamental planters on wall or outside traversable map.
 for(const [x,y] of [[9,95],[9,213],[632,98],[633,220],[95,19],[220,18],[395,19],[554,17]])palm(c,x,y,1.1)
}
export function drawCharacter(c,race,dir,step,ox=0,idle=false){
 const {skin,hair,shirt,has}=race,side=dir==='side',up=dir==='up',f=v=>has.includes(v);
 const p=(col,x,y,w,h)=>rect(c,col,ox+x,y,w,h);
 const dark=shade(skin,.65),light=shade(skin,1.16),cloth=shade(shirt,.72),shine=shade(shirt,1.25),hairShade=shade(hair,.62);
 const stride=idle?0:[0,1,0,-1][step%4],bob=idle?(step===1||step===2?1:0):step%2;
 p('#101c24aa',7,32,18,3);p('#101c2455',4,33,24,1);
 if(f('w')){for(const x of [3,22]){p('#455d62',x,12,7,11);p('#9bc6c3',x+1,13,5,8);p('#deecc9',x+2,13,3,5);p('#71999e',x,20,4,3)}}
 if(f('t')){p(dark,side?2:24,24,7,3);p(skin,side?2:26,22,3,3)}
 if(f('q')){p('#60452f',5,24,23,7);p('#bb8657',6,24,19,3);for(const x of [6,11,20,25])p('#342c2b',x,30,3,4-((x%2)*stride))}
 else{
  p('#26313a',10,25,5,7+stride);p('#26313a',17,25,5,7-stride);
  p('#62616a',11,25,2,6+stride);p('#62616a',18,25,2,6-stride);
  p('#362c2c',9,31+stride,7,3);p('#362c2c',16,31-stride,7,3);p('#b48b62',10,31+stride,4,1);p('#b48b62',17,31-stride,4,1);
 }
 p('#232d2d',9,17-bob,14,10);p(cloth,8,18-bob,16,8);p(shirt,10,17-bob,12,9);p(shine,10,18-bob,3,6);
 p('#3d2e2e',10,25-bob,12,2);p('#d6af69',15,25-bob,3,2);
 p(shirt,6,18-bob,4,6);p(shirt,22,18-bob,4,6);p(dark,6,23-bob,4,3);p(skin,7,23-bob,2,2);p(dark,22,23-bob,4,3);p(skin,23,23-bob,2,2);
 p('#46353a',9,8-bob,14,10);p(dark,9,9-bob,14,8);p(skin,10,8-bob,12,9);p(light,11,10-bob,8,2);p(skin,12,17-bob,8,2);
 if(f('e')||f('g')){const w=f('g')?5:4;p(dark,9-w,10-bob,w,4);p(light,8-w,9-bob,2,2);if(!side){p(dark,23,10-bob,w,4);p(light,23+w-1,9-bob,2,2)}}
 p(hairShade,9,5-bob,14,5);p(hair,10,4-bob,12,4);p(shade(hair,1.35),12,5-bob,7,1);p(hair,9,8-bob,3,5);
 if(up){p(hairShade,9,8-bob,14,9);p(hair,10,8-bob,12,8);p(shade(hair,1.25),12,9-bob,2,6);p(cloth,11,18-bob,10,7);p(shine,12,18-bob,2,6)}
 else{
  const eye=f('y')?'#ffe99b':'#1c252b';
  if(side){p(eye,19,12-bob,2,2);p(light,21,14-bob,2,2);p(dark,20,16-bob,2,1)}
  else{p(eye,12,12-bob,2,2);p(eye,18,12-bob,2,2);p('#f4ead1',12,12-bob,1,1);p('#f4ead1',18,12-bob,1,1);p(dark,15,15-bob,2,1);p(shade(skin,.8),14,16-bob,4,1)}
 }
 if(f('h')){p('#b9a78a',7,4-bob,3,6);p('#efe1ad',7,2-bob,2,5);p('#b9a78a',22,4-bob,3,6);p('#efe1ad',23,2-bob,2,5)}
 if(f('c')){p(hairShade,9,1-bob,5,5);p(hairShade,18,1-bob,5,5);p('#dc9ca0',10,2-bob,2,3);p('#dc9ca0',19,2-bob,2,3)}
 if(f('r')){p(dark,10,0,4,8);p(dark,18,0,4,8);p('#deaaa4',11,1,2,6);p('#deaaa4',19,1,2,6)}
 if(f('a')){p(hair,9,0,1,6);p(hair,22,0,1,6);p('#dcab75',8,0,2,2);p('#dcab75',22,0,2,2)}
 if(f('l')){p('#d5a259',10,1,12,2);p('#fff0a5',12,0,8,1)}
 if(idle&&step===3&&!up){if(side)p(skin,19,12-bob,2,1);else{p(skin,12,12-bob,2,1);p(skin,18,12-bob,2,1)}}
 if(f('b')&&!up){p(hairShade,11,15-bob,11,5);p(hair,12,15-bob,9,3);p(shade(hair,1.35),14,16-bob,2,3)}
 if(f('s')&&!up){p(dark,side?21:12,14-bob,side?6:8,4);p(skin,side?22:13,14-bob,side?4:6,3);p('#26342c',side?25:16,15-bob,1,1)}
 if(f('k')&&!up){p('#9e6b32',side?21:13,13-bob,side?6:6,4);p('#e7af52',side?22:14,13-bob,side?4:4,2)}
 if(f('u')&&!up){p('#f7e5b7',side?22:11,15-bob,1,3);if(!side)p('#f7e5b7',20,15-bob,1,3)}
 if(f('x')){p('#493e2f',up?8:side?6:7,17-bob,up?16:5,10);p('#a38959',up?10:side?7:8,18-bob,up?12:3,7);if(up){p('#675b40',15,19-bob,2,7);p('#675b40',10,22-bob,12,1)}}
}

// Equipment overlays use the same 32×36 frame coordinates and bob as each avatar.
export function drawEquipment(c,eq,dir,step,ox=0,idle=false){
 if(!eq)return;const b=idle?(step===1||step===2?1:0):step%2,back=dir==='up',side=dir==='side';
 const p=(color,x,y,w,h)=>rect(c,color,ox+x,y-b,w,h);
 const armor=gearInfo(eq.armor),weapon=gearInfo(eq.weapon),shield=gearInfo(eq.shield);
 if(armor){
  const leather=armor.category==='light'||armor.base==='Hide Armor',heavy=armor.category==='heavy';
  const base=armor.regionalAccent||(leather?'#8c5f3b':heavy?'#788b93':'#8d9e9c'),dark=armor.regionalDark||(leather?'#503626':'#374c55'),light=armor.regionalLight||(leather?'#c69b64':'#cadad8');
  p(dark,9,17,14,10);p(base,10,17,12,8);p(light,10,17,12,2);p(light,11,20,2,4);p(dark,19,19,2,5);
  if(heavy){p(dark,5,17,5,5);p(dark,22,17,5,5);p(base,6,17,4,4);p(base,22,17,4,4);p(light,6,17,3,1);p(light,22,17,3,1)}
  if(armor.base.includes('Mail')||armor.base.includes('Chain'))for(let y=19;y<=23;y+=2)for(let x=11+(y%3===0?1:0);x<=20;x+=3)p(light,x,y,1,1);
  if(armor.base.includes('Studded'))for(let y=20;y<=23;y+=2)for(let x=12;x<=20;x+=4)p('#dbc6a0',x,y,1,1);
  p('#493821',10,25,12,2);p('#e2c18d',15,25,3,1);
  if(back){p(dark,15,18,2,7);p(light,13,18,1,6)}
 }
 if(shield&&!back){const x=side?6:3;p('#26372e',x,19,9,9);p(shield.regionalAccent||'#78918a',x+1,18,7,9);p(shield.regionalDark||'#435f62',x+2,20,5,6);p(shield.regionalLight||'#d9c787',x+4,21,2,3);p(shield.regionalLight||'#d9c787',x+3,22,4,1);p('#27362d',x+3,27,3,2)}
 else if(shield&&back){p('#26372e',11,18,10,10);p(shield.regionalAccent||'#526f69',12,19,8,8);p(shield.regionalLight||'#bdcccc',13,19,6,1);p(shield.regionalLight||'#dfc58c',15,22,2,3)}
 if(!weapon)return;
 const x=side?24:25,steel=weapon.regionalLight||'#d9e9e8',edge=weapon.regionalDark||'#566a75',gold=weapon.regionalAccent||'#d7a55a',wood=weapon.regionalCraft&&['Longbow','Shortbow'].includes(weapon.base)?weapon.regionalAccent:'#815538';
 if(['Longbow','Shortbow'].includes(weapon.base)){
  p('#472e20',x-1,11,2,2);p(wood,x+1,12,2,4);p(wood,x+3,15,2,10);p(wood,x+1,25,2,4);p(wood,x-1,29,2,2);p('#e7d8ba',x-1,13,1,16);p(gold,x+3,20,2,3);
 }else if(weapon.base==='Greataxe'){
  p('#392c20',x,11,2,21);p(wood,x+1,12,1,19);p(edge,x-5,8,11,7);p(steel,x-5,9,4,5);p(steel,x+2,9,4,5);p(gold,x,11,2,3);
 }else if(weapon.base==='Warhammer'){p(wood,x+1,12,2,18);p(edge,x-4,9,10,6);p(steel,x-4,9,8,3);p(gold,x,21,3,2)
 }else if(weapon.base==='Spear'){p(wood,x,7,2,26);p(edge,x-2,4,5,10);p(steel,x,3,1,10);p(gold,x-1,13,4,2)
 }else if(weapon.base==='Mace'){
  p(wood,x+1,14,2,16);p(edge,x-2,10,8,7);p(steel,x,9,4,7);p(gold,x,23,3,2);
 }else if(weapon.base==='Quarterstaff'){
  p('#453b27',x,6,3,27);p(wood,x+1,6,1,26);p(gold,x,7,3,2);p(gold,x,26,3,2)
 }else{
  const short=weapon.base==='Dagger',thin=weapon.base==='Rapier',top=short?18:9;
  p(edge,x,top,thin?2:3,22-top);p(steel,x+1,top,1,23-top);p(gold,x-2,22,6,2);p(wood,x,24,2,5);p(gold,x-1,29,4,1);
 }
}
export function createEquipmentArt(textures,key,eq){
 const t=textures.createCanvas(key,FRAME_W*24,FRAME_H);
 ['down','up','side'].forEach((dir,j)=>{for(let i=0;i<4;i++){
  let k=j*4+i;drawEquipment(t.getContext(),eq,dir,i,k*FRAME_W);t.add(dir+i,0,k*FRAME_W,0,FRAME_W,FRAME_H);
  k=12+j*4+i;drawEquipment(t.getContext(),eq,dir,i,k*FRAME_W,true);t.add(dir+'Idle'+i,0,k*FRAME_W,0,FRAME_W,FRAME_H)
 }});t.refresh();return t
}

const palettes={
 coast:['#557e60','#3e6a54','#769a76','#b6b47c','#d8c18d','#c4a777','#eccd90'],
 jungle:['#355c40','#244b38','#4c754a','#6c8451','#8ca35c','#b39b71','#d7bd89'],
 mediterranean:['#52694b','#365d42','#6d8159','#91a270','#b8b880','#bfa47c','#e0c99f'],
 desert:['#bda06e','#997d56','#c9aa77','#e0c28c','#ecd6a1','#ad8a58','#dfc392'],
 snow:['#b6ccd0','#8faeb8','#c7d9dc','#ecf1ea','#b6d1d5','#8d9da1','#d5d9d2'],
 swamp:['#364d4d','#263e45','#4b6664','#688475','#8b9d80','#7f8777','#a6a591'],
 pine:['#637b70','#3d6058','#779084','#a3b6aa','#cad5c3','#8d9da1','#d5d9d2'],
};
// Small pixel furniture is deliberately designed within each authoritative
// collision rectangle. Floors, motifs, window style and furnishings are tied to
// the building's purpose rather than an identical generic room.
function paintInteriorFixture(c,d,[tx,ty,w,h,type]){
 const x=tx*TILE,y=ty*TILE,ww=w*TILE,hh=h*TILE;
 const r=(color,a,b,l,t)=>rect(c,color,x+a,y+b,Math.max(0,Math.min(l,ww-a)),Math.max(0,Math.min(t,hh-b)));
 const wood=shade(d.trim,1.25),top=shade(d.wall,.8),dark=shade(d.trim,.63),gold=d.metal,accent=d.accent2;
 if(type!=='belfry-bell'){r('#19282199',2,6,ww-2,hh-2);r(dark,0,4,ww,hh-4);r(wood,1,0,ww-2,hh-7);r(top,3,2,ww-6,hh-12);r(shade(top,1.25),3,2,ww-6,2);}
 const center=ww/2,mid=hh/2;
 switch(type){
  case 'bed':r(dark,2,2,ww-4,hh-7);r('#ded8bc',4,3,ww-8,hh-12);r('#fff0db',6,4,ww-12,Math.min(12,hh-10));r(accent,5,Math.min(14,hh/2),ww-10,Math.max(6,hh-19));r(gold,7,hh-12,ww-14,2);break;
  case 'bunk':
   r(dark,3,2,ww-6,hh-5);r('#d9d2b5',5,3,ww-10,7);r(accent,5,10,ww-10,Math.max(5,hh/2-12));r(gold,4,hh/2-1,ww-8,2);
   r('#ddcfb2',5,hh/2+3,ww-10,7);r(d.accent,5,hh/2+10,ww-10,Math.max(3,hh/2-14));r(gold,4,hh-4,ww-8,2);
   for(const a of [6,ww-10])r(wood,a,2,3,hh-4);for(let b=6;b<hh-4;b+=6)r(gold,ww-10,b,6,2);break;
  case 'hammock':
   r(dark,3,5,3,hh-7);r(dark,ww-6,5,3,hh-7);r(gold,5,7,4,3);r(gold,ww-10,7,4,3);
   poly(c,shade(accent,.72),[[x+7,y+8],[x+ww/2,y+hh/2],[x+ww-7,y+8],[x+ww-10,y+hh/2+9],[x+ww/2,y+hh-6],[x+10,y+hh/2+9]]);
   poly(c,shade(accent,1.14),[[x+7,y+8],[x+ww/2,y+hh/2],[x+ww-7,y+8],[x+ww/2,y+hh/2+3]]);
   for(let a=11;a<ww-9;a+=7)r(gold,a,Math.round(hh/2+5-Math.abs(a-center)*.12),2,4);break;
  case 'planter':
   r('#624d34',2,2,ww-4,hh-4);r('#78633c',4,4,ww-8,hh-10);for(let a=8;a<ww-6;a+=10)for(const b of [8,Math.max(10,hh-10)]){r('#394a31',a-3,b-2,6,5);r('#628d4b',a-2,b-4,4,4);r('#9eb86c',a,b-5,2,3)}break;
  case 'pantry':
   r(wood,2,2,ww-4,hh-5);r(dark,3,hh/2,ww-6,2);
   for(let a=5;a<ww-5;a+=13){r('#a17e48',a,3,10,Math.max(5,hh/2-6));r('#ddbd82',a+1,4,8,3);r('#986f42',a,hh/2+3,9,Math.max(3,hh/2-8));r('#f0d7a2',a+2,hh/2+4,5,3)}break;
  case 'scrolls':
   r(dark,2,2,ww-4,hh-4);for(let a=6;a<ww-6;a+=9){r('#c0a477',a,4,6,hh-9);r('#efe0b3',a+1,5,4,hh-12);r('#8c6454',a+1,hh/2,4,2);r('#90724d',a-1,3,8,2)}break;
  case 'reading-desk':
   r(wood,3,3,ww-6,hh-8);r('#dbc9a1',center-15,5,30,hh-13);r('#8e7351',center-1,5,2,hh-13);
   for(let a=-11;a<=9;a+=19)for(let b=10;b<hh-11;b+=4)r('#8e7462',center+a,b,8,1);
   r('#5d4735',5,8,3,6);r('#e4ddab',ww-10,5,3,9);r('#ffcb67',ww-10,3,2,3);break;
  case 'basin':
   if(d.theme==='underroot'){
    r('#354c45',0,2,ww,hh-2);r('#617e61',3,4,ww-6,hh-7);
    r('#244a54',7,7,ww-14,hh-15);r('#3b7470',9,10,ww-18,hh-20);
    for(let a=9;a<ww-9;a+=13){r('#8fa8a3',a,11,7,1);r('#a18cbd',a+2,hh-12,4,2)}
    for(let a=3;a<ww-3;a+=18){r('#7b9869',a,4,8,3);r('#547951',a+2,hh-5,7,3)}
    break;
   }
   r('#6c6e61',0,1,ww,hh-1);r('#b3b49e',2,2,ww-4,hh-5);r('#35656a',5,5,ww-10,hh-11);r('#4e9291',7,7,ww-14,hh-16);
   for(let a=9;a<ww-9;a+=13)for(let b=9;b<hh-10;b+=10){r('#73b5ad',a,b,7,1);r('#497a7f',a+3,b+2,5,1)}
   r('#d3c7a0',2,2,ww-4,2);r('#587477',5,hh-8,ww-10,2);break;
  case 'cistern-platform':
   r('#88806a',2,3,ww-4,hh-8);for(let a=5;a<ww-5;a+=10){r('#c6b08a',a,5,8,hh-13);r('#4d7c77',a+2,hh/2-2,4,4)}r('#7d694e',2,hh-5,ww-4,3);break;
  case 'telescope':
   r(dark,center-2,hh/2+3,5,hh/2-6);poly(c,'#767061',[[x+center,y+hh/2+6],[x+center-12,y+hh-5],[x+center-8,y+hh-5],[x+center+2,y+hh/2+7]]);
   poly(c,'#767061',[[x+center,y+hh/2+6],[x+center+10,y+hh-5],[x+center+14,y+hh-5],[x+center+2,y+hh/2+7]]);
   poly(c,'#a98b4b',[[x+center-10,y+hh/2+2],[x+center+9,y+4],[x+center+15,y+8],[x+center-5,y+hh/2+7]]);
   poly(c,'#576b70',[[x+center+9,y+4],[x+center+15,y+8],[x+center+18,y+5],[x+center+12,y+2]]);r(gold,center-13,hh/2,5,5);break;
  case 'orrery':{
   const rr=Math.min(center-4,mid-4),cy=y+mid,cx=x+center;for(let b=-rr;b<=rr;b+=2)for(let a=-rr;a<=rr;a+=2){const m=Math.hypot(a,b);if(m>rr)continue;r(m>rr-3?'#8a784d':m>rr-6?'#c4ad69':m<5?'#f2cf79':'#4b5960',center+a,mid+b,2,2)}
   for(let j=0;j<3;j++){const rad=(j+1)*rr/4;for(let k=0;k<40;k++){const a=k*Math.PI/20;r('#ad975c',center+Math.cos(a)*rad,mid+Math.sin(a)*rad,2,1)}const a=j*2+.5;r(['#a9cae3','#d5a35c','#8ab09a'][j],center+Math.cos(a)*rad-2,mid+Math.sin(a)*rad-2,5,5)}break}
  case 'bar':case 'table':case 'council':case 'desk':case 'map-table':
   r(wood,3,3,ww-6,hh-8);r(shade(top,1.08),4,4,ww-8,hh-12);
   if(type==='map-table'||type==='desk'||type==='council'){r('#e9d7ab',center-13,5,26,Math.min(20,hh-12));r('#6d8967',center-9,8,6,6);r('#a87150',center-2,13,11,2);r('#c4a773',center-10,17,18,1);r('#403a38',center+12,6,2,9)}
   else for(let a=8;a<ww-7;a+=18){r('#cab493',a,5,10,8);r('#604a35',a+3,7,4,3);r('#b68a4b',a+11,4,4,7);r('#f1d18e',a+12,3,2,2)}break;
  case 'forge':case 'hearth':r('#55534c',2,2,ww-4,hh-9);r('#292f2a',4,4,ww-8,hh-14);for(let a=7;a<ww-7;a+=7){r('#b04c2c',a,Math.max(4,hh/2-5),5,Math.min(8,hh/2));r('#ffca63',a+1,Math.max(3,hh/2-8),3,5);r('#fff2a2',a+1,Math.max(3,hh/2-9),1,3)}r('#83786b',3,hh-9,ww-6,3);break;
  case 'anvil':r('#493e31',center-13,hh-10,26,6);r('#535c59',center-7,7,14,Math.max(7,hh-13));r('#b2b7b0',center-16,4,32,6);r('#797e77',center-19,8,34,4);break;
  case 'ore':case 'icebox':case 'crate':case 'supply':case 'chest':case 'barrel':case 'basket':case 'net':
   for(let a=4;a<ww-6;a+=14){r(type==='icebox'?'#97bab5':shade(wood,.9),a,3,10,hh-11);r(type==='icebox'?'#d2e6d8':top,a+1,4,8,3);r(dark,a+1,mid,8,2);r(gold,a+3,mid-1,3,4);if(type==='ore')r('#9eaba1',a+1,4,6,5);if(type==='net')r('#ddd1a6',a,8,7,1)}break;
  case 'pew':r('#563c29',0,2,ww,hh-3);r('#996744',1,1,ww-2,5);r('#d5a46e',2,2,ww-4,2);r('#6b4831',3,7,ww-6,Math.max(2,hh-10));r('#b38457',4,8,ww-8,2);break;
  case 'altar':case 'throne':case 'reliquary':case 'candle':case 'banner':
   r(type==='altar'||type==='reliquary'?'#b1a992':accent,3,4,ww-6,hh-12);r(gold,4,5,ww-8,2);
   if(type==='throne'){r(accent,center-14,3,28,hh-8);r(gold,center-16,3,3,hh-11);r(gold,center+13,3,3,hh-11)}
   else if(type==='pew')r(dark,4,hh-11,ww-8,4);
   else for(let a=8;a<ww-6;a+=14){r('#8d673d',a,7,5,Math.max(4,hh-16));r('#fff1ab',a+1,5,3,4);r('#f3a950',a+2,3,1,3)}
   break;
  case 'belfry-bell':{
   // Timber yoke and a large cast bronze bell, resting above the aisle.
   const cx=x+ww/2,cy=y+hh/2;
   // Open timber frame above a low cut-corner stone base. Ground is
   // visible beyond the bell; the posts have distinct side faces.
   poly(c,'#4e5d5b',[[x+2,y+15],[x+14,y+3],[x+ww-14,y+3],[x+ww-2,y+15],[x+ww-2,y+hh-12],[x+ww-14,y+hh-2],[x+14,y+hh-2],[x+2,y+hh-12]]);
   poly(c,'#a5a89a',[[x+4,y+14],[x+14,y+5],[x+ww-14,y+5],[x+ww-4,y+14],[x+ww-4,y+hh-14],[x+ww-14,y+hh-8],[x+14,y+hh-8],[x+4,y+hh-14]]);
   for(let yy=y+14;yy<y+hh-12;yy+=8)rect(c,'#949b8d',x+8,yy,ww-16,1);
   // Cast shadow from the bell's rim, separate from the yoke itself.
   poly(c,'#67736a',[[cx-30,cy+23],[cx+32,cy+23],[cx+40,cy+29],[cx+26,cy+34],[cx-25,cy+34],[cx-39,cy+29]]);
   for(const dx of [-ww/2+14,ww/2-15]){
    rect(c,'#53625c',cx+dx-9,y+hh-16,18,12);rect(c,'#bcaf8d',cx+dx-8,y+hh-17,16,4);
    rect(c,'#514538',cx+dx-5,y+3,10,hh-17);rect(c,'#947d57',cx+dx-4,y+3,5,hh-18);rect(c,'#ba9c68',cx+dx-4,y+3,2,hh-20);
   }
   rect(c,'#5e4b37',cx-52,y+4,104,10);rect(c,'#b49a67',cx-50,y+5,100,3);rect(c,'#765837',cx-48,y+12,96,3);
   rect(c,'#7b6543',cx-8,y+13,16,6);
   poly(c,'#65533d',[[cx-13,y+18],[cx+13,y+18],[cx+16,cy-12],[cx+20,cy+13],[cx+34,cy+22],[cx+34,cy+26],[cx-34,cy+26],[cx-34,cy+22],[cx-20,cy+13],[cx-16,cy-12]]);
   poly(c,'#b49a60',[[cx-11,y+19],[cx+9,y+19],[cx+15,cy+12],[cx+28,cy+21],[cx-29,cy+21],[cx-16,cy+12]]);
   poly(c,'#d8bb77',[[cx-7,y+20],[cx-3,y+20],[cx-9,cy+12],[cx-18,cy+19],[cx-25,cy+19],[cx-14,cy+12]]);
   rect(c,'#ddc180',cx-29,cy+20,58,3);rect(c,'#786142',cx-33,cy+25,66,4);
   poly(c,'#554b3d',[[cx-31,cy+29],[cx+31,cy+29],[cx+23,cy+34],[cx-23,cy+34]]);
   rect(c,'#836b47',cx-3,cy+30,6,5);rect(c,'#c1a364',cx-2,cy+34,4,2);
   // Thick stationary rope runs into the adjacent pulley.
   for(let yy=y+14;yy<y+hh-6;yy+=4){rect(c,'#bda983',cx+41,yy,3,4);rect(c,'#806f50',cx+41,yy+1,3,1)}
   break;
  }
  case 'rope-spool':{
   const cx=x+ww/2,cy=y+hh/2;rect(c,'#6c5439',cx-26,cy-11,52,25);rect(c,'#c0a478',cx-26,cy-13,52,5);
   for(let j=0;j<8;j++){const xx=cx-20+j*5;rect(c,'#bdab82',xx,cy-8,4,18);rect(c,'#e2cc9e',xx,cy-7,3,1)}
   rect(c,'#514839',cx-27,cy+9,54,5);break;
  }
  case 'prism':{
   // A single faceted lantern-glass prism on a bronze plinth.
   const cx=x+ww/2,cy=y+hh/2-4;
   rect(c,d.trim,cx-27,cy+9,54,10);rect(c,d.metal,cx-24,cy+9,48,2);
   poly(c,'#56888b',[[cx-18,cy+8],[cx-7,cy-18],[cx+13,cy-14],[cx+19,cy+8]]);
   poly(c,'#94cabd',[[cx-18,cy+8],[cx-7,cy-18],[cx-3,cy+8]]);
   poly(c,'#e5cb91',[[cx-7,cy-18],[cx+13,cy-14],[cx+5,cy-6],[cx-3,cy+8]]);
   poly(c,'#aa779d',[[cx+5,cy-6],[cx+13,cy-14],[cx+19,cy+8],[cx-3,cy+8]]);
   rect(c,'#f8edd1',cx-7,cy-15,2,9);break;
  }
  case 'fish-counter':for(let a=5;a<ww-9;a+=13){r('#576d6d',a,4,10,6);r('#a9cfcc',a,4,8,4);r('#d4d8bd',a+1,5,1,1);r('#334f4d',a+8,3,3,7)}break;
  case 'loom':case 'fabric':r('#523f38',3,3,ww-6,hh-11);for(let a=5;a<ww-4;a+=7){r([accent,d.accent,gold,'#ddd5b4'][a%4],a,5,5,hh-15);r(shade(gold,.7),a,Math.max(7,hh-12),4,1)}break;
  case 'plants':case 'herbs':
   for(let a=8;a<ww-6;a+=14){r('#876041',a-3,hh-14,9,7);leaf(c,x+a,y+hh-14,d.number*13+a,.6,true)}break;
  case 'books':case 'archive':case 'shelf':case 'weapons':case 'potions':case 'glass':case 'display':
   for(let a=5;a<ww-5;a+=9){const col=[d.accent,accent,'#bd8e4e','#829f88','#a3b9bc'][a%5];
    if(type==='weapons'){r('#c5c6b9',a+2,4,2,hh-12);r(gold,a,hh-14,6,2);r(dark,a+2,hh-12,2,5)}
    else if(type==='potions'||type==='glass'){r(gold,a+2,4,3,3);r(col,a,8,7,Math.max(4,hh-16));r('#eee2bd',a+1,9,1,3)}
    else {r(col,a,4,6,hh-12);r('#ead7ab',a+1,7,4,1)}
   }break;
  default:r(accent,3,4,ww-6,hh-12)
 }
}
function paintStoryStairs(c,z,d){
 for(const q of interactions(z.id).filter(q=>q.stair)){
  const x=q.x,y=q.y,up=q.levelDelta!==undefined?q.levelDelta>0:q.direction!=='south';
  // Walkable threshold with stone stair treads, a dark recess and bronze rail.
  rect(c,shade(d.trim,.55),x-20,y-24,40,25);
  rect(c,d.trim,x-17,y-23,34,22);rect(c,shade(d.floor,1.08),x-14,y-20,28,18);
  for(let i=0;i<5;i++){const yy=y-20+i*4;rect(c,shade(d.floor,up?.68+i*.10:1.1-i*.09),x-14,yy,28,3);rect(c,d.metal,x-14,yy,28,1)}
  for(const xx of [x-19,x+16]){rect(c,d.trim,xx,y-28,3,25);rect(c,d.metal,xx,y-28,3,3)}
  // The arrows describe the actual floor delta rather than the direction
  // of the player's keyboard input (both stairs may face north).
  const ay=y-12;rect(c,'#3a3325',x-5,ay-6,10,12);
  poly(c,'#f0d78e',up?[[x,ay-5],[x+4,ay],[x+2,ay],[x+2,ay+4],[x-2,ay+4],[x-2,ay],[x-4,ay]]:[[x,ay+5],[x+4,ay],[x+2,ay],[x+2,ay-4],[x-2,ay-4],[x-2,ay],[x-4,ay]]);
  rect(c,'#e0bd76',x-2,y-28,4,2);
 }
}
function paintSpiral(c,z,d){
 rect(c,'#151e1c',0,0,COLS*TILE,ROWS*TILE);
 rect(c,'#34413c',80,80,480,336);rect(c,'#222d29',85,85,470,326);
 // Blocked central shaft and the void between successive rises. The actual path
 // follows the winding stone steps, rather than letting players cross the void.
 const walk=(x,y)=>z.paths.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);
 for(let ty=5;ty<=25;ty++)for(let tx=5;tx<=34;tx++){
  const x=tx*TILE,y=ty*TILE;
  if(walk(tx,ty)){
   const level=ty>=22?0:tx>=28?1:ty<=9?2:tx<=11?3:ty>=18?4:5;
   const floor=shade(d.floor,.74+level*.075);
   rect(c,floor,x,y,16,16);
   for(let step=0;step<4;step++){const vertical=ty>=22||ty<=9||ty>=18&&tx<24&&tx>11;
    rect(c,shade(floor,.48),x+(vertical?step*4:0),y+(vertical?0:step*4),vertical?1:16,vertical?16:1);
    rect(c,shade(floor,1.4),x+(vertical?step*4+1:0),y+(vertical?0:step*4+1),vertical?1:16,vertical?16:1);
   }
   for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])if(!walk(tx+dx,ty+dy)){
    const bx=x+(dx>0?14:0),by=y+(dy>0?14:0);rect(c,'#131f1c',bx-(dx<0?2:0),by-(dy<0?2:0),dx?4:16,dy?4:16);rect(c,d.trim,bx,by,dx?3:16,dy?3:16);rect(c,d.metal,bx,by,dx?1:16,dy?1:16)
   }
  }else{
   rect(c,shade(d.trim,.67),x,y,16,16);rect(c,shade(d.trim,.83),x+1,y+1,14,14);
   if((tx+ty*3)%8===0)rect(c,shade(d.trim,.96),x+3,y+3,5,2);
  }
 }
 for(const [x,y] of [[456,364],[456,156],[208,140],[168,284],[328,300],[360,250]]){
  rect(c,'#c39f5030',x-16,y-20,32,25);rect(c,'#dcae4a35',x-9,y-15,18,17);rect(c,'#6e5639',x-2,y-9,4,12);rect(c,'#e2b961',x-4,y-13,8,7);rect(c,'#fff2ab',x-1,y-12,2,5)
 }
 paintStoryStairs(c,z,d);
}

// Exposed masonry/timber follows the authoritative walkable tile union. The
// dark cut-away void makes every footprint legible at a glance; new edges
// have the same pixel detail as the original straight room walls.
function paintRoomEdges(c,d){
 const floor=(x,y)=>interiorContainsTile(d,x,y),voidColor='#112820';
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(!floor(x,y))rect(c,voidColor,x*TILE,y*TILE,TILE,TILE);
 for(let y=3;y<28;y++)for(let x=3;x<37;x++){
  if(floor(x,y))continue;
  const px=x*TILE,py=y*TILE,n=floor(x,y-1),s=floor(x,y+1),w=floor(x-1,y),e=floor(x+1,y);
  if(s){ // visible rear wall face, outside the actual room floor
   rect(c,shade(d.trim,.52),px,py+1,16,15);rect(c,d.wall,px,py+4,16,10);
   rect(c,shade(d.wall,1.2),px,py+3,16,2);rect(c,d.trim,px,py+13,16,3);
   if((x+d.number)%4===1){rect(c,d.trim,px+4,py+5,8,7);rect(c,shade(d.accent,1.25),px+5,py+6,6,5);rect(c,d.metal,px+8,py+6,1,5)}
  }
  if(n){rect(c,shade(d.trim,.5),px,py,16,5);rect(c,d.trim,px,py,16,2);rect(c,shade(d.trim,.78),px,py+5,16,1)}
  if(w){rect(c,shade(d.trim,.58),px,py,5,16);rect(c,d.trim,px,py,2,16);rect(c,shade(d.wall,.85),px+2,py,2,16)}
  if(e){rect(c,shade(d.trim,.58),px+11,py,5,16);rect(c,d.trim,px+14,py,2,16);rect(c,shade(d.wall,.85),px+12,py,2,16)}
 }
}
export function roomLampPositions(d){
 const lighting=interiorLighting(d),floor=(x,y)=>interiorContainsTile(d,x,y),lights=[];
 // Sconces sit on north and side walls, never along the doorway or a service
 // counter. Distinct spacing gives great halls an airy, bright atmosphere.
 for(let y=5;y<=25;y++)for(let x=5;x<=34;x++){
  if(!floor(x,y))continue;
  const north=!floor(x,y-1),west=!floor(x-1,y),east=!floor(x+1,y),space=lighting.spacing;
  if(!north&&!west&&!east)continue;
  if(north&&(x+d.number)%space===1)lights.push({x:x*16+8,y:y*16+10});
  else if((east||west)&&(y+d.number)%space===2&&y<23)lights.push({x:x*16+(west?5:11),y:y*16+8});
 }
 return {lighting,lights:lights.filter((p,i,list)=>list.slice(0,i).every(q=>Math.hypot(q.x-p.x,q.y-p.y)>40)).slice(0,12)};
}
function paintRoomGlow(c,d,{lighting,lights}){
 // Low-opacity, tiled pools avoid blurry effects and retain pixel character.
 const {color,strength,radius}=lighting,alpha=n=>Math.round(Math.max(0,Math.min(1,n))*255).toString(16).padStart(2,'0');
 for(const p of lights)for(let dy=-radius;dy<=radius;dy+=6)for(let dx=-radius;dx<=radius;dx+=6){
  const distance=Math.hypot(dx,dy),x=p.x+dx,y=p.y+dy;
  if(distance>=radius||!interiorContainsTile(d,Math.floor(x/TILE),Math.floor(y/TILE)))continue;
  const opacity=(1-distance/radius)**1.8*strength*.24;rect(c,color+alpha(opacity),x-2,y-2,6,6)
 }
}
function paintRegionalLamps(c,d,{lighting,lights}){
 const {style,color}=lighting;
 for(const {x,y} of lights){
  const r=(col,a,b,w,h)=>rect(c,col,x+a,y+b,w,h);
  r('#222e28',-5,-5,11,13);
  if(style==='crystal-lantern'){
   r('#3b5962',-4,-9,8,14);poly(c,'#497682',[[x-5,y-6],[x,y-12],[x+5,y-6],[x+4,y+4],[x-4,y+4]]);poly(c,color,[[x-3,y-5],[x,y-9],[x+3,y-5],[x+2,y+2],[x-2,y+2]]);r('#eefcff',-1,-5,2,6);r('#c7d2c9',-5,4,10,2);
  }else if(style==='brass-brazier'){
   r('#744421',-2,-7,4,13);r('#b27a38',-7,0,14,3);r('#e1ad5e',-6,-1,12,2);r('#825333',-5,3,10,4);poly(c,'#e98842',[[x-5,y-1],[x-2,y-8],[x+1,y-4],[x+3,y-10],[x+6,y-1]]);r(color,-1,-6,3,5);r('#ffe6a0',1,-4,1,3);
  }else if(style==='reed-lamp'){
   r('#5a4f50',-1,-10,2,17);r('#886c72',-5,-8,10,2);r('#746687',-4,-6,8,11);r(color,-2,-5,4,8);r('#efddff',-1,-3,2,4);r('#b38899',-5,5,10,2)
  }else if(style==='bamboo-lamp'){
   r('#574b2f',-1,-11,2,18);r('#8a713e',-5,-9,10,3);r('#586b3c',-5,-6,10,12);r(color,-3,-5,6,9);r('#908851',-3,-6,1,12);r('#908851',3,-6,1,12);r('#d6c77a',-6,5,12,2)
  }else if(style==='harbor-lantern'){
   r('#806240',-2,-12,4,5);r('#564431',-5,-8,10,14);r('#b98c50',-6,-9,12,2);r(color,-3,-6,6,9);r('#fff3cb',-1,-5,2,7);r('#665039',-1,-7,1,11);r('#9d7544',-6,4,12,3)
  }else {
   r('#64533a',-2,-8,4,15);r('#434d45',-5,-4,10,4);poly(c,'#d58b45',[[x-4,y-4],[x-2,y-10],[x+1,y-7],[x+3,y-12],[x+5,y-4]]);r(color,-1,-8,3,4);r('#fff0bb',0,-7,1,3);r('#768076',-3,2,6,3)
  }
 }
}
function paintInterior(c,z){
 const d=interiorDesign(z),W=COLS*TILE,H=ROWS*TILE,r=rng(901+d.number*7823);
 if(z.storyStyle==='spiral'){paintSpiral(c,z,d);return}
 const shaped=d.shape&&d.shape!=='rectangle',lampPlan=roomLampPositions(d);
 rect(c,'#112820',0,0,W,H);rect(c,shade(d.trim,.56),65,63,510,360);rect(c,d.wall,80,78,480,330);rect(c,d.floor,80,110,480,299);
 if(d.material==='stone'||d.material==='mosaic'){for(let y=110;y<408;y+=16)for(let x=80;x<560;x+=16){const tint=.94+r()*.13;rect(c,shade(d.floor,tint),x,y,15,15);rect(c,shade(d.floor,.79),x,y+15,16,1);if(d.material==='mosaic'&&(x/16+y/16+d.number)%4===0)rect(c,shade(d.accent,.9),x+6,y+6,3,3)}}
 else for(let y=110;y<408;y+=d.material==='bamboo'?6:9){rect(c,shade(d.floor,.8),80,y,480,1);for(let x=80+(d.material==='bamboo'?0:Math.floor(r()*17));x<560;x+=d.material==='bamboo'?39:32){rect(c,shade(d.floor,.88),x,y,1,7);rect(c,shade(d.floor,1.15),x+2,y+2,Math.min(20,558-x),1)}}
 rect(c,d.wall,80,78,480,32);rect(c,shade(d.wall,1.18),82,78,476,5);rect(c,d.trim,80,108,480,3);rect(c,d.trim,80,110,5,298);rect(c,d.trim,555,110,5,298);
 for(let x=104;x<540;x+=d.wallStyle%2?82:66){
  if(d.layout==='nave'){const col=['#6e9c9a','#a76b69','#d9bf7e','#6c90a9'][Math.floor(x/66)%4];poly(c,d.trim,[[x,107],[x,89],[x+10,81],[x+20,89],[x+20,107]]);poly(c,col,[[x+3,104],[x+3,90],[x+10,85],[x+17,90],[x+17,104]]);poly(c,'#eedaa1',[[x+10,88],[x+14,95],[x+10,102],[x+6,95]])}
  else if(d.wallStyle===0||d.wallStyle===2){rect(c,d.trim,x,86,19,20);rect(c,shade(d.accent,1.45),x+3,89,13,13);rect(c,d.metal,x+8,89,2,13);rect(c,d.metal,x+3,95,13,1)}
  else if(d.wallStyle===1){rect(c,d.trim,x,84,27,22);rect(c,d.accent2,x+2,87,23,17);poly(c,d.accent,[[x+2,103],[x+13,109],[x+25,103]]);rect(c,d.metal,x+11,89,4,12)}
  else{rect(c,d.trim,x,85,26,20);rect(c,shade(d.wall,1.12),x+3,88,20,13);rect(c,d.accent,x+7,91,12,6);rect(c,d.metal,x+12,89,2,10)}
 }
 // Distinct floor zones: not every building has a central carpet. Workshops,
 // markets, temples, libraries and lodging each have their own visual layout.
 const kind=z.building.kind,theme=d.theme;
 const rug=(x,y,w,h,col,pattern=0)=>{
  rect(c,shade(col,.65),x,y,w,h);rect(c,d.metal,x+2,y+2,w-4,h-4);rect(c,col,x+5,y+5,w-10,h-10);
  if(pattern===0)for(let yy=y+9;yy<y+h-10;yy+=17)for(let xx=x+10;xx<x+w-8;xx+=18){rect(c,shade(col,1.32),xx,yy,4,4);rect(c,d.metal,xx+1,yy+1,2,2)}
  if(pattern===1)for(let yy=y+10;yy<y+h-9;yy+=14){rect(c,shade(col,1.3),x+8,yy,w-16,2);rect(c,d.metal,x+w/2-3,yy+4,6,2)}
  if(pattern===2)for(let yy=y+10;yy<y+h-12;yy+=22){poly(c,d.metal,[[x+8,yy],[x+17,yy+8],[x+8,yy+16]]);poly(c,d.metal,[[x+w-8,yy],[x+w-17,yy+8],[x+w-8,yy+16]])}
 };
 if(theme==='forge'||theme==='frostforge'||theme==='glassworks'){for(const x of [98,400]){rect(c,shade(d.trim,.85),x,132,141,215);for(let yy=134;yy<345;yy+=16)for(let xx=x+2;xx<x+139;xx+=16){rect(c,shade(d.floor,.72+r()*.2),xx,yy,15,15);rect(c,shade(d.floor,.57),xx,yy+15,15,1)}}rect(c,shade(d.trim,.75),292,119,56,246);rect(c,d.metal,292,119,2,246);rect(c,d.metal,347,119,2,246)}
 else if(d.layout==='nave'){
  const carpet=theme==='crystal'?'#536580':'#794a47';poly(c,d.trim,[[293,110],[293,89],[320,70],[347,89],[347,110]]);poly(c,theme==='crystal'?'#629ca4':'#7a9c95',[[297,107],[297,90],[320,75],[343,90],[343,107]]);poly(c,'#e1bb7d',[[320,81],[330,93],[320,104],[310,93]]);poly(c,'#ad7775',[[299,92],[308,93],[316,105],[299,105]]);poly(c,'#7fabc1',[[341,92],[332,93],[324,105],[341,105]]);rect(c,shade(d.trim,.85),244,111,152,41);rect(c,shade(d.wall,1.1),245,112,150,34);rug(285,160,70,223,carpet,1);
  for(const side of [100,540])for(let y=160;y<=356;y+=48){rect(c,shade(d.trim,.75),side-5,y-7,10,15);rect(c,d.wall,side-3,y-6,6,11);rect(c,d.metal,side-5,y-7,10,2)}
 }else if(z.storyStyle==='dungeon'||z.storyStyle==='crypt'){
  if(z.storyStyle==='crypt'){for(const side of [128,448])for(const y of [144,225,315]){rect(c,d.trim,side-16,y-9,32,20);rect(c,shade(d.wall,.92),side-13,y-7,26,15);rect(c,d.metal,side-9,y-4,18,2)}}
  for(const side of [100,540])for(const y of [145,245,345]){rect(c,'#d1a35a15',side-19,y-17,38,35);rect(c,'#e2b25e24',side-11,y-12,22,25);rect(c,d.trim,side-4,y,8,12);rect(c,'#b27a43',side-2,y-7,4,9);rect(c,'#ffdb8b',side-1,y-10,2,6)}
 }else if(kind==='temple'){
  const cy=268;for(let y=cy-53;y<=cy+53;y+=5)for(let x=320-53;x<=320+53;x+=5){const radius=Math.hypot(x-320,y-cy);if(radius>53)continue;rect(c,radius>48?d.metal:radius>40?d.accent:radius>34?shade(d.wall,.92):radius>27?d.metal:shade(d.accent,1.14),x,y,5,5)}
  for(const [x,y] of [[319,cy-33],[319,cy+28],[286,cy],[348,cy]])rect(c,d.metal,x-3,y-2,7,5);
  poly(c,d.metal,[[320,cy-19],[324,cy-4],[340,cy],[324,cy+4],[320,cy+19],[316,cy+4],[300,cy],[316,cy-4]]);
  rug(102,156,55,184,d.accent2,d.rugPattern%3);rug(483,156,55,184,d.accent2,(d.rugPattern+1)%3)
 }else if(['planetarium','moon-spire'].includes(z.storyStyle)){
  // A celestial chamber, not a second ordinary library. Tiled metal
  // circles, tiny constellations and a zodiac compass surround the orrery.
  const cx=320,cy=248;
  for(let yy=cy-92;yy<cy+92;yy+=3)for(let xx=cx-92;xx<cx+92;xx+=3){const rr=Math.hypot(xx-cx,yy-cy);if(rr>90||rr<11)continue;
   const ring=[22,39,58,78,89].some(q=>Math.abs(rr-q)<1.5),col=ring?d.metal:shade(d.floor,.77);rect(c,col,xx,yy,3,3)}
  for(let j=0;j<12;j++){const a=j*Math.PI/6,x=cx+Math.cos(a)*74,y=cy+Math.sin(a)*74;poly(c,d.metal,[[x,y-5],[x+4,y],[x,y+5],[x-4,y]]);rect(c,'#ded7a9',x-1,y-1,2,2)}
  for(const [x,y] of [[155,160],[192,189],[166,211],[448,150],[480,178],[451,202],[215,323],[190,347],[437,329]]){rect(c,'#e1dbb7',x-2,y,5,1);rect(c,'#e1dbb7',x,y-2,1,5)}
 }else if(z.storyStyle==='cistern'){
  // Moist stone causeways and blue inlays flank the three solid reservoirs.
  for(const [x,y,w,h] of [[246,175,148,62],[88,205,112,120],[440,205,112,120]]){rect(c,shade(d.trim,.7),x-3,y-3,w+6,h+6);rect(c,shade(d.floor,1.1),x,y,w,h);for(let a=1;a<w;a+=8){rect(c,'#658980',x+a,y+2,5,2);rect(c,'#658980',x+a,y+h-4,5,2)}}
  for(let y=198;y<=366;y+=12){rect(c,'#c5b48c',292,y,56,3);rect(c,'#55837d',303,y+1,34,1)}
 }else if(z.storyStyle==='foundry'){
  const x=104,y=108;rect(c,'#584b3e',x,y,230,151);for(let yy=y+5;yy<y+150;yy+=12)for(let xx=x+5;xx<x+225;xx+=15){rect(c,shade(d.floor,.78+r()*.22),xx,yy,14,11);if((xx+yy)%17===0)rect(c,'#c27a43',xx+2,yy+2,2,2)}
  for(const xx of [260,365]){rect(c,'#c6a06b',xx,190,5,112);rect(c,'#604d3e',xx+2,190,2,112)}
 }else if(z.storyStyle==='harbor-belfry'){
  // Brass inlays and beams mark the floor; open lancet windows face sea and sky.
  for(const [i,x] of [267,320,373].entries()){
   const sea=['#9dc2c7','#83babd','#abbfc8'][i];
   rect(c,d.trim,x-22,90,44,6);rect(c,'#d2ccaf',x-20,90,40,2);rect(c,sea,x-20,94,40,2);
  }
  for(const x of [184,456]){rect(c,'#68736b',x-3,204,6,96);rect(c,'#d1b883',x-3,204,2,96)}
  for(let r=0;r<3;r++){const k=26+r*14;poly(c,r%2?'#a99d80':'#627b79',[[320-k,326],[320,305-r*9],[320+k,326],[320,347+r*9]])}
  poly(c,'#d7c399',[[320,317],[329,326],[320,335],[311,326]]);
 }else if(z.storyStyle==='underroot'){
  // Root threads follow the natural forked room. These are flat floor
  // markings, not an additional wall or obstacle.
  const roots=[[[134,100],[149,175],[202,206],[249,258],[302,302],[320,370]],[[506,100],[491,169],[438,208],[391,258],[338,302],[320,370]],[[168,277],[231,285],[282,325]],[[472,277],[410,289],[358,325]]];
  for(const branch of roots)for(let i=1;i<branch.length;i++){
   const [a,b]=branch[i-1],[x,y]=branch[i],n=Math.ceil(Math.hypot(x-a,y-b)/3);
   for(let j=0;j<=n;j++){const px=a+(x-a)*j/n,py=b+(y-b)*j/n;rect(c,'#415648',px-3,py-2,6,5);rect(c,'#6c7955',px-2,py-2,3,2)}
  }
  // Moss patches and tiny pale fungi tucked near the banks.
  for(const [i,[x,y]] of [[128,185],[226,181],[415,180],[497,180],[156,290],[479,290],[258,352],[382,352]].entries()){
   rect(c,'#768f61',x-10,y+5,21,4);rect(c,'#698159',x-5,y+1,11,6);
   for(let j=0;j<3;j++){const xx=x-6+j*6,yy=y-(j%2)*3;rect(c,'#5e7162',xx,yy,2,6);rect(c,i%2?'#ceb3b8':'#b7ccc0',xx-2,yy-2,6,3);rect(c,'#f0e8c2',xx,yy-2,2,1)}
  }
 }else if(z.storyStyle==='prism-gallery'){
  // Faceted stone mosaic and jewelled panes, unique to the glassmakers’ loft.
  const cx=320,cy=243,glass=['#79b9af','#dcaa78','#b18bb8','#6f9ebc'];
  for(let i=0;i<4;i++){
   const a=i*Math.PI/2,px=cx+Math.cos(a)*57,py=cy+Math.sin(a)*36;
   poly(c,d.trim,[[px,py-24],[px+26,py],[px,py+24],[px-26,py]]);
   poly(c,glass[i],[[px,py-19],[px+21,py],[px,py+19],[px-21,py]]);
   poly(c,shade(glass[i],1.22),[[px,py-17],[px,py],[px-19,py]]);
  }
  poly(c,d.metal,[[cx,cy-19],[cx+22,cy],[cx,cy+19],[cx-22,cy]]);
  poly(c,d.floor,[[cx,cy-15],[cx+18,cy],[cx,cy+15],[cx-18,cy]]);
  for(let i=0;i<4;i++){
   const xx=284+i*19;
   rect(c,d.trim,xx-2,82,20,12);rect(c,glass[i],xx,84,16,8);rect(c,'#f1dfb1',xx+3,84,2,8);
  }
 }else if(z.storyStyle==='mosaic-vault'){
  rug(105,141,430,123,'#756478',2);for(let i=0;i<5;i++){const cy=166+i*38;poly(c,d.metal,[[320,cy-16],[336,cy],[320,cy+16],[304,cy]]);poly(c,d.accent2,[[320,cy-10],[330,cy],[320,cy+10],[310,cy]])}
 }else if(shaped&&(kind==='home'||kind==='inn'||kind==='study'||kind==='shop'||kind==='hall')){
  // Put the decor into the actual branches of the plan rather than repeating
  // two rugs in identical screen positions for every building.
  for(const [i,[tx,ty,w,h]] of d.footprint.entries()){
   const x=tx*16,y=ty*16,ww=w*16,hh=h*16,rw=Math.min(152,ww-22),rh=Math.min(112,hh-22);
   if(rw<38||rh<30)continue;
   const col=kind==='shop'?shade(d.accent2,.78):i%2?d.accent:d.accent2;
   rug(x+(ww-rw)/2,y+(hh-rh)/2,rw,rh,col,(d.rugPattern+i)%3);
  }
  if(d.shape==='octagonal'&&kind==='study'){
   const cx=320,cy=250;
   poly(c,d.trim,[[cx,cy-37],[cx+37,cy],[cx,cy+37],[cx-37,cy]]);
   poly(c,d.metal,[[cx,cy-31],[cx+31,cy],[cx,cy+31],[cx-31,cy]]);
   poly(c,d.accent,[[cx,cy-25],[cx+25,cy],[cx,cy+25],[cx-25,cy]]);
   for(const [dx,dy] of [[0,-22],[22,0],[0,22],[-22,0]])rect(c,d.metal,cx+dx-2,cy+dy-2,4,4);
  }
 }else if(kind==='inn'||kind==='home'){
  rug(101,145,160,104,d.accent2,d.rugPattern%3);rug(379,260,157,109,d.accent,(d.rugPattern+1)%3);
  rug(276,323,88,58,shade(d.accent,1.14),1);if(theme==='lantern'||theme==='winter'||theme==='lodge')rug(374,145,155,100,shade(d.accent,.88),2);
 }else if(kind==='shop'){
  const fish=theme==='fishmarket',potions=theme==='apothecary'||theme==='herbalist'||theme==='potions';
  for(const x of [101,386]){rect(c,shade(d.floor,fish?1.14:.83),x,129,151,224);for(let y=132;y<351;y+=18)for(let xx=x+3;xx<x+149;xx+=18){rect(c,shade(d.floor,.91+r()*.15),xx,y,17,17);if(fish||potions)rect(c,shade(d.wall,.9),xx+6,y+6,2,2)}}
  if(theme==='weaver'||theme==='rug-shop'||theme==='bazaar'||theme==='reed'){rug(106,171,126,75,d.accent2,0);rug(405,240,116,81,d.accent,2)}else rug(275,325,90,50,d.accent,1);
 }else if(kind==='study'){rug(96,163,158,186,shade(d.accent,.86),1);rug(386,163,158,186,d.accent2,0);rect(c,d.metal,273,140,94,2);rect(c,d.metal,273,367,94,2)}
 else{rug(224,143,192,238,d.accent,d.rugPattern%3);for(const x of [102,438])rug(x,208,100,149,d.accent2,2);poly(c,d.metal,[[320,155],[336,173],[320,191],[304,173]])}
 paintRoomGlow(c,d,lampPlan);
 // Cut-away walls with separate floor wings: their collision rectangles match the art.
 for(const [tx,ty,w,h] of d.partitions){const x=tx*TILE,y=ty*TILE;rect(c,shade(d.trim,.65),x,y,w*TILE,h*TILE);rect(c,d.wall,x+1,y+1,w*TILE-2,h*TILE-6);rect(c,shade(d.wall,1.2),x+1,y+1,w*TILE-2,3);rect(c,d.trim,x,y+h*TILE-4,w*TILE,4)}
 if(z.storyStyle==='dungeon'){
  for(const [tx,ty,w,h] of d.partitions)if(w>1){const x=tx*TILE,y=ty*TILE;rect(c,'#252f2c',x,y-3,w*TILE,8);for(let i=2;i<w*TILE;i+=7)rect(c,'#88928a',x+i,y-14,2,17)}
 }
 for(const f of d.fixtures)paintInteriorFixture(c,d,f);
 if(d.service){const {x,y}=d.service;rect(c,shade(d.accent,.7),x-12,y-9,24,13);rect(c,d.metal,x-12,y-9,24,1);rect(c,d.metal,x-12,y+3,24,1)}
 if(!z.story){rect(c,shade(d.trim,.65),294,397,52,12);rect(c,d.metal,295,395,50,3);rect(c,shade(d.wall,1.1),305,386,30,8)}paintStoryStairs(c,z,d);

 // Decorative wall-side ferns/pots, never across the walking/door aisle.
 if(z.storyStyle!=='dungeon'&&z.storyStyle!=='crypt')for(const x of [96,544]){const y=210+(d.index%3)*48;rect(c,d.trim,x-5,y,12,7);leaf(c,x,y,d.number*101+x,.75,true)}
 if(shaped)paintRoomEdges(c,d);
 // The caravan inn's upper gallery has a full-height bay wall behind the
 // panorama. It meets the north edge of the original cross-shaped floor;
 // every masonry pixel remains outside walkable space.
 if(theme==='lantern-gallery'){
  rect(c,'#503b2e',208,5,224,75);rect(c,'#c5a578',211,7,218,69);
  rect(c,'#e5cda0',212,8,216,4);
  for(const x of [211,419]){
   rect(c,'#866447',x,12,10,64);rect(c,'#b78d5e',x+1,14,3,58);
   rect(c,'#e2c695',x-1,12,12,4);rect(c,'#9d774e',x-1,71,12,5);
  }
  rect(c,'#755039',208,74,224,6);rect(c,'#d8b889',208,74,224,2);
  rect(c,'#9b774e',218,4,204,4);rect(c,'#e4c99a',222,4,196,1);
 }
 paintRegionalLamps(c,d,lampPlan);
}
// A collision-matched river follows a tiled, natural meander. Different biomes use
// different bank material and water colors; wooden bridges occupy only the accessible crossing.
function paintRiver(c,z,r){
 if(!z.water?.length)return;
 const swamp=z.biome==='swamp',snow=z.biome==='snow',desert=z.biome==='desert';
 const colors=swamp?['#35464a','#3e6966','#487e76','#85a592','#9d9a70']:snow?['#517986','#629da6','#71b4c3','#c4e4dd','#d7e7e4']:desert?['#355e64','#458b91','#65b9b6','#bfd9b4','#d6bd88']:['#244953','#397b7b','#499697','#8fc5b0','#978e66'];
 const wet=(x,y)=>within(z.water,x,y),onBridge=(x,y)=>within(z.bridges,x,y);
 for(const [tx,ty,w,h] of z.water)for(let cx=tx;cx<tx+w;cx++)for(let cy=ty;cy<ty+h;cy++){
  const x=cx*TILE,y=cy*TILE;
  // The surface is continuous; only a real bank gets a dark edge.
  rect(c,colors[2],x,y,16,16);
  // Darkened shallow edge and a 1px foam line instead of tiled grid lines.
  if(!wet(cx-1,cy)){rect(c,colors[0],x,y,3,16);rect(c,colors[3],x+3,y+1,1,14)}
  if(!wet(cx+1,cy)){rect(c,colors[0],x+13,y,3,16);rect(c,colors[3],x+12,y+1,1,14)}
  if(!wet(cx,cy-1)){rect(c,colors[0],x,y,16,3);rect(c,colors[3],x+1,y+3,14,1)}
  if(!wet(cx,cy+1)){rect(c,colors[0],x,y+13,16,3);rect(c,colors[3],x+1,y+12,14,1)}
  for(let j=0;j<3;j++)rect(c,colors[j===1?3:1],x+3+Math.floor(r()*8),y+4+Math.floor(r()*8),2+Math.floor(r()*4),1);
  // Pale stones and reeds on adjoining banks. Decorative low flora only, never on bridges.
  if(!onBridge(cx,cy))for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
   const bx=cx+dx,by=cy+dy;if(bx<=0||bx>=COLS-1||by<=0||by>=ROWS-1||wet(bx,by)||within(z.paths,bx,by)||onBridge(bx,by))continue;
   const xx=bx*TILE+7,yy=by*TILE+7;
   if(r()<.6){rect(c,'#445f50',xx-3,yy,7,3);rect(c,colors[4],xx-2,yy-1,5,2);rect(c,shade(colors[4],1.2),xx-1,yy-1,2,1)}
   if(r()<.48&&!snow){rect(c,'#416746',xx-1,yy-4,1,7);rect(c,'#68935d',xx+2,yy-6,1,8);rect(c,'#a8a66c',xx+2,yy-7,1,2);rect(c,'#729d5d',xx-3,yy-3,1,6)}
  }
 }
 for(const [tx,ty,w,h] of z.bridges){
  const x=tx*TILE,y=ty*TILE,ww=w*TILE,hh=h*TILE,vertical=z.ends?['north','south'].includes(z.ends?.[1]?.direction):h>=w;
  rect(c,'#263d34aa',x-2,y+2,ww+4,hh);
  const regional=bridgePixels(z,[tx,ty,w,h]);if(regional){for(const q of regional)rect(c,q.color,q.x,q.y,q.w,q.h);continue}
  rect(c,'#564535',x,y,ww,hh);rect(c,'#9a744d',x+2,y+2,ww-4,hh-4);
  if(vertical){
   for(let a=3;a<hh-2;a+=5){rect(c,'#604d39',x+2,y+a,ww-4,1);rect(c,'#c09b65',x+3,y+a+1,ww-6,1)}
   for(const xx of [x,x+ww-4]){rect(c,'#554235',xx,y,4,hh);rect(c,'#bd996b',xx+1,y+1,1,hh-2);for(let a=2;a<hh;a+=16){rect(c,'#49392d',xx-1,y+a,6,5);rect(c,'#d1af76',xx,y+a,4,2)}}
  }else{
   for(let a=3;a<ww-2;a+=5){rect(c,'#604d39',x+a,y+2,1,hh-4);rect(c,'#c09b65',x+a+1,y+3,1,hh-6)}
   for(const yy of [y,y+hh-4]){rect(c,'#554235',x,yy,ww,4);rect(c,'#bd996b',x+1,yy+1,ww-2,1);for(let a=2;a<ww;a+=16){rect(c,'#49392d',x+a,yy-1,5,6);rect(c,'#d1af76',x+a,yy,2,4)}}
  }
 }
}
// Distinct, low-scale scenery creates places worth noticing on the route instead of repetitive
// empty corridors. Standing objects match the small collision footprint in shared/map.js.
function paintLandmark(c,l,r,mineral=null){
 const x=l.x*TILE+8,y=l.y*TILE+10,p=(col,a,b,w,h)=>rect(c,col,x+a,y+b,w,h);
 if(l.kind==='lantern'){p('#26312a',-4,1,8,3);p('#5b4a36',-1,-19,3,20);p('#cfab69',-4,-19,9,3);p('#4c4538',-4,-17,9,11);p('#ffbc59',-2,-15,5,7);p('#fff1b5',0,-13,2,4);p('#9b7041',-5,-7,11,2)}else if(l.kind==='camp'){
  p('#3d5040',-16,-3,32,9);p('#927650',-15,-3,30,6);
  for(let i=0;i<9;i++){const a=i*Math.PI*2/9;p(i%2?'#6c6753':'#beb294',Math.round(Math.cos(a)*6)-2,Math.round(Math.sin(a)*4)-2,4,3)}
  p('#583827',-3,-2,6,2);p('#b76937',-2,-4,4,5);p('#e29d48',-1,-5,3,4);p('#f3d88a',0,-4,1,2);
  p('#775139',-13,0,7,3);p('#b48b58',-13,-1,7,1);p('#785843',8,-3,7,4);p('#a99f73',9,-3,5,2);
 }else if(l.kind==='ruins'){
  p('#37483e',-9,0,19,4);p('#726d59',-8,-9,4,11);p('#a6a184',-7,-8,2,9);p('#79715b',4,-9,4,11);p('#b1aa8c',5,-8,2,9);
  p('#6a6551',-7,-13,14,4);p('#aba388',-7,-13,14,2);p('#bcafa0',-5,-12,3,1);p('#3d7652',-8,-7,4,3);p('#8ca36e',-6,-8,2,1);p('#527450',3,-10,4,3);
 }else if(l.kind==='stones'){
  p('#395044',-8,0,17,3);p('#5b665f',-7,-4,14,6);p('#a5ab8a',-6,-5,12,2);p('#7e8875',-4,-10,8,5);p('#bdc1a2',-3,-10,6,1);p('#9ca692',-2,-14,4,5);
 }else if(l.kind==='crystal'){
  p(mineral?.base||'#4c7472',-9,1,18,3);poly(c,mineral?.left||'#66989e',[[x-7,y],[x-5,y-9],[x-2,y-15],[x+1,y-8],[x-1,y]]);poly(c,mineral?.face||'#a3d6ce',[[x-5,y-1],[x-2,y-15],[x-2,y-1]]);
  poly(c,mineral?.right||'#76a9af',[[x+1,y],[x+3,y-16],[x+7,y-11],[x+6,y]]);p(mineral?.shine||'#ebf4d8',3,-13,1,4);p(mineral?.edge||'#c4e6ce',-3,-8,2,2);
 }else if(l.kind==='fern'||l.kind==='reeds'){
  for(let i=0;i<7;i++){const a=-Math.PI+(i+1)*Math.PI/8,xx=Math.cos(a)*10,yy=Math.sin(a)*10;poly(c,i%2?'#326e43':'#56954c',[[x,y],[x+xx,y+yy],[x+xx+3,y+yy+3]]);p('#8ab76a',Math.round(xx*.7),Math.round(yy*.7),2,1)}
  p('#2b5e43',-2,0,5,3);
 }else if(l.kind==='oasis'){
  for(let i=0;i<4;i++){const a=(i-1.5)*7;p('#4f7850',a,-6-i%2*4,3,8);p('#8eac6d',a+1,-6-i%2*4,1,7);p('#d6bb7d',a-1,2,5,1)}
 }else{
  for(let i=0;i<12;i++){const a=Math.floor(r()*24)-12,b=Math.floor(r()*14)-9;p('#477849',a,b,1,3);p(['#e2c37b','#d68a8d','#d5dca4','#a6a2d7'][i%4],a-1,b-1,3,2);p('#f6edc2',a,b-1,1,1)}
 }
}
// Pixel-art channel ferry: the timber deck exactly matches the walkable tile cross.
// Moving waves are drawn by WorldScene under the ship, not on characters.
export function paintFerry(c,z){
 const r=rng(716),W=COLS*TILE,H=ROWS*TILE;
 rect(c,'#28676d',0,0,W,H);
 for(let y=0;y<H;y+=8)rect(c,['#28676d','#2b7276','#306f74','#337b7e'][Math.floor(y/8)%4],0,y,W,8);
 for(let i=0;i<470;i++){const x=r()*W,y=r()*H;rect(c,i%5===0?'#8ebcaa':'#347d7d',x,y,4+r()*12,1)}
 // Dark hull shadow, raised gunwales and deck boards.
 poly(c,'#23494e',[[62,205],[104,168],[536,168],[584,205],[584,278],[536,321],[104,321],[62,278]]);
 poly(c,'#493e34',[[71,207],[106,172],[534,172],[565,207],[565,277],[534,309],[106,309],[71,277]]);
 for(const [tx,ty,w,h] of z.paths){const x=tx*16,y=ty*16,ww=w*16,hh=h*16;rect(c,'#8d6b46',x,y,ww,hh);for(let yy=y+1;yy<y+hh;yy+=6){rect(c,'#b18b5d',x,yy,ww,5);rect(c,'#6f5239',x,yy+5,ww,1);for(let xx=x+(yy%12?13:0);xx<x+ww;xx+=32)rect(c,'#76583f',xx,yy,1,4)}}
 for(const [x,y,w] of [[112,168,416],[112,304,416],[80,200,34],[528,200,34],[80,276,34],[528,276,34]]){rect(c,'#493e33',x,y,w,5);rect(c,'#c59c67',x,y,w,2);for(let px=x+2;px<x+w;px+=22)rect(c,'#614b35',px,y-4,4,8)}
 // Main mast and canvas sail sit outside the central accessible boardwalk.
 rect(c,'#503c2b',315,62,10,111);rect(c,'#b99261',317,63,4,110);rect(c,'#654832',253,76,135,6);
 poly(c,'#e8d4a7',[[258,82],[378,82],[393,139],[245,139]]);poly(c,'#c2a883',[[258,82],[276,82],[257,139],[245,139]]);poly(c,'#f5e5b9',[[320,82],[350,82],[366,139],[321,139]]);
 rect(c,'#8b493d',293,54,39,14);rect(c,'#e0c78d',296,58,18,4);
 // Foremast pennant and rigging add a recognizable ocean-going silhouette.
 rect(c,'#5d4934',460,93,6,83);rect(c,'#c19a65',462,94,2,80);
 poly(c,'#c9b48c',[[463,103],[505,152],[462,152]]);poly(c,'#f2dfb6',[[464,106],[495,151],[464,151]]);
 rect(c,'#a26448',466,94,16,6);rect(c,'#e8c17a',469,96,8,2);
 for(let i=0;i<36;i++){rect(c,'#695a43',260+i*2,82+i*2.35,2,2);rect(c,'#695a43',378-i*2,82+i*2.35,2,2)}
 // Painted lifesaving rings on the gunwale and tied-off rope.
 for(const x of [178,455]){rect(c,'#694c35',x-3,167,16,10);rect(c,'#ead6ac',x,168,10,7);rect(c,'#a75c45',x+1,168,3,7);rect(c,'#a75c45',x+7,168,3,7);rect(c,'#6d5a43',x+4,170,3,3)}

 for(const [tx,ty] of z.props){const x=tx*16,y=ty*16;rect(c,'#5d4633',x,y,16,16);rect(c,'#a58150',x+1,y+1,14,13);rect(c,'#ddbe80',x+2,y+2,12,2);rect(c,'#6f5036',x+6,y+2,3,11)}
 // Rope coils and brass bollards intentionally decorative at deck edges.
 for(const x of [117,520])for(const y of [184,295]){rect(c,'#5e4934',x-4,y-3,8,7);rect(c,'#d2b982',x-3,y-2,6,2)}
 for(const x of [221,415]){rect(c,'#674d37',x,292,18,8);rect(c,'#c29e65',x+2,293,14,2);rect(c,'#ad865d',x+4,296,10,2)}
 // Brass-lined fishing holders and painted fish indicate the deep-water rail.
 // These are decorations on the existing rail, not obstacles on the deck.
 for(const x of [172,280,368,476]){
  rect(c,'#725336',x-8,298,16,5);rect(c,'#e2c487',x-7,297,14,2);
  rect(c,'#375c57',x-4,300,8,4);rect(c,'#a6d1bd',x-2,301,5,2);rect(c,'#a6d1bd',x+3,300,2,4);
  rect(c,'#564432',x-1,292,3,6);rect(c,'#dab982',x,293,1,4);
 }

}
// The ascent consists of real collision-matched cliff terraces and switchbacks.
function paintMountainCliffs(c,z){
 const snow=z.biome==='snow',high=snow?'#c0cecc':'#9cae98',mid=snow?'#94a7a7':'#788d79',shadow=snow?'#657d80':'#4d655b',r=rng(z.elevation+z.section*311);
 for(const [tx,ty,w,h] of z.cliffs){const x=tx*TILE,y=ty*TILE,ww=w*TILE;
  rect(c,mid,x,y,ww,h*TILE);
  // Individual stone facets and intermittent wide ledges replace repetitive stripes.
  for(let px=x;px<x+ww;px+=16){const n=r(),dark=n<.30,top=n>.66,col=dark?shade(mid,.86):top?shade(mid,1.13):mid;rect(c,col,px,y,16,16);
   if(n<.62){rect(c,shadow,px+2+Math.floor(r()*4),y+8,8,3);rect(c,high,px+2,y+6,7,2)}
   if(r()<.34){rect(c,high,px+1,y+1,10,3);rect(c,shade(high,.9),px+5,y+4,7,2)}
   if(r()<.15){const a=px+8;rect(c,shadow,a,y+3,2,8);rect(c,shadow,a+2,y+10,3,2)}
  }
  const edge=tx===1?x+ww-8:x;rect(c,shadow,edge,y,8,16);rect(c,high,tx===1?edge+4:edge,y,4,4);rect(c,mid,edge+2,y+4,4,8);
  if(ty%5===0){rect(c,shadow,x,y+11,ww,3);rect(c,high,x,y+9,ww,2)}
 }
 // Stone treads and stair edges follow only walkable path bands.
 for(const [tx,ty,w,h] of z.paths)if(ty%3===0&&ty>2&&ty<27){const x=tx*TILE,y=ty*TILE,ww=w*TILE;rect(c,'#776f5b',x+3,y+10,ww-6,3);rect(c,'#d4c4a0',x+3,y+8,ww-6,2);for(let xx=x+4;xx<x+ww-4;xx+=12)rect(c,'#a3977d',xx,y+8,1,4)}
}
// The island grotto has its own palette and organic stone corridor wrapping
// around saltwater. Every wave is on a genuinely inaccessible water cell.
export function paintTidalGrotto(c,z){
 const W=640,H=480,r=rng(1973),floor=(x,y)=>within(z.paths,x,y)&&!within(z.water,x,y),water=(x,y)=>within(z.water,x,y);
 rect(c,'#172c35',0,0,W,H);
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
  const px=x*16,py=y*16;
  if(water(x,y)){
   rect(c,'#185364',px,py,16,16);
   for(let i=0;i<4;i++)rect(c,i%2?'#277485':'#236572',px+r()*11,py+r()*14,3+r()*4,1);
   for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]])if(!water(x+dx,y+dy)){
    const edge=2+(x*7+y*11)%3;
    rect(c,'#3c858e',px+(dx>0?16-edge:0),py+(dy>0?16-edge:0),dx?edge:16,dy?edge:16);
    for(let i=0;i<3;i++){const k=(i*5+(x+y)%3),len=2+(x+y+i)%4;
     rect(c,i===1?'#8abdb3':'#64a4a4',px+(dx>0?14:dx<0?1:k),py+(dy>0?14:dy<0?1:k),dx?1:len,dy?1:len);
    }
   }
  }else if(floor(x,y)){
   rect(c,(x+y)%3===0?'#536e70':'#49646a',px,py,16,16);
   for(let j=0;j<6;j++)rect(c,['#5e7c7a','#688581','#3a555c','#66837a'][j%4],px+r()*13,py+r()*13,1+r()*4,1+r()*2);
   if(!floor(x,y-1)&&!water(x,y-1)){rect(c,'#314c54',px,py,16,3);rect(c,'#638788',px,py+3,16,2)}
   // Shells and drift fragments are quiet, walkable ground details.
   if((x*11+y*7)%13===0){poly(c,'#b3ab91',[[px+3,py+8],[px+8,py+4],[px+12,py+7],[px+8,py+11]]);rect(c,'#d2b791',px+7,py+6,2,3)}
  }else{
   const edge=[[0,-1],[0,1],[1,0],[-1,0]].some(([dx,dy])=>floor(x+dx,y+dy)||water(x+dx,y+dy));
   if(edge){
    poly(c,'#354a53',[[px,py+16],[px+1,py+6],[px+6,py],[px+13,py+3],[px+16,py+11],[px+16,py+16]]);
    poly(c,'#648181',[[px+1,py+6],[px+6,py],[px+13,py+3],[px+9,py+7],[px+4,py+9]]);rect(c,'#213f4a',px+8,py+9,7,6);
    if((x*13+y)%5===0){rect(c,'#648f80',px+2,py+9,3,5);rect(c,'#96b7a0',px+2,py+8,2,2)}
   }else{
    rect(c,(x*17+y*5)%6===0?'#263f49':'#213842',px,py,16,16);
    rect(c,'#2c4650',px+r()*10,py+r()*12,5,2);
   }
  }
 }
 // Ruined smuggler quay and steps, entirely within the upper dry chamber.
 for(let x=16*16;x<24*16;x+=16){rect(c,'#8e7d62',x,16*9+4,14,8);rect(c,'#b0a183',x+1,16*9+4,12,2)}
 for(const [x,y] of [[13*16+8,7*16+8],[25*16+8,7*16+8]]){
  rect(c,'#3b4747',x-10,y-13,20,12);rect(c,'#907d61',x-7,y-12,14,9);rect(c,'#c3a275',x-6,y-11,12,2);rect(c,'#52616a',x-2,y-10,4,8);
 }
 for(const l of z.landmarks)paintLandmark(c,l,r);
 // Arrival threshold, a plank ramp emerging from the headland.
 for(let y=425;y<463;y+=6){rect(c,'#705b43',294,y,52,6);rect(c,'#ad9771',295,y,50,1);rect(c,'#483d37',294,y+5,52,1)}
}
// Rock opening is painted behind the approach marker, against the northern
// edge of the island. Feet remain on the established accessible threshold.
function paintGrottoEntrance(c){
 const x=552,y=44;
 poly(c,'#354d52',[[x-38,43],[x-34,22],[x-20,6],[x-2,3],[x+21,8],[x+34,21],[x+39,43]]);
 poly(c,'#738b89',[[x-34,30],[x-30,16],[x-20,5],[x-2,3],[x+16,8],[x+25,17],[x+9,13],[x-13,15]]);
 poly(c,'#182d39',[[x-17,43],[x-16,26],[x-9,18],[x+7,18],[x+16,26],[x+17,43]]);
 for(const [dx,dy] of [[-30,34],[-25,18],[22,30],[31,37]])rect(c,'#9bbcb0',x+dx,y+dy-43,5,2);
 rect(c,'#b9a27c',x-20,y,40,3);
}
export function paintCavern(c,z){
 if(z.caveStyle==='tidal'){paintTidalGrotto(c,z);return}

 const W=COLS*TILE,H=ROWS*TILE,r=rng(884);
 rect(c,'#202c2c',0,0,W,H);for(let i=0;i<3000;i++){const x=r()*W,y=r()*H;rect(c,i%5?'#2a3938':'#45524c',x,y,2+r()*6,1+r()*3)}
 // Actual cave pathways are cut into layered dark cliffs, never just a static image.
 for(const [tx,ty,w,h] of z.paths){const x=tx*16,y=ty*16,ww=w*16,hh=h*16;rect(c,'#4d5751',x-4,y-4,ww+8,hh+8);rect(c,'#69716a',x,y,ww,hh)}
 for(let yy=0;yy<ROWS;yy++)for(let xx=0;xx<COLS;xx++)if(within(z.paths,xx,yy)){const x=xx*16,y=yy*16;for(let i=0;i<3;i++)rect(c,i===0?'#7c8576':'#606b60',x+2+r()*11,y+2+r()*11,2+r()*4,1);if(!within(z.paths,xx,yy-1)){rect(c,'#343e38',x,y,16,3);rect(c,'#a1a58a',x,y+3,16,1)}}
 // Jagged edge faces on the dark side of the boundary, preserving the exact walking footprint.
 for(let yy=1;yy<ROWS-1;yy++)for(let xx=1;xx<COLS-1;xx++){if(within(z.paths,xx,yy))continue;const x=xx*16,y=yy*16;if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>within(z.paths,xx+dx,yy+dy))){
   poly(c,'#46554e',[[x+1,y+15],[x+3,y+5],[x+8,y+1],[x+14,y+5],[x+16,y+15]]);poly(c,'#65716a',[[x+3,y+6],[x+8,y+1],[x+14,y+5],[x+9,y+6]]);rect(c,'#303d38',x+9,y+9,5,5);if(r()<.14){rect(c,'#76b7a8',x+6,y+4,2,6);rect(c,'#b5e0c7',x+6,y+4,1,2)}
 }}
 for(const q of caveWallVeinPixels(z))rect(c,q.color,q.x,q.y,q.w,q.h);
 // A mineral pool lies beyond the traversable passage, with reflected glints.
 poly(c,'#2c4947',[[230,236],[258,228],[282,240],[280,277],[254,291],[232,276]]);poly(c,'#41726d',[[234,239],[258,233],[278,242],[276,274],[254,286],[236,273]]);
 for(let j=0;j<14;j++)rect(c,j%4===0?'#8ec0b2':'#538781',241+r()*27,244+r()*34,4+r()*5,1);
 for(const l of z.landmarks){const x=l.x*16+8,y=l.y*16+10,mineral=cavernMineral(z.id,l);if(l.kind==='crystal'){rect(c,mineral?.base||'#557a70',x-10,y-6,20,12);rect(c,mineral?.left||'#66978a',x-6,y-4,12,7)}paintLandmark(c,l,r,mineral)}
 rect(c,'#544638',288,438,64,14);rect(c,'#c9aa69',290,439,60,2);
}

// Distinct town-centre paving silhouettes. These remain walkable scenery;
// no existing town routes, door thresholds or player positions are moved.
function paintSettlementPlaza(c,z,P){
 const centerX=320,centerY=214,biome=z.biome,compact=z.settlement==='hamlet'||z.settlement==='waystation';
 const size=compact?46:z.id==='highspire'?92:72;
 const shape=(dx,dy)=>{
  if(biome==='desert')return Math.abs(dx)*.78+Math.abs(dy)<size;
  if(biome==='jungle')return Math.abs(dx)<size*.45&&Math.abs(dy)<size||Math.abs(dx)<size&&Math.abs(dy)<size*.38;
  if(biome==='snow'||z.elevation>=1000)return Math.abs(dx)<=size&&Math.abs(dy)<=size*.64&&Math.abs(dx)*.62+Math.abs(dy)<size*.96;
  if(biome==='swamp')return Math.hypot(dx*.82,dy*1.24)<size&&!(dx>size*.35&&dy>size*.30);
  if(z.id==='highspire')return Math.abs(dx)<size&&Math.abs(dy)<size*.52||Math.abs(dx)<size*.58&&Math.abs(dy)<size*.72;
  return Math.hypot(dx,dy*1.30)<size;
 };
 for(let y=centerY-size;y<centerY+size;y+=6)for(let x=centerX-size;x<centerX+size;x+=6){
  const dx=x-centerX,dy=y-centerY;if(!shape(dx,dy))continue;
  const tx=Math.floor(x/TILE),ty=Math.floor(y/TILE);
  if(z.buildings.some(b=>tx>=b.x&&tx<b.x+b.w&&ty>=b.y&&ty<b.y+b.h)||within(z.water||[],tx,ty))continue;
  const edge=![[6,0],[-6,0],[0,6],[0,-6]].every(([a,b])=>shape(dx+a,dy+b));
  const color=edge?shade(P[5],.77):shade(P[5],(tx+ty)%2?.95:1.06);
  rect(c,color,x,y,6,6);if(!edge&&(x+y)%5===0)rect(c,shade(P[6],.97),x+1,y+1,4,1);
 }
}
function settlementTerrain(c,z,r,P){
 const mountain=z.biome==='snow'||z.elevation>=1000,W=COLS*TILE,H=ROWS*TILE;
 if(mountain){
  // Three layers of actual pixel rock facets at the map boundary; the interior
  // is a broad stable stone terrace, not an artificial blocking cliff.
  const snow=z.biome==='snow',stone=snow?'#859592':'#788278',light=snow?'#d8e0d8':'#b4b7a0',dark=snow?'#647875':'#546659';
  for(let side of [0,W-16])for(let y=0;y<H;y+=16){rect(c,dark,side,y,16,16);poly(c,stone,[[side,y],[side+16,y],[side+11,y+8],[side+16,y+16],[side,y+16]]);rect(c,light,side+2,y+2,10,3);rect(c,dark,side+5,y+10,7,2)}
  for(let x=0;x<W;x+=16){const ridge=4+Math.floor(r()*8);rect(c,dark,x,0,16,16);poly(c,stone,[[x,16],[x+2,ridge],[x+8,0],[x+14,ridge],[x+16,16]]);poly(c,light,[[x+2,ridge],[x+8,0],[x+14,ridge],[x+8,ridge-2]])}
  for(let i=0;i<225;i++){const x=18+r()*(W-36),y=20+r()*(H-40);const tx=Math.floor(x/16),ty=Math.floor(y/16);if(within(z.paths,tx,ty))continue;const ww=4+r()*12;rect(c,stone,x,y,ww,2);rect(c,light,x,y-1,ww*.7,1);rect(c,dark,x+ww*.35,y+2,ww*.65,1)}
  // Low stone terrace paving and dusting are traversable ground decoration.
  for(const [tx,ty,w,h] of z.paths){const x=tx*16,y=ty*16,ww=w*16,hh=h*16;rect(c,snow?'#e6e9dd':'#c1b89d',x,y,ww,2);rect(c,snow?'#9faeaa':'#8b8979',x,y+hh-2,ww,2)}
 }else if(z.biome==='desert'){
  for(let i=0;i<110;i++){const x=15+r()*(W-30),y=20+r()*(H-40);if(within(z.paths,Math.floor(x/16),Math.floor(y/16)))continue;const length=8+r()*26;rect(c,'#d4b47b',x,y,length,2);rect(c,'#ecd4a0',x+2,y-2,length*.8,1)}
 }else if(z.biome==='jungle'){
  for(let i=0;i<200;i++){const x=15+r()*(W-30),y=20+r()*(H-40);if(within(z.paths,Math.floor(x/16),Math.floor(y/16)))continue;rect(c,'#2b6742',x-4,y,9,2);rect(c,'#709f56',x,y-2,3,5);if(i%8===0)rect(c,'#d39b56',x+1,y-3,2,2)}
 }else if(z.biome==='swamp'){
  for(const [tx,ty,w,h] of z.paths){const x=tx*16,y=ty*16,ww=w*16,hh=h*16;rect(c,'#8b8067',x,y,ww,hh);for(let yy=y;yy<y+hh;yy+=6){rect(c,'#585b50',x,yy,ww,1);rect(c,'#a69a7b',x+2,yy+1,ww-4,1)}}
 }
 paintSettlementPlaza(c,z,P);
}
// Gullrock is a rocky fishing island, not a mainland village reskin. Its
// sandy coves, salt-weathered roads and natural stone shoreline preserve all
// existing paths, buildings, NPC routes, pier and collision coordinates.
function paintGullrockGround(c,z,r){
 for(let ty=1;ty<24;ty++)for(let tx=1;tx<39;tx++){
  const x=tx*16,y=ty*16;if(!gullrockBeachTile(tx,ty)||within(z.paths,tx,ty))continue;
  rect(c,'#c8b88a',x,y,16,16);
  for(let j=0;j<7;j++)rect(c,['#d9c896','#b1a181','#e2cf99','#bdb08a'][j%4],x+r()*12,y+r()*13,1+r()*3,1);
  if(!gullrockBeachTile(tx,ty-1)){rect(c,'#a7a47a',x,y,16,3);for(let k=0;k<4;k++)rect(c,'#7b976f',x+k*4,y,3,1+(tx+k)%3)}
  if((tx*11+ty*7)%9===0){poly(c,'#e8d8ae',[[x+3,y+9],[x+8,y+5],[x+13,y+8],[x+8,y+12]]);rect(c,'#a58c75',x+7,y+8,3,1)}
 }
 // Weathered headland is visibly stone along the existing north and west
 // boundary (solid already). Little heath and beach pebbles remain walkable.
 for(let y=2;y<23;y++){
  for(const x of [0,624]){rect(c,'#677e73',x,y*16,16,16);poly(c,'#9ba997',[[x,y*16],[x+16,y*16],[x+13,y*16+8],[x+6,y*16+11]]);rect(c,'#49635d',x+3,y*16+12,11,3)}
 }
 for(let x=0;x<640;x+=16){rect(c,'#61766e',x,0,16,15);poly(c,'#9ca995',[[x,2],[x+14,0],[x+15,8],[x+6,11]]);}
}
function paintGullrockSea(c,z,r){
 const pier=(x,y)=>within(z.bridges,Math.floor(x/16),Math.floor(y/16));
 // Layered seawater, long breaking-wave fronts, small foam tendrils, all on
 // the existing nonwalkable ocean; the original dock remains untouched.
 for(let y=384;y<480;y+=4)for(let x=0;x<640;x+=4)if(!pier(x,y)){
  const near=(y-384)/96,idx=Math.min(6,Math.round(near*6+Math.sin(x*.035+y*.06)*.4));
  rect(c,['#98bdb1','#78b4ab','#5babab','#489694','#38868a','#32767e','#296975'][Math.max(0,idx)],x,y,4,4);
 }
 for(let i=0;i<160;i++){const x=Math.floor(r()*636),y=387+Math.floor(r()*89);if(pier(x,y)||pier(x+10,y))continue;rect(c,i%3===0?'#c0d8bd':'#75b7af',x,y,4+r()*9,1)}
 for(let x=0;x<640;x+=4){if(pier(x,384))continue;const y=384+Math.round(3*Math.sin(x*.045)+2*Math.sin(x*.085));rect(c,'#c9dfc8',x,Math.max(384,y),4,2);if((x/4)%3===0)rect(c,'#dce5ca',x,Math.max(384,y+2),2,1)}
 // A weathered natural sea arch rises from already-blocked eastern water.
 // Its empty center exposes the turquoise channel; the pier is unchanged.
 paintSeaArch(c,448,459);
 // Mooring floats offshore: never imply an extra boarding point.
 for(const [x,y] of [[102,427],[529,446]]){rect(c,'#477d7d',x-5,y+5,17,3);rect(c,'#a85f52',x,y,8,5);rect(c,'#e2bf90',x+1,y,6,2);rect(c,'#654c46',x+3,y-4,2,4)}
}
// Pixel-art canopy viewed from above the river, with three distinct height
// layers. The plank silhouette matches the server's exact walkable footprint.
export function paintCanopyBridges(c,z){
 const W=640,H=480,r=rng(17409),deck=(x,y)=>within(z.paths,x,y);
 rect(c,'#174f4c',0,0,W,H);
 // A distant ribbon of river snakes under the foliage; the brightest water is
 // well below the bridge, so it never reads as a walkable on-level creek.
 for(let y=0;y<H;y+=4){const x=300+92*Math.sin(y*.013+1.1)+28*Math.sin(y*.031);
  rect(c,'#205b55',x-46,y,99,4);rect(c,'#3c8278',x-27,y,66,4);rect(c,'#6ba999',x-10,y,26,4);
 }
 const crown=(x,y,sz,colors)=>{
  for(let i=0;i<60;i++){const a=(r()*2-1)*sz,b=(r()*2-1)*sz*.72;if((a/sz)**2+(b/(sz*.72))**2>1)continue;
   const q=Math.floor(r()*4);rect(c,colors[q],x+a,y+b,8+Math.floor(sz*.30+r()*8),5+Math.floor(sz*.15+r()*7))}
 };
 // Distant treetops, atmospheric haze, and enormous nearby crowns.
 for(let i=0;i<160;i++){const x=r()*W,y=r()*H;if(Math.abs(x-(300+92*Math.sin(y*.013+1.1)+28*Math.sin(y*.031)))<28&&r()<.83)continue;crown(x,y,11+r()*19,['#1d5149','#28665a','#377765','#55917a'])}
 c.save();c.globalAlpha=.18;for(let y=36;y<H;y+=52)rect(c,'#b7c8a2',0,y,W,14);c.restore();
 for(const [x,y,s] of [[70,88,65],[210,55,54],[440,68,62],[570,108,61],[63,335,68],[184,397,66],[431,365,64],[593,438,55],[590,238,60],[320,192,48]]){
  poly(c,'#244d3d',[[x-13,y],[x+15,y],[x+21,y+85],[x+1,y+118],[x-10,y+72]]);
  rect(c,'#53634a',x-7,y,10,66);crown(x,y,s,['#244f3d','#306e46','#4c8250','#83ac61']);
 }
 // Scattered orchids, aerial dust and sunlit hanging vines.
 for(let i=0;i<100;i++){const x=Math.floor(r()*W),y=Math.floor(r()*H);if(deck(x>>4,y>>4))continue;rect(c,i%9===0?'#dea5d0':['#8cb875','#5f9e64','#bbca8c'][i%3],x,y,2+r()*3,1+r()*2)}
 // Deep polygonal support ribs and hanging shadows reveal the real elevation.
 for(const [tx,ty,w,h] of z.paths){const x=tx*16,y=ty*16,ww=w*16,hh=h*16;
  rect(c,'#154338',x+6,y+18,ww,hh);rect(c,'#443a2a',x,y+8,ww,hh);rect(c,'#745238',x+1,y+5,ww-2,hh);
 }
 // Deck surface and board seams. Rails run only along exposed edges, never
 // across junctions, while the neighboring open air is solid collision.
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(deck(x,y)){
  const px=x*16,py=y*16;rect(c,['#bd9562','#ad8155','#c39a68','#b78d5d'][(x*7+y*11)%4],px,py,16,16);
  rect(c,'#e0bc88',px,py+1,16,1);rect(c,'#77563c',px,py+7,16,1);rect(c,'#dfb980',px,py+8,16,1);rect(c,'#78563b',px,py+15,16,1);
  rect(c,'#68543e',px+2,py+4,1,1);rect(c,'#68543e',px+13,py+12,1,1);
  if(!deck(x,y-1)){rect(c,'#63472e',px,py,16,3);rect(c,'#edcc93',px,py+2,16,1);rect(c,'#563d2d',px+2,py-5,3,9);rect(c,'#f0d2a5',px+3,py-4,1,7)}
  if(!deck(x,y+1)){rect(c,'#68472f',px,py+13,16,3);rect(c,'#efcd97',px,py+12,16,1);rect(c,'#573e2a',px+13,py+10,3,10)}
  if(!deck(x-1,y)){rect(c,'#68472f',px,py,3,16);rect(c,'#e5c595',px+3,py,1,16)}
  if(!deck(x+1,y)){rect(c,'#68472f',px+13,py,3,16);rect(c,'#e5c595',px+12,py,1,16)}
 }
 // Anchoring cable braces beneath platforms, lanterns and stair thresholds.
 for(const [x,y] of [[130,272],[320,104],[520,234],[328,430],[536,406]]){
  rect(c,'#4e422b',x-19,y-12,5,15);rect(c,'#4e422b',x+14,y-12,5,15);rect(c,'#e6c084',x-18,y-11,36,2);
  for(let i=0;i<3;i++)rect(c,'#d8b078',x-12+i*9,y-7,5,2);
 }
 for(const l of z.landmarks)paintLandmark(c,l,r);
 // The far north deck is a lookout: gilded compass rose and a little pennant.
 const px=310,py=111;poly(c,'#a87b4e',[[px,py-14],[px+14,py],[px,py+14],[px-14,py]]);poly(c,'#ead0a0',[[px,py-11],[px+3,py-2],[px+11,py],[px+3,py+3],[px,py+11],[px-3,py+3],[px-11,py],[px-3,py-2]]);
 rect(c,'#513e30',358,100,3,21);poly(c,'#e0b369',[[361,100],[377,104],[361,111]]);rect(c,'#bd8358',359,100,2,21);
}
function paintCanopyEntrance(c,q){
 const x=q.x,y=q.y;
 // A ladder ascending a tall trunk, with an orchid and a tiny platform.
 rect(c,'#314c36',x-19,y-43,38,43);rect(c,'#6a573e',x-10,y-42,20,42);rect(c,'#886e48',x-6,y-42,5,42);
 rect(c,'#a77e50',x-13,y-35,3,35);rect(c,'#a77e50',x+10,y-35,3,35);for(let i=0;i<6;i++){rect(c,'#e1b97d',x-12,y-i*6-2,24,2)}
 rect(c,'#c7a16d',x-24,y-42,48,5);rect(c,'#e3c58e',x-23,y-43,46,2);rect(c,'#b97fba',x-18,y-36,5,3);rect(c,'#e4a6c8',x-21,y-37,2,2);
}

// Sandstone labyrinth: one accurate walkable collision silhouette. High
// masonry walls and shadowed dead ends frame the stair to the solar vault.
export function paintSunRuins(c,z){
 const vault=z.ruinStyle==='vault',r=rng(vault?391:876),path=(x,y)=>within(z.paths,x,y);
 const P=vault?['#171e26','#3c352c','#5f4b35','#927547','#e7c78a']:['#c49a62','#c5a06c','#d7b87f','#9b764c','#edcc8f'];
 rect(c,P[0],0,0,640,480);
 // Sky-exposed dune bands in the labyrinth; layered dark subterranean
 // sandstone in the vault. There is no walkable terrain under the walls.
 for(let i=0;i<1400;i++){const x=Math.floor(r()*640),y=Math.floor(r()*480);rect(c,vault?['#222831','#282b29','#302e29'][i%3]:['#bb925d','#d2aa72','#e2c084'][i%3],x,y,2+r()*7,1+r()*2)}
 if(!vault)for(let x=8;x<640;x+=9){const y=15+5*Math.sin(x*.047);rect(c,'#e1bf84',x,y,10,2);rect(c,'#a98051',x,459-y,9,2)}
 for(let y=1;y<ROWS-1;y++)for(let x=1;x<COLS-1;x++){
  const px=x*16,py=y*16;
  if(path(x,y)){
   rect(c,vault?['#826b4d','#8e7551','#9a825e'][(x+y)%3]:['#d6b582','#dcbf8c','#d0ae79'][(x+y)%3],px,py,16,16);
   rect(c,vault?'#5c4e37':'#aa8a59',px,py+15,16,1);rect(c,vault?'#5c4e37':'#aa8a59',px+15,py,1,16);
   rect(c,vault?'#c8aa6c':'#eed49d',px+1,py+1,14,1);rect(c,vault?'#a68b5c':'#e8ca8e',px+2+(x*5+y)%9,py+4,4,1);
   if(!path(x,y-1))rect(c,vault?'#5d503c':'#ba965e',px,py,16,4);
   if(!path(x-1,y))rect(c,vault?'#625039':'#b28c56',px,py,4,16);
  }else{
   const adjacent=[[-1,0],[1,0],[0,-1],[0,1]].some(([dx,dy])=>path(x+dx,y+dy));
   if(!adjacent)continue;
   // Back walls, top caps, brick courses and occasional engraved glyphs.
   rect(c,vault?'#443a2d':'#916b42',px,py,16,16);
   rect(c,vault?'#9b7e4c':'#d8b67b',px,py,16,5);rect(c,vault?'#c3a36b':'#e9cd91',px,py,16,2);
   rect(c,vault?'#6b543a':'#b18a55',px,py+5,16,5);rect(c,vault?'#705a3e':'#b89561',px,py+11,16,4);
   rect(c,vault?'#322d26':'#795b39',px,py+10,16,1);rect(c,vault?'#342d24':'#83613b',px+(y%2?4:11),py+5,1,5);rect(c,vault?'#342d24':'#83613b',px+(y%2?11:4),py+11,1,4);
   if((x*7+y*11)%5===0){rect(c,vault?'#c5a565':'#d5bb84',px+5,py+6,5,7);rect(c,vault?'#4c3c2c':'#805e3b',px+7,py+7,1,5);rect(c,vault?'#4c3c2c':'#805e3b',px+6,py+8,3,1)}
  }
 }
 // The tomb is surrounded by ruined obelisks and fallen monumental heads,
 // all on nonwalkable sand. Offset shadows give the courtyard real height.
 if(!vault){
  for(const [x,y,h] of [[63,104,37],[585,104,43],[65,350,34],[584,330,48],[278,43,24],[425,408,31]]){
   if(path(Math.floor(x/16),Math.floor(y/16)))continue;
   poly(c,'#b28b55',[[x-11,y],[x+17,y],[x+47,y+15],[x+13,y+15]]);
   rect(c,'#87683e',x-13,y-5,26,5);rect(c,'#d1ad71',x-11,y-8,22,4);
   poly(c,'#a77b46',[[x-8,y-9],[x+8,y-9],[x+5,y-h],[x,y-h-12],[x-5,y-h]]);
   poly(c,'#e1bc7d',[[x-8,y-9],[x,y-11],[x,y-h-12],[x-5,y-h]]);
   rect(c,'#f1d99d',x-2,y-h-7,3,8);
   for(let yy=y-16;yy>y-h+4;yy-=8){rect(c,'#744e36',x+1,yy,3,4);rect(c,'#e9c88c',x-3,yy-1,2,3)}
  }
  for(const [x,y] of [[105,118],[529,408],[440,43],[40,253],[596,225]]){
   poly(c,'#aa814e',[[x-17,y+7],[x+22,y+7],[x+32,y+14],[x-9,y+15]]);
   rect(c,'#be985f',x-15,y-6,25,12);rect(c,'#e2bd81',x-14,y-8,24,3);rect(c,'#85613e',x-12,y+1,20,1);rect(c,'#e5c88e',x+13,y-3,8,8)
  }
 }else{
  // Carved guardians stand in alcoves outside the path footprint.
  for(const [x,y] of [[198,137],[458,137],[150,216],[506,216]]){
   // Pedestals touch the actual wall edge rather than hovering in empty space.
   rect(c,'#443a2d',x-12,y-1,24,9);rect(c,'#957848',x-11,y-2,22,3);
   rect(c,'#40352a',x-11,y-7,22,10);rect(c,'#957848',x-10,y-10,20,5);
   rect(c,'#96774c',x-6,y-33,12,23);rect(c,'#c39c61',x-4,y-33,8,19);rect(c,'#d3b279',x-4,y-42,8,8);
   poly(c,'#a98b59',[[x-8,y-43],[x+8,y-43],[x+4,y-49],[x-4,y-49]]);
   rect(c,'#40635e',x-6,y-28,12,3);rect(c,'#e7c885',x-1,y-39,2,3);
   rect(c,'#927242',x-11,y-32,3,21);rect(c,'#d7a76b',x+9,y-35,3,24)
  }
 }
 // Golden guiding markers are placed only within the maze's real corridors;
 // false branches have broken pillars and empty urns instead of lights.
 for(const l of z.landmarks)paintLandmark(c,l,r);
 if(vault){
  const x=328,y=231;for(let j=0;j<5;j++){const radius=62-j*10;poly(c,['#745b3d','#c7a56b','#8e6b3e','#e2c188','#573e31'][j],[[x-radius,y],[x-radius*.7,y-radius*.7],[x,y-radius],[x+radius*.7,y-radius*.7],[x+radius,y],[x+radius*.7,y+radius*.7],[x,y+radius],[x-radius*.7,y+radius*.7]])}
  for(let i=0;i<8;i++){const a=i*Math.PI/4;poly(c,'#e4c76e',[[x+Math.cos(a)*39,y+Math.sin(a)*39],[x+Math.cos(a+.12)*13,y+Math.sin(a+.12)*13],[x+Math.cos(a-.12)*13,y+Math.sin(a-.12)*13]])}
  rect(c,'#f4d785',x-7,y-7,14,14);rect(c,'#a56a3f',x-3,y-3,6,6);
  // Light shaft from a high oculus; no artificial collision.
  rect(c,'#4e3e2d',290,72,76,8);rect(c,'#bc985f',295,67,66,5);rect(c,'#e9c47d',302,64,52,3);
  // Gold-and-lapis reliquary inset in the north wall.
  rect(c,'#625339',309,76,38,14);rect(c,'#3f695d',313,76,30,10);rect(c,'#d3af67',320,78,16,6);rect(c,'#ecd29a',326,79,4,4);
  for(const [px,py] of [[244,113],[405,113],[191,280],[455,280]]){rect(c,'#372e29',px-5,py-19,11,22);rect(c,'#c19960',px-3,py-20,7,18);rect(c,'#e7c68c',px-5,py-22,11,4)}
 }else{
  for(const [x,y] of [[14,21],[27,23],[21,4],[32,5]]){const px=x*16+8,py=y*16+12;rect(c,'#927145',px-5,py-5,12,5);rect(c,'#bd9861',px-3,py-13,8,12);rect(c,'#e8c78b',px-5,py-15,12,3)}
  // The far central solar door is recognizable as the reward for finding
  // the winding route, with steps and a stylized sun emblem.
  const x=392,y=220;rect(c,'#795835',x-19,y-41,38,36);rect(c,'#e8c88d',x-18,y-42,36,5);rect(c,'#b79057',x-15,y-36,30,27);poly(c,'#493b31',[[x-11,y-8],[x-11,y-23],[x,y-31],[x+11,y-23],[x+11,y-8]]);
  rect(c,'#efd28a',x-3,y-36,6,6);rect(c,'#f0d593',x-17,y-7,34,3);rect(c,'#d6b57a',x-20,y-3,40,3)
 }
 // Entrance stair in both scenes, aligned with the actual exit trigger.
 for(let i=0;i<5;i++){rect(c,vault?'#6c573c':'#b18c54',300,432+i*5,56,4);rect(c,vault?'#bc9c64':'#ebce8e',300,432+i*5,56,1)}
}
function paintSunEntrance(c,q){
 const x=q.x,y=q.y;
 rect(c,'#967044',x-27,y-41,54,43);rect(c,'#e0b979',x-25,y-42,50,5);rect(c,'#b78d56',x-22,y-37,44,36);
 poly(c,'#4b3b2c',[[x-15,y],[x-15,y-21],[x,y-32],[x+15,y-21],[x+15,y]]);
 rect(c,'#e9c884',x-25,y-35,6,36);rect(c,'#e9c884',x+19,y-35,6,36);rect(c,'#ffe0a0',x-4,y-37,8,6);
 for(let i=0;i<4;i++)rect(c,'#d8b47a',x-17-i*2,y-1+i*3,34+i*4,2);
}

// A capital market arcade has hand-painted cloth awnings, a concert court
// and a marble colonnade rather than the rural town's house silhouettes.
export function paintCrownArcade(c,z){
 const r=rng(9051),P=['#a69e8b','#c4b9a0','#b7a98f','#d5c9a8'];
 rect(c,'#465651',0,0,640,480);
 for(let y=1;y<ROWS-1;y++)for(let x=1;x<COLS-1;x++){
  const px=x*16,py=y*16,k=(x*7+y*11)%4;
  rect(c,P[k],px,py,16,16);rect(c,'#827c6d',px,py+15,16,1);rect(c,'#d9ceb2',px+1,py+1,14,1);rect(c,'#908879',px+(x+y)%8,py+8,3,1);
 }
 // Surrounding stone arches and high wall ribs; these are at the map border.
 for(const y of [0,464]){rect(c,'#4d5856',0,y,640,16);rect(c,'#757b70',0,y+3,640,10);rect(c,'#b8b8a1',0,y+2,640,3)}
 for(const x of [0,624]){rect(c,'#4c5653',x,0,16,480);rect(c,'#879087',x+3,0,10,480)}
 // Decorative mosaic promenade, purple-and-gold carpet down the arcades.
 rect(c,'#4e5856',45,178,550,9);rect(c,'#c5a973',47,180,546,2);
 rect(c,'#d9c9a0',240,160,160,140);rect(c,'#8e6c70',248,168,144,124);
 for(let y=176;y<291;y+=16)for(let x=256;x<390;x+=16){rect(c,(x+y)%32?'#aa8873':'#bea381',x,y,14,14);rect(c,'#e0c79e',x+2,y+2,4,2)}
 poly(c,'#637c7b',[[320,174],[382,230],[320,287],[258,230]]);poly(c,'#d7bc80',[[320,180],[374,230],[320,281],[266,230]]);poly(c,'#92775c',[[320,195],[359,230],[320,266],[281,230]]);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;poly(c,'#e7cd95',[[320+37*Math.cos(a),230+37*Math.sin(a)],[320+10*Math.cos(a+.22),230+10*Math.sin(a+.22)],[320+10*Math.cos(a-.22),230+10*Math.sin(a-.22)]])}
 rect(c,'#e8d3a4',313,223,14,14);
 // Striped awnings and distinctly stocked open-front market stalls.
 for(let i=0;i<3;i++){
  const b=z.buildings[i],x=b.x*16,y=b.y*16,w=b.w*16,h=b.h*16,colors=[['#91566d','#e8c8bb'],['#416c8b','#b5d8d9'],['#b08745','#ecd6a0']][i];
  rect(c,'#4a4c42',x,y,w,h);rect(c,'#b7ac8c',x+3,y+4,w-6,h-7);rect(c,'#55463e',x+7,y+35,w-14,h-38);
  for(let j=0;j<w-6;j+=12){rect(c,colors[(j/12)%2],x+3+j,y+4,12,34);rect(c,colors[(j/12)%2],x+3+j,y+35,12,7)}
  rect(c,'#dcc3a0',x,y+2,w,3);rect(c,'#695244',x+2,y+42,w-4,5);rect(c,'#c5a975',x+5,y+h-13,w-10,10);
  for(const dx of [8,w-12]){rect(c,'#524a3c',x+dx,y+45,4,h-47);rect(c,'#d1c09b',x+dx+1,y+46,1,h-50)}
  // Fabric rolls, colored glass vials, or sacks of exotic dry goods.
  for(let j=0;j<8;j++){const xx=x+13+j*12,yy=y+h-23+(j%2)*3;
   if(i===0){rect(c,['#93637e','#dbad73','#577e86','#7e6da7'][j%4],xx,yy-9,8,15);rect(c,'#edd4a3',xx+1,yy-9,2,12)}
   else if(i===1){rect(c,['#75a9ad','#a9bbd6','#bc829a','#e5b975'][j%4],xx,yy-6,7,10);rect(c,'#ece9de',xx+2,yy-9,3,3);rect(c,'#f1e6c8',xx+1,yy-5,1,6)}
   else{rect(c,'#93704b',xx,yy-6,10,11);rect(c,['#c69b65','#b17d4e','#d7bd77'][j%3],xx+1,yy-6,8,9);rect(c,'#6f533a',xx+1,yy-3,8,2)}
  }
  rect(c,'#514239',x+w/2-9,y+h-13,18,13);rect(c,'#e1c79d',x+w/2-12,y+h-2,24,3)
 }
 for(const [i,b] of z.buildings.entries())if(i>=3)building(c,b,i,'mediterranean','highspire');
 // The bell court's musician dais, vendor banners, bunting and festival
 // seating decorate the paving without imposing unexpected collision.
 for(const [x,y] of [[86,203],[550,203],[106,274],[530,274]]){rect(c,'#5f5142',x-4,y-19,8,25);rect(c,'#ceb894',x-3,y-21,6,5);rect(c,'#ecd19b',x-1,y-19,2,16);rect(c,'#836276',x+4,y-18,18,13);rect(c,'#d1ad76',x+4,y-18,18,2)}
 // Brass-capped festival supports are on the existing solid prop tiles.
 for(const {x,y,top} of CROWN_FESTIVAL_ANCHORS){rect(c,'#655b4b',x-7,y+1,14,6);rect(c,'#a89168',x-5,y-1,10,4);rect(c,'#685441',x-3,top,6,y-top+1);rect(c,'#c3aa79',x-2,top,2,y-top);rect(c,'#d4bc83',x-4,top-3,8,4);rect(c,'#efdcaa',x-2,top-4,4,2)}
 for(const [x,y] of [[55,187],[585,187],[55,371],[585,371]]){rect(c,'#564c43',x-9,y-5,18,8);rect(c,'#c1b083',x-7,y-9,14,5);rect(c,'#d9c48b',x-4,y-11,8,3)}
 for(let i=0;i<100;i++){const x=42+r()*556,y=191+r()*115;if(x>236&&x<404)continue;rect(c,['#b06a82','#d6b267','#759798'][i%3],x,y,2,2)}
 // The return arch, precisely aligned with the real traversal exit.
 rect(c,'#626660',300,424,56,38);rect(c,'#ccc0a2',299,423,58,6);poly(c,'#34423d',[[312,462],[312,441],[328,432],[344,441],[344,462]]);rect(c,'#c5ab7d',307,438,4,24);rect(c,'#c5ab7d',345,438,4,24)
}
function paintCrownEntrance(c,q){const x=q.x,y=q.y;rect(c,'#4f5957',x-26,y-38,52,42);rect(c,'#cdc2a4',x-25,y-40,50,6);poly(c,'#3e504a',[[x-17,y+2],[x-17,y-17],[x,y-27],[x+17,y-17],[x+17,y+2]]);rect(c,'#c1b08c',x-25,y-29,7,32);rect(c,'#c1b08c',x+18,y-29,7,32);rect(c,'#946475',x-14,y-31,28,6);rect(c,'#ead1a0',x-4,y-30,8,3)}


// A glacial tarn viewed from above, with translucent blue ice and fracture
// lines, snow-drifts, a timber boardwalk and actual open fishing holes.
// Moonroot's forest-ring puzzle is built out of walkable green paths rather
// than an ordinary village grid. The rootheart is the hollow of an immense
// living tree, so its walls and floor are visibly different from stone caves.
export function paintMoonroot(c,z,includeTrees=true){
 const inner=z.districtStyle==='rootheart-sanctum',r=rng(inner?56932:1839),walk=(x,y)=>within(z.paths,x,y);
 rect(c,inner?'#282f29':'#1d352c',0,0,640,480);
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
  const px=x*16,py=y*16;
  if(walk(x,y)){
   const colors=inner?['#735b41','#6d533d','#806347','#775940']:['#586b42','#5b7046','#65774b','#64764b'];
   rect(c,colors[(x*7+y*13)%4],px,py,16,16);
   if((x+y)%4===0)rect(c,inner?'#a38159':'#86935b',px+3,py+6,6,2);
   if(!walk(x-1,y))rect(c,inner?'#493b30':'#344e36',px,py,3,16);
   if(!walk(x+1,y))rect(c,inner?'#493b30':'#344e36',px+13,py,3,16);
   if(!walk(x,y-1))rect(c,inner?'#3f392e':'#354f36',px,py,16,3);
   if(!walk(x,y+1))rect(c,inner?'#5d4936':'#3f563a',px,py+13,16,3);
  }else{
   rect(c,inner?['#36312b','#48362d','#432f29'][(x*9+y*3)%3]:['#234335','#294c39','#31523b'][(x*11+y*5)%3],px,py,16,16);
   if(inner){rect(c,'#6c5037',px+3,py+2,3,14);rect(c,'#2b2825',px+8,py,3,16)}
   else if((x+y)%2===0){rect(c,'#46634a',px+1,py+3,8,3);rect(c,'#72845a',px+7,py+7,5,2);}
  }
 }
 // Moss, fern crowns and leaf shadows cover the forest floor outside the
 // clearing. The dark edge shows solid woods, not just painted walkable grass.
 if(!inner)for(let i=0;i<150;i++){const x=Math.floor(r()*640),y=Math.floor(r()*480),size=8+r()*14;if(walk(x>>4,y>>4))continue;for(let j=0;j<18;j++){const a=x+(r()*2-1)*size,b=y+(r()*2-1)*size*.6;if(walk(a>>4,b>>4))continue;rect(c,['#1a382c','#28533c','#466545','#6b8551'][j%4],a,b,3+r()*7,2+r()*4)}}
 // Organic moss drifts and leaves break up the tile edges.
 for(let i=0;i<620;i++){const x=Math.floor(r()*640),y=Math.floor(r()*480),floor=walk(x>>4,y>>4);if(floor){rect(c,inner?['#927356','#634b37','#9a805b'][i%3]:['#7d9255','#496541','#96a96a'][i%3],x,y,2+r()*5,1+r()*2)}
  else if(i%3===0){rect(c,inner?'#85694a':['#3f6547','#5b7a50','#72945d'][i%3],x,y,5+r()*9,2+r()*4);}
 }
 const root=(points,shade1,shade2)=>{poly(c,shade1,points);for(let i=0;i<points.length-1;i++){const [a,b]=points[i],[x,y]=points[i+1],n=Math.max(1,Math.ceil(Math.hypot(x-a,y-b)/5));for(let j=0;j<n;j++)rect(c,shade2,a+(x-a)*j/n,b+(y-b)*j/n,4,2)}};
 if(inner){
  // Great tree roots curve around an oval sanctuary and meet the amber heart.
  for(const points of [[[0,20],[99,27],[201,84],[228,122],[171,116],[115,85],[0,78]],[[640,0],[531,20],[449,74],[409,125],[475,102],[568,74],[640,70]],[[0,280],[95,275],[181,307],[219,347],[157,340],[67,313],[0,330]],[[640,290],[535,277],[451,312],[421,347],[495,331],[562,309],[640,327]]])root(points,'#513c30','#85674a');
  for(let i=0;i<90;i++){const x=Math.floor(r()*640),y=Math.floor(r()*480);if(walk(x>>4,y>>4))continue;rect(c,'#51433a',x,y,5+r()*18,2);rect(c,'#795c42',x,y+2,4+r()*10,1)}
  // Concentric living wood grain, a moss circle and an ancient amber seed.
  const cx=328,cy=186;for(let rad=91;rad>=21;rad-=12){
   for(let j=0;j<120;j++){const a=j*Math.PI/60;const x=cx+Math.cos(a)*rad,y=cy+Math.sin(a)*rad*.67;if(walk(x>>4,y>>4))rect(c,rad%3===0?'#ae8a5d':'#5c4632',x,y,5,2)}
  }
  poly(c,'#394735',[[285,165],[318,144],[349,146],[371,165],[367,191],[329,205],[290,187]]);
  for(const [x,y] of [[310,176],[341,179],[327,164]]){rect(c,'#97835a',x-9,y,18,12);poly(c,'#bd9c56',[[x-9,y],[x,y-20],[x+9,y],[x,y+9]]);poly(c,'#f1d286',[[x,y-20],[x+3,y-3],[x-4,y+3]])}
  for(const [x,y] of [[287,180],[370,180],[304,203],[353,200]]){rect(c,'#d6bf7733',x-15,y-13,30,26);rect(c,'#ffe4a344',x-7,y-6,14,12)}
  // Tiny fungi and golden roots shelter the inner shrine.
  for(const [x,y] of [[215,137],[410,139],[215,301],[433,304],[260,335],[395,335],[280,106],[377,106]]){rect(c,'#b6ac80',x,y,3,7);rect(c,'#a5687e',x-4,y-4,11,4);rect(c,'#f1c8c1',x-3,y-5,5,2)}
  for(const [x,y] of [[286,224],[367,224],[304,292],[350,292]]){rect(c,'#a9975d',x,y,2,12);rect(c,'#e5d69a',x-4,y-4,10,7)}
 }else{
  // Clear ring of standing stones, surrounded by giant trees and ferns.
  for(const [x,y,ww] of [[65,130,30],[580,145,32],[64,315,35],[566,328,40],[202,48,27],[435,48,27]])root([[x-ww,y-23],[x-ww/2,y-43],[x+ww/2,y-35],[x+ww,y+23],[x+ww*.4,y+29],[x-ww*.8,y+19]],'#4f4a34','#8c8051');
  const cx=328,cy=231;
  for(let radius=142;radius>=35;radius-=35)for(let j=0;j<150;j++){
   const a=j*Math.PI/75,px=cx+Math.cos(a)*radius,py=cy+Math.sin(a)*radius*.73;
   if(!walk(px>>4,py>>4))continue;rect(c,radius===142?'#989c68':radius===107?'#85965e':'#778952',px,py,4,3);
  }
  // The four floor stones are different natural symbols, not generic icons.
  for(const s of z.runeStones){
   const x=s.x,y=s.y-8;poly(c,'#354c3b',[[x-19,y],[x-11,y-15],[x+11,y-15],[x+19,y],[x+10,y+11],[x-10,y+11]]);poly(c,'#929979',[[x-15,y-2],[x-8,y-13],[x+8,y-13],[x+15,y-2],[x+8,y+8],[x-8,y+8]]);
   poly(c,'#737b63',[[x-15,y-2],[x-6,y+2],[x+14,y-2],[x+8,y+8],[x-8,y+8]]);
   const col='#'+s.color.toString(16).padStart(6,'0');
   if(s.id==='seed'){poly(c,col,[[x,y-10],[x+5,y-3],[x+2,y+5],[x-3,y+5],[x-6,y-3]]);rect(c,'#5c6c46',x,y-4,1,8)}
   if(s.id==='rain'){poly(c,col,[[x,y-11],[x-7,y],[x-3,y+5],[x+4,y+5],[x+7,y],[x,y-11]]);rect(c,'#f1f5df',x-2,y-2,2,4)}
   if(s.id==='sun'){rect(c,col,x-4,y-7,8,8);for(let j=0;j<8;j++){const a=j*Math.PI/4;rect(c,col,x-1+Math.cos(a)*9,y-3+Math.sin(a)*9,3,3)}}
   if(s.id==='bloom'){for(let j=0;j<5;j++){const a=j*Math.PI*2/5;rect(c,col,x-3+Math.cos(a)*6,y-5+Math.sin(a)*6,6,6)}rect(c,'#f9e9a5',x-2,y-4,5,5)}
  }
  // Ancient inscription on a low carved stone at the foot of the ring.
  const q=z.runeClue;rect(c,'#46513d',q.x-25,q.y-9,50,13);poly(c,'#a5a98a',[[q.x-25,q.y-9],[q.x-18,q.y-20],[q.x+18,q.y-20],[q.x+25,q.y-9]]);
  for(let j=0;j<6;j++){rect(c,'#56624d',q.x-15+j*6,q.y-16,4,1);rect(c,'#667457',q.x-13+j*6,q.y-14,3,2)}
  // Circular root arch leads into the living tree; the gate glows on solve.
  const x=328,y=60;root([[x-40,y+1],[x-36,y-34],[x-19,y-49],[x+20,y-49],[x+38,y-31],[x+40,y+1],[x+18,y+1],[x+18,y-23],[x,y-34],[x-18,y-23],[x-18,y+1]],'#493d31','#93734e');
  poly(c,'#182c27',[[x-17,y+1],[x-17,y-23],[x,y-33],[x+17,y-23],[x+17,y+1]]);
  for(let j=0;j<6;j++)rect(c,'#7d945b',x-25+j*8,y-43+(j%2)*3,6,3)
  if(includeTrees)z.trees.forEach(([tx,ty,type],i)=>drawTree(c,tx*TILE+8,ty*TILE+12,type,i*17+33,z,[tx,ty]));
 }
 for(const l of z.landmarks||[])paintLandmark(c,l,r);
}
function paintMoonrootEntrance(c,q){
 const x=q.x,y=q.y;poly(c,'#4a4937',[[x-23,y+2],[x-21,y-26],[x-10,y-40],[x+9,y-40],[x+23,y-25],[x+22,y+2],[x+13,y+2],[x+13,y-20],[x,y-29],[x-13,y-20],[x-13,y+2]]);
 for(let i=0;i<8;i++)rect(c,['#617d4a','#769259','#9faa62'][i%3],x-23+i*6,y-32+(i%3)*4,7,4);
}
export function paintCinderfall(c,z){
 const r=rng(5429),lava=(x,y)=>within(z.lava,x,y),bridge=(x,y)=>within(z.bridges,x,y),cliff=(x,y)=>within(z.cliffs,x,y),path=(x,y)=>within(z.paths,x,y);
 rect(c,'#332d2e',0,0,640,480);
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
  const px=x*16,py=y*16;
  if(lava(x,y)){
   rect(c,['#ae432c','#c9562b','#d45a2c','#b84a27'][(x*11+y*7)%4],px,py,16,16);
   rect(c,'#ec8034',px+3,py+((x+y)%3)*4+2,11,2);rect(c,'#ffc561',px+6,py+((x*3+y)%3)*4+5,7,1);
   if(!lava(x,y-1))rect(c,'#593a32',px,py,16,4);if(!lava(x,y+1))rect(c,'#783c2e',px,py+12,16,4);
   if(!lava(x-1,y))rect(c,'#71392e',px,py,4,16);if(!lava(x+1,y))rect(c,'#71392e',px+12,py,4,16);
  }else{
   rect(c,['#575050','#514849','#605252','#534b4c'][(x*13+y*17)%4],px,py,16,16);
   if((x+y)%2===0)rect(c,'#76615a',px+3,py+6,5,1);
   if(lava(x,y-1)||lava(x,y+1)||lava(x-1,y)||lava(x+1,y)){rect(c,'#8a5745',px,py,16,16);rect(c,'#ac6b49',px+2,py+3,12,3)}
   if(path(x,y)){rect(c,'#71645d',px,py,16,16);rect(c,'#9a7c68',px+1,py+1,14,1);rect(c,'#453b3a',px,py+15,16,1)}
   if(cliff(x,y)||x===0||x===COLS-1||y===0||y===ROWS-1){
    rect(c,'#262629',px,py,16,16);if(x===0||x===COLS-1||y===0||y===ROWS-1){rect(c,'#43383c',px+3,py+3,10,10);continue}poly(c,'#494044',[[px,py+7],[px+4,py+2],[px+14,py],[px+16,py+7],[px+12,py+13],[px+4,py+15]]);
    rect(c,'#756059',px+4,py+4,7,2);if((x+y)%2===0)rect(c,'#a47763',px+6,py+3,3,1)
   }
  }
  if(bridge(x,y)){rect(c,'#392e2c',px,py,16,16);rect(c,'#9b8771',px+1,py+1,14,14);rect(c,'#65594f',px,py+7,16,2);rect(c,'#d0b89a',px+2,py+1,12,1);
   if(!bridge(x-1,y))rect(c,'#494043',px,py,3,16);if(!bridge(x+1,y))rect(c,'#493e3f',px+13,py,3,16)}
 }
 // Warm light reflected on the banks and spark-like mineral flecks.
 for(let i=0;i<330;i++){const x=r()*640,y=r()*480,tx=x>>4,ty=y>>4;if(bridge(tx,ty)||cliff(tx,ty)||path(tx,ty))continue;
  if(lava(tx,ty)){rect(c,['#f99c45','#ec6f30','#ffe17d'][i%3],x,y,Math.min(3+r()*8,16-x%16),1);if(i%8===0)rect(c,'#8a3028',x,y,Math.min(7,16-x%16),2)}
  else rect(c,['#7d6256','#3c3437','#aa7052'][i%3],x,y,2+r()*5,1+r()*2)}
 for(const [tx,ty,w,h] of z.cliffs){const x=tx*16,y=ty*16,ww=w*16,hh=h*16;
  poly(c,'#332e37',[[x,y+hh],[x+ww*.22,y+hh*.22],[x+ww*.50,y+3],[x+ww*.8,y+hh*.45],[x+ww,y+hh]]);
  poly(c,'#5d5052',[[x+ww*.22,y+hh*.22],[x+ww*.5,y+3],[x+ww*.6,y+hh*.6],[x+ww*.40,y+hh]]);
  poly(c,'#817066',[[x+ww*.22,y+hh*.22],[x+ww*.5,y+3],[x+ww*.58,y+hh*.29],[x+ww*.37,y+hh*.22]]);
  // Tall irregular basalt columns, layered stone faces and scorched fissures.
  for(let j=0;j<Math.floor(ww/13);j++){
   const xx=x+j*13+3,top=y+Math.floor((.13+.27*r())*hh),bot=y+hh-2,wd=8+r()*5;
   poly(c,['#38323b','#4a3b40','#58464a'][j%3],[[xx,bot],[xx,top+5],[xx+wd*.4,top],[xx+wd,top+4],[xx+wd,bot]]);
   rect(c,'#736054',xx+2,top+6,2,Math.max(5,bot-top-9));
   rect(c,'#2a272e',xx+wd-2,top+5,2,Math.max(5,bot-top-7));
   if(j%3===0)rect(c,'#a85e42',xx+2,bot-7,3,4)
  }

 }
 // Black stone bridge piers with banners, forge carved into basalt.
 for(const [tx,ty,w,h] of z.bridges){for(const y of [ty*16,(ty+h)*16-8])for(const x of [tx*16,(tx+w)*16-5]){rect(c,'#483c3b',x,y-8,6,11);rect(c,'#aa8668',x-1,y-9,8,3)}}
 for(const b of z.buildings){
  const x=b.x*16,y=b.y*16,w=b.w*16,h=b.h*16,m=x+w/2;
  poly(c,'#302a2f',[[x,y+h],[x,y+25],[x+22,y],[x+w-18,y],[x+w,y+19],[x+w,y+h]]);
  poly(c,'#54474b',[[x+2,y+25],[x+22,y+2],[x+w-19,y+2],[x+w-2,y+19],[x+w-5,y+28],[x+6,y+30]]);
  for(let yy=y+36;yy<y+h;yy+=12){rect(c,'#71605a',x+4,yy,w-8,10);for(let xx=x+8+(yy%24===0?8:0);xx<x+w-8;xx+=17)rect(c,'#433b3c',xx,yy,2,10)}
  poly(c,'#211f24',[[m-17,y+h],[m-17,y+h-33],[m,y+h-47],[m+17,y+h-33],[m+17,y+h]]);
  poly(c,'#9d654b',[[m-21,y+h],[m-21,y+h-34],[m,y+h-52],[m+21,y+h-34],[m+21,y+h],[m+17,y+h],[m+17,y+h-33],[m,y+h-47],[m-17,y+h-33],[m-17,y+h]]);
  for(const a of [x+17,x+w-27]){rect(c,'#2a2529',a,y+h-37,12,21);rect(c,'#d46c34',a+3,y+h-34,6,14);rect(c,'#ffcc70',a+4,y+h-30,4,10)}
  rect(c,'#41373b',x+w-30,y-2,18,26);rect(c,'#806251',x+w-33,y-3,24,5);rect(c,'#ff9a45',x+w-26,y-3,12,2)
 }
 for(const l of z.landmarks){
  if(l.kind!=='emberglass'){paintLandmark(c,l,r);continue}
  const x=l.x*16+8,y=l.y*16+10;
  poly(c,'#302c32',[[x-10,y+3],[x-8,y-7],[x-1,y-11],[x+7,y-7],[x+10,y+4]]);
  poly(c,'#a94330',[[x-5,y+1],[x-5,y-5],[x,y-14],[x+5,y-8],[x+8,y+1]]);
  poly(c,'#f7a051',[[x-2,y-3],[x,y-14],[x+4,y-7],[x+2,y+1]]);
  rect(c,'#fdd789',x-1,y-9,2,5)
 }
}
function paintCinderEntrance(c,q){
 const x=q.x,y=q.y;poly(c,'#463b3c',[[x-22,y+2],[x-21,y-17],[x-10,y-31],[x+12,y-29],[x+21,y-14],[x+22,y+2]]);
 poly(c,'#211e25',[[x-12,y+2],[x-12,y-12],[x,y-22],[x+12,y-12],[x+12,y+2]]);
 poly(c,'#a56342',[[x-20,y],[x-15,y-15],[x-9,y-25],[x-5,y-22],[x-12,y-12],[x-12,y]]);
 rect(c,'#ef9b53',x+14,y-14,4,4);
}

export function paintFrostglassLake(c,z,includeTrees=true){
 const r=rng(7523),freeze=(x,y)=>frostglassIceTile(x,y);
 rect(c,'#c7d8d8',0,0,640,480);
 // The lake is painted from the exact surface geometry, smooth stepped shores.
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
  const px=x*16,py=y*16;
  if(freeze(x,y)){
   const a=Math.sin(x*.21+y*.17)*.5+.5,colors=['#84adb9','#8db5c0','#95bfc8','#a0c7cf'];
   rect(c,colors[Math.min(3,Math.floor(a*4))],px,py,16,16);
   if(!freeze(x-1,y))rect(c,'#d2e1de',px,py,3,16);
   if(!freeze(x,y-1))rect(c,'#d7e4df',px,py,16,3);
   if(!freeze(x+1,y))rect(c,'#a5c7cc',px+13,py,3,16);
   if(!freeze(x,y+1))rect(c,'#a5c7cc',px,py+13,16,3);
   if((x*9+y*11)%5===0)rect(c,'#b9d6d9',px+2,py+4,8,1);
  }else{
   rect(c,['#d8e3df','#dbe6e1','#d6e2df'][(x*13+y*7)%3],px,py,16,16);
   if((x+y)%3===0)rect(c,'#ebefdf',px+2,py+5,8,2);
  }
 }
 // Snow has wind-sculpted drifts and soft ice-blue shadow near the banks.
 for(const [x,y,w] of [[40,61,64],[254,37,95],[448,52,100],[527,84,55],[42,359,56],[477,418,93],[156,421,75],[578,324,42]]){
  poly(c,'#b6cdd0',[[x-4,y+8],[x+w*.25,y-2],[x+w*.54,y+3],[x+w,y+11],[x+w*.58,y+15],[x+5,y+13]]);
  poly(c,'#eaf0e7',[[x,y+8],[x+w*.25,y-5],[x+w*.55,y],[x+w-6,y+8],[x+w*.56,y+11]]);
 }
 // Broad banks and reflected glacial ridges, thin pale-blue facets.
 for(const p of [
   [[146,156],[245,104],[361,90],[270,146]],
   [[255,179],[386,124],[472,140],[371,184]],
   [[121,290],[226,236],[291,258],[200,312]],
   [[364,337],[434,260],[528,230],[470,321]],
   [[244,354],[309,290],[357,304],[327,360]]
 ])poly(c,'#afcfd3',p);
 for(let i=0;i<230;i++){const x=Math.floor(r()*640),y=Math.floor(r()*480);if(freeze(x>>4,y>>4))rect(c,i%5===0?'#e0f0e8':'#aecdd0',x,y,4+r()*13,1);else rect(c,i%8===0?'#a6bec4':'#f0f1e6',x,y,3+r()*8,1+r()*2)}
 // Stylized branching fractures, no dangerous false water tiles.
 const crack=ps=>{for(let i=1;i<ps.length;i++){let [a,b]=ps[i-1],[x,y]=ps[i],n=Math.ceil(Math.hypot(x-a,y-b));for(let k=0;k<n;k++){let px=a+(x-a)*k/n,py=b+(y-b)*k/n;if(freeze(px>>4,py>>4)){rect(c,'#709ba9',px,py,2,1);rect(c,'#d4e9e4',px+1,py+1,2,1)}}}};
 crack([[160,160],[220,190],[255,168],[280,220],[350,237],[402,215],[470,258]]);
 crack([[280,220],[266,258],[310,306],[350,322]]);crack([[402,215],[438,176],[480,169]]);crack([[127,296],[185,278],[226,305],[246,340]]);
 // Wooden planks run down to the fishery and from the village entrance.
 for(const [a,b,w,h] of z.paths)for(let y=b;y<b+h;y++)for(let x=a;x<a+w;x++){
  const px=x*16,py=y*16;rect(c,'#877968',px,py,16,16);rect(c,'#a39882',px+1,py+1,14,14);rect(c,'#544f45',px,py+7,16,1);rect(c,'#c3bc9f',px+1,py+8,14,1);
  if((x+y)%2===0){rect(c,'#e3e5da',px+2,py+2,6,2);rect(c,'#e4e7de',px+9,py+12,5,2)}
 }
 // Openings have dark cut edges and a slush rim; their entire tile footprint
 // is blocked so the character can never walk directly into the water.
 for(const [tx,ty,w,h] of z.water){const x=tx*16,y=ty*16,ww=w*16,hh=h*16;
  rect(c,'#e0e9e4',x-2,y-3,ww+4,hh+6);rect(c,'#527f91',x,y,ww,hh);rect(c,'#254e64',x+2,y+2,ww-4,hh-4);rect(c,'#39798e',x+5,y+8,ww-10,4);rect(c,'#aad4d6',x+7,y+5,8,1);rect(c,'#77b5c2',x+17,y+10,8,1);
  // A small tackle box and rolled rug on the shore of each hole.
  rect(c,'#77604a',x-17,y+14,12,8);rect(c,'#d4b27e',x-16,y+14,10,3);rect(c,'#a46d58',x+ww+3,y+2,6,14);rect(c,'#d8b79c',x+ww+4,y+3,2,12)
 }
 // Weathered logs, snow-covered roof and warm windows for the fishmonger.
 for(const b of z.buildings)building(c,b,0,'snow','frostfall');
 for(const l of z.landmarks)paintLandmark(c,l,r);
 if(includeTrees)z.trees.forEach(([tx,ty,type],i)=>drawTree(c,tx*TILE+8,ty*TILE+12,type,i*17+19,z,[tx,ty]));
 // Dark blue stone cairns frame the footpath home.
 for(const x of [298,352]){rect(c,'#778d92',x-5,435,11,14);rect(c,'#becfd0',x-7,433,15,4);rect(c,'#ebead9',x-2,433,9,1)}
}
function paintIceLakeEntrance(c,q){
 const x=q.x,y=q.y;rect(c,'#534f43',x-12,y-27,4,30);rect(c,'#544f44',x+8,y-27,4,30);
 rect(c,'#92795b',x-18,y-28,36,15);rect(c,'#d6d7c8',x-19,y-29,38,3);
 poly(c,'#cfeced',[[x-12,y-19],[x-4,y-23],[x+4,y-19],[x+11,y-23],[x+11,y-16],[x-12,y-16]]);
}

export function paintZone(c,zone='emberhaven',includeTrees=true){
 if(zone==='emberhaven'){paintMap(c,includeTrees);return}
 const z=zoneInfo(zone);if(!z)return;if(['moonroot-grove','rootheart-sanctum'].includes(z.districtStyle)){paintMoonroot(c,z,includeTrees);return}if(z.districtStyle==='cinderfall-forge'){paintCinderfall(c,z);return}if(z.districtStyle==='steamveil-baths'){paintThermalSprings(c,z);return}if(z.districtStyle==='frostglass-lake'){paintFrostglassLake(c,z,includeTrees);return}if(z.districtStyle){paintCrownArcade(c,z);return}if(z.ruinStyle){paintSunRuins(c,z);return}if(z.elevated){paintCanopyBridges(c,z);return}if(z.transport){paintLandRideFrame(c,z.presentation||z.transport,0,0,true);return}if(z.ferry){paintFerry(c,z);return}if(z.cave){paintCavern(c,z);return}if(z.biome==='interior'){paintInterior(c,z);return}
 const P=palettes[z.biome]||palettes.mediterranean,r=rng([...zone].reduce((v,x)=>v+x.charCodeAt(0),17));
 const W=COLS*TILE,H=ROWS*TILE;
 rect(c,P[0],0,0,W,H);
 for(let i=0;i<4400;i++){const x=Math.floor(r()*W),y=Math.floor(r()*H);rect(c,P[1+i%4],x,y,1+Math.floor(r()*4),1+Math.floor(r()*2))}
 for(let i=0;i<320;i++){const x=Math.floor(r()*W),y=Math.floor(r()*H);rect(c,i%5===0?'#e2b98d':P[4],x,y,1,1)}
 if(z.id==='gullrock')paintGullrockGround(c,z,r);
 const themedStreets=!!z.streetIdentity;
 if(themedStreets)paintSettlementIdentity(c,z);
 // paint continuous stepping-stone trail rather than a paved highway in forest zones.
 if(!themedStreets)for(const p of z.paths){const [x,y,w,h]=p.map(v=>v*TILE);rect(c,P[5],x,y,w,h);
  for(let yy=y+1;yy<y+h-1;yy+=z.trail?6:7)for(let xx=x+1;xx<x+w-1;xx+=z.trail?10:8){
   const shift=yy%12?4:0;if(xx+shift+4>=x+w-1)continue;
   rect(c,z.trail?shade(P[5],1.11):P[6],xx+shift,yy,z.trail?3+Math.floor(r()*5):6,z.trail?1+Math.floor(r()*3):5)
  }
 }
 if(!z.trail&&!themedStreets)settlementTerrain(c,z,r,P);
 if(!z.trail&&!themedStreets){rect(c,P[5],292,190,56,48);rect(c,P[6],295,193,50,42);
  for(let x=298;x<344;x+=5)for(let y=196;y<232;y+=5)rect(c,(x+y)%10?P[3]:P[5],x,y,3,3);
  if(z.biome==='snow'||z.elevation>=1000){rect(c,'#73827d',305,200,30,24);poly(c,'#9caea6',[[307,220],[313,204],[320,197],[327,204],[333,220]]);rect(c,'#f1f1dc',315,201,10,3)}
  else if(z.biome==='desert'){rect(c,'#b68c52',305,200,30,24);rect(c,'#e9c988',308,203,24,18);rect(c,'#4f9d8c',312,207,16,10);rect(c,'#dbd2a0',319,208,3,8)}
  else if(z.biome==='swamp'){rect(c,'#534a3a',305,200,30,24);rect(c,'#679089',309,204,22,16);rect(c,'#ded09c',317,209,6,6)}
  else if(z.id==='highspire'){rect(c,'#857761',305,200,30,24);rect(c,'#d5c3a0',310,205,20,14);rect(c,'#b89a63',317,201,6,19)}
  else{rect(c,'#645b49',305,200,30,24);rect(c,'#77af9d',307,202,26,20);rect(c,'#e3d1a2',315,208,10,8)}
 }
 if(z.biome==='swamp'&&!z.trail&&!themedStreets){for(const [x,y,w,h] of [[36,47,60,34],[520,316,70,42],[108,389,75,28]]){rect(c,'#263b42',x,y,w,h);rect(c,'#426c69',x+3,y+3,w-6,h-6);for(let k=0;k<12;k++)rect(c,'#65948a',x+4+(k*17)%Math.max(8,w-10),y+4+k*5%Math.max(5,h-8),5,1)}}
 if(z.trail){
  // Path shoulders are naturally irregular and softened with grass, tiny rocks and mushrooms.
  for(let i=0;i<330;i++){const tx=1+Math.floor(r()*(COLS-2)),ty=1+Math.floor(r()*(ROWS-2));if(within(z.paths,tx,ty)||within(z.water||[],tx,ty)||within(z.bridges||[],tx,ty))continue;
   const x=tx*TILE+Math.floor(r()*14),y=ty*TILE+Math.floor(r()*13),color=shade(P[3],.85+Math.floor(r()*4)*.08);
   if(i%7===0){rect(c,shade(P[2],.7),x-2,y,6,3);rect(c,P[4],x-1,y-1,5,2);rect(c,shade(P[4],1.14),x,y-1,2,1)}
   else if(i%6===0&&z.biome!=='desert'){rect(c,'#756344',x,y,1,3);rect(c,z.biome==='snow'?'#e5dec0':'#c68b63',x-2,y-2,5,2);rect(c,'#f6e3ae',x,y-2,1,1)}
   else{rect(c,color,x,y,3,1);rect(c,P[4],x+1,y-2,1,3)}
  }
  paintRiver(c,z,r);if(z.mountain)paintMountainCliffs(c,z);paintTrailRelief(c,z);
  for(const p of trailFloraPlan(z,COLS,ROWS))paintTrailFlora(c,p,p.x*TILE+8,p.y*TILE+12);
  for(const landmark of z.landmarks||[])if(!paintTrailMonument(c,z,landmark,landmark.x*TILE+8,landmark.y*TILE+10))paintLandmark(c,landmark,r);
 }
 if(!z.trail&&z.water?.length)paintRiver(c,z,r);
 if(!z.trail)for(const landmark of z.landmarks||[])paintLandmark(c,landmark,r);
 if(z.id==='gullrock'){paintGullrockSea(c,z,r);paintGrottoEntrance(c);}
 for(const q of interactions(zone))if(q.canopy)paintCanopyEntrance(c,q);else if(q.ruin)paintSunEntrance(c,q);else if(q.district)paintCrownEntrance(c,q);else if(q.iceLake)paintIceLakeEntrance(c,q);else if(q.volcanic)paintCinderEntrance(c,q);else if(q.woodland)paintMoonrootEntrance(c,q);
 if(z.biome==='desert'){for(let i=0;i<65;i++){const x=Math.floor(r()*W),y=Math.floor(r()*H);rect(c,'#e5ca92',x,y,5+r()*8,1)}}
 if(z.biome==='snow'){for(let i=0;i<120;i++){const x=Math.floor(r()*W),y=Math.floor(r()*H);rect(c,'#f2f4e8',x,y,3+r()*4,2)}}
 z.props.forEach(([tx,ty],i)=>{const x=tx*TILE,y=ty*TILE;if(z.settlement&&paintSettlementProp(c,z.id,tx,ty,i))return;rect(c,'#5e4836',x+2,y+1,12,14);rect(c,'#b08a50',x+3,y+2,9,10);rect(c,'#443e36',x+2,y+4,12,2);rect(c,'#443e36',x+2,y+11,12,2)});
 z.buildings.forEach((b,i)=>building(c,b,z.settlement?(b.kind==='temple'?0:b.kind==='hall'?2:/smithy|forge/i.test(b.name)?3:b.kind==='inn'?1:b.kind==='shop'?5:7):i,z.biome,z.id));
 if(includeTrees)z.trees.forEach(([tx,ty,type],i)=>drawTree(c,tx*TILE+8,ty*TILE+12,type,i*17+4,z,[tx,ty]));
 // bush silhouettes at outer edges, beyond collision walls
 if(z.id!=='gullrock'&&z.biome!=='snow'&&!(z.elevation>=1000))for(let i=0;i<W;i+=18){leaf(c,i,5,17+i,1);leaf(c,i,H-2,874+i,1)}
}

export const VISTA_MARGIN=112;
export function hasMountainVista(z){return !!z&&!z.trail&&!z.cave&&(z.biome==='snow'||z.elevation>=1000)}
export function paintMountainVista(c,z){
 const m=VISTA_MARGIN,W=640+m*2,H=480+m*2,r=rng((z.elevation||1500)+417),snow=z.biome==='snow';
 rect(c,snow?'#d4ddd7':'#bdc9b6',0,0,W,H);
 // Distant, angular layered ridgelines, shaded facets and windblown snow caps.
 for(let layer=0;layer<4;layer++){
  const base=48+layer*25,scale=1+layer*.1,cols=snow?['#a7b9b6','#92a5a1','#80958f','#6d827b']:['#a3b3a2','#91a08d','#778f80','#61796e'];
  for(let x=-45;x<W+75;x+=84){const peak=x+25+r()*37,top=Math.max(4,base-37-r()*40*scale),right=x+105;
   poly(c,cols[layer],[[x,base+46],[peak,top],[right,base+46]]);
   poly(c,shade(cols[layer],.83),[[peak,top],[right,base+46],[peak+13,base+46]]);
   if(snow||layer<2)poly(c,'#edf0e4',[[peak-17,top+23],[peak,top],[peak+23,top+29],[peak+7,top+23],[peak,top+30]]);
  }
 }
 // Valley clouds below the accessible plateau, soft stepped shapes rather than a blue wash.
 for(let i=0;i<110;i++){const x=r()*W,y=m+45+r()*(H-m-50);if(x>m&&x<W-m&&y>m&&y<H-m)continue;const w=25+r()*55;rect(c,i%3?'#d9e0d9':'#e8ede3',x,y,w,5+r()*12);rect(c,'#e4e9df',x+w*.2,y-3,w*.6,5)}
 const edge=snow?'#879b99':'#718578',dark=snow?'#526e6f':'#4c685a';
 // Deep drop-off: stepped granite strata outside existing collision boundary.
 rect(c,dark,m-20,m+4,20,480+21);rect(c,dark,m+640,m+4,20,480+21);rect(c,dark,m-20,m+480,680,25);
 for(let y=m+8;y<m+498;y+=15){for(const x of [m-20,m+640]){rect(c,edge,x,y,20,12);rect(c,shade(edge,1.2),x+2,y+1,15,3);rect(c,dark,x+4,y+8,12,2)}}
 for(let x=m-20;x<m+660;x+=16){const length=13+Math.floor(r()*18);poly(c,edge,[[x,m+480],[x+16,m+480],[x+12,m+480+length],[x+4,m+480+length+4]]);rect(c,shade(edge,1.18),x+1,m+481,14,3);rect(c,dark,x+8,m+488,3,8)}
}
export function ensureZoneArt(textures,zone){
 const key='map:'+zone;if(textures.exists(key))return;
 const map=textures.createCanvas(key,COLS*TILE,ROWS*TILE);paintZone(map.getContext(),zone,false);map.refresh();
 const z=zoneInfo(zone);z.trees.forEach(([tx,ty,type],i)=>{const t=textures.createCanvas('tree:'+zone+':'+i,52,58);drawTree(t.getContext(),26,50,type,i*17+4,z,[tx,ty]);t.refresh()});
}
export function createArt(textures){
 if(textures.exists('race0'))return;
 RACES.forEach((race,n)=>{
  const t=textures.createCanvas('race'+n,FRAME_W*24,FRAME_H);
  ['down','up','side'].forEach((dir,j)=>{for(let i=0;i<4;i++){
   let k=j*4+i;drawCharacter(t.getContext(),race,dir,i,k*FRAME_W);t.add(dir+i,0,k*FRAME_W,0,FRAME_W,FRAME_H);
   k=12+j*4+i;drawCharacter(t.getContext(),race,dir,i,k*FRAME_W,true);t.add(dir+'Idle'+i,0,k*FRAME_W,0,FRAME_W,FRAME_H);
  }});
  t.refresh();
 });
}


// Original pixel-art vista: a moonlit mountain lake, layered conifers and reflected stars.
export function paintMysticForest(c,w=640,h=360){
 const r=rng(41879),p=(col,x,y,ww,hh)=>rect(c,col,x,y,ww,hh);
 const sky=c.createLinearGradient(0,0,0,188);sky.addColorStop(0,'#0d172a');sky.addColorStop(.4,'#232f49');sky.addColorStop(.78,'#4c617b');sky.addColorStop(1,'#7b9191');c.fillStyle=sky;c.fillRect(0,0,w,188);
 // A quieter star field, with a few bright constellations.
 for(let i=0;i<145;i++){const x=Math.floor(r()*w),y=Math.floor(r()*126);p(i%9===0?'#f8e8c4':'#859aa8',x,y,1,1);if(i%25===0){p('#bbced0',x-1,y,3,1);p('#bbced0',x,y-1,1,3)}}
 const mx=450,my=58,moon=c.createRadialGradient(mx,my,6,mx,my,68);moon.addColorStop(0,'#e6e5c94d');moon.addColorStop(1,'#e6e5c900');c.fillStyle=moon;c.fillRect(mx-76,my-76,152,152);
 for(let y=-20;y<=20;y++){const a=Math.floor(Math.sqrt(21*21-y*y));p('#e5e5c7',mx-a,my+y,2*a+1,1)}
 // Irregular jagged mountain ranges; hand-colored strata and snow cliffs.
 const far=[[0,130],[44,95],[73,113],[114,66],[143,91],[160,78],[190,113],[232,51],[257,86],[275,73],[313,119],[353,57],[375,76],[392,65],[424,112],[469,75],[490,97],[536,62],[556,83],[574,77],[640,124]];
 poly(c,'#394e65',[[0,180],...far,[640,180]]);
 for(const [x,y,dx] of [[114,66,44],[232,51,74],[353,57,70],[536,62,50]]){poly(c,'#7e929f',[[x,y],[x-dx*.65,y+dx*.72],[x-9,y+dx*.4],[x+3,y+dx*.56],[x+9,y+dx*.28],[x+dx*.6,y+dx*.72]]);poly(c,'#536b80',[[x,y],[x+dx*.7,y+dx*.92],[x+10,y+dx*.63],[x-1,y+dx*.34]]);}
 const mid=[[0,157],[59,118],[80,135],[122,101],[157,124],[184,111],[212,141],[247,108],[274,136],[315,116],[350,153],[380,120],[419,136],[452,102],[490,154],[527,121],[568,143],[600,108],[640,140]];
 poly(c,'#2a4052',[[0,189],...mid,[640,189]]);
 for(let i=0;i<mid.length-1;i++){const[x,y]=mid[i], [xx,yy]=mid[i+1];if(yy>y+12)poly(c,'#365165',[[x,y],[xx,yy],[xx-10,177],[x+12,170]])}
 // Forested shoreline and reflection on still blue water.
 function pine(x,y,ht,width,col,highlight){
  p(col,x-1,y-ht,3,ht);for(let i=0;i<7;i++){const t=i/7,cy=y-ht+t*ht,span=width*(.12+t*.88);poly(c,col,[[x,cy-ht*.13],[x-span,cy+ht*.23],[x+span,cy+ht*.23]]);if(highlight&&i%2===0){poly(c,highlight,[[x,cy],[x-span*.7,cy+ht*.15],[x-1,cy+ht*.11]])}}
 }
 p('#1c3440',0,170,w,22);
 for(let i=0;i<125;i++){const x=i*5.2,hh=11+r()*25;pine(x,177+r()*8,hh,3+r()*5,'#1d3741',null)}
 const lake=c.createLinearGradient(0,181,0,360);lake.addColorStop(0,'#435d6b');lake.addColorStop(.27,'#304e60');lake.addColorStop(.70,'#243a50');lake.addColorStop(1,'#152733');c.fillStyle=lake;c.fillRect(0,183,w,177);
 // broken mountain reflections and pale moon shimmer.
 for(let i=0;i<260;i++){const x=Math.floor(r()*w),y=184+Math.floor(r()*161),len=3+r()*(3+(y-184)*.08);p(['#415e6b','#355165','#6a7b83','#2b4255'][i%4],x,y,len,1)}
 for(let y=191;y<340;y+=3){const wid=4+(y-191)*.14;const x=mx+(r()-.5)*wid*1.1;const len=3+r()*wid;p(y%9===0?'#c2c4a3':'#8fa59e',x-len/2,y,len,1)}
 for(let i=0;i<70;i++){const x=r()*w,y=184+r()*40;p('#1c34405c',x,y,3+r()*13,2+r()*4)}
 // Left bank and foreground rocky island frame an uninterrupted lake.
 poly(c,'#142d31',[[0,201],[32,207],[61,235],[104,244],[153,288],[220,360],[0,360]]);
 poly(c,'#27483f',[[0,202],[32,212],[61,238],[103,248],[149,287],[183,327],[124,327],[77,290],[33,266],[0,251]]);
 poly(c,'#142c31',[[w,221],[611,232],[573,246],[549,281],[490,360],[640,360]]);
 poly(c,'#27453f',[[w,222],[611,236],[574,249],[553,290],[521,332],[580,316],[640,287]]);
 for(const [x,y,ht,width] of [[3,284,258,43],[50,267,185,29],[96,305,203,33],[142,335,165,27],[632,294,248,42],[600,285,190,30],[559,320,160,29],[524,356,130,26]]){
  p('#223a34',x-3,y-ht*.8,7,ht*.8);p('#527467',x-2,y-ht*.7,1,ht*.66);
  pine(x,y,ht,width,'#102b31','#1d4140');
  for(let n=0;n<19;n++){const yy=y-ht*.82+n*ht*.042,span=width*(.22+n*.039);p('#41645b',x-span*(.3+r()*.6),yy,4+r()*5,1)}
 }
 // Stone details, ferns and pale flowers in the foreground.
 for(let i=0;i<310;i++){const x=r()*w,y=248+r()*112;const bank=x<Math.min(185,(y-235)*1.2+35)||x>w-Math.min(145,(y-240)*.88+28);if(!bank)continue;
  p(['#3c5a4d','#254238','#547467','#76877a'][i%4],x,y,2+r()*7,1+r()*3);
  if(i%17===0){p('#658e83',x,y-5,1,6);p('#b8d1b0',x-2,y-5,5,1)}
 }
}

// Reuse the original detailed house painter in generated campaign worlds.
export function paintCampaignStructure(c,kind,biome,{name='',variant=null}={}){
 const style={inn:1,shop:3,temple:0,hall:2,study:5,home:4}[kind]??4;
 const roof={coast:'#b95d43',mediterranean:'#ad7650',jungle:'#88734c',pine:'#8e6654',snow:'#6c8586',swamp:'#7e7857',desert:'#be8f52',dungeon:'#727878',city:'#886b62'}[biome]||'#ad7650';
 const h={x:0,y:0,w:6,h:4,roof,kind,name};
 if(variant&&variant!=='house'){drawExteriorVariant(c,h,variant,biome);return}
 building(c,h,style,biome);
}
