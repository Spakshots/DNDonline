import {paintCrystalMinecart,paintMinecartStation} from './minecart-art.js';
import {paintJourneySky,paintJourneyLandmark,paintCloudbreakFalls,paintCloudbreakAerie,paintMarshEgrets,paintFrostwindIbex,paintOasisOryx,travelPainter} from './land-journey-scenes.js';
// Side-on pixel scenery scrolls at three rates; the team stays under its
// passenger while terrain, tracks and drifting snow/dust pass by.
const R=(c,col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
const wrap=(x,n)=>((x%n)+n)%n;
function mountain(c,x,y,w,h,base,cap,seed=0){
 for(let j=0;j<h;j+=4){
  const q=(j+4)/h,ww=w*Math.pow(q,.86),center=x+Math.sin(q*8+seed)*7;
  R(c,base,center-ww*.48,y+j,ww,4);
  if(j<h*(.30+.06*Math.sin(seed)))R(c,cap,center-ww*.48,y+j,ww*.8,4);
  else if(j<h*.65)R(c,cap,center-ww*.48,y+j,Math.max(0,ww*.18*(1-j/h)),3);
 }
}
function dune(c,x,y,w,h,base,light,seed=0){
 for(let j=0;j<h;j+=3){const q=(j+3)/h,ww=w*Math.sqrt(q),center=x+q*19*Math.sin(seed+1);R(c,base,center-ww*.57,y+j,ww,3);if(j<8)R(c,light,center-ww*.57,y+j,ww*.8,2)}
 R(c,light,x-28,y+h-4,49,2);
}
function rock(c,x,y,scale,snow){
 R(c,snow?'#8fadb9':'#a9815b',x-7*scale,y-3*scale,16*scale,4*scale);R(c,snow?'#9bb6c1':'#b68c64',x-5*scale,y-8*scale,12*scale,7*scale);R(c,snow?'#e0eaeb':'#cdab7d',x-3*scale,y-10*scale,8*scale,3*scale)
}
function scrub(c,x,y){
 R(c,'#a68155',x-7,y,14,3);R(c,'#736c48',x-1,y-12,3,13);R(c,'#8f8b5c',x-6,y-8,5,3);R(c,'#958b5c',x+2,y-9,5,3);R(c,'#b4a16d',x-2,y-14,3,3);
}
function pine(c,x,y,scale=1){
 R(c,'#465660',x-2*scale,y-35*scale,4*scale,35*scale);
 for(let i=0;i<4;i++){const w=(14+i*8)*scale,yy=y-44*scale+i*9*scale;R(c,'#36555b',x-w/2,yy,w,13*scale);R(c,'#bacbd1',x-w/2,yy,w,3*scale);R(c,'#e4eff0',x-w/2+3*scale,yy+3*scale,w-9*scale,2*scale)}
}
function dog(c,x,y,i,phase){
 const n=Math.round(Math.sin(phase+i*1.4)*2),fur=['#a5b1bb','#647688','#c0b5a0','#596b73'][i%4];
 R(c,'#364650',x-15,y-8,4,10);R(c,fur,x-17,y-13,4,9);R(c,'#41535e',x-8,y-6,22,10);
 R(c,fur,x-10,y-9,21,10);R(c,'#e1e7e6',x-8,y-1,14,4);
 R(c,fur,x+8,y-16,13,13);R(c,'#394a53',x+9,y-20,4,5);R(c,'#394a53',x+17,y-18,4,5);R(c,'#eaf0ea',x+14,y-10,10,5);R(c,'#22333a',x+23,y-9,3,3);R(c,'#15262d',x+17,y-12,2,2);
 R(c,'#aa533f',x+7,y-8,3,12);R(c,'#d8bd72',x+7,y-4,3,3);
 for(const [dx,offset] of [[-7,n],[1,-n],[7,-n],[12,n]])R(c,'#dce2db',x+dx+offset,y+1,3,7);
}
function camel(c,x,y,i,phase,loaded=false){
 const n=Math.round(Math.sin(phase+i*2)*2);
 R(c,'#92724e',x-24,y+20,54,5);
 for(const [dx,off] of [[-17,n],[-8,-n],[9,-n],[18,n]]){R(c,'#895334',x+dx,y+1,4,15);R(c,'#af8052',x+dx+off,y+13,4,10);R(c,'#593e35',x+dx+off-1,y+20,7,3)}
 R(c,'#a77545',x-24,y-17,50,22);R(c,'#bd8c5b',x-21,y-22,42,20);R(c,'#c9985b',x-18,y-28,19,10);R(c,'#d5a96a',x-15,y-32,12,7);
 R(c,'#ba8550',x+16,y-31,10,23);R(c,'#c79560',x+21,y-43,9,22);R(c,'#d5a66a',x+24,y-46,14,11);R(c,'#b7864c',x+33,y-41,11,6);R(c,'#603d2c',x+43,y-40,3,4);R(c,'#4b3429',x+32,y-43,2,2);R(c,'#92663c',x+23,y-49,4,7);
 R(c,'#98613e',x-28,y-19,6,3);R(c,'#7b4e37',x-32,y-17,4,11);R(c,'#aa7048',x+24,y-30,4,6);R(c,'#a63831',x+28,y-38,3,9);
 R(c,'#633d43',x-16,y-26,29,19);R(c,'#b74c45',x-15,y-25,27,12);R(c,'#e2b765',x-15,y-23,27,2);R(c,'#edd091',x-11,y-20,20,2);R(c,'#ce9b4d',x-14,y-10,24,2);
 if(loaded){R(c,'#553f35',x-19,y-28,12,19);R(c,'#c3ac72',x-18,y-27,10,14);R(c,'#6f5742',x-13,y-27,2,14);R(c,'#665143',x+2,y-30,12,22);R(c,'#98a093',x+3,y-29,10,17);R(c,'#705b43',x+8,y-29,2,17)}
}
// Pole-powered marsh punt through an evening wetland. A separate camera
// composition, slow water parallax, reflected lanterns and actual pole strokes.
export function paintMarshPunt(ctx,fraction,motionMs=0,reduced=false,light='day',reverse=false){
 const f=Math.max(0,Math.min(1,fraction)),u=reverse?1-f:f,t=u*1600,phase=reduced?0:motionMs*.002;
 const p={morning:{sky:['#6b8194','#b8b9a8','#e9d8b0'],tone:'#d4bc8e',mix:.19,glow:'#fff0bd'},day:{sky:['#8ab2bd','#b5cbb7','#dce0ba'],tone:'#b3d1af',mix:.22,glow:'#faeac4'},evening:{sky:['#4e536c','#a2858e','#e9c294'],tone:'#bd9283',mix:.11,glow:'#ffe4ac'},night:{sky:['#203147','#405469','#768481'],tone:'#192c45',mix:.42,glow:'#f6dda2'}}[light]||{sky:['#8ab2bd','#b5cbb7','#dce0ba'],tone:'#b3d1af',mix:.22,glow:'#faeac4'};
 const lit=new Set(['#ebca83','#f5dda0','#ffdfa0','#ebc780','#f4e1a5']);
 // Tint scenery, not lantern glass. Real morning/day/evening/night palette,
 // and keep the world coordinate direction separate from the boat heading.
 let c={fillStyle:'',fillRect(x,y,w,h){ctx.fillStyle=lit.has(this.fillStyle)?this.fillStyle:blendColor(this.fillStyle,p.tone,p.mix);ctx.fillRect(x,y,w,h)}};
 R(ctx,p.sky[0],0,0,640,480);
 for(let y=0;y<210;y+=4){const k=y/105,i=Math.min(1,Math.floor(k));R(ctx,blendColor(p.sky[i],p.sky[i+1],k-i),0,y,640,4)}
 if(light==='night'){
  for(let i=0;i<35;i++){const x=(i*121+17)%640,y=8+i*41%125;R(ctx,i%8===0?'#e6deb8':'#a9beca',x,y,i%10===0?2:1,1)}
  for(let v=-12;v<=12;v+=2){const w=Math.floor(Math.sqrt(Math.max(0,144-v*v)));R(ctx,'#d8dfce',532-w,53+v,w*2,2);const b=v+3;if(Math.abs(b)<=12){const k=Math.floor(Math.sqrt(144-b*b));R(ctx,p.sky[0],538-k,53+v,k*2,2)}}

 }else{
  const sx=light==='morning'?106:light==='evening'?518:438,sy=light==='day'?30:63;
  for(let i=0;i<8;i++){const v=-14+i*4,span=Math.sqrt(Math.max(0,256-v*v));R(ctx,p.glow,sx-span,sy+v,span*2,4)}
 }

 // Continuous irregular wetland banks at two parallax depths. The
 // trunks grow out of a bank instead of floating at the same horizon.
 const bankY=(x,near)=>near?192+7*Math.sin((x+t*.32)*.024)+4*Math.sin((x+t*.32)*.075):155+9*Math.sin((x+t*.12)*.013);
 for(let x=0;x<640;x+=4){
  const y=bankY(x,false);R(c,'#526d65',x,y,4,210-y);R(c,'#738978',x,y-4,4,5);
 }
 // A small number of contiguous stepped polygons, rather than per-pixel
 // texture redraws, keeps the transit frame cheap on lower-end phones.
 const tree=(x,y,scale,seed)=>{
  const r=(color,a,b,w,h)=>R(c,color,x+a*scale,y+b*scale,w*scale,h*scale);
  r('#45584b',-9,-1,18,3);r('#69553e',-2,-29,5,30);r('#9c8259',-1,-27,2,26);
  for(const [dx,dy,rx,ry] of [[-9,-30,12,9],[8,-33,12,10],[0,-38,14,8]]){
   for(let j=-ry;j<=ry;j+=3){
    const half=Math.max(2,Math.floor(rx*Math.sqrt(Math.max(0,1-(j/ry)**2))*.5)*2),a=dx-half,v=dy+j;
    r('#294d42',a,v,half*2,3);
    if(half>4){r('#47765c',a+2,v,half*2-3,2);if(j<2)r('#71976f',a+3,v,Math.max(2,half-1),1)}
   }
  }
  for(let i=0;i<7;i++){const a=-17+i*5,v=-25+(i+seed)%4,h=6+(i*7+seed)%12;r('#396752',a,v,2,h);r('#71916e',a,v+2,1,Math.max(2,h-5))}
 };
 for(let i=-2;i<17;i++){const x=wrap(i*61-t*.12,1159)-220;tree(x,bankY(x,false),.94+(i+2)%4*.21,i+40)}
 for(let x=0;x<640;x+=4){const y=bankY(x,true);R(c,'#38564f',x,y-6,4,215-y);R(c,'#698469',x,y-7,4,4);if(x%12===0)R(c,'#849774',x,y-5,3,1)}
 for(let i=0;i<15;i++){
  const x=wrap(i*83-t*.32,1245)-180,y=bankY(x,true);
  tree(x,y,1.30+i%4*.19,i+10);
  if(i%3===0){R(c,'#5e5847',x+16,y-28,3,20);R(c,'#ebca83',x+12,y-31,11,8);R(c,'#f5dda0',x+14,y-30,6,5)}
 }
 // A single named shrine sits on a real island at the midpoint in both
 // directions. Its roof, stepped banks, open arch and reflected columns
 // are visible rather than a repeated background doorway.
 const ruinX=320+(0.5-u)*900,shrineVisible=ruinX>-100&&ruinX<740;
 if(shrineVisible){
  for(let y=180;y<204;y+=3){const q=(y-180)/24,w=58+22*Math.sin(q*Math.PI);R(c,'#304b49',ruinX-w,y,w*2,3);R(c,'#60776b',ruinX-w+4,y,w*1.7,1)}
  for(let y=0;y<19;y+=3){const span=16+y*2.2;R(c,'#566661',ruinX-span,101+y,span*2,3);R(c,'#93a394',ruinX-span+3,101+y,span*.9,2)}
  R(c,'#64756d',ruinX-48,119,96,9);R(c,'#abb5a3',ruinX-50,115,100,4);
  for(const a of [-43,33]){R(c,'#536761',ruinX+a,127,11,55);R(c,'#83998a',ruinX+a+2,129,6,51);R(c,'#9baf9e',ruinX+a-2,130,15,4);R(c,'#52635c',ruinX+a-3,178,17,5);for(let j=0;j<7;j++)R(c,'#6d8377',ruinX+a,135+j*6,11,1)}
  for(let y=0;y<24;y+=3){const span=31-Math.sqrt(Math.max(0,24*24-(y-24)**2));R(c,'#7f9387',ruinX-33,129+y,span,3);R(c,'#60746c',ruinX+33-span,129+y,span,3)}
  R(c,'#596c62',ruinX-32,176,64,7);R(c,'#9aa58f',ruinX-27,174,54,3);
  for(const a of [-20,20]){R(c,'#6c6650',ruinX+a-3,158,7,14);R(c,'#ebca83',ruinX+a-2,158,5,7);R(c,'#f5dda0',ruinX+a,159,2,4)}
  R(c,'#ad9871',ruinX-5,169,10,5);R(c,'#86a097',ruinX-12,184,24,2);
 }
 for(let x=0;x<640;x+=4){const y=201+4*Math.sin((x+t*.32)*.024)+2*Math.sin((x+t*.32)*.075);R(c,'#335950',x,y,4,480-y);R(c,'#718b73',x,y-1,4,2)}
 for(let y=214;y<480;y+=8)R(c,y<290?'#365f58':y<380?'#38665c':'#416a5e',0,y,640,4);
 for(let i=0;i<80;i++){const x=wrap(i*53-t*.85+phase*4,800)-100,y=206+i*37%272;R(c,i%6===0?'#8ab5a0':'#508275',x,y,7+i%8*3,1+i%2)}
 // Broken reflections track the actual ruin and lanterns through
 // perspective. They never repeat as a rigid mirrored rectangle.
 if(shrineVisible)for(let j=0;j<24;j++){const y=204+j*3,w=48-j*1.3,shift=Math.sin(j*1.8+phase*2)*4;
  R(c,j%3===0?'#83998a':'#587c6d',ruinX-w+shift,y,Math.max(2,w*2),1);
  if(j<15)for(const a of [-20,20])R(c,j%4===0?'#f4e1a5':'#a79c67',ruinX+a+shift,y+1,Math.max(2,6-j*.25),1);
 }
 // Water lilies, reeds and drifting reflection flecks in the foreground.
 for(let i=0;i<18;i++){const x=wrap(i*77-t*1.2,1386)-110,y=350+i%5*24;R(c,'#2d4f40',x-7,y,31,7);R(c,'#79925b',x-6,y-2,24,5);R(c,'#9aa96c',x+8,y-3,8,2);if(i%4===0){R(c,'#cfa8c9',x+3,y-9,7,4);R(c,'#dfc9bd',x+4,y-11,5,4)}
  if(i%3===0)for(let j=0;j<5;j++){R(c,'#5c7550',x+j*6,y-13-j%3*7,2,23+j%3*7);R(c,'#b09b69',x+j*6-1,y-16-j%3*7,4,5)}
 }
 // The punt passes a small egret colony on the far marsh bank.
 paintMarshEgrets(c,u,motionMs,reduced);
 const bob=reduced?0:Math.round(Math.sin(phase*2.3)*2);
 // Mirror only the passenger vehicle and wake, around the authoritative seat;
 // the landscape remains at the same world-space coordinate on return trips.
 const landscape=c; if(reverse)c={fillStyle:'',fillRect(x,y,w,h){landscape.fillStyle=this.fillStyle;landscape.fillRect(640-x-w,y,w,h)}};
 // Flat-bottomed punt, bow wake, two benches and passenger position.
 for(let i=0;i<7;i++)R(c,i%2?'#86ac90':'#62998c',250-i*11,254+bob+i%3*3,100-i*6,2);
 R(c,'#28423e',267,254+bob,126,7);R(c,'#443a2c',254,244+bob,150,11);R(c,'#815d3f',263,238+bob,132,13);R(c,'#c2a272',262,237+bob,136,4);R(c,'#a67e4e',268,241+bob,120,3);R(c,'#573f2d',275,249+bob,106,4);
 R(c,'#d4b682',296,233+bob,30,6);R(c,'#9c7850',296,239+bob,30,3);R(c,'#b29260',359,235+bob,13,4);
 // Boatman at the stern. The long pole cycles between push and lift.
 const pole=Math.round(Math.sin(phase*2.7)*12),px=371,py=236+bob;
 R(c,'#4b4537',px-7,py-26,14,18);R(c,'#7c875c',px-8,py-27,16,15);R(c,'#d7b58c',px-4,py-38,10,11);R(c,'#5c5d45',px-8,py-39,17,4);R(c,'#92835b',px-4,py-45,10,6);R(c,'#5c503b',px-5,py-12,4,12);R(c,'#5c503b',px+3,py-12,4,12);
 for(let i=0;i<17;i++)R(c,'#bd9a64',px+13+Math.round((i-7)*pole/13),py-43+i*4,3,5);
 R(c,'#5f482e',276,225+bob,4,17);R(c,'#d89b55',272,218+bob,12,11);R(c,'#ffdfa0',274,219+bob,8,8);
 for(let j=0;j<7;j++)R(c,j%2?'#b1a779':'#8b9f83',271-j*2,260+j*3,13+j*4,1);
 c=landscape;
 if(!reduced&&f<1&&light!=='day')for(let i=0;i<17;i++){const x=wrap(i*67-t*.21+phase*7,700)-30,y=134+(i*23)%170;R(c,i%3?'#c8c88a':'#fff1bd',x,y,2,2)}
 // Two distinct docks, each visible on departure and arrival. Far station
 // swaps naturally with the vessel's direction.
 for(const [k,side] of [[1-u,-1],[u,1]])if(k>.78){
  const edge=320+side*(57+(1-k)/.22*350),x=side<0?edge-110:edge;
  R(c,'#594b36',x,215,110,14);R(c,'#ab8d61',x,213,110,4);
  for(let i=0;i<7;i++)R(c,'#796347',x+4+i*15,214,1,12);
  for(const a of [5,45,95]){R(c,'#63513e',x+a,212,4,35);R(c,'#9b845d',x+a+1,213,1,25)}
  R(c,'#ebc780',x+4,202,8,10);R(c,'#f5dda0',x+6,204,4,6);
 }
}
// Hanging cabin traverses a true open alpine valley. The cabin and ground
// scroll at visibly different rates; the original player sits inside the
// little coach with feet on its deck rather than on an invisible flat road.
const blendColor=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
function ropePeak(c,x,y,h,w,rock,snow,seed){
 // Two faces and a jagged snowline make every distant crag a different
 // mineral silhouette. No independent floating slices or identical triangles.
 const dark=blendColor(rock,'#151f37',.27),lit=blendColor(rock,snow,.20),snowDark=blendColor(snow,rock,.37);
 for(let j=0;j<h;j+=4){const q=(j+4)/h,irregular=(Math.sin(q*21+seed)*.027+Math.sin(q*8+seed)*.045)*w*q,span=w*Math.pow(q,.82),center=x+irregular;
  const left=Math.round(center-span*.57),right=Math.round(center+span*.43),crest=Math.round(center+span*.09+Math.sin(q*19+seed)*7*q);
  const cap=q<.24+.075*Math.sin(seed)+.028*Math.sin(q*48+seed);
  R(c,cap?snow:lit,left,y+j,Math.max(0,crest-left),4);R(c,cap?snowDark:dark,crest,y+j,Math.max(0,right-crest),4);
  // Broken snow tongues down the shaded rock face, anchoring to ridge.
  if(!cap&&q<.58&&Math.sin(q*27+seed)>.1){R(c,snowDark,crest+3,y+j,Math.max(0,Math.min(right-crest-3,span*.15*(.62-q))),2)}
  if(!cap&&q>.42&&j%12===0)R(c,blendColor(rock,snow,.15),left+Math.round(span*.11),y+j,Math.round(span*.26),2)
 }
}
export function paintCloudbreakGondola(c,fraction,motionMs=0,reduced=false,phase='day',reverse=false){
 const f=Math.max(0,Math.min(1,fraction)),t=f*1700*(reverse?-1:1),w=reduced?0:motionMs*.0018;
 const colors={
  day:['#668eac','#a5c2d2','#dbe2de','#7c9cad','#53788d','#a1bdc7','#e1e9e8','#d4e4e5'],
  morning:['#596e97','#d0adba','#f2d1a3','#969bb3','#7a819c','#c3b7c1','#f4e0c8','#e9d5cc'],
  evening:['#58496e','#ae7792','#f1bba2','#9d8d9f','#726e89','#b8a7b4','#f0d5c7','#d8c7d0'],
  night:['#162c46','#34516c','#6b8794','#536d8b','#304f69','#7797ac','#a9c6d2','#829ea9']
 }[phase]||['#668eac','#a5c2d2','#dbe2de','#7c9cad','#53788d','#a1bdc7','#e1e9e8','#d4e4e5'];
 R(c,colors[0],0,0,640,480);
 for(let y=0;y<480;y+=6){const v=Math.min(2,y/105),i=Math.min(1,Math.floor(v));R(c,blendColor(colors[i],colors[i+1],v-i),0,y,640,6)}
 if(phase==='night'){for(let i=0;i<50;i++){const x=wrap(i*97+51,640),y=11+i*43%137;R(c,i%11===0?'#f0e0bc':'#c5d7e1',x,y,i%14===0?2:1,1)}R(c,'#e2e6d9',506,36,25,25);R(c,colors[0],516,32,20,22)}
 else{const sx=phase==='morning'?115:phase==='evening'?520:490,sy=phase==='day'?37:89;R(c,'#f4d39e',sx-13,sy,26,21);R(c,'#fff0c6',sx-8,sy-5,16,32)}
 for(let i=-2;i<9;i++){const x=wrap(i*137-t*.12,1507)-160,y=98+(i+12)%4*17;ropePeak(c,x,y,260-y,226,colors[3],colors[6],i+2)}
 for(let i=-2;i<10;i++){const x=wrap(i*107-t*.31,1284)-145,y=153+(i+12)%3*24;ropePeak(c,x,y,350-y,196,colors[4],colors[5],i+6)}
 // Deep glacial river and contoured wooded foothills far beneath the
 // cabin. Perspective widens the river toward the foreground; trees follow
 // the snowy banks instead of floating against an empty flat backdrop.
 const bank=blendColor(colors[4],colors[5],.28),ice=blendColor(colors[5],colors[6],.62),stream=blendColor(colors[4],colors[3],.25);
 for(let y=315;y<480;y+=4){const d=(y-315)/165,cx=320+55*Math.sin(y*.026-t*.0008)+18*Math.sin(y*.074+t*.0013),rw=8+d*d*66;
  R(c,blendColor(bank,colors[5],d*.23),0,y,640,4);R(c,ice,cx-rw-5-d*8,y,2*rw+10+d*16,4);R(c,stream,cx-rw,y,2*rw,4);
  if(y%12===3)R(c,blendColor(stream,colors[6],.37),cx-rw*.62,y,Math.max(2,rw*.7),1)
 }
 for(let i=0;i<34;i++){const x=wrap(i*67-t*.43,2278)-130,y=338+(i%6)*22,cx=320+55*Math.sin(y*.026-t*.0008)+18*Math.sin(y*.074+t*.0013),rw=16+((y-315)/165)**2*66;if(Math.abs(x-cx)>rw+15)pine(c,x,y,.38+(y-338)/240+(i%3)*.05)}
 // A glacier-fed cataract appears once in the valley, in either direction.
 paintCloudbreakFalls(c,f,motionMs,reduced,phase,reverse);
 paintCloudbreakAerie(c,f,motionMs,reduced,phase,reverse);
 // Dark nearby flanks frame the distant river while leaving the cabin clear.
 for(let y=376;y<480;y+=5){const u=(y-376)/104,span=34+u*u*165+16*Math.sin(y*.11+t*.006);R(c,blendColor(colors[4],'#1d283c',.23),0,y,Math.round(span),5);R(c,colors[5],0,y,Math.round(span*.25),3);R(c,blendColor(colors[4],'#1d283c',.26),640-span,y,span,5)}
 // Clouds drift between the foreground coach and the remote valley floor.
 for(let i=0;i<27;i++){const x=wrap(i*83-t*.65-w*13,2241)-320,y=267+i*31%135,sz=48+i%6*13;R(c,colors[7],x,y,sz,7);R(c,colors[6],x+sz*.18,y-5,sz*.61,6);R(c,colors[7],x+sz*.33,y-11,sz*.32,7)}
 // Brief station ledges at either end, never a fictitious flat pass.
 const side=reverse?-1:1;for(const [progress,dir] of [[1-f,-side],[f,side]])if(progress>.83){const x=dir<0?272-(1-progress)/.17*330:368+(1-progress)/.17*330;
  for(let j=0;j<32;j++)R(c,colors[4],x+(dir<0?-145:0),238+j*7,145+Math.sin(j*.5)*10,7);
  R(c,colors[6],x+(dir<0?-145:0),236,145,10);
  const house=x+dir*60;R(c,'#4d4542',house-32,160,64,76);R(c,'#786451',house-29,164,58,71);
  for(let j=0;j<8;j++)R(c,'#463e38',house-28,167+j*8,56,1);
  R(c,'#a6b8bc',house-36,154,72,12);R(c,'#6a5741',x+(dir<0?-73:0),229,73,8);
  for(let j=0;j<3;j++){R(c,'#edce82',house-21+j*16,178,9,12);R(c,'#6b594c',house-20+j*16,178,2,12)}
  R(c,'#614c3d',x+dir*20-2,201,4,26);R(c,'#f1d899',x+dir*20-5,197,10,12);
  for(let j=0;j<4;j++){R(c,'#b49a71',x+(dir<0?-60:0)+j*16,226,3,7);R(c,'#6a5741',x+(dir<0?-60:0)+j*16,226,16,2)}
 }
 // A swaying grip under the diagonal cable. A non-walking ride has a
 // distinct cabin, cable sheaves, wooden benches and warm signal lantern.
 const cableY=x=>78+(reverse?1:-1)*(x-320)*.11+11*Math.sin(x/640*Math.PI);
 for(let x=0;x<640;x+=3){const y=cableY(x);R(c,'#2c3b42',x,y,4,3);R(c,'#aebec2',x,y-1,3,1)}
 const sway=reduced?0:Math.round(Math.sin(w)*2),bob=reduced?0:Math.round(Math.sin(w*1.3)*2);
 R(c,'#24333a',306,cableY(320)-6,28,12);R(c,'#bac2bc',309,cableY(320)-5,8,7);R(c,'#bac2bc',323,cableY(320)-5,8,7);
 for(let i=0;i<20;i++)R(c,'#4e544b',318+Math.round(sway*i/20),cableY(320)+5+i*4,5,4);
 const x=320+sway,y=234+bob;
 R(c,'#2a3435',x-48,y-74,96,13);R(c,'#8f6041',x-43,y-77,86,9);R(c,'#d1ac6b',x-44,y-76,88,3);
 R(c,'#514438',x-46,y-63,9,63);R(c,'#514438',x+37,y-63,9,63);R(c,'#927354',x-43,y-61,5,61);R(c,'#927354',x+39,y-61,5,61);
 R(c,'#5f4a39',x-45,y-35,90,7);R(c,'#b79866',x-42,y-35,84,3);
 R(c,'#755438',x-47,y-1,94,15);R(c,'#c4a06a',x-43,y-2,86,5);R(c,'#604634',x-42,y+9,84,5);
 for(let i=0;i<5;i++){R(c,'#8d6843',x-40+i*17,y+5,14,2);R(c,'#b99b63',x-41+i*17,y+4,2,8)}
 R(c,'#5c4837',x-36,y-50,8,15);R(c,'#ebc76e',x-34,y-49,4,11);R(c,'#fdf1a6',x-33,y-47,2,7);
 if(!reduced&&f<1)for(let i=0;i<20;i++){const xx=wrap(i*97-w*31,700)-30,yy=110+i*23%310;R(c,colors[6],xx,yy,3+i%2,1)}
}
// A wind-driven three-wheeled desert cart, distinct from the camel caravan.
// Layered ridges and a billowing triangular sail follow the heading while
// the passenger remains visible on the open central deck.
export function paintDunewindSailcart(c,fraction,motionMs=0,reduced=false,phase='day',reverse=false){
 const f=Math.max(0,Math.min(1,fraction)),dir=reverse?-1:1,t=dir*f*2050,w=reduced?0:motionMs*.003;
 const colors={day:['#76a4b6','#cbd9c6','#f6e2ae','#a8795e','#d0a36d','#d7b57c','#c0935b','#e8c98e','#8c593f'],morning:['#967f9e','#e4aa84','#f7d9a6','#ae806b','#cc9a63','#e3b478','#c38b55','#f2d29a','#956045'],evening:['#60516d','#bc7a77','#ffd09a','#926069','#bd8459','#c69a64','#9d7052','#e6b77b','#714a47'],night:['#233249','#3d4b65','#829192','#555665','#676465','#79766c','#54575e','#b4b09b','#41454d']}[phase]||['#76a4b6','#cbd9c6','#f6e2ae','#a8795e','#d0a36d','#d7b57c','#c0935b','#e8c98e','#8c593f'];
 R(c,colors[0],0,0,640,480);for(let y=0;y<180;y+=4){const a=y/90,i=Math.min(1,Math.floor(a));R(c,blendColor(colors[i],colors[i+1],a-i),0,y,640,4)}
 if(phase==='night'){for(let i=0;i<55;i++)R(c,i%11?'#c4d1d3':'#f6e5b7',wrap(i*113+21,640),11+i*53%92,i%13===0?2:1,1);R(c,'#e2e6cc',500,39,24,24);R(c,colors[0],511,35,21,23)}
 else{const sx=phase==='morning'?110:phase==='evening'?520:482,sy=phase==='day'?32:89;R(c,'#f6d498',sx-16,sy+3,32,25);R(c,'#fff0c3',sx-11,sy,22,31)}
 // Distant mesas, serrated sandstone pillars and waves of sand, with distinct parallax.
 for(let i=0;i<11;i++){const x=wrap(i*153-t*.13,1683)-170,y=102+i%4*7,h=70-i%4*6;for(let row=0;row<h;row+=4){const d=row/h,span=45+i%4*15+d*d*67;R(c,colors[3],x-span/2,y+row,span,4);if(row%12===0)R(c,blendColor(colors[3],colors[2],.2),x-span*.38,y+row,span*.6,1)}}
 R(c,colors[4],0,166,640,314);
 for(let y=168;y<480;y+=3){let d=(y-168)/312;const light=blendColor(colors[5],colors[7],.15+.1*Math.sin(y*.051));R(c,light,0,y,640,3);for(let i=0;i<4;i++){const span=90+d*190,x=wrap(i*220+Math.sin(y*(.023+i*.003))*95-t*(.25+d*.65),880)-180;R(c,colors[6],x,y,span,3);if(y%12===0)R(c,blendColor(colors[6],colors[7],.47),x+span*.14,y,span*.54,1)}}
 for(let i=0;i<19;i++){const x=wrap(i*87-t*.6,1653)-120,y=188+i*23%220;if(y>280&&Math.abs(x-320)<100)continue;rock(c,x,y,.55+(y-170)/240,false)}
 // Sheltered oasis palms at arrival, and a real departure/arrival mast.
 for(const [p,side] of [[1-f,-dir],[f,dir]])if(p>.78){const base=320+side*(66+(1-p)/.22*360);for(let i=0;i<3;i++){const xx=base+side*(24+i*27);R(c,'#71563d',xx-2,198-i*7,5,62+i*6);for(let k=0;k<5;k++){R(c,'#486858',xx-25+k*9,191-i*7+Math.abs(k-2)*4,22,5);R(c,'#6d8064',xx-20+k*9,189-i*7+Math.abs(k-2)*4,17,3)}}R(c,'#79654a',base-28,250,56,7);R(c,'#cbbf8f',base-24,247,48,5);R(c,'#5a4937',base+side*25,205,3,40);R(c,'#e2ca8e',base+side*25,205,side===1?15:15,7)}
 const bob=reduced?0:Math.round(Math.sin(w*1.8)*2),y=245+bob,tx=x=>320+dir*x;
 const box=(color,x,y,w,h)=>R(c,color,Math.min(tx(x),tx(x+w)),y,w,h);
 // Long sand wake and undercarriage. Wheels rotate under the wide plank deck.
 for(let i=0;i<16;i++){const x=-56-i*8,yy=y+16+(i%4)*3;box(colors[7],x-(reduced?0:wrap(w*14+i*13,23)),yy,8+i%5*3,2)}
 box(colors[8],-47,y+8,91,10);box('#594436',-42,y+4,84,8);box('#92643f',-42,y-1,84,7);box('#c79e63',-38,y-3,76,4);
 for(const x of [-35,33]){for(let j=-12;j<12;j++){const span=Math.floor(Math.sqrt(144-j*j));box('#433631',x-span,y+19+j,Math.max(1,span*2),1);if(Math.abs(j)<9){const inner=Math.floor(Math.sqrt(81-j*j));box('#806042',x-inner,y+19+j,Math.max(1,inner*2),1)}}box('#c8a368',x-3,y+16,6,6);for(let i=0;i<6;i++){const q=(reduced?0:w*1.8)+i*Math.PI/3;for(let k=3;k<8;k+=2)box('#dbb779',x+Math.cos(q)*k-1,y+19+Math.sin(q)*k,2,2)}}
 box('#5b4735',-35,y-12,17,9);box('#ddc493',-33,y-14,13,4);box('#6b4a32',18,y-96,5,97);box('#c6995c',20,y-94,2,93);
 // The sail is a rippling triangular canvas, positioned to one side of the rider.
 for(let i=0;i<88;i+=2){const d=i/88,bend=reduced?0:Math.sin(w*2+i*.07)*2,span=Math.max(1,d*88-5);const x=23+bend;box(i%10===0?'#d2ae73':'#edd6a7',x,y-94+i,span,2);if(i%12===0)box('#aa754e',x+1,y-94+i,Math.max(0,span-2),1);if(i>46&&i<62)box('#a95848',x,y-94+i,span,2)}
 box('#6b4a32',22,y-5,92,3);box('#f2bf65',24,y-100,19+(reduced?0:Math.sin(w)*3),4);box('#91533e',24,y-96,10,3);
 // Mast ropes and sloping steering bar, plus a tied travel bag.
 for(let i=0;i<20;i++){box('#805b3e',19-i*1.4,y-90+i*4.4,2,4);box('#7b6147',23+i*3.6,y-84+i*4,2,4)}box('#575545',-45,y-25,13,16);box('#ada07b',-44,y-24,11,11);box('#e3c38d',-43,y-21,9,2);
 if(!reduced&&f<1)for(let i=0;i<28;i++){const x=wrap(i*133-dir*w*29,720)-40,yy=184+i*29%275;R(c,colors[7],x,yy,5+i%5*2,1)}
}
// The Frostwind sled traverses a changing side-on grade. The camera
// follows the passenger's fixed world seat; the rest of the snow surface,
// tow lines and dogs conform to the terrain instead of sliding on a strip.
export function paintFrostwindSled(c,fraction,motionMs=0,reduced=false,phase='day',reverse=false){
 const f=Math.max(0,Math.min(1,fraction)),t=f*1880,clock=reduced?0:motionMs*.011;
 paintJourneySky(reverse?travelPainter(c,'day',true):c,true,phase,reduced?0:motionMs);
 c=travelPainter(c,phase,reverse);
 const grade=x=>266+Math.round(24*(Math.sin((x+t)*.009)-Math.sin((320+t)*.009))+10*(Math.sin((x+t)*.021)-Math.sin((320+t)*.021)));
 for(let i=-2;i<10;i++){const x=wrap(i*143-t*.12,1716)-180,y=44+(i+12)%4*18;ropePeak(c,x,y,215-y,245,'#7795aa','#e1ebee',i+5)}
 for(let i=-2;i<11;i++){const x=wrap(i*109-t*.29,1417)-150,y=101+(i+12)%4*10;ropePeak(c,x,y,233-y,180,'#5b7d92','#bcd9e0',i+8)}
 // Pine forest opens into a glacier basin, then returns to sheltered hills.
 const basin=Math.max(0,1-Math.abs(f-.5)*4);
 for(let x=0;x<640;x+=4){const y=193+Math.round(11*Math.sin((x+t*.45)*.022));R(c,'#abc9d5',x,y,4,480-y);R(c,'#dce9e8',x,y,4,6)}
 for(let i=0;i<17;i++){const x=wrap(i*85-t*.55,1445)-120,y=206+Math.round(10*Math.sin((x+t*.45)*.022));if(basin>.36&&i%4!==0)continue;pine(c,x,y,.7+i%3*.27)}
 // The icefall shares the same route in reverse. Its face is layered above
 // the sled trail, with cold blue seams and snow drifts at the foot.
 paintJourneyLandmark(c,true,f);
 // A small ibex herd occupies a separate high terrace after the icefall.
 paintFrostwindIbex(c,f,motionMs,reduced);
 for(let x=0;x<640;x+=4){
  const y=grade(x),edge=y-23-Math.round(6*Math.sin((x+t)*.043));
  R(c,'#d9e9e9',x,edge,4,480-edge);R(c,'#f2f5ee',x,edge,4,5);
  R(c,'#b1ced7',x,y-5,4,16);R(c,'#98becd',x,y+10,4,3);
  R(c,'#c2dce1',x,y+14,4,9);R(c,'#edf3ef',x,y+23,4,7);
  const drift=y+55+Math.round(12*Math.sin((x+t*.9)*.018));
  R(c,'#b9d3dc',x,drift,4,480-drift);R(c,'#d0e3e5',x,drift,4,6);
 }
 // Runners leave a pair of bent grooves in the packed snow.
 for(let i=0;i<31;i++){const x=wrap(i*37-t,1147)-80,y=grade(x);R(c,'#8eb0c1',x,y+1,13,2);R(c,'#8eb0c1',x,y+7,10,2);R(c,'#f0f5ef',x+3,y+9,10,1)}
 for(let i=0;i<21;i++){const x=wrap(i*71-t*1.13,1491)-80,y=grade(x)+64+(i%4)*24;rock(c,x,y,.9+i%3*.23,true);if(i%4===0)pine(c,x+21,y+10,.65+i%3*.17)}
 // Low slatted sleigh, cargo blankets and curved runner tips. The passenger
 // sits at the usual center seat; the runners conform to the local grade.
 R(c,'#6a4938',278,248,79,6);R(c,'#9d7048',283,239,69,11);R(c,'#e3b980',286,236,64,4);
 R(c,'#6e4833',277,228,7,22);R(c,'#79543b',351,230,7,20);
 R(c,'#7b5045',287,226,57,10);R(c,'#bf6f54',289,224,53,4);
 R(c,'#ead094',297,225,3,10);R(c,'#ead094',336,225,3,10);
 for(let x=279;x<357;x+=3){const y=grade(x)-1;R(c,'#514a44',x,y,3,3);if(x%9===0)R(c,'#9fb3b8',x,y+2,3,1)}
 for(const x of [288,342])R(c,'#594a40',x,254,4,Math.max(3,grade(x)-254));
 R(c,'#514a44',355,grade(355)-5,5,5);R(c,'#695f55',358,grade(358)-9,3,5);
 R(c,'#4c574d',279,215,7,12);R(c,'#f0c879',280,217,5,7);R(c,'#fff0a5',281,218,3,3);
 // Six dogs in staggered pairs. Each pair follows its own grade, and the
 // harness runs continuously uphill/downhill rather than floating flat.
 const team=[{x:379,lane:-5},{x:429,lane:-5},{x:479,lane:-5},{x:389,lane:9},{x:439,lane:9},{x:489,lane:9}];
 for(const lane of [-5,9])for(let x=357;x<=491;x+=3){const mix=Math.min(1,(x-357)/24),y=(1-mix)*247+mix*(grade(x)-11+lane);R(c,'#89664b',x,Math.round(y),3,2)}
 for(let i=0;i<team.length;i++){const {x,lane}=team[i],y=grade(x)-11+lane;dog(c,x,y,i,clock)}
 if(!reduced&&f<1){
  for(let i=0;i<30;i++){const x=wrap(i*97-clock*9,700)-30,y=155+i*37%175;R(c,'#f1f5ee',x,y,3+i%4,1)}
  // Small powder bursts trailing the runners and paws.
  for(let i=0;i<24;i++){const age=wrap(clock*.8+i*.29,5),x=282-(age*13+i%3*4),y=grade(x)-Math.sin(age/5*Math.PI)*15+i%4;R(c,i%3?'#e6f1ef':'#ffffff',x,y,3+i%3,2)}
 }
 // Timber refuge with signal lamp appears only near the arrival/departure.
 for(const [progress,dir] of [[1-f,-1],[f,1]])if(progress>.78){const x=320+dir*(108+(1-progress)/.22*330),y=grade(x)-24;
  for(let r=0;r<19;r+=2)R(c,'#71858c',x-36+r,y-48+r,72-r*2,2);
  R(c,'#735844',x-27,y-32,54,35);R(c,'#97806a',x-23,y-28,46,28);R(c,'#b9d5db',x-36,y-36,72,6);R(c,'#513d32',x-6,y-15,12,18);R(c,'#f0c879',x-20,y-20,9,11);R(c,'#fff0a5',x-18,y-18,5,7);
 }
}
// The two camel crossings share a caravan but have different terrain:
 // Dustwind traverses sandstone mesas and the Buried Gate; Dunewind
 // rides real rolling dunes, with a small turquoise oasis in the distance.
export function paintCamelCaravan(c,fraction,motionMs=0,reduced=false,phase='day',reverse=false,route=''){
 const f=Math.max(0,Math.min(1,fraction)),t=f*1900,clock=reduced?0:motionMs*.010,oasis=route.startsWith('ride:sailcart:');
 paintJourneySky(reverse?travelPainter(c,'day',true):c,false,phase,reduced?0:motionMs);
 c=travelPainter(c,phase,reverse);
 for(let i=-2;i<9;i++){
  const x=wrap(i*161-t*.12,1771)-170,y=93+(i+12)%4*12;
  if(oasis){dune(c,x,y,244+(i+12)%3*38,100,'#c79b70','#edc993',i+8)}
  else{mountain(c,x,y,184+(i+12)%3*29,190-y,'#a77b64','#ca9773',i+2);R(c,'#a9795d',x-43,y+52,86,5);R(c,'#d5ad85',x-40,y+47,80,5)}
 }
 // A rolling horizon and two layers of soft sand. Tiny striped highlights
 // pick out ridges instead of a flat paved stripe through the desert.
 const horizon=x=>192+Math.round(18*Math.sin((x+t*.43)*.014)+7*Math.sin((x+t*.43)*.033));
 for(let x=0;x<640;x+=3){const y=horizon(x);R(c,'#d8ae75',x,y,3,480-y);R(c,'#e9c48e',x,y,3,6)}
 for(let i=-2;i<10;i++){const x=wrap(i*120-t*.31,1440)-150,y=156+(i+12)%3*6;dune(c,x,y,210+(i+12)%3*35,48,'#cda16b','#f1c992',i)}
 if(oasis){
  const x=320+(.49-f)*1000;
  if(x>-130&&x<770){
   for(let j=-12;j<13;j++){const w=Math.round(65*Math.sqrt(1-(j/13)**2));R(c,'#a2a58a',x-w-6,193+j,w*2+12,1);R(c,j<3?'#77aca4':'#589a97',x-w,193+j,w*2,1);if(j%4===0)R(c,'#b2cbb5',x-w*.4,193+j,w*.8,1)}
   for(const [dx,h] of [[-57,39],[45,43],[63,31]]){R(c,'#80603d',x+dx-2,197-h,5,h);for(let j=0;j<5;j++){R(c,'#4c6d54',x+dx-22+j*9,193-h+Math.abs(j-2)*4,19,5);R(c,'#7a8f62',x+dx-19+j*9,191-h+Math.abs(j-2)*4,13,3)}}
   paintOasisOryx(c,x,193,motionMs,reduced);
  }
 }else paintJourneyLandmark(c,false,f);
 // Camera follows the middle saddle at the existing server-owned seat.
 // The camels' feet and their connecting reins follow the actual grade.
 const grade=x=>266+Math.round((oasis?35:21)*(Math.sin((x+t)*.009)-Math.sin((320+t)*.009))+10*(Math.sin((x+t)*.021)-Math.sin((320+t)*.021)));
 for(let x=0;x<640;x+=3){const y=grade(x);R(c,oasis?'#ddb77e':'#d0a070',x,y-9,3,489-y);R(c,oasis?'#f3d6a4':'#edc38b',x,y-9,3,3);R(c,oasis?'#c39b65':'#b8885c',x,y+1,3,4);R(c,oasis?'#d5ac72':'#c99a6a',x,y+5,3,10);
  // Foreground ridges are broad curved swaths, not parallel horizontal
  // strips. Dustwind's darker rock-colored sand contrasts with Dunewind.
  for(let k=0;k<3;k++){const q=y+68+k*53+(oasis?19:9)*Math.sin((x+t*.75+k*89)*(.012+k*.004));const tone=oasis?'#ce9f68':'#bc8b5d';R(c,tone,x,q,3,10+k*4);R(c,oasis?'#efca91':'#e0b17a',x,q-2,3,3)}
 }
 // Curved ripples and hoofprints projected onto the foreground grade.
 for(let i=0;i<75;i++){const x=wrap(i*53-t*(.95+i%4*.09),1490)-70,y=grade(x)+22+i%8*20;
  const w=13+i%6*4;R(c,'#ecc58d',x,y,w,2);R(c,'#c69a65',x+4,y+3,w-4,1);if((oasis?i%13===0:i%5===0)&&Math.abs(x-320)>82)rock(c,x+9,y+7,(oasis?.65:1.2)+i%3*.4,false);else if(i%11===0)scrub(c,x,y+5)
 }
 for(let i=0;i<23;i++){const x=wrap(i*37-t,851)-80,y=grade(x);R(c,'#b88a53',x,y+1,5,2);R(c,'#c1935c',x+8,y+7,4,2)}
 const animals=[{x:230,loaded:true},{x:320,loaded:false},{x:410,loaded:true}];
 for(let i=0;i<animals.length-1;i++){const a=animals[i],b=animals[i+1];for(let x=a.x+29;x<b.x-24;x+=3){const u=(x-a.x-29)/(b.x-a.x-53),y=(1-u)*(grade(a.x)-52)+u*(grade(b.x)-25)+Math.sin(u*Math.PI)*9;R(c,'#80563c',x,y,3,2)}}
 for(let i=0;i<animals.length;i++){const a=animals[i],y=grade(a.x)-23;camel(c,a.x,y,i,clock,a.loaded)}
 R(c,'#e2b36f',300,246,37,2);R(c,'#ac4f45',306,245,24,5);
 if(!reduced&&f<1){
  for(let i=0;i<22;i++){const x=wrap(i*89-clock*13,700)-30,y=grade(x)+i%7*12;R(c,'#e6c28d',x,y,4+i%4,1)}
  for(let i=0;i<18;i++){const a=animals[i%3],age=wrap(clock*.7+i*.47,4),x=a.x-13-age*10,y=grade(a.x)-Math.sin(age/4*Math.PI)*9+3;R(c,'#efd5a4',x,y,2+i%3,1)}
 }
 // At either end a distinctive shaded caravan post with striped awning
 // and stacked luggage appears beside the trail.
 for(const [p,dir] of [[1-f,-1],[f,1]])if(p>.79){const x=320+dir*(125+(1-p)/.21*310),y=grade(x)-8;
  R(c,'#aa7549',x-28,y-43,5,43);R(c,'#aa7549',x+25,y-43,5,43);
  R(c,'#774829',x-34,y-48,68,5);for(let j=0;j<7;j++)R(c,j%2?'#b7664c':'#e8c28a',x-35+j*10,y-45,10,10);
  R(c,'#92643d',x-30,y-5,60,5);R(c,'#aa7c52',x-24,y-19,15,15);R(c,'#dcaa70',x-23,y-18,13,3);R(c,'#765a43',x+10,y-15,17,11);R(c,'#c9aa77',x+10,y-15,17,3);
 }
}
// Keep the full composition on wide screens; portrait phones show
// more of the scenic frame above chat, while reserving space for the team.
export function rideCameraZoom(kind,width,height,max=3){
 const wide=Math.min(max,width/440,height/280);
 if(height<=width)return wide;
 const actorSpan=kind==='sled'?390:320;
 return Math.max(wide,Math.min(max,width/actorSpan,height/480));
}
export function paintLandRideFrame(c,kind,fraction,motionMs=0,reduced=false,phase='day',reverse=false,route=''){
 if(kind==='minecart'){paintCrystalMinecart(c,fraction,motionMs,reduced,reverse);return}
 if(kind==='sailcart'){paintDunewindSailcart(c,fraction,motionMs,reduced,phase,reverse);return}
 if(kind==='gondola'){paintCloudbreakGondola(c,fraction,motionMs,reduced,phase,reverse);return}
 if(kind==='punt'){paintMarshPunt(c,fraction,motionMs,reduced,phase,reverse);return}
 if(kind==='sled'){paintFrostwindSled(c,fraction,motionMs,reduced,phase,reverse);return}
 paintCamelCaravan(c,fraction,motionMs,reduced,phase,reverse,route)
}
// Small boarding-standard silhouette; doesn't modify the road collision mask.
export function paintLandStation(c,kind,x,y){
 if(kind==='minecart'){paintMinecartStation(c,x,y);return}
 const sled=kind==='sled',shade=kind==='gondola'?'#586874':sled?'#3d5663':kind==='punt'?'#355e51':'#8f573b',bright=kind==='gondola'?'#c9e7ee':sled?'#c3e6e8':kind==='punt'?'#acd2a9':'#e8bb6c';
 R(c,'#302f2a',x-14,y-23,28,19);R(c,shade,x-13,y-22,26,16);R(c,bright,x-12,y-21,24,2);
 R(c,'#553e31',x-2,y-5,4,7);R(c,bright,x-12,y-7,24,1);
 if(kind==='gondola'){R(c,'#554639',x-21,y-2,42,5);R(c,'#786a55',x-21,y-5,42,4);for(const dx of [-19,16]){R(c,'#3c4c54',x+dx,y-41,4,39);R(c,'#acc0c4',x+dx,y-41,2,38)}R(c,'#465a61',x-23,y-44,46,5);R(c,'#d0dde1',x-24,y-46,48,3);R(c,'#d8c69b',x-8,y-39,16,2);R(c,'#d8c69b',x-1,y-37,3,7);R(c,'#f1dfb2',x-8,y-31,16,9);R(c,'#586874',x-6,y-29,12,5);R(c,'#f7d693',x+15,y-17,5,8)}
 else if(kind==='sailcart'){R(c,'#76543a',x-22,y-41,3,30);R(c,'#a67542',x+19,y-41,3,30);R(c,'#6e4e3d',x-24,y-42,48,3);R(c,'#e9c792',x-23,y-42,46,2);for(let j=0;j<5;j++)R(c,j%2?'#b9674c':'#e7bd82',x-23+j*9,y-39,9,7);R(c,'#f1dfb2',x-9,y-12,18,3);R(c,'#e5be7e',x-7,y-8,4,4);R(c,'#e5be7e',x+5,y-8,4,4);R(c,'#f1dfb2',x-2,y-20,2,9);for(let j=0;j<7;j++)R(c,'#f1dfb2',x,y-20+j,j+1,1)}
 else if(kind==='punt'){R(c,'#f1dfb2',x-10,y-13,20,3);R(c,'#f1dfb2',x-7,y-10,14,2);R(c,'#f1dfb2',x+2,y-21,2,9)}
 else if(sled){R(c,'#f1dfb2',x-9,y-15,12,4);R(c,'#f1dfb2',x-7,y-10,15,2);R(c,'#f1dfb2',x+2,y-11,5,2)}
 else{R(c,'#f1dfb2',x-8,y-15,15,6);R(c,'#f1dfb2',x-5,y-18,6,4);R(c,'#f1dfb2',x+4,y-19,4,10);R(c,'#f1dfb2',x+7,y-19,5,3);R(c,'#f1dfb2',x-6,y-9,2,3);R(c,'#f1dfb2',x+4,y-9,2,3)}
}
