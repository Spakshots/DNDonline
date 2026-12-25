// A side-on minecart journey: deep cave layers, luminous mineral seams, an
// underground river crossed on a trestle, rolling iron wheels and arriving
// daylight. World draws the passenger between the rear tub and front rim.
const R=(c,col,x,y,w,h)=>{if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))}};
const mod=(n,k)=>((n%k)+k)%k;
const palettes=[['#4a6681','#79b9c7','#d4eee5'],['#64547f','#9c81b6','#e7c4e6'],['#4c797b','#82b6a3','#d5e6b6']];
function crystal(c,x,y,h,seed){const w=Math.max(7,h*.48),lean=seed%2?1:-1,p=palettes[seed%3];for(let j=0;j<h;j+=3){const f=j/h,span=Math.max(2,w*Math.min(1,(j+1)/(h*.28),.72+(1-f)*.75)),cx=x+lean*j*.15;R(c,p[0],cx-span*.61,y-h+j,span*.61,3);R(c,p[1],cx,y-h+j,span*.39,3);if(f<.67&&j%6===0)R(c,p[2],cx-1,y-h+j,2,3);}R(c,'#415462',x-h*.15,y,Math.max(9,w),3);}

// A single colony lives alongside the underground river bridge. Its
// luminous minnows swim beneath the supports and bats cross the vault;
// scenery coordinates are the same in both directions, no gameplay RNG.
export function paintMinecartCaveLife(c,u,motionMs=0,reduced=false,part='water'){
 if(!Number.isFinite(u)||u<=.30||u>=.76)return;
 const phase=reduced?0:motionMs*.001;
 if(part==='water'){
  const center=320+(.52-u)*1000;
  if(center<-55||center>700)return;
  for(let i=0;i<5;i++){
   const t=phase*(.7+i*.09)+i*1.63,x=center+(i-2)*22+Math.sin(t)*12,y=324+i%3*17+Math.cos(t*.7)*4;
   if(x<-16||x>656)continue;
   const side=Math.cos(t)>=0?1:-1,r=(col,a,b,w,h)=>R(c,col,x+(side===1?a:-a-w),y+b,w,h);
   r('#376b79',-7,-3,13,6);r('#478596',-5,-2,10,5);r('#77c1c5',-3,-2,7,3);
   r('#b9ddd3',0,-3,3,1);r('#9dd2ce',-2,-3,3,1);r('#284f5f',3,-1,1,1);
   const tail=reduced?0:Math.round(Math.sin(t*6)*2);r('#559da5',-8,-3+tail,3,5);r('#9dd2ce',-9,-3+tail,1,2);r('#6396a4',-9,-1+tail,1,2);
  }
 }else if(part==='vault'&&!reduced){
  const center=320+(.43-u)*1150;
  if(center<-80||center>720)return;
  for(let i=0;i<4;i++){
   const x=center+(i-1.5)*33+Math.sin(phase*.52+i)*28,y=105+i%2*29+Math.sin(phase+i*1.7)*9;
   const wing=Math.round(Math.sin(phase*10+i*1.8)*4);
   R(c,'#4b4567',x-2,y-2,4,5);R(c,'#706487',x-2,y-5,1,2);R(c,'#706487',x+1,y-5,1,2);
   for(const side of [-1,1]){
    R(c,'#645779',x+side*4-3,y-wing,6,3);R(c,'#766789',x+side*7-3,y-wing+1,6,3);
    R(c,'#645779',x+side*9-2,y-wing+3,4,2);R(c,'#8a7aa7',x+side*7-2,y-wing,4,1);
   }
  }
 }
}
// One continuous track profile, retraced in reverse. Stations sit level.
const smooth=(a,b,n)=>{const u=Math.max(0,Math.min(1,(n-a)/(b-a)));return u*u*(3-2*u)};
function trackHeight(worldX){
 const u=worldX/2200,edge=smooth(0,.12,u)*(1-smooth(.88,1,u));
 return 267+edge*(33*Math.sin(u*Math.PI*4-.35)+18*Math.sin(u*Math.PI*7+1.1)+8*Math.sin(u*Math.PI*12));
}
export function minecartRidePose(fraction,motionMs=0,reduced=false,reverse=false){
 const f=Math.max(0,Math.min(1,fraction)),u=reverse?1-f:f,worldX=u*2200,dir=reverse?-1:1;
 const trackY=x=>trackHeight(worldX+x-320);
 const center=trackY(320),slope=Math.max(-.45,Math.min(.45,(trackY(352)-trackY(288))/64));
 const jump=reduced?0:Math.sin(Math.PI*smooth(.20,.26,u))*5+Math.sin(Math.PI*smooth(.72,.78,u))*5;
 const bob=reduced?0:Math.sin(motionMs*.017)*.7*smooth(0,.06,f)*(1-smooth(.94,1,f));
 const y=Math.round(center-15-jump+bob);
 return {x:320,y,seatY:y+7,slope,dir,trackY};
}
// Behind and in front of the rider: tapered tub, recessed seat, riveted rim.
function cartPaint(c,pose,front,motionMs,reduced){
 const {x,y,slope,dir}=pose,p=(col,l,t,w,h)=>{
  for(let j=0;j<w;j+=2)R(c,col,x+l+j,y+t+(l+j)*slope,Math.min(2,w-j),h)
 };
 const tub=(col,top,bottom,widthTop,widthBottom)=>{
  for(let j=top;j<bottom;j+=2){const a=(j-top)/(bottom-top),w=Math.round(widthTop+(widthBottom-widthTop)*a);p(col,-Math.floor(w/2),j,w,Math.min(2,bottom-j))}
 };
 if(!front){
  p('#17262a',-38,10,76,6);p('#5b6566',-28,10,56,4);
  for(const cx of [-24,24]){for(let j=-8;j<=8;j++){const w=Math.floor(Math.sqrt(Math.max(0,81-j*j)));p('#152529',cx-w,15+j,Math.max(1,w*2),1);if(Math.abs(j)<6){const inner=Math.floor(Math.sqrt(49-j*j));p('#626e72',cx-inner,15+j,Math.max(1,inner*2),1)}}
   for(let i=0;i<5;i++){const a=(reduced?0:motionMs*.014*dir)+i*Math.PI*2/5;p('#a8b1ac',cx+Math.round(Math.cos(a)*5),15+Math.round(Math.sin(a)*5),2,2)}p('#b7a880',cx-2,13,4,4)}
  tub('#241f21',-16,12,84,58);tub('#5b4a42',-14,8,80,56);
  p('#b79c72',-37,-17,74,3);p('#453933',-35,-14,70,3);p('#1b272b',-32,-11,64,9);
  p('#756456',-33,-4,66,4);
  const lamp=dir*35;p('#332d28',lamp-3,-29,6,16);p('#b58250',lamp-6,-34,12,13);p('#f4c36d',lamp-4,-32,8,9);p('#fff1b9',lamp-2,-31,4,6);p('#594731',lamp-7,-35,14,3);
  return;
 }
 tub('#302e2c',-1,15,76,55);tub('#86705a',0,12,73,53);
 for(let j=2;j<=10;j+=4){const w=68-j;p(j===2?'#a68a65':'#73604e',-Math.floor(w/2),j,w,1);}
 for(const i of [-1,0,1]){const base=i*25;for(let k=0;k<12;k+=2)p('#433c37',Math.round(base*(1-k*.018))-1,k,3,2);p('#d2ae76',base-1,2,3,2)}
 p('#d3b28a',-38,-2,76,3);p('#7c6653',-36,1,72,2);p('#b99b70',-26,13,52,2);
}
export function paintMinecartForeground(c,fraction,motionMs=0,reduced=false,reverse=false){
 cartPaint(c,minecartRidePose(fraction,motionMs,reduced,reverse),true,motionMs,reduced);
}

