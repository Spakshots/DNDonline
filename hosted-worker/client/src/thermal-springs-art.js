// Geothermal pool art derives from the same water rectangles and ledges as
// server collision. Warm amber lanterns contrast with blue snow and turquoise.
const R=(c,col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(0,Math.round(w)),Math.max(0,Math.round(h)))};
const inside=(list,x,y)=>list.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);
export function paintThermalSprings(c,z){
 const wet=(x,y)=>inside(z.water,x,y),ledge=(x,y)=>inside(z.bridges,x,y),path=(x,y)=>inside(z.paths,x,y);
 for(let y=0;y<30;y++)for(let x=0;x<40;x++){
  const px=x*16,py=y*16,s=(x*37+y*13)%5;
  R(c,['#d9e0dd','#dce5e1','#d0dfe0','#d8e2dc','#cbdcde'][s],px,py,16,16);
  if((x*7+y*9)%4===0){R(c,'#edf0e8',px+2,py+3,9,2);R(c,'#b7ccd0',px+7,py+12,6,1)}
  if(wet(x,y)){
   const upper=x>=17&&x<23,west=x<17,color=upper?['#88b9b8','#91c6bf','#80b4b6']:west?['#8aa388','#9eb18c','#b2bc95']:['#40897e','#4b9b88','#59a993'];
   R(c,color[s%3],px,py,16,16);if((x+y)%3===0){R(c,upper?'#cce3d9':west?'#d8d4a0':'#9cdac3',px+3,py+5,9,1);R(c,upper?'#a9d4d5':west?'#b9c391':'#79ba9e',px+7,py+11,6,1)}
   // Pixel-stone rim follows exact water tile perimeter.
   for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])if(!wet(x+dx,y+dy)){const xx=px+(dx===1?12:0),yy=py+(dy===1?12:0);R(c,'#718b88',xx,yy,dx?4:16,dy?4:16);R(c,'#c3cabe',xx+(dx===1?2:0),yy+(dy===1?2:0),dx?2:16,dy?2:16)}
  }
  if(path(x,y)&&!wet(x,y)){R(c,['#9c7958','#a48360','#b1926a'][s%3],px,py,16,16);R(c,'#6c5847',px,py+15,16,1);R(c,'#c3a57b',px+1,py+2,14,1);if((x+y)%2===0)R(c,'#80664d',px+2,py+9,3,1)}
  if(ledge(x,y)){R(c,['#b1b2a2','#9daea4','#a8b8ac'][s%3],px,py,16,16);R(c,'#657d7a',px,py+14,16,2);R(c,'#ced5c1',px+1,py+2,14,2);if((x+y)%2===0)R(c,'#84968a',px+4,py+8,6,1)}
 }
 for(const s of [{x:248,y:244},{x:392,y:244},{x:320,y:124}]){R(c,'#5f807c',s.x-18,s.y+1,36,6);R(c,'#c6d2bf',s.x-15,s.y-2,30,4);R(c,'#82978a',s.x-12,s.y+3,24,2)}
 for(const l of z.landmarks||[]){const x=l.x*16+8,y=l.y*16+10;R(c,'#50615c',x-5,y,10,3);R(c,'#67513d',x-2,y-21,4,22);R(c,'#554a36',x-5,y-25,10,13);R(c,'#f4cb76',x-3,y-23,6,9);R(c,'#fff0ac',x-1,y-22,2,7);R(c,'#c0a46e',x-6,y-26,12,3);R(c,'#a4a18c',x-8,y+3,16,2)}
 // Decorative frosted boulders set outside the bathing platforms.
 for(const [x,y] of [[85,117],[252,139],[165,290],[495,292],[556,105],[405,113],[274,54],[371,52],[72,358],[573,353]]){R(c,'#83999a',x-10,y-5,22,12);R(c,'#a6b5af',x-8,y-9,17,10);R(c,'#e5e9df',x-7,y-11,15,4);R(c,'#b7c8c7',x-12,y+5,25,3)}
}
const poolCenters=[[174,208,75,57],[465,208,75,57],[320,81,40,25]];
export function paintSpringSteam(g,time,reduced=false,active=null){
 const t=reduced?0:time*.001;
 for(const [i,[x,y,rx,ry]] of poolCenters.entries())for(let j=0;j<9;j++){
  const q=(j*1.71+i*.93),f=reduced?j/9:((t*.21+j*.17+i*.19)%1+1)%1;
  const xx=x+Math.cos(q)*rx*.65+Math.sin(t*.8+q)*8*(reduced?0:1),yy=y+Math.sin(q)*ry*.55-f*45;
  g.fillStyle(0xddf1e4,(1-f)*.085+.035);g.fillEllipse(xx,yy,18+f*23,7+f*9);g.fillStyle(0xeaf5e7,(1-f)*.12);g.fillEllipse(xx+4,yy-3,11+f*14,5+f*6);
  const rr=reduced?0:(t*.46+j*.13)%1;g.fillStyle(0x9fe1cb,.14+.16*(1-rr));g.fillEllipse(x+Math.cos(q)*rx*.55,y+Math.sin(q)*ry*.5,8+rr*14,2+rr*4);
 }
 if(active){g.fillStyle(0xffdf91,.10);g.fillEllipse(active.x,active.y,35,14);g.fillStyle(0xffe5a4,.34);for(let i=0;i<5;i++){const q=t+i*1.26;g.fillRect(active.x+Math.cos(q)*18,active.y+Math.sin(q)*8-8,2,2)}}
}
