import {gearInfo} from '/shared/equipment.js';
import { RACES } from '/shared/races.js';
import { TILE, COLS, ROWS, PATHS, PIERS, PROPS, BUILDINGS, TREES, zoneInfo, interactions, interiorDesign } from '/shared/map.js';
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
function building(c,h,n,biome='coast'){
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
}
export function drawTree(c,x,y,type,seed=7){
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
 for(const p of PATHS){tileRect(c,'#807a65',p);tileRect(c,'#b6aa86',p);
  const [x,y,w,h]=p.map(v=>v*TILE);for(let a=0;a<w;a+=9)for(let b=0;b<h;b+=7){
    const shift=b%14?4:0;const xx=x+a+shift,ww=Math.min(7,x+w-xx-1);if(ww<=0)continue;rect(c,['#c9b895','#c3b397','#aa9d80','#cabda1'][Math.floor(r()*4)],xx,y+b+1,ww,5);rect(c,'#e1cda2',xx+1,y+b+1,Math.max(1,ww-2),1)
  }
 }
 // mosaic plaza and fountain in the original walkable center: flat decoration, no new collision.
 const cx=320,cy=212;rect(c,'#9f9372',cx-27,cy-27,54,54);rect(c,'#dcc69b',cx-25,cy-25,50,50);
 for(let a=-23;a<=23;a+=4)for(let b=-23;b<=23;b+=4){const border=Math.max(Math.abs(a),Math.abs(b));rect(c,border>=19?(a+b)%8?'#59796e':'#dfc89e':(a+b)%8?'#b29a67':'#d5bd91',cx+a,cy+b,3,3)}
 for(let q=0;q<5;q++){const radius=15-q*3;poly(c,['#695e4a','#e9d3a7','#78a5a0','#3e8382','#a5d4c1'][q],[[cx-radius,cy-6],[cx-6,cy-radius],[cx+6,cy-radius],[cx+radius,cy-6],[cx+radius,cy+6],[cx+6,cy+radius],[cx-6,cy+radius],[cx-radius,cy+6]])}
 rect(c,'#e5d6b1',cx-3,cy-3,6,6);rect(c,'#9cc8b9',cx-1,cy-2,2,4);
 for(const p of PIERS){tileRect(c,'#4d4834',p);const [x,y,w,h]=p.map(v=>v*TILE);rect(c,'#95714b',x+1,y,w-2,h);for(let b=0;b<h;b+=5){rect(c,'#4c4032',x,y+b,w,1);rect(c,'#b98d59',x+2,y+b+1,w-4,1)}for(let b=0;b<h;b+=13){rect(c,'#6a4e36',x-1,y+b,3,5);rect(c,'#6a4e36',x+w-2,y+b,3,5)}}
 for(const x of [190,420]){poly(c,'#352d2b',[[x,419],[x+48,419],[x+42,430],[x+8,432]]);rect(c,'#a4754b',x+6,421,35,5);rect(c,'#6f4c33',x+23,383,2,38);poly(c,'#e7d1a1',[[x+26,386],[x+42,415],[x+26,415]]);poly(c,'#a99578',[[x+22,391],[x+10,415],[x+22,415]])}
 // edge stone walls behind dense Mediterranean jungle, not on traversable paths.
 for(const p of [[0,0,40,1],[0,1,1,22],[39,1,1,22]])tileRect(c,'#686f57',p);
 for(let x=0;x<W;x+=12){rect(c,'#92977a',x,0,10,5);rect(c,'#3d5a46',x+10,0,2,15)}
 for(let x=12;x<W;x+=19){leaf(c,x,22,Math.floor(r()*9999),1.2);if(x%3===0)palm(c,x,21,1)}
 for(let i=0;i<18;i++){leaf(c,12,32+i*18,i+33,1.3);leaf(c,628,32+i*18,i+25,1.3)}
 // clusters in existing free greenspace, visually low foliage only away from collision
 for(let i=0;i<160;i++){let tx=Math.floor(r()*38)+1,ty=Math.floor(r()*20)+1;
  if(within(PATHS,tx,ty)||BUILDINGS.some(b=>tx>=b.x-1&&tx<b.x+b.w+1&&ty>=b.y-1&&ty<b.y+b.h+1))continue;
  const x=tx*TILE+8,y=ty*TILE+8;rect(c,'#2c6543',x-3,y,7,4);rect(c,'#7da76b',x-1,y-2,3,3);if(i%3===0)rect(c,'#e1a684',x,y-2,2,2)
 }
 BUILDINGS.forEach((b,i)=>building(c,b,i));
 for(const [tx,ty] of PROPS){const x=tx*TILE,y=ty*TILE;rect(c,'#23432f66',x+1,y+13,15,3);rect(c,'#65472f',x+2,y+1,12,14);rect(c,'#b08a50',x+3,y+2,9,10);rect(c,'#d6ac70',x+4,y+2,2,10);for(const a of [4,11]){rect(c,'#443e36',x+2,y+a,12,2);rect(c,'#9c9f85',x+3,y+a,9,1)}}
 if(includeTrees)TREES.forEach(([tx,ty,type],i)=>drawTree(c,tx*TILE+8,ty*TILE+12,type,i*17+4));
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
  const base=leather?'#8c5f3b':heavy?'#788b93':'#8d9e9c',dark=leather?'#503626':'#374c55',light=leather?'#c69b64':'#cadad8';
  p(dark,9,17,14,10);p(base,10,17,12,8);p(light,10,17,12,2);p(light,11,20,2,4);p(dark,19,19,2,5);
  if(heavy){p(dark,5,17,5,5);p(dark,22,17,5,5);p(base,6,17,4,4);p(base,22,17,4,4);p(light,6,17,3,1);p(light,22,17,3,1)}
  if(armor.base.includes('Mail')||armor.base.includes('Chain'))for(let y=19;y<=23;y+=2)for(let x=11+(y%3===0?1:0);x<=20;x+=3)p(light,x,y,1,1);
  if(armor.base.includes('Studded'))for(let y=20;y<=23;y+=2)for(let x=12;x<=20;x+=4)p('#dbc6a0',x,y,1,1);
  p('#493821',10,25,12,2);p('#e2c18d',15,25,3,1);
  if(back){p(dark,15,18,2,7);p(light,13,18,1,6)}
 }
 if(shield&&!back){const x=side?6:3;p('#26372e',x,19,9,9);p('#78918a',x+1,18,7,9);p('#435f62',x+2,20,5,6);p('#d9c787',x+4,21,2,3);p('#d9c787',x+3,22,4,1);p('#27362d',x+3,27,3,2)}
 else if(shield&&back){p('#26372e',11,18,10,10);p('#526f69',12,19,8,8);p('#bdcccc',13,19,6,1);p('#dfc58c',15,22,2,3)}
 if(!weapon)return;
 const x=side?24:25,steel='#d9e9e8',edge='#566a75',gold='#d7a55a',wood='#815538';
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
 r('#19282199',2,6,ww-2,hh-2);r(dark,0,4,ww,hh-4);r(wood,1,0,ww-2,hh-7);r(top,3,2,ww-6,hh-12);r(shade(top,1.25),3,2,ww-6,2);
 const center=ww/2,mid=hh/2;
 switch(type){
  case 'bed':r(dark,2,2,ww-4,hh-7);r('#ded8bc',4,3,ww-8,hh-12);r('#fff0db',6,4,ww-12,Math.min(12,hh-10));r(accent,5,Math.min(14,hh/2),ww-10,Math.max(6,hh-19));r(gold,7,hh-12,ww-14,2);break;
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
function paintInterior(c,z){
 const d=interiorDesign(z),W=COLS*TILE,H=ROWS*TILE,r=rng(901+d.number*7823);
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
 }else if(kind==='temple'){
  const cy=268;for(let y=cy-53;y<=cy+53;y+=5)for(let x=320-53;x<=320+53;x+=5){const radius=Math.hypot(x-320,y-cy);if(radius>53)continue;rect(c,radius>48?d.metal:radius>40?d.accent:radius>34?shade(d.wall,.92):radius>27?d.metal:shade(d.accent,1.14),x,y,5,5)}
  for(const [x,y] of [[319,cy-33],[319,cy+28],[286,cy],[348,cy]])rect(c,d.metal,x-3,y-2,7,5);
  poly(c,d.metal,[[320,cy-19],[324,cy-4],[340,cy],[324,cy+4],[320,cy+19],[316,cy+4],[300,cy],[316,cy-4]]);
  rug(102,156,55,184,d.accent2,d.rugPattern%3);rug(483,156,55,184,d.accent2,(d.rugPattern+1)%3)
 }else if(kind==='inn'||kind==='home'){
  rug(101,145,160,104,d.accent2,d.rugPattern%3);rug(379,260,157,109,d.accent,(d.rugPattern+1)%3);
  rug(276,323,88,58,shade(d.accent,1.14),1);if(theme==='lantern'||theme==='winter'||theme==='lodge')rug(374,145,155,100,shade(d.accent,.88),2);
 }else if(kind==='shop'){
  const fish=theme==='fishmarket',potions=theme==='apothecary'||theme==='herbalist'||theme==='potions';
  for(const x of [101,386]){rect(c,shade(d.floor,fish?1.14:.83),x,129,151,224);for(let y=132;y<351;y+=18)for(let xx=x+3;xx<x+149;xx+=18){rect(c,shade(d.floor,.91+r()*.15),xx,y,17,17);if(fish||potions)rect(c,shade(d.wall,.9),xx+6,y+6,2,2)}}
  if(theme==='weaver'||theme==='rug-shop'||theme==='bazaar'||theme==='reed'){rug(106,171,126,75,d.accent2,0);rug(405,240,116,81,d.accent,2)}else rug(275,325,90,50,d.accent,1);
 }else if(kind==='study'){rug(96,163,158,186,shade(d.accent,.86),1);rug(386,163,158,186,d.accent2,0);rect(c,d.metal,273,140,94,2);rect(c,d.metal,273,367,94,2)}
 else{rug(224,143,192,238,d.accent,d.rugPattern%3);for(const x of [102,438])rug(x,208,100,149,d.accent2,2);poly(c,d.metal,[[320,155],[336,173],[320,191],[304,173]])}
 // Cut-away walls with separate floor wings: their collision rectangles match the art.
 for(const [tx,ty,w,h] of d.partitions){const x=tx*TILE,y=ty*TILE;rect(c,shade(d.trim,.65),x,y,w*TILE,h*TILE);rect(c,d.wall,x+1,y+1,w*TILE-2,h*TILE-6);rect(c,shade(d.wall,1.2),x+1,y+1,w*TILE-2,3);rect(c,d.trim,x,y+h*TILE-4,w*TILE,4)}
 for(const f of d.fixtures)paintInteriorFixture(c,d,f);
 if(d.service){const {x,y}=d.service;rect(c,shade(d.accent,.7),x-12,y-9,24,13);rect(c,d.metal,x-12,y-9,24,1);rect(c,d.metal,x-12,y+3,24,1)}
 rect(c,shade(d.trim,.65),294,397,52,12);rect(c,d.metal,295,395,50,3);rect(c,shade(d.wall,1.1),305,386,30,8);
 for(const x of [93,547])for(const y of [141,354]){rect(c,shade(d.trim,.7),x-4,y-3,9,5);rect(c,d.metal,x-2,y-7,5,6);rect(c,'#ffdf91',x,y-9,1,3)}
 // Decorative wall-side ferns/pots, never across the walking/door aisle.
 for(const x of [96,544]){const y=210+(d.index%3)*48;rect(c,d.trim,x-5,y,12,7);leaf(c,x,y,d.number*101+x,.75,true)}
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
  rect(c,colors[1],x,y,16,16);
  rect(c,colors[2],x+1,y+1,14,14);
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
  const x=tx*TILE,y=ty*TILE,ww=w*TILE,hh=h*TILE,vertical=['north','south'].includes(z.ends?.[1]?.direction);
  rect(c,'#263d34aa',x-2,y+2,ww+4,hh);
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
function paintLandmark(c,l,r){
 const x=l.x*TILE+8,y=l.y*TILE+10,p=(col,a,b,w,h)=>rect(c,col,x+a,y+b,w,h);
 if(l.kind==='camp'){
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
  p('#4c7472',-9,1,18,3);poly(c,'#66989e',[[x-7,y],[x-5,y-9],[x-2,y-15],[x+1,y-8],[x-1,y]]);poly(c,'#a3d6ce',[[x-5,y-1],[x-2,y-15],[x-2,y-1]]);
  poly(c,'#76a9af',[[x+1,y],[x+3,y-16],[x+7,y-11],[x+6,y]]);p('#ebf4d8',3,-13,1,4);p('#c4e6ce',-3,-8,2,2);
 }else if(l.kind==='fern'||l.kind==='reeds'){
  for(let i=0;i<7;i++){const a=-Math.PI+(i+1)*Math.PI/8,xx=Math.cos(a)*10,yy=Math.sin(a)*10;poly(c,i%2?'#326e43':'#56954c',[[x,y],[x+xx,y+yy],[x+xx+3,y+yy+3]]);p('#8ab76a',Math.round(xx*.7),Math.round(yy*.7),2,1)}
  p('#2b5e43',-2,0,5,3);
 }else if(l.kind==='oasis'){
  for(let i=0;i<4;i++){const a=(i-1.5)*7;p('#4f7850',a,-6-i%2*4,3,8);p('#8eac6d',a+1,-6-i%2*4,1,7);p('#d6bb7d',a-1,2,5,1)}
 }else{
  for(let i=0;i<12;i++){const a=Math.floor(r()*24)-12,b=Math.floor(r()*14)-9;p('#477849',a,b,1,3);p(['#e2c37b','#d68a8d','#d5dca4','#a6a2d7'][i%4],a-1,b-1,3,2);p('#f6edc2',a,b-1,1,1)}
 }
}
export function paintZone(c,zone='emberhaven',includeTrees=true){
 if(zone==='emberhaven'){paintMap(c,includeTrees);return}
 const z=zoneInfo(zone);if(!z)return;if(z.biome==='interior'){paintInterior(c,z);return}
 const P=palettes[z.biome]||palettes.mediterranean,r=rng([...zone].reduce((v,x)=>v+x.charCodeAt(0),17));
 const W=COLS*TILE,H=ROWS*TILE;
 rect(c,P[0],0,0,W,H);
 for(let i=0;i<4400;i++){const x=Math.floor(r()*W),y=Math.floor(r()*H);rect(c,P[1+i%4],x,y,1+Math.floor(r()*4),1+Math.floor(r()*2))}
 for(let i=0;i<320;i++){const x=Math.floor(r()*W),y=Math.floor(r()*H);rect(c,i%5===0?'#e2b98d':P[4],x,y,1,1)}
 // paint continuous stepping-stone trail rather than a paved highway in forest zones.
 for(const p of z.paths){const [x,y,w,h]=p.map(v=>v*TILE);rect(c,P[5],x,y,w,h);
  for(let yy=y+1;yy<y+h-1;yy+=z.trail?6:7)for(let xx=x+1;xx<x+w-1;xx+=z.trail?10:8){
   const shift=yy%12?4:0;if(xx+shift+4>=x+w-1)continue;
   rect(c,z.trail?shade(P[5],1.11):P[6],xx+shift,yy,z.trail?3+Math.floor(r()*5):6,z.trail?1+Math.floor(r()*3):5)
  }
 }
 if(!z.trail){rect(c,P[5],292,190,56,48);rect(c,P[6],295,193,50,42);
  for(let x=298;x<344;x+=5)for(let y=196;y<232;y+=5)rect(c,(x+y)%10?P[3]:P[5],x,y,3,3);
  const water=z.biome==='snow'?'#c2e3e5':'#77af9d';rect(c,'#645b49',305,200,30,24);rect(c,water,307,202,26,20);rect(c,'#e3d1a2',315,208,10,8)
 }
 if(z.biome==='swamp'&&!z.trail){for(const [x,y,w,h] of [[36,47,60,34],[520,316,70,42],[108,389,75,28]]){rect(c,'#263b42',x,y,w,h);rect(c,'#426c69',x+3,y+3,w-6,h-6);for(let k=0;k<12;k++)rect(c,'#65948a',x+4+(k*17)%Math.max(8,w-10),y+4+k*5%Math.max(5,h-8),5,1)}}
 if(z.trail){
  // Path shoulders are naturally irregular and softened with grass, tiny rocks and mushrooms.
  for(let i=0;i<330;i++){const tx=1+Math.floor(r()*(COLS-2)),ty=1+Math.floor(r()*(ROWS-2));if(within(z.paths,tx,ty)||within(z.water||[],tx,ty)||within(z.bridges||[],tx,ty))continue;
   const x=tx*TILE+Math.floor(r()*14),y=ty*TILE+Math.floor(r()*13),color=shade(P[3],.85+Math.floor(r()*4)*.08);
   if(i%7===0){rect(c,shade(P[2],.7),x-2,y,6,3);rect(c,P[4],x-1,y-1,5,2);rect(c,shade(P[4],1.14),x,y-1,2,1)}
   else if(i%6===0&&z.biome!=='desert'){rect(c,'#756344',x,y,1,3);rect(c,z.biome==='snow'?'#e5dec0':'#c68b63',x-2,y-2,5,2);rect(c,'#f6e3ae',x,y-2,1,1)}
   else{rect(c,color,x,y,3,1);rect(c,P[4],x+1,y-2,1,3)}
  }
  paintRiver(c,z,r);
  for(const landmark of z.landmarks||[])paintLandmark(c,landmark,r);
 }
 if(z.biome==='desert'){for(let i=0;i<65;i++){const x=Math.floor(r()*W),y=Math.floor(r()*H);rect(c,'#e5ca92',x,y,5+r()*8,1)}}
 if(z.biome==='snow'){for(let i=0;i<120;i++){const x=Math.floor(r()*W),y=Math.floor(r()*H);rect(c,'#f2f4e8',x,y,3+r()*4,2)}}
 for(const [tx,ty] of z.props){const x=tx*TILE,y=ty*TILE;rect(c,'#5e4836',x+2,y+1,12,14);rect(c,'#b08a50',x+3,y+2,9,10);rect(c,'#443e36',x+2,y+4,12,2);rect(c,'#443e36',x+2,y+11,12,2)}
 z.buildings.forEach((b,i)=>building(c,b,i,z.biome));
 if(includeTrees)z.trees.forEach(([tx,ty,type],i)=>drawTree(c,tx*TILE+8,ty*TILE+12,type,i*17+4));
 // bush silhouettes at outer edges, beyond collision walls
 for(let i=0;i<W;i+=18){leaf(c,i,5,17+i,1);leaf(c,i,H-2,874+i,1)}
}
export function ensureZoneArt(textures,zone){
 const key='map:'+zone;if(textures.exists(key))return;
 const map=textures.createCanvas(key,COLS*TILE,ROWS*TILE);paintZone(map.getContext(),zone,false);map.refresh();
 const z=zoneInfo(zone);z.trees.forEach(([tx,ty,type],i)=>{const t=textures.createCanvas('tree:'+zone+':'+i,52,58);drawTree(t.getContext(),26,50,type,i*17+4);t.refresh()});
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
export function paintCampaignStructure(c,kind,biome){
 const style={inn:1,shop:3,temple:0,hall:2,study:5,home:4}[kind]??4;
 const roof={coast:'#b95d43',mediterranean:'#ad7650',jungle:'#88734c',pine:'#8e6654',snow:'#6c8586',swamp:'#7e7857',desert:'#be8f52',dungeon:'#727878',city:'#886b62'}[biome]||'#ad7650';
 building(c,{x:0,y:0,w:6,h:4,roof},style,biome);
}