export function paintCrystalMinecart(c,fraction,motionMs=0,reduced=false,reverse=false,layered=false){
 const f=Math.max(0,Math.min(1,fraction)),dir=reverse?-1:1,u=reverse?1-f:f,t=u*2200,phase=reduced?0:motionMs*.001,pose=minecartRidePose(f,motionMs,reduced,reverse);const river=u>.30&&u<.76;
 R(c,'#192c3a',0,0,640,480);
 // Great vaults of stone, with irregular polygonal faces in stepped pixels.
 for(let y=0;y<270;y+=8)R(c,['#202f42','#273b4b','#2d4857','#36525f','#3b5963'][Math.min(4,Math.floor(y/50))],0,y,640,8);
 for(let i=-2;i<9;i++){const x=mod(i*117-t*.11,1287)-180;for(let y=0;y<250;y+=5){const span=22+10*Math.sin(y*.035+i)+y*.08;R(c,'#243849',x-span,y,span*2,5);R(c,'#324b59',x-span,y,Math.max(4,span*.45),5)}}
 for(let i=-2;i<14;i++){const x=mod(i*71-t*.31,1136)-125,h=25+(i+15)%5*21;for(let y=0;y<h;y+=4){const span=Math.max(2,(h-y)*.37+Math.sin(y*.12+i)*4);R(c,'#172b38',x-span,y,span*2,4);R(c,'#304855',x-span,y,span*.6,4)}}
 for(let i=0;i<18;i++){
  const x=mod(i*91-t*.48,1638)-90,y=217+i%4*8;crystal(c,x,y,30+i%4*11,i);if(i%3===0)crystal(c,x+18,y+4,22+i%3*9,i+1);
  if(i%4===0){R(c,'#456673',x-26,y+2,55,3);R(c,'#628b91',x-14,y+5,29,2);}
 }
 R(c,river?'#233f4b':'#405054',0,253,640,227);
 if(river){
  // Black water reflects moving blue crystals below a real timber trestle.
  for(let y=280;y<480;y+=8)R(c,y%16?'#234c5a':'#295665',0,y,640,8);
  for(let i=0;i<84;i++){const x=mod(i*61-t*.9+phase*5,760)-60,y=289+i*31%180;R(c,i%8===0?'#75acb0':'#3c7380',x,y,9+i%6*4,1+i%2)}
  paintMinecartCaveLife(c,u,motionMs,reduced,'water');
  for(let i=-2;i<10;i++){const x=mod(i*100-t,1200)-130,yy=pose.trackY(x)+10,base=408+i%3*12;
   R(c,'#3c3531',x,yy,8,base-yy);R(c,'#745c47',x+2,yy+1,3,base-yy-3);
   for(let j=0;j<20;j++){const k=j/20,xx=x+j*4,y=yy+7+k*Math.min(110,base-yy-7);R(c,'#514538',xx,y,6,5);}
   R(c,'#4d544d',x-5,yy,18,5);R(c,'#998061',x-3,yy,14,2);
  }
 }else{
  for(let i=0;i<45;i++){const x=mod(i*73-t*.95,730)-40,y=289+i*37%185;R(c,['#526367','#30464c','#61747a'][i%3],x,y,11+i%4*6,3);if(i%7===0)crystal(c,x+15,y+8,21+i%4*7,i)}
 }
 paintMinecartCaveLife(c,u,motionMs,reduced,'vault');
 // Continuous rails with ascending and descending trestles.
 for(let x=0;x<640;x+=3){const ry=Math.round(pose.trackY(x));
  if(!river&&ry<260)R(c,'#39484a',x,ry+14,3,Math.max(1,260-ry));
  R(c,'#242d30',x,ry-7,3,22);
  if(mod(x+t,48)<32){R(c,'#635548',x,ry-5,3,19);R(c,'#96785b',x,ry-5,3,2);R(c,'#423d36',x,ry+13,3,2)}
  R(c,'#a2b0b3',x,ry-7,3,2);R(c,'#58676f',x,ry-5,3,2);R(c,'#9eacb1',x,ry+3,3,3);R(c,'#52636b',x,ry+6,3,2);
 }
 for(let i=0;i<12;i++){const x=mod(i*131-t*.8,1572)-120,ry=pose.trackY(x);
  if(x>235&&x<405)continue;
  // Give each crystal cluster a rough side-bank shelf rooted in the cave.
  for(let j=0;j<7;j+=2)R(c,j<3?'#58656a':'#364c55',x-14-j,ry-16+j,39+j*2,2);
  crystal(c,x,ry-18,24+i%4*12,i+3);
  crystal(c,x+12,ry-15,15+i%3*8,i+4);
 }
 cartPaint(c,pose,false,motionMs,reduced);
 for(let i=0;i<17;i++){const x=mod(i*87-t+phase*5,680)-20,yy=91+i*41%150;R(c,i%4===0?'#a9d8ce':'#739ba3',x,yy,i%5===0?2:1,1);}
 // At each end, a timber-shored portal opens onto a different local terrain.
 const gate=f<.13?f/.13:f>.87?(1-f)/.13:1;if(gate<1){const side=f<.13?-dir:dir,x=side>0?478+gate*170:162-gate*170;
  // A clearly lit, timber-shored station remains visible at the final stop.
  for(let y=45;y<252;y+=5){const q=Math.min(1,(y-43)/69),half=27+q*44;R(c,'#374c50',x-half-8,y,half*2+16,5);R(c,'#91aaa7',x-half,y,half*2,5);R(c,y<145?'#bccdc4':'#9fb6ac',x-half+6,y,half*2-12,5)}
  for(const dx of [-62,61]){R(c,'#554231',x+dx,61,8,201);R(c,'#aa8b62',x+dx+2,63,3,197)}R(c,'#594c3c',x-66,61,135,10);R(c,'#bfa47c',x-62,62,126,2);
  for(let i=0;i<4;i++)R(c,'#cfb58a',x-61,233+i*4,122,3);R(c,'#e8cc85',x-7,85,14,15);R(c,'#fff0bb',x-4,87,8,10);R(c,'#67553d',x-9,83,18,3);}

 if(!layered)cartPaint(c,pose,true,motionMs,reduced);
}
export function paintMinecartStation(c,x,y){
 for(let j=0;j<9;j++){const w=16+j*3;R(c,'#38494e',x-w/2,y-38+j,w,1);R(c,'#70909a',x-w/2+2,y-38+j,w-4,1)}
 R(c,'#3a4143',x-20,y-29,40,25);R(c,'#536a76',x-18,y-28,36,22);
 for(let j=0;j<15;j++){const w=12+Math.min(j,4)*2;R(c,'#273b44',x-w/2,y-25+j,w,1)}
 R(c,'#775d46',x-20,y-4,40,5);R(c,'#bca58a',x-20,y-7,40,2);R(c,'#7f9198',x-15,y-6,3,12);R(c,'#7f9198',x+13,y-6,3,12);
 for(let j=0;j<8;j++){const w=30-j;R(c,j<3?'#aa9476':'#8f7d68',x-w/2,y-16+j,w,1)}
 R(c,'#c9a77c',x-15,y-17,30,2);for(const q of [-9,9]){R(c,'#242e33',x+q-3,y-8,6,6);R(c,'#909b9a',x+q-1,y-6,2,2)}
 R(c,'#e9b768',x-3,y-34,6,7);R(c,'#ffedaf',x-1,y-33,2,5);
}
