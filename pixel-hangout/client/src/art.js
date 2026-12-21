import { RACES } from '/shared/races.js';
import { TILE, COLS, ROWS, PATHS, PIERS, PROPS, BUILDINGS, TREES, zoneInfo, interactions, interiorFixtures } from '/shared/map.js';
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

const palettes={
 jungle:['#355c40','#244b38','#4c754a','#6c8451','#8ca35c','#b39b71','#d7bd89'],
 mediterranean:['#52694b','#365d42','#6d8159','#91a270','#b8b880','#bfa47c','#e0c99f'],
 desert:['#bda06e','#997d56','#c9aa77','#e0c28c','#ecd6a1','#ad8a58','#dfc392'],
 snow:['#b6ccd0','#8faeb8','#c7d9dc','#ecf1ea','#b6d1d5','#8d9da1','#d5d9d2'],
 swamp:['#364d4d','#263e45','#4b6664','#688475','#8b9d80','#7f8777','#a6a591'],
 pine:['#637b70','#3d6058','#779084','#a3b6aa','#cad5c3','#8d9da1','#d5d9d2'],
};
function paintInterior(c,z){
 const kind=z.building.kind;
 const W=COLS*TILE,H=ROWS*TILE;
 rect(c,'#112320',0,0,W,H);
 // A lit, hand-laid floor, wall faces and ornamental joinery.
 rect(c,'#1e2e2a',65,63,510,360);rect(c,'#e1c293',80,78,480,330);
 const floor=kind==='temple'||kind==='hall'?'#9b9a82':kind==='shop'?'#a58c66':'#936e50';
 rect(c,floor,80,110,480,299);
 for(let y=111;y<407;y+=8)for(let x=80+(y%16===0?5:0);x<557;x+=16){rect(c,shade(floor,.87),x,y+7,15,1);rect(c,shade(floor,1.1),x+1,y+1,14,1)}
 rect(c,'#b99a73',80,78,480,32);rect(c,'#e0ca9d',82,78,476,6);rect(c,'#674c39',80,108,480,3);
 for(let x=97;x<548;x+=44){rect(c,'#7a684f',x,87,14,16);rect(c,'#f2cb8b',x+2,89,10,12);rect(c,'#7f7754',x+7,88,1,14);rect(c,'#7f7754',x+1,95,12,1)}
 rect(c,'#7a6347',80,110,5,298);rect(c,'#7a6347',555,110,5,298);
 rect(c,'#874d45',276,176,88,190);rect(c,'#c9996a',279,179,82,184);rect(c,'#95574d',283,183,74,176);
 for(let y=191;y<354;y+=24){poly(c,'#c29161',[[320,y],[331,y+10],[320,y+20],[309,y+10]]);rect(c,'#edcd8c',318,y+8,4,4)}
 for(const [x,y,w,h] of interiorFixtures(kind)){
  const a=x*TILE,b=y*TILE,ww=w*TILE,hh=h*TILE;
  rect(c,'#392f29',a+2,b+7,ww-2,hh-4);rect(c,'#674b35',a,b,ww,hh-5);rect(c,'#ad8052',a+2,b+1,ww-4,hh-9);rect(c,'#cfaa75',a+4,b+2,ww-8,2);
  if(kind==='study'||kind==='shop'){for(let i=6;i<ww-5;i+=8){rect(c,['#8d5449','#749075','#c59e63','#677d8b'][i%4],a+i,b+4,5,hh-14);rect(c,'#dfc38d',a+i+1,b+6,3,1)}}else if(kind==='temple'){rect(c,'#e9d1a0',a+12,b+5,ww-24,hh-15);rect(c,'#8e6e4c',a+ww/2-3,b+5,6,hh-15)}else{
   for(let i=9;i<ww-9;i+=16){rect(c,'#5d4132',a+i,b+9,7,6);rect(c,'#d5ac6a',a+i+1,b+9,4,2)}
  }
 }
 // exit and welcome runner.
 rect(c,'#4a3a2d',294,397,52,12);rect(c,'#deb97f',295,395,50,3);rect(c,'#e9d4a2',305,386,30,8);
 for(const x of [91,545])for(const y of [133,348]){rect(c,'#5e4a36',x-4,y-3,9,5);rect(c,'#eac378',x-2,y-7,5,6);rect(c,'#ffdf91',x,y-9,1,3)}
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
 if(z.biome==='swamp'){for(const [x,y,w,h] of [[36,47,60,34],[520,316,70,42],[108,389,75,28]]){rect(c,'#263b42',x,y,w,h);rect(c,'#426c69',x+3,y+3,w-6,h-6);for(let k=0;k<12;k++)rect(c,'#65948a',x+4+(k*17)%Math.max(8,w-10),y+4+k*5%Math.max(5,h-8),5,1)}}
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
