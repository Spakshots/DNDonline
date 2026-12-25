// Ambient terrain detail runs below tactical tokens, hazards, and grid lines.
// This is cosmetic, intentionally localized, slow and non-strobing.
const frac=n=>((n%1)+1)%1,TAU=Math.PI*2,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const W=320,H=224;
export const ARENA_ATMOSPHERES=Object.freeze(['forest','jungle','desert','swamp','snow','cave','coast','city','ruins','storm']);
const wave=(t,i,rate=.23)=>.5+.5*Math.sin(t*rate+i*2.4);
function dot(c,x,y,size,color,alpha){
 c.globalAlpha=clamp(alpha);c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),size,size);
}
function bar(c,x,y,w,h,color,alpha){
 c.globalAlpha=clamp(alpha);c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),w,h);
}
function path(c,points,color,alpha,width=1){
 c.globalAlpha=clamp(alpha);c.strokeStyle=color;c.lineWidth=width;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.stroke();
}
const pools=[[23,75,1],[292,109,1.2],[35,158,1.35],[284,193,.85]];
function storm(c,t){
 for(const [i,[x,y,s]] of pools.entries()){
  for(let j=0;j<7;j++){
   const k=i*7+j,p=frac(t*.14+k*.37),xx=x+Math.sin(k*3.17+t*.32)*16*s,yy=y+Math.cos(k*4.3)*5*s;
   dot(c,xx,yy,1+(j%3===0?1:0),'#ffe09b',(.15+.4*Math.sin(p*Math.PI)**2));
   if(j<3){const rise=frac(t*.19+k*.29);dot(c,xx+(rise*4-2)*s,yy-rise*15*s,1,'#ffbe6f',.36*Math.sin(Math.PI*rise))}
  }
  const a=.17+.17*wave(t,i,.9);
  path(c,[[x-16*s,y+1*s],[x-9*s,y-3*s],[x-1*s,y-2*s],[x+5*s,y-5*s],[x+14*s,y-3*s]],'#ffe4a9',a,1);
 }
 // Thin intermittent electric veins behind the fight. No full-screen flashes.
 for(let i=0;i<2;i++){const x=i?282:28,y=12,thePulse=Math.pow(wave(t,i,1.15),4)*.24;
  path(c,[[x,y],[x+(i?-7:8),y+9],[x+(i?-3:2),y+14],[x+(i?-12:14),y+25]],'#deb5d7',thePulse,1)}
}
function snow(c,t){
 for(let i=0;i<32;i++){
  const x=frac(i*.618-t*(.022+(i%4)*.003))*W,y=frac(i*.381+t*(.018+(i%3)*.004))*H;
  const size=i%6===0?2:1,alpha=.12+.25*wave(t,i,1.3);
  dot(c,x,y,size,'#e8f9ff',alpha);
  if(i%5===0)bar(c,x+size,y-1,3,1,'#b5e8f5',alpha*.64)
 }
 for(let i=0;i<4;i++){
  const x=frac(i*.31-t*.024)*W,y=22+i*59+4*Math.sin(t*.37+i);
  path(c,[[x-16,y+1],[x-10,y],[x+5,y-1],[x+12,y+1]],'#d6ebec',.09+.09*wave(t,i,.7),1)
 }
}
function water(c,t,swamp){
 for(let i=0;i<18;i++){
  const y=frac(i*.139+t*(swamp?.01:.022))*H,bank=W-40+Math.sin(y*.052)*8,x=bank+7+frac(i*.618+t*.045)*20;
  const length=3+i%5;
  bar(c,x,y,length,1,swamp?'#a7b986':'#b7e5d9',.10+.22*wave(t,i,1.5));
  if(!swamp&&i%3===0)bar(c,x-2,y+2,length+1,1,'#6eb3b1',.15+.16*wave(t,i,.8))
 }
 if(swamp)for(let i=0;i<9;i++){
  const x=(i%2?31:258)+Math.sin(t*.44+i*2.4)*8,y=26+i*20+Math.cos(t*.32+i)*5,a=.18+.36*wave(t,i,.8);
  dot(c,x-1,y-1,3,'#bce998',a*.25);dot(c,x,y,1,'#eafeaa',a);
 }else for(let i=0;i<11;i++){
  const y=frac(i*.27-t*.013)*H,bank=W-35+Math.sin(y*.052)*8;
  dot(c,bank+2+Math.sin(t*.7+i)*2,y,1,'#e5f2c6',.25+.22*wave(t,i,1.1))
 }
}
function woods(c,t,jungle){
 for(let i=0;i<(jungle?30:23);i++){
  const x=frac(i*.618+.012*Math.sin(t*.56+i))*W,y=frac(i*.381+.017*Math.cos(t*.31+i*2))*H,a=.14+.48*Math.pow(wave(t,i,1.12),2);
  // Pixel halo around each firefly, not a whole-canvas glow.
  dot(c,x-1,y-1,3,jungle?'#c1f791':'#f4d989',a*.13);dot(c,x,y,1,jungle?'#e0ffad':'#fff0a2',a)
 }
 if(jungle)for(let i=0;i<10;i++){
  const x=(i%2?25:295)+Math.sin(t*.42+i*3)*13,y=frac(i*.291+t*.015)*H;
  path(c,[[x-2,y-1],[x,y],[x+2,y+1]],'#a6c785',.15+.09*wave(t,i,.9),1)
 }
}
function desert(c,t){
 for(let i=0;i<26;i++){
  const x=frac(i*.618+t*(.026+.008*(i%4)))*W,y=frac(i*.371+.016*Math.sin(t*.3+i))*H;
  bar(c,x,y,1+i%5,1,'#efcf91',.09+.19*wave(t,i,.92));
 }
 for(let i=0;i<6;i++){
  const x=frac(t*.018+i*.236)*W,y=(i%2?34:190)+6*Math.sin(t*.34+i);
  path(c,[[x-11,y+1],[x-4,y],[x+5,y],[x+13,y+1]],'#c8a977',.13+.1*wave(t,i,.6),1)
 }
}
function cave(c,t){
 for(let i=0;i<15;i++){
  const x=(i%2?33:286)+Math.sin(i*2.4)*19,y=18+i*13+Math.sin(t*.27+i)*4,a=.11+.35*wave(t,i,.8);
  dot(c,x-1,y-1,3,'#b8a4fa',a*.17);dot(c,x,y,1,'#e5ceff',a);
  if(i%4===0){bar(c,x-2,y,5,1,'#d2beff',a*.5);bar(c,x,y-2,1,5,'#d2beff',a*.5)}
 }
 for(let i=0;i<4;i++){const x=frac(.13*i+t*.008)*W,y=48+43*i;bar(c,x,y,18+i*4,1,'#a797cd',.065+.045*wave(t,i,.3))}
}
function masonry(c,t,ruins){
 for(let i=0;i<7;i+=2){
  const x=15+i*42+17,y=57-9,a=.12+.25*wave(t,i,2.1),lean=Math.round(Math.sin(t*1.7+i));
  dot(c,x-2,y-4,5,'#e6a45d',a*.14);bar(c,x+lean,y-7,2,5,'#ffd1a1',a);dot(c,x,y-3,1,'#fff0c0',a+.12)
 }
 for(let i=0;i<18;i++){const x=frac(i*.618+t*.005)*W,y=frac(i*.371-t*.014)*H;dot(c,x,y,1,'#f1ca99',.08+.16*wave(t,i,.7))}
 if(ruins)for(let i=0;i<8;i++){
  const angle=i*TAU/8,r=28+2*Math.sin(t*.25),x=160+Math.cos(angle)*r,y=126+Math.sin(angle)*r,a=.10+.16*wave(t,i,.65);
  path(c,[[x-1,y-2],[x+2,y],[x-1,y+2]],'#f2c8ae',a,1)
 }
}
export function paintArenaAtmosphere(c,w,h,theme,ms,reduced=false){
 if(reduced||!ARENA_ATMOSPHERES.includes(theme)||!Number.isFinite(ms)||!(w>0&&h>0))return;
 const t=ms/1000;
 c.save();c.scale(w/W,h/H);
 try {
  if(theme==='storm')storm(c,t);
  else if(theme==='snow')snow(c,t);
  else if(theme==='coast'||theme==='swamp')water(c,t,theme==='swamp');
  else if(theme==='forest'||theme==='jungle')woods(c,t,theme==='jungle');
  else if(theme==='desert')desert(c,t);
  else if(theme==='cave')cave(c,t);
  else masonry(c,t,theme==='ruins');
 } finally {c.restore()}
}
