import {drawTree} from './art.js';
import {paintArenaAtmosphere} from './battle-atmosphere.js';
import {paintBattleLandmark} from './battle-landmarks.js';
import {paintBattleFloorDetail} from './battle-floor-detail.js';

const W=320,H=224;
const palettes={
 forest:['#293026','#343a2a','#464734','#111c1a','#1e2f24','#69714b','#deda8e'],
 jungle:['#222d27','#344332','#454f37','#142821','#284637','#638354','#b4d478'],
 desert:['#503f33','#624d3a','#776044','#382b28','#77553e','#a7895b','#ffcf78'],
 swamp:['#28312f','#343d32','#41463a','#122827','#244640','#6b8063','#c7e699'],
 snow:['#46585d','#55696c','#627981','#273c44','#394f5c','#87a7a8','#d6ecdf'],
 cave:['#242333','#302c42','#3a344c','#191827','#413754','#756095','#c8a7ee'],
 coast:['#314044','#424d47','#595f4d','#172f37','#296064','#7da99d','#d3ddaf'],
 city:['#302c31','#41393b','#51464b','#221e26','#503b3d','#776368','#f9bc78'],
 ruins:['#362e35','#493b40','#5c494d','#231c29','#483443','#806572','#ffab7f'],
 storm:['#302932','#44353d','#573b41','#211c2b','#713e43','#a56357','#ffd78d']
};
const rand=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
function seedFor(key){let n=2166136261;for(const c of String(key))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0}
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))};
function poly(c,pts,color){c.fillStyle=color;c.beginPath();for(const [i,[x,y]] of pts.entries())i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y));c.closePath();c.fill()}
function line(c,pts,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.beginPath();for(const [i,[x,y]] of pts.entries())i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y));c.stroke()}
function crystal(c,x,y,s,p){poly(c,[[x-7*s,y+2*s],[x-5*s,y-10*s],[x+2*s,y-18*s],[x+7*s,y-8*s],[x+8*s,y+1*s]],p[4]);poly(c,[[x-4*s,y-7*s],[x+2*s,y-18*s],[x+4*s,y-3*s],[x,y+s]],p[5]);rect(c,x+1*s,y-12*s,1*s,6*s,p[6])}
function boulder(c,x,y,s,p){poly(c,[[x-9*s,y+4*s],[x-12*s,y-4*s],[x-6*s,y-12*s],[x+5*s,y-13*s],[x+12*s,y-4*s],[x+9*s,y+4*s]],p[3]);poly(c,[[x-10*s,y-5*s],[x-3*s,y-12*s],[x+6*s,y-11*s],[x+10*s,y-6*s],[x+1*s,y-3*s]],p[4]);rect(c,x-6*s,y-10*s,6*s,1*s,p[5])}
function flame(c,x,y,p){rect(c,x-1,y-1,3,8,p[3]);rect(c,x-3,y-6,7,7,p[4]);rect(c,x-1,y-8,3,6,p[6]);rect(c,x,y-5,1,4,'#fff0b1')}
function rubble(c,x,y,p,s=1){rect(c,x-7*s,y-1,18*s,5*s,p[3]);poly(c,[[x-7*s,y],[x-6*s,y-7*s],[x+4*s,y-9*s],[x+10*s,y-5*s],[x+8*s,y+2*s]],p[4]);rect(c,x-5*s,y-6*s,9*s,2*s,p[5])}
function pillar(c,x,y,p,lean=0){rect(c,x-10,y+1,24,5,p[3]);poly(c,[[x-6,y+2],[x-6+lean,y-31],[x+6+lean,y-33],[x+7,y+2]],p[4]);line(c,[[x-4+lean,y-29],[x-4,y]],p[5],2);rect(c,x-9,y,19,4,p[5]);poly(c,[[x-7+lean,y-32],[x+5+lean,y-35],[x+10+lean,y-30],[x-8+lean,y-28]],p[5]);rect(c,x-1+lean,y-31,4,1,p[6])}
function shoreline(c,p,r,swamp){
 const bank=[];for(let y=-8;y<=H+12;y+=12)bank.push([W-47+Math.sin(y*.052)*9+Math.floor(r()*6),y]);
 poly(c,[...bank,[W+2,H+12],[W+2,-8]],p[3]);line(c,bank.map(([x,y])=>[x+3,y]),p[5],2);
 for(let i=0;i<116;i++){const y=Math.floor(r()*H),x=W-30+r()*35;if(x>W-33+Math.sin(y*.052)*9)rect(c,x,y,3+r()*14,1,i%5?p[4]:p[5])}
 for(let i=0;i<12;i++){const y=10+i*18,x=W-53+Math.sin(y*.052)*9;if(swamp){for(let a=0;a<4;a++)line(c,[[x+a*2,y],[x+a*3-3,y-5-r()*5]],p[5],1)}else if(i%3===0)rubble(c,x,y,p,.72)}
}
function drawFloor(c,theme,seed){
 const p=palettes[theme]||palettes.forest,r=rand(seed);
 rect(c,0,0,W,H,p[0]);
 // A shared noise seed, but not a shared checkerboard. Sand, powder snow,
 // coastal sand and mud form layers; cavern/volcanic stone forms facets.
 if(['desert','snow','coast','swamp'].includes(theme)){
  const cold=theme==='snow',wet=theme==='coast'||theme==='swamp',ridges=cold?26:theme==='desert'?36:20;
  c.save();for(let i=0;i<ridges;i++){
   const x=r()*W,y=r()*H,l=20+r()*(cold?51:62),h=3+r()*(cold?12:8);
   c.globalAlpha=cold?.27:wet?.32:.24;
   poly(c,[[x-l*.55,y],[x-l*.28,y-h*.45],[x+l*.08,y-h*.6],[x+l*.55,y-h*.13],[x+l*.3,y+h*.36],[x-l*.25,y+h*.48]],i%3?p[1]:p[2]);
  }
  for(let i=0;i<180;i++){const x=r()*W,y=r()*H;c.globalAlpha=.15+r()*.16;rect(c,x,y,2+r()*(cold?7:4),1,i%3?p[2]:p[1])}c.restore()
 }else if(theme==='cave'||theme==='storm'){
  c.save();for(let i=0;i<67;i++){
   const x=r()*W,y=r()*H,s=5+r()*16,h=4+r()*11;c.globalAlpha=.22+r()*.14;
   poly(c,[[x-s,y+h*.2],[x-s*.55,y-h],[x+s*.2,y-h*.92],[x+s,y-h*.2],[x+s*.67,y+h*.73],[x-s*.28,y+h]],i%3?p[1]:p[2]);
  }
  for(let i=0;i<120;i++){c.globalAlpha=.14+r()*.13;rect(c,r()*W,r()*H,1+r()*5,1,i%3?p[2]:p[3])}c.restore()
 }else for(let y=0;y<H;y+=8)for(let x=0;x<W;x+=8){const v=r();if(v>.43)rect(c,x,y,8,8,v>.91?p[2]:p[1]);if(r()>.66)rect(c,x+r()*6,y+r()*6,1+r()*4,1,v>.71?p[0]:p[2])}
 paintBattleFloorDetail(c,theme,seed);
 if(theme==='city'||theme==='ruins'){
  for(let y=4;y<H;y+=11)for(let x=(y%2)*7-8;x<W;x+=15){line(c,[[x,y+7],[x+13,y+7]],p[3]);line(c,[[x+13,y+7],[x+13,y]],p[3]);if(r()>.68)rect(c,x+1,y+1,6,1,p[5])}
  for(let i=0;i<7;i++){const x=15+i*42,y=i%2?48:57;pillar(c,x,y,p,i%2?-3:2);if(i%2===0)flame(c,x+17,y-9,p)}
  for(let i=0;i<16;i++)rubble(c,i%2?8+r()*32:264+r()*50,86+r()*135,p,.5+r()*.7);
  if(theme==='ruins'){c.save();c.globalAlpha=.48;for(const n of [21,28,37]){const pts=Array.from({length:9},(_,i)=>[160+Math.cos(i*Math.PI/4)*n,126+Math.sin(i*Math.PI/4)*n]);line(c,pts,p[5],1)}for(let i=0;i<8;i++){const t=i*Math.PI/4;line(c,[[160+Math.cos(t)*23,126+Math.sin(t)*23],[160+Math.cos(t+.19)*35,126+Math.sin(t+.19)*35]],p[6])}c.restore()}
 }else if(theme==='desert'){
  for(const [x,y,scale] of [[24,56,1.5],[280,69,1.25],[31,163,1.3],[290,157,1.45],[86,207,.95],[243,208,1.1]]){
   const dune=arr=>arr.map(([a,b])=>[x+a*scale,y+b*scale]);
   poly(c,dune([[-30,11],[-20,2],[-8,-9],[6,-13],[19,-8],[30,3],[43,10],[24,14],[-15,16]]),'#49372f');
   poly(c,dune([[-30,10],[-18,2],[-8,-8],[6,-13],[19,-8],[30,3],[43,10],[18,8],[-9,12]]),'#846449');
   line(c,dune([[-19,3],[-7,-7],[6,-12],[17,-8]]),'#ac8458',1);
   line(c,dune([[-8,8],[7,4],[22,6],[32,9]]),'#a17a51',1);
  }
  for(let i=0;i<17;i++){const x=i%2?12+r()*48:255+r()*58,y=r()*H;line(c,[[x-15,y+2],[x-9,y-1],[x+4,y-3],[x+17,y]],p[5],1);if(i%3===0)pillar(c,x,y+8,p,i%2?4:-2)}
  for(let i=0;i<15;i++){const x=11+i*23,y=19+r()*12;if(i%2)rubble(c,x,y,p,.85);else boulder(c,x,y,1.1,p)}
 }else if(theme==='swamp'||theme==='coast'){
  shoreline(c,p,r,theme==='swamp');for(let i=0;i<10;i++){const x=9+r()*32,y=12+i*22;if(theme==='swamp')drawTree(c,x,y,'willow',seed+i);else if(i%3===0)drawTree(c,x,y,'palm',seed+i);else rubble(c,x,y,p,.8)}
  if(theme==='swamp')for(const xy of [[18,87],[55,172],[268,144]])flame(c,...xy,p);
 }else if(theme==='cave'||theme==='storm'||theme==='snow'){
  for(let i=0;i<20;i++){const x=i*17,y=12+r()*14;poly(c,[[x-10,0],[x+20,0],[x+15,y-7],[x+7,y],[x-3,y-5]],p[3]);if(i%2===0)boulder(c,x,y+5,.7+r()*.6,p)}
  for(let i=0;i<18;i++){const x=i%2?10+r()*38:267+r()*48,y=39+r()*174,s=.65+r()*.75;if(theme==='cave'||theme==='snow'&&i%3===0)crystal(c,x,y,s,p);else boulder(c,x,y,s,p)}
  if(theme==='storm')for(const [x,y,d] of [[23,75,1],[292,109,1.2],[35,158,1.35],[284,193,.85]]){
   const well=coords=>coords.map(([a,b])=>[x+a*d,y+b*d]);
   poly(c,well([[-31,-3],[-14,-15],[4,-14],[22,-8],[29,3],[18,13],[-6,14],[-28,8]]),'#201b27');
   poly(c,well([[-24,-3],[-12,-10],[4,-9],[18,-7],[23,3],[16,9],[-6,11],[-22,5]]),'#ad4a35');
   poly(c,well([[-22,-2],[-10,-8],[5,-6],[16,-6],[20,2],[10,4],[-3,7],[-17,4]]),'#e18246');
   line(c,well([[-15,0],[-7,-3],[2,-2],[8,-5],[14,-2]]),'#fabf67',2);
   for(const [a,b] of [[-21,4],[0,7],[18,1]])rect(c,x+a*d,y+b*d,3*d,1,'#ffd593');
  }
  if(theme==='storm')for(const [x,y] of [[9,189],[53,124],[264,109],[301,153]]){line(c,[[x-15,y-12],[x-4,y-5],[x+6,y-6],[x+13,y+5],[x+21,y+11]],p[3],5);line(c,[[x-15,y-12],[x-4,y-5],[x+6,y-6],[x+13,y+5]],p[5],2);line(c,[[x-13,y-10],[x-4,y-5],[x+6,y-6]],p[6],1)}
  if(theme==='snow')for(let i=0;i<9;i++)drawTree(c,i%2?10+r()*24:276+r()*37,36+i*21,'pine',seed+i);
 }else{
  const tree=theme==='jungle'?'jungle':'oak';
  for(let x=-9;x<W+12;x+=22)drawTree(c,x,21+Math.floor(r()*15),tree,Math.floor(r()*65535));
  for(let i=0;i<23;i++){const x=i%2?8+r()*45:269+r()*48,y=44+r()*184;drawTree(c,x,y,tree,seed+i);if(i%4===0)rubble(c,x+14,y+4,p,.65)}
  for(const [x,y] of [[58,95],[267,93],[52,183],[274,177]])flame(c,x,y,p);
 }
 paintBattleLandmark(c,theme,seed);
 const vignette=c.createRadialGradient(W*.5,H*.53,H*.18,W*.5,H*.53,W*.62);vignette.addColorStop(0,'#0b091000');vignette.addColorStop(.77,'#0b09102a');vignette.addColorStop(1,'#0b0910a0');c.fillStyle=vignette;c.fillRect(0,0,W,H);
}
export function createBattleTerrain(){
 const backing=document.createElement('canvas');backing.width=W;backing.height=H;const brush=backing.getContext('2d');
 let key='',motifs=[];
 return function paint(c,w,h,theme,variant,t=0,reduce=false){
  if(!Object.hasOwn(palettes,theme))theme='forest';
  const next=theme+':'+String(variant||'');
  if(next!==key){key=next;const seed=seedFor(key);drawFloor(brush,theme,seed);const r=rand(seed);motifs=Array.from({length:44},()=>[r(),r(),.3+r()*.7,r()])}
  c.imageSmoothingEnabled=false;c.drawImage(backing,0,0,w,h);
  if(reduce)return;
  const speed=theme==='snow'?.00014:theme==='storm'?.00009:.00003,groundFog=['swamp','cave','ruins'].includes(theme);
  c.save();c.fillStyle=palettes[theme][6];
  const sx=w/W,sy=h/H;
  for(const [x,y,f,phase] of motifs){const a=(y+t*speed*f)%1,b=(x+t*speed*(theme==='snow'?.42:.22)+1+.015*Math.sin(t*.0008+phase*7))%1;
   c.globalAlpha=groundFog?.035+.027*f:(.14+.26*Math.sin(phase*6+t*.0011)**2)*f;
   const strip=groundFog&&f>.71;
   c.fillRect(Math.floor(b*W)*sx,Math.floor(a*H)*sy,(strip?22:theme==='snow'?1.4:1)*sx,(strip?2:1)*sy);
  }
  c.restore();
  paintArenaAtmosphere(c,w,h,theme,t,reduce);
 }
}
