// Live pixel-art views through five elevated windows. The scene is clipped
// inside the opening, drawn over the existing north wall and behind all
// characters. The room's collision, furnishings and stairs never change.
export const VISTA_WINDOW=Object.freeze({x:194,y:17,w:252,h:88});
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
const mod=(x,n)=>((x%n)+n)%n;
// A narrow belfry window can use the same pixel composition without
// overflowing its real room width. Other windows retain exact placement.
export function vistaWindowPlacement(v,x,y,w,h){
 const scale=v?.windowScale||1,ox=v?.windowOffsetX||0,oy=v?.windowOffsetY||0;
 const px=a=>Math.round(320+(a-320)*scale+ox),py=b=>Math.round(VISTA_WINDOW.y+(b-VISTA_WINDOW.y)*scale+oy);
 const l=px(x),top=py(y);return {x:l,y:top,w:px(x+w)-l,h:py(y+h)-top};
}
const phases={
 day:['#5e96b0','#c1dfe0','#e4e0b7'],
 morning:['#536e99','#c8a2ae','#f7d59c'],
 evening:['#4e476f','#b67391','#f5bd99'],
 night:['#14283e','#314b68','#7992a6']
};
export function paintVistaWindow(ctx,kind,phase='day',time=0,reduced=false,weather='clear'){
 const P=phases[phase]||phases.day,night=phase==='night',t=reduced?0:time/1000,W=VISTA_WINDOW.w,H=VISTA_WINDOW.h;
 const put=(color,x,y,w,h)=>{const ax=Math.max(5,Math.round(x)),ay=Math.max(5,Math.round(y)),bx=Math.min(W-5,Math.round(x+w)),by=Math.min(H-8,Math.round(y+h));if(bx<=ax||by<=ay)return;ctx.fillStyle=color;ctx.fillRect(VISTA_WINDOW.x+ax,VISTA_WINDOW.y+ay,bx-ax,by-ay)};
 const frame=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(VISTA_WINDOW.x+x,VISTA_WINDOW.y+y,w,h)};
 const sky=(y)=>{const v=Math.min(2,Math.max(0,y/23)),i=Math.min(1,Math.floor(v));return mix(P[i],P[i+1],v-i)};
 for(let y=5;y<80;y+=2)put(sky(y),5,y,W-10,2);
 if(night){for(let i=0;i<47;i++){const x=10+(i*63)%231,y=8+(i*29)%35;put(i%11===0?'#f6e4b6':mix('#c5d9e4',P[0],.2+.12*Math.sin(t*.6+i)),x,y,i%11===0?2:1,1)}put('#e4e7d0',190,13,13,12);put(sky(13),195,11,11,9)}
 else{const x=phase==='morning'?46:phase==='evening'?208:173,y=phase==='day'?13:30;put('#f6cd95',x-8,y-3,16,11);put('#fff0bd',x-5,y-6,10,17)}
 const cloud=(x,y,w,color)=>{put(color,x,y,w,3);put(color,x+w*.15,y-2,w*.75,2);put(color,x+w*.32,y-4,w*.39,2)};
 if(kind==='lighthouse'||kind==='harbor'){
  const sea=night?'#244654':phase==='evening'?'#6b7990':phase==='morning'?'#659fa7':'#63a0ae',isle=night?'#203b42':'#6a8982',highlight=night?'#477883':'#a3d3cd';
  for(let i=0;i<7;i++){const x=mod(i*59-t*.45,413)-62,y=21+i%3*5;cloud(x,y,27+i%3*7,mix(P[2],'#ffffff',.26))}
  // Small rocky islands lie on the horizon, with fishing boats threading them.
  for(let i=0;i<5;i++){const x=mod(24+i*69,290)-15,base=44;for(let q=0;q<10;q+=2)put(isle,x+q*1.2,base-q,30-q*2,2)}
  for(let y=45;y<80;y+=2)put(mix(sea,highlight,(y-45)/140),5,y,W-10,2);
  for(let i=0;i<34;i++){const x=mod(i*31+t*(.8+i%3*.5),W),y=48+i*11%30;put(mix(sea,highlight,.45),x,y,4+i%5*2,1)}
  for(let i=0;i<4;i++){const x=mod(35+i*57+t*(1.6+i*.25),268)-6,y=51+i%3*7,bob=Math.round(Math.sin(t*1.5+i)*.7);put('#3f4b45',x-6,y+bob,13,3);put('#c99756',x-4,y-1+bob,9,2);put('#6c583f',x,y-10+bob,1,10);for(let k=0;k<7;k++)put(night?'#acb5a6':'#eee0bd',x+1,y-8+k+bob,1+k,1);if(night)put('#f5cb72',x-2,y-2+bob,2,2)}
  if(kind==='harbor'){for(let i=0;i<4;i++){const x=13+i*26;put('#625546',x,72,21,5);put('#ab966b',x,70,21,2);put('#544b3d',x+3,69,2,11);put('#544b3d',x+15,69,2,11)}}
  else if(night){const beam=Math.sin(t*.5)*100;for(let i=0;i<12;i++){const y=44+i*2,cx=126+beam*(i/12);put(mix(sea,'#e5d58b',.29),cx-3-i*.45,y,6+i*.9,2)}}
  if(!night&&weather!=='storm')for(let i=0;i<3;i++){const x=mod(i*74+t*3.7,253),y=24+i%2*7,wing=Math.round(Math.sin(t*3+i)*2);put('#e9e9dc',x-3,y-1-wing,4,1);put('#e9e9dc',x,y-1+wing,4,1)}
 }else if(kind==='harbor-town'){
  // Emberhaven from its bell tower: waterfront houses, enclosing stone
  // jetties, striped market awnings and the little ferry beneath the sails.
  const sea=night?'#244552':phase==='evening'?'#697887':'#5eaaa9',wake=night?'#42727d':'#a5d8cf',far=night?'#324e58':'#729696',stone=night?'#49595e':'#b7b0a1';
  for(let i=0;i<4;i++){const x=mod(i*73-t*.65,290)-20;cloud(x,18+i%2*6,28,mix(P[2],'#ffffff',.25))}
  for(let x=5;x<W-5;x+=3){const y=41+Math.round(Math.sin(x*.039)*2+Math.sin(x*.09)*1);put(far,x,y,3,80-y)}
  for(let y=44;y<80;y+=2)put(mix(sea,wake,(y-44)/150),5,y,W-10,2);
  for(let i=0;i<34;i++){const x=mod(i*37+t*(1.4+i%3*.2),W),y=47+i*13%31;put(mix(sea,wake,.36),x,y,5+i%5,1)}
  // Paired jetties taper into the sea and enclose the distinct harbor basin.
  for(let y=59;y<80;y+=2){const f=(y-59)/21,a=37-f*23,b=212+f*20,w=5+f*8;
   put(stone,a-w,y,w*2,2);put(stone,b-w,y,w*2,2);put(mix(stone,night?'#35474c':'#e1d3b1',.55),a-w,y,3,1);put(mix(stone,night?'#35474c':'#e1d3b1',.55),b-w,y,3,1)}
  for(const [x,y] of [[26,62],[218,62]]){put('#655441',x-1,y-9,2,9);put(night?'#ffe0a0':'#c5a56a',x-3,y-10,6,3)}
  // Ferryman's dark hull, brighter little sail and narrow moving wake.
  for(let i=0;i<3;i++){const x=mod(43+i*68+t*(i?1.9:3.9),240),y=52+i%2*6,b=Math.round(Math.sin(t*1.8+i));
   put(wake,x-11,y+b+2,10,1);put('#4d514c',x-5,y+b,13,3);put('#bf9963',x-4,y+b,10,1);put('#71614b',x+1,y-9+b,1,9);
   for(let j=0;j<6;j++)put(night?'#b9c5bd':'#f0e0bc',x+2,y-7+j+b,1+j,1);if(night)put('#f7d08b',x,y+b,2,1)}
  // Foreground roofs and market canopy break up the horizon with a distinct
  // low coastal architecture. Windows glow in the evening and at night.
  for(const [i,x,y,w] of [[0,8,69,25],[1,35,74,21],[2,193,69,27],[3,223,72,22]]){
   const side=night?'#67807b':'#e2c9a1',roof=night?'#4a6d71':i%2?'#99684b':'#5a928b';
   put(side,x,y,w,15);for(let k=0;k<8;k++)put(roof,x+k,y-8+k,w-2*k,2);
   for(let j=0;j<2;j++)put(night?'#f4c981':'#657c74',x+4+j*8,y+3,4,4)}
  for(let i=0;i<8;i++)put(i%2?(night?'#9e7770':'#bc7058'):(night?'#ab9d88':'#f2d49d'),95+i*7,73,7,5);
  for(const x of [95,150])put('#79654e',x,77,2,3);
  if(!night&&weather!=='storm')for(let i=0;i<3;i++){const x=mod(14+i*70+t*3.6,W),y=26+i%2*7,wing=Math.round(Math.sin(t*3+i)*2);put('#f2eee5',x-3,y-wing,4,1);put('#f2eee5',x,y+wing,4,1)}
 }else if(kind==='desert-balcony'){
  // A sandstone city from the scribe's elevated reading room. Warm arches,
  // a succession of domes and a moving caravan separate it from the alpine
  // and harbor views.
  const far=night?'#6d6878':'#cfa979',sand=night?'#514d62':'#d9aa72',wall=night?'#715f62':'#b98f63',shade=night?'#463c50':'#9a6e48',rim=night?'#a0918d':'#efd095';
  for(let k=0;k<3;k++)for(let x=5;x<W-5;x+=3){const y=32+k*8+Math.sin(x/(27+k*10)+k*1.7)*5+Math.cos(x/47)*2;put(k===0?far:k===1?mix(far,sand,.45):sand,x,y,3,80-y)}
  for(let i=0;i<8;i++){
   const x=i*33-6,y=45+(i*7)%11,w=27,h=80-y,roof=i%3===0?(night?'#3d6370':'#75a5a2'):rim;
   put(shade,x-1,y,w+2,h);put(wall,x+1,y+1,w-2,h-1);put(rim,x+1,y+1,w-2,2);
   if(i%2===0){const cx=x+w/2;for(let k=0;k<11;k++){const span=Math.round(Math.sqrt(Math.max(0,121-(10-k)*(10-k))));put(roof,cx-span,y-11+k,2*span,1);if(k%4===1)put(mix(roof,rim,.40),cx-span+1,y-11+k,Math.max(1,span*.6),1)}put(rim,cx,y-14,1,3)}
   else{put(rim,x-1,y-2,w+2,3);for(let j=0;j<3;j++)put(shade,x+j*8+2,y-6,4,4)}
   for(let j=0;j<3;j++){const xx=x+4+j*7;put(shade,xx,y+6,5,8);put(night?'#ecc276':'#c8a68c',xx+1,y+8,3,6);put(shade,xx+1,y+6,3,1)}
  }
  // A gently rolling merchant road, tiny moving pack animals and sails.
  put(night?'#655367':'#d3b088',5,72,W-10,8);
  for(let i=0;i<5;i++){const x=mod(26+i*35+t*4.2,W+20)-10,y=75;put(shade,x,y-4,7,4);put(shade,x+5,y-8,3,5);put(shade,x+7,y-8,2,2);put(rim,x+1,y-6,3,2);put(shade,x+1,y,1,2);put(shade,x+5,y+Math.round(Math.sin(t*2+i)),1,2)}
  for(let i=0;i<9;i++){const x=mod(i*37+t*1.4,W),y=35+i%3*5;put(mix(P[2],far,.55),x,y,8+i%3*2,1)}
 }else if(kind==='caravan-gallery'){
  // The inn looks down onto the quiet olive foothills and wagon circle.
  // A small caravan follows the visibly winding road to the desert horizon.
  const ridge=night?'#48576a':phase==='evening'?'#bb8c80':'#c9bc92',dune=night?'#756c6d':'#d4b480',olive=night?'#394c4c':'#72845c',grass=night?'#30463f':'#81936a',road=night?'#776555':'#ceba92',rim=night?'#9c8764':'#e3d0a0';
  for(let x=5;x<W-5;x+=3){
   const y=32+Math.sin(x*.045)*5+Math.cos(x*.015)*3;
   put(ridge,x,y,3,80-y);const d=41+Math.sin(x*.032+2)*4;put(dune,x,d,3,80-d);
   const g=48+Math.sin(x*.038+1)*4;put(olive,x,g,3,80-g);put(grass,x,g+8,3,72-g);
  }
  const cx=y=>126+Math.sin((y-46)*.111)*24+(y-57)*.65;
  for(let y=43;y<80;y+=2){const x=cx(y),w=2+(y-42)*.74;put(rim,x-w*.5-1,y,w+2,2);put(road,x-w*.5,y,w,2)}
  for(let i=0;i<17;i++){
   const x=12+i*14,y=57+(i*7)%17;if(Math.abs(x-cx(y))<30||x>185&&y>68)continue;
   const shade=night?'#293e3d':'#55704d',leaf=night?'#4d6257':'#a3af76';
   put('#78624c',x,y-7,2,8);put(shade,x-6,y-9,13,5);put(olive,x-5,y-11,11,4);put(leaf,x-3,y-11,6,2);
  }
  // Camp and two little lantern posts beside the established waystation.
  const stone=night?'#564e46':'#a29275',fire=night?'#f6bc6f':'#da8a50';
  for(let i=0;i<7;i++){const angle=i*Math.PI*2/7;put(stone,205+Math.cos(angle)*18,70+Math.sin(angle)*6,4,2)}
  const flicker=reduced?0:Math.round(Math.sin(t*6));put('#68513f',202,70,8,3);put(fire,204,66-flicker,4,5+flicker);put('#ffe4a3',205,67-flicker,2,3+flicker);
  for(const [x,y] of [[184,67],[225,75]]){put('#725842',x,y-11,2,11);put('#8a623d',x-2,y-13,6,6);put(night?'#ffe0a0':'#d2aa67',x-1,y-12,4,4);if(night)put('#c39755',x-3,y+1,8,1)}
  // Three independently spaced wagons track the actual road; wheel pixels
  // and the walking teams change as they move, not the room collision.
  for(let i=0;i<3;i++){
   const u=mod(t*.035+i*.31+.11,1),y=47+u*29,x=cx(y),sc=.38+u*.7;
   const body=night?'#715c51':'#9d754b',cloth=night?'#aaa087':'#f2d6a6',dark=night?'#3e393e':'#584939',horse=night?'#827265':'#b48d67';
   put(dark,x-8*sc,y-4*sc,10*sc,4*sc);put(body,x-7*sc,y-5*sc,8*sc,4*sc);
   for(let j=0;j<3;j++)put(cloth,x-(7-j)*sc,y-(6+j)*sc,(8-j*2)*sc,sc+1);
   put(dark,x-7*sc,y-1*sc,3*sc,3*sc);put(dark,x-1*sc,y-1*sc,3*sc,3*sc);put(horse,x+3*sc,y-4*sc,5*sc,3*sc);put(horse,x+6*sc,y-6*sc,2*sc,3*sc);
   const leg=reduced?0:Math.round(Math.sin(t*7+i));put(dark,x+3*sc,y-1*sc,sc,Math.max(1,(2+leg)*sc));put(dark,x+6*sc,y-1*sc,sc,Math.max(1,(2-leg)*sc));
   if(night)put('#f4d185',x-6*sc,y-3*sc,1,1);
  }
 }else if(kind==='canopy-loft'){
  // Thick jungle crowns, a waterfall falling into the valley, and quiet
  // silhouettes gliding through the distant forest rather than near the room.
  const trunks=night?'#314b43':'#6a7650',crowns=night?['#34574f','#27493f','#183d33']:['#8aa771','#5b8d54','#376b45'];
  for(let layer=0;layer<3;layer++)for(let i=-1;i<10;i++){
   const x=i*31+layer*13,y=38+layer*12+(i+11)%3*4,w=28+layer*4;
   put(trunks,x-1,y+4,4,80-y-4);
   for(let p=0;p<13;p+=2){const span=Math.round(Math.sqrt(Math.max(0,49-(6-p*.5)**2))/7*w*.5);put(crowns[layer],x-span,y+p,2*span,3)}
   put(mix(crowns[layer],night?'#598273':'#b5cd86',.30),x-6,y+3,12,2);
  }
  const stream=night?'#658f95':'#c2e6d9',rock=night?'#35545a':'#7a9f87';
  for(let y=45;y<80;y+=2){const x=160+Math.sin(y*.055)*6;put(rock,x-9,y,15,3);put(stream,x-2,y,7,2);put(mix(stream,'#f3eee1',.42),x+1,y+Math.floor(mod(t*8+y,3)),2,1)}
  for(let i=0;i<11;i++){const x=mod(i*31-t*.7,W+26)-12,y=58+i%3*6;cloud(x,y,29+i%3*5,mix(P[1],crowns[0],.35))}
  if(night){for(let i=0;i<17;i++){const x=mod(19+i*43+Math.sin(t*.5+i)*3,W),y=48+i%4*7;if(Math.sin(t*1.4+i)>.05)put('#dfd384',x,y,2,1)}}
  else if(weather!=='storm'){for(let i=0;i<3;i++){const x=mod(8+i*73+t*(2+i*.7),W),y=27+i%2*6,flap=Math.round(Math.sin(t*2.1+i)*2);put('#354f46',x-4,y-flap,4,1);put('#354f46',x,y+flap,4,1)}}
 }else if(kind==='frost-watch'){
  // The watchtower looks DOWN into an inhabited valley, unlike Skywatch's
  // cloud sea. The frozen river bends between snowy roofs and pine stands.
  const snow=night?'#88a5b7':phase==='evening'?'#e2cdd3':'#e6efed',side=night?'#45647d':phase==='evening'?'#8d8aa6':'#9bb6c3',rock=night?'#355269':'#758b9b';
  const far=night?'#3e5c78':mix(P[1],side,.52),river=night?'#658ca8':'#a6d9e3';
  for(let k=0;k<7;k++){
   const x=k*42-15,top=21+(k*13)%16,h=49-top,w=61+k%2*8;
   for(let j=0;j<h;j+=2){
    const cx=x+Math.sin(j*.12+k)*3,span=(j+3)/h*w;
    put(j<h*.40?snow:far,cx-span*.58,top+j,span*.63,2);put(j<h*.40?mix(snow,side,.32):side,cx+span*.04,top+j,span*.43,2);
   }
  }
  for(let x=5;x<W-5;x+=3){
   const y=45+Math.sin(x*.063)*3+Math.sin(x*.018)*4;
   put(side,x,y,3,80-y);put(snow,x,y,3,2);
  }
  // A widening ice-covered channel snakes between the roofs.
  for(let y=49;y<80;y+=2){
   const q=(y-49)/31,cx=126+Math.sin(y*.14)*13,w=4+q*q*23;
   put(mix(river,snow,.58),cx-w-2,y,w*2+4,2);put(river,cx-w,y,w*2,2);
   if(y%4===1)put(mix(river,'#eff7e6',.48),cx-w*.6+Math.sin(y+t)*2,y,w*.7,1)
  }
  const pine=(x,y,h)=>{put(rock,x,y-h,2,h);for(let k=0;k<3;k++)for(let j=0;j<5;j++)put(k%2?side:rock,x-1-j,y-h+k*3+j,2+j*2,1);for(let k=0;k<3;k++)put(snow,x-2-k,y-h+3+k*3,5+k*2,1)};
  for(const [x,y,h] of [[11,57,11],[24,52,10],[52,58,14],[90,54,12],[145,53,11],[172,57,13],[214,55,12],[239,59,14],[17,76,17],[94,78,14],[197,78,15],[233,78,18]])pine(x,y,h);
  const wall=night?'#435365':'#987d65',trim=night?'#5b7587':'#c6aa83',roof=night?'#617d90':'#839ba2';
  for(const [i,x,y,w] of [[0,36,63,18],[1,69,56,16],[2,102,69,18],[3,161,63,18],[4,189,55,14],[5,218,68,20]]){
   const roofH=i%2===0?9:7;put(mix(wall,rock,.27),x,y,w,13);put(wall,x+1,y,w-4,10);put(mix(wall,rock,.4),x+w-4,y+1,4,11);put(trim,x+w-5,y+2,1,11);
   for(let j=0;j<roofH;j++){
    const span=(j+1)/roofH*(w/2+1),cx=x+w/2,yRoof=y-roofH+j;
    put(mix(roof,snow,.50),cx-span,yRoof,span,1);put(mix(roof,side,.26),cx,yRoof,span,1);
    if(j<3||j===roofH-1)put(snow,cx-span,yRoof,span*2,1);
   }
   put(rock,x+w/2-2,y+6,4,7);
   put(night?'#eac17b':'#d4dbca',x+2,y+4,3,3);put(night?'#f0cf8d':'#c4d5d5',x+w-5,y+4,3,3);
   if(i%2===0){
    put(rock,x+w-5,y-9,3,6);put(snow,x+w-5,y-9,3,1);
    for(let j=0;j<3;j++){const q=mod(t*.3+j*.31+i*.17,1),sx=x+w-4+q*6,sy=y-11-q*11;put(mix(sky(Math.max(6,sy)),snow,.30+q*.13),sx,sy,3+q*2,1)}
   }
  }
  for(const [x,y] of [[61,71],[151,74],[206,63]]){put(rock,x,y-7,1,7);put(night?'#ffe3a4':'#dab87d',x-1,y-8,3,3)}
 }else if(kind==='alpine'){
  if(night){for(let x=5;x<W-5;x+=3){const a=13+Math.sin(x*.034+t*.5)*8+Math.sin(x*.013-t*.28)*7;for(let i=0;i<4;i++)put(['#305c78','#487c83','#61a995','#8cc8af'][i],x,a+i*2.8,3,3)}}
  else for(let i=0;i<5;i++)cloud(mod(i*53-t*1.6,270),16+i%2*7,30,mix(P[2],'#ffffff',.3));
  for(let k=0;k<7;k++){const x=k*40-16,top=23+(k%3)*6,w=55+(k%2)*8,h=51-top;for(let j=0;j<h;j+=2){const span=(j+3)/h*w,cx=x+Math.sin(j*.1+k)*3;put(j<h*.33?(night?'#a3bcc9':'#e6e9df'):(night?'#3d637b':'#829aab'),cx-span*.55,top+j,span*.55,2);put(j<h*.33?(night?'#728c9b':'#bcc9ca'):(night?'#2d4f69':'#647c8b'),cx,top+j,span*.45,2)}}
  for(let i=0;i<12;i++){const x=mod(i*38-t*.7,440)-20,y=55+(i*17)%21;cloud(x,y,38+i%4*5,night?'#496b80':'#d1e2e3')}
 }else if(kind==='city'){
  if(!night)for(let i=0;i<4;i++)cloud(mod(18+i*71-t*.8,285)-15,14+i%3*5,25+i%3*7,mix(P[2],'#ffffff',.32));
  // The city roofline and astronomers' instruments make a different window
  // from the high-mountain stargazing chamber.
  for(let i=0;i<11;i++){const x=i*23-3,y=38+(i*7)%15,w=19,h=80-y,body=night?'#293f53':'#8f8584';put(body,x,y,w,h);put(night?'#66717d':'#c9b58b',x-1,y-2,w+2,3);
   if(i%3===1){for(let j=0;j<6;j++)put(night?'#8a8b93':'#b4a073',x+j*1.2,y-3-j*2,w-j*2.4,2);put('#e8ce82',x+w/2-1,y-17,2,5)}
   for(let q=y+5;q<76;q+=9)for(let bx=x+3;bx<x+w-2;bx+=7)put(night?'#f0bd68':'#d3c5a1',bx,q,3,4)}
  if(night){for(const [x,y] of [[34,15],[53,21],[82,12],[98,25],[132,15],[157,19],[168,10]]){put('#e9dfbc',x-1,y,3,1);put('#e9dfbc',x,y-1,1,3)}}
 }else{
  // Moonfen: silhouettes, reflecting waterways, mist and tiny fireflies.
  const water=night?'#284655':'#617a75',reed=night?'#203b43':'#536d61',glimmer=night?'#b7c2a8':'#b7c9ad';
  for(let y=38;y<80;y+=2)put(mix(water,P[1],(y-38)/180),5,y,W-10,2);
  for(let i=0;i<10;i++){const x=5+i*28,base=47+i%3*4,h=18+i%4*5;put(reed,x,base-h,2,h);for(let j=0;j<5;j++)put(reed,x-6+j*2,base-h-4+j%2*2,6,4);put(reed,x-5,base-2,12,2)}
  for(let i=0;i<13;i++){const x=mod(i*31-t*.6,403)-35,y=57+i%4*5;cloud(x,y,33+i%3*5,mix(water,glimmer,.34))}
  if(night)for(let i=0;i<17;i++){const x=12+(i*61)%229+Math.sin(t*.3+i)*3,y=43+(i*17)%28+Math.cos(t*.47+i)*2;put('#e4d695',x,y,Math.sin(t*.9+i)>.25?2:1,1)}
 }
 // Weather is outside the glass; weather effects never enter the playable
 // chamber. In reduced-motion mode particles remain a still composition.
 if(weather==='snow'||weather==='blizzard'){for(let i=0;i<(weather==='blizzard'?42:20);i++){const x=mod(i*53-t*(weather==='blizzard'?16:2),W-10)+5,y=5+mod(i*23+t*(weather==='blizzard'?4:2),H-14);put(mix('#e9efec',P[1],.19),x,y,weather==='blizzard'?3:1,1)}}
 else if(weather==='rain'||weather==='storm'){for(let i=0;i<24;i++)put(mix('#aebfd1',P[1],.36),mod(i*41-t*4,W),5+mod(i*23+t*18,H-14),1,3)}
 else if(weather==='mist')for(let i=0;i<7;i++)cloud(mod(i*37-t*.9,273),47+i*3,34,mix(P[1],P[2],.45));
 // The same window layout feels different as wood, bronze or blue stone.
 const wood=kind==='lighthouse'||kind==='harbor'||kind==='harbor-town'||kind==='canopy-loft'||kind==='caravan-gallery',rim=kind==='desert-balcony'?'#9a7146':wood?'#604b35':kind==='marsh'?'#414354':kind==='city'?'#736348':kind==='frost-watch'?'#475762':'#405768',trim=kind==='desert-balcony'?'#e2bd78':kind==='canopy-loft'?'#809a5d':wood?'#b49162':kind==='marsh'?'#9b8ab1':kind==='city'?'#c2a96e':'#91b5c1';
 frame(rim,0,0,W,5);frame(rim,0,0,5,H);frame(rim,W-5,0,5,H);frame(rim,0,H-8,W,8);
 frame(trim,2,2,W-4,2);frame(trim,2,H-6,W-4,2);for(const x of [83,167]){frame(rim,x,4,3,H-10);frame(trim,x,4,1,H-10)}
 frame(trim,0,H-2,W,2);
}
