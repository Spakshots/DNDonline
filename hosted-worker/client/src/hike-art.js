import {paintWaysideFacade} from './hike-wayside-art.js';
import {hikeBirds} from './hike-birds.js';
import {bridgePixels} from './bridge-architecture.js';
import {paintTrailMonument} from './trail-monuments.js';
import {trailFloraPlan,paintTrailFlora} from './trail-flora.js';
// Original scenic pixel-art side-oblique terrain. The same ground projection
// is used by characters and all interactive objects in World, so climbing is
// genuinely visible rather than a static picture behind a flat character.
import {hikePoint,hikeLogical,hikeAxes} from './hike-projection.js';
import {trailGrade} from '/shared/trail-elevation.js';
import {TILE,COLS,ROWS} from '/shared/map.js';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(0,Math.round(w)),Math.max(0,Math.round(h)))};
const poly=(c,color,points)=>{if(!points.length)return;c.fillStyle=color;c.beginPath();points.forEach((p,i)=>i?c.lineTo(Math.round(p.x),Math.round(p.y)):c.moveTo(Math.round(p.x),Math.round(p.y)));c.closePath();c.fill()};
const pt=(x,y)=>({x,y}),shift=(p,x=0,y=0)=>({x:p.x+x,y:p.y+y});
const shade=(hex,f)=>{const rgb=hex.slice(1);return '#'+[0,2,4].map(i=>clamp(Math.round(parseInt(rgb.slice(i,i+2),16)*f),0,255).toString(16).padStart(2,'0')).join('')};
const mix=(a,b,s)=>{s=clamp(s,0,1);const x=a.slice(1),y=b.slice(1);return '#'+[0,2,4].map(i=>Math.round(parseInt(x.slice(i,i+2),16)*(1-s)+parseInt(y.slice(i,i+2),16)*s).toString(16).padStart(2,'0')).join('')};
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const inside=(list,x,y)=>list?.some(([tx,ty,w,h])=>x>=tx&&x<tx+w&&y>=ty&&y<ty+h);
const palettes={
 sand:{sky:['#719dba','#bcd2c7','#f6e2b6'],far:['#a9abac','#c4b396','#c9a17c'],land:'#d4ad72',path:'#e4bd7f',dark:'#966949',face:'#b88756',edge:'#ebc78a',rock:'#8c6852',light:'#f2d8a0',water:'#6f9fa4',wood:'#9b7047'},
 alpine:{sky:['#6896b3','#a6cacc','#e6e9dc'],far:['#a8bdc5','#779aaa','#5d808b'],land:'#bccdd0',path:'#d4cfba',dark:'#637b88',face:'#758f98',edge:'#f2f3e5',rock:'#858f91',light:'#e8ece4',water:'#719ba7',wood:'#97846a'},
 cliff:{sky:['#6b9bad','#b5cccb','#e4dec4'],far:['#a7bdbe','#7b9b9c','#537b80'],land:'#829187',path:'#bdb59b',dark:'#4e6261',face:'#687b73',edge:'#cbd0be',rock:'#7b8880',light:'#ced6c3',water:'#6d969f',wood:'#887058'}
};
const colorFor=p=>{
 const q=p.profile,base=q.sand?palettes.sand:q.snow?palettes.alpine:palettes.cliff;
 // Mineral colours distinguish the sandstone mesas, oasis, pale glacial
 // moraines, crystal ledges and the snowy summit (not just the 3 biome tags).
 const tint=p.traverse?(q.sand?'#c5ab79':q.snow?'#b4d4e3':'#91a78f'):q.sand?(q.kind==='escarpment'?'#bd754b':q.kind==='hummock'?'#c5c399':q.kind==='transverse'?'#e3a876':q.kind==='longitudinal'?'#c6a37e':'#e7c88c'):
 q.kind==='moraine'?'#8ca8b7':q.kind==='saddle'?'#b9c6d3':q.kind==='escarpment'?'#8eb3bd':q.kind==='summit'?'#cbdde8':q.kind==='switchback'?'#819eae':null;
 if(!tint)return base;
 return {...base,far:base.far.map(c=>mix(c,tint,.18)),land:mix(base.land,tint,.20),face:mix(base.face,tint,.19),rock:mix(base.rock,tint,.28),edge:mix(base.edge,tint,.12)};
};
const phaseFor=phase=>['morning','day','evening','night'].includes(phase)?phase:'day';
const atmosphere=(p,phase)=>{
 const base=colorFor(p),sand=p.profile.sand,snow=p.profile.snow;
 if(phase==='day')return base;
 const sky=phase==='night'?(sand?['#171c36','#353651','#756078']:['#15283f','#34536e','#718e9b']):
 phase==='morning'?(sand?['#596e9f','#dfa58d','#ffdd9f']:['#648ba7','#bbb8c9','#f6d6ad']):
 sand?['#593b70','#c16d78','#ffd090']:snow?['#494b81','#a27da7','#f3b6a5']:['#534b78','#ab8599','#e8baa0'];
 const target=phase==='night'?(sand?'#423b60':'#34536a'):phase==='morning'?(sand?'#e1ab91':'#d0b4bc'):(sand?'#b97877':'#957a99');
 const amount=phase==='night'?.52:phase==='morning'?.17:.30;
 const far=base.far.map(v=>mix(v,target,amount+(phase==='night'?.08:0)));
 const ground=Object.fromEntries(Object.keys(base).filter(k=>k!=='sky'&&k!=='far').map(k=>[k,mix(base[k],target,amount)]));
 return {...ground,sky,far};
};
const seedFor=id=>[...id].reduce((a,k)=>Math.imul(a^k.charCodeAt(0),16777619),2166136261);
const skyAt=(P,y,H)=>{const t=clamp(y/H,0,1);return t<.58?mix(P.sky[0],P.sky[1],t/.58):mix(P.sky[1],P.sky[2],(t-.58)/.42)};
export function paintHikeSky(c,z,p,phase='day'){
 phase=phaseFor(phase);const P=atmosphere(p,phase),{width:W,height:H}=p,rand=rng(seedFor(p.id)^0x7698bc);
 // Compress the gradient into the actually visible sky, not the entire slope.
 for(let y=0;y<H;y+=4)rect(c,skyAt(P,y,Math.min(H,370)),0,y,W,4);
 if(phase==='night'){
  for(let i=0;i<160;i++){const x=rand()*W,y=12+rand()*Math.max(200,localSurface(p,x)-125),w=i%16===0?2:1;rect(c,i%8===0?'#eed6af':'#bacfdf',x,y,w,w)}
  const x=W*.74,y=48;
  poly(c,'#e4e5d6',[pt(x-14,y-15),pt(x+3,y-21),pt(x+16,y-14),pt(x+22,y),pt(x+13,y+18),pt(x-6,y+21),pt(x-19,y+8),pt(x-20,y-6)]);
  poly(c,skyAt(P,y,Math.min(H,370)),[pt(x-3,y-23),pt(x+12,y-22),pt(x+23,y-12),pt(x+28,y+3),pt(x+18,y+9),pt(x+4,y+8),pt(x-8,y-5)]);
 }else{
  const x=W*(phase==='morning'?.23:phase==='evening'?.77:.64),y=phase==='day'?43:124,glow=phase==='day'?'#f2edc5':'#f7c78d',light=phase==='evening'?'#ffe3b0':'#fff3d0';
  rect(c,glow,x-21,y-10,42,34);rect(c,glow,x-14,y-17,28,48);rect(c,light,x-13,y-9,26,30);
  if(phase!=='day')for(let i=0;i<3;i++)rect(c,mix(skyAt(P,y+i*9,Math.min(H,370)),glow,.24),x-56-i*26,y+i*9,112+i*52,3);
 }
}
// All weather effects are behind the opaque ridge, rather than over characters.
// The desert has wind-scoured horizontal wisps, alpine terrain has slow cloud
// banks, and only the high snowy routes get the aurora.
export function hikeSkyEffects(z,p,phase,time,reduced=false,weather='clear'){
 const W=p.width,t=reduced?0:time*.00022,out=[],sand=p.profile.sand,snow=p.profile.snow;
 const hush=['blizzard','storm','dust','sandstorm'].includes(weather)?.42:weather==='snow'||weather==='rain'?.72:1;
 phase=phaseFor(phase);
 if(phase==='night'){
  if(snow&&p.profile.base>=1500){
   for(let x=0;x<W;x+=6){
    const envelope=Math.sin(Math.PI*x/W)**.6,head=Math.max(35,localSurface(p,x)-310)*.72+29*Math.sin(x*.007+t)+12*Math.sin(x*.018-t)+15,h=28+26*Math.sin(x*.013+t*.7)**2;
    for(let k=0;k<5;k++)out.push({x,y:Math.round(head+k*h/5),w:6,h:Math.ceil(h/5+2),color:[0x50699c,0x528bac,0x57b9aa,0x84d5b7,0xa6e9be][k],alpha:hush*envelope*[.05,.12,.19,.35,.26][k]*(.62+.38*Math.sin(x*.04-t)**2)});
   }
  }
  for(let i=0;i<60;i++){const x=(i*137+73)%W;out.push({x,y:11+(i*47)%Math.max(190,localSurface(p,x)-125),w:i%13===0?2:1,h:1,color:sand?0xf7ddbd:0xdce9f2,alpha:hush*(.24+.63*Math.sin(t*5+i*1.7)**2)})}
  if(!reduced&&sand){const cycle=(time%36000)/36000;if(cycle>.73&&cycle<.78){const f=(cycle-.73)/.05;for(let i=0;i<11;i++)out.push({x:W*.12+f*W*.57-i*5,y:23+f*80-i*1.3,w:4,h:1,color:0xffedcd,alpha:(1-i/11)*.8*hush})}}
 }else{
  const color=phase==='evening'?(sand?0xe9b28f:0xe1b5c6):phase==='morning'?0xf3d7c2:sand?0xf6e8c9:0xe6eff0;
  for(let i=0;i<(sand?12:8);i++){
   const speed=sand?100:snow?38:55,x=((i*193+t*speed)%(W+220))-110,y=Math.max(35,localSurface(p,x)-285)*.6+(i*37)%112,sz=24+(i%5)*10;
   if(sand)for(let k=0;k<3;k++)out.push({x:x+k*11,y:y+k*4,w:sz*(2.8-k*.55),h:2,color,alpha:hush*(.14+k*.03)});
   else for(let k=0;k<3;k++)out.push({x:x+k*sz*.19,y:y-k*5,w:sz*(2.7-k*.61),h:5,color,alpha:hush*(.12+k*.055)});
  }
 }
 out.push(...hikeBirds(z,p,phase,time,reduced,weather,x=>localSurface(p,x)));
 return out;
}
const point=(p,a,d)=>{const q=hikeLogical(p,a,d);return hikePoint(p,q.x,q.y)};
const quad=(p,x,y,w=TILE,h=TILE)=>[hikePoint(p,x,y),hikePoint(p,x+w,y),hikePoint(p,x+w,y+h),hikePoint(p,x,y+h)];
function localSurface(p,screenX){
 const a=clamp((screenX-p.marginX-p.breadth*p.crossX*.5)/p.alongScale,0,p.length);
 return point(p,a,p.breadth*.48).y;
}
function distant(c,p,P,r,phase){
 const {width:W,height:H}=p,sand=p.profile.sand;
 // Preserve the per-route seeded geometry when lighting changes.
 // Layered, angular ranges, varied in height across the long slope rather
 // than repeating the same triangle. The scene remains scenic while the
 // camera tracks a climber from the valley up to the exposed summit.
 for(let layer=0;layer<3;layer++){
  if(sand){
   const points=[pt(-20,H+20)],stride=14;
   for(let x=-20;x<=W+28;x+=stride){
    const y=clamp(localSurface(p,x)-172+layer*49+36*Math.sin(x/(88+layer*32)+layer*1.7)+18*Math.sin(x/(42+layer*14)+2.5*layer),35,H-110);
    points.push(pt(x,y))
   }
   points.push(pt(W+40,H+30));poly(c,P.far[layer],points);
   for(let x=10;x<W;x+=128){
    const y=clamp(localSurface(p,x)-158+layer*49,45,H-100);
    poly(c,shade(P.far[layer],.91),[pt(x,y+25),pt(x+60,y+4),pt(x+125,y+35),pt(x+180,y+123),pt(x+80,y+78)]);
   }
  }else{
   const width=185+layer*61,step=width*.63;
   for(let x=-width;x<W+step;x+=step){
    const peakX=x+width*(.34+r()*.30),local=localSurface(p,peakX),base=clamp(local+layer*45+108,160,H+100),top=clamp(local-245+layer*72+r()*(60+layer*27),35,H-140);
    const shoulder1=pt(peakX-width*.27,top+(base-top)*.36),shoulder2=pt(peakX+width*.28,top+(base-top)*.44),ridge=pt(peakX,top);
    const left=pt(x,base),right=pt(x+width*1.18,base);
    poly(c,P.far[layer],[left,shoulder1,ridge,shoulder2,right,pt(x+width*1.18,H+10),pt(x,H+10)]);
    poly(c,shade(P.far[layer],.87),[ridge,shoulder2,right,pt(peakX+width*.07,base),pt(peakX+width*.09,top+(base-top)*.57)]);
    if(p.profile.snow||layer!==2||p.profile.base>1000){
      const m=(base-top)*(.25+layer*.04),snowCol=phase==='day'?(layer===0?'#e5eae3':layer===1?'#d4e4e2':'#c8d9d7'):mix(P.light,P.far[layer],.16+layer*.07);
      poly(c,snowCol,[ridge,pt(peakX+width*.24,top+m*1.74),pt(peakX+width*.08,top+m*1.04),pt(peakX+width*.02,top+m*1.5),pt(peakX-width*.05,top+m*.89),pt(peakX-width*.17,top+m*1.33)]);
      poly(c,shade(snowCol,.89),[ridge,pt(peakX+width*.24,top+m*1.74),pt(peakX+width*.08,top+m*1.04),pt(peakX+width*.025,top+m*.46)])
    }
   }
  }
 }
 // Landmark silhouettes sit behind the playable hillside: red-rock mesas
 // above the escarpment, a remote date-palm oasis, or blue glacial seracs.
 // These are scenic distant terrain, never marked as walkable buildings.
 if(sand&&p.profile.kind==='escarpment'){
  for(let i=0;i<4;i++){const x=W*(.12+i*.23),y=clamp(localSurface(p,x)-91,85,H-170),w=54+r()*45,h=32+r()*42;
   poly(c,shade(P.far[2],.85),[pt(x-w,y+27),pt(x-w*.57,y-4),pt(x-w*.43,y-h),pt(x+w*.30,y-h-2),pt(x+w*.48,y-7),pt(x+w,y+30)]);
   poly(c,shade(P.far[2],1.10),[pt(x-w*.48,y-h),pt(x+w*.3,y-h-2),pt(x+w*.37,y-h+7),pt(x-w*.50,y-h+10)]);
  }
 }else if(sand&&p.profile.kind==='hummock'){
  const x=W*.38,y=localSurface(p,x)-53;
  poly(c,mix(P.water,P.far[2],.36),[pt(x-88,y+15),pt(x-58,y+6),pt(x+58,y+6),pt(x+84,y+15),pt(x+35,y+27),pt(x-43,y+27)]);
  for(let i=0;i<9;i++){const dx=x-70+i*17,dy=y+12+(i%3)*3,h=17+i%3*5;
   rect(c,shade(P.far[2],.78),dx,dy-h,3,h);
   const leaf=mix(P.far[2],'#456e59',phase==='night'?.30:.57);
   for(let j=-2;j<=2;j++)poly(c,leaf,[pt(dx,dy-h),pt(dx+j*7,dy-h+Math.abs(j)*3-4),pt(dx+j*9,dy-h+Math.abs(j)*4+2)]);
  }
 }else if(p.profile.kind==='moraine'||p.profile.kind==='escarpment'&&!sand){
  for(let i=0;i<16;i++){const x=W*(.08+i*.052),y=clamp(localSurface(p,x)-59,70,H-100),h=12+r()*24,w=7+r()*9;
   poly(c,mix(P.far[1],P.light,.63),[pt(x-w,y+2),pt(x-w*.52,y-h*.52),pt(x+3,y-h),pt(x+w,y-4),pt(x+w*.65,y+3)]);
   poly(c,mix(P.far[2],P.water,.38),[pt(x+3,y-h),pt(x+w,y-4),pt(x+w*.65,y+3),pt(x+2,y+4)]);
  }
 }
 // Valley floor and haze recede below the actual traversed hillside.
 const valley=[pt(0,H+20)];for(let x=0;x<W+20;x+=20)valley.push(pt(x,clamp(localSurface(p,x)+126+26*Math.sin(x*.014),0,H-40)));
 valley.push(pt(W+20,H+20));poly(c,mix(P.far[2],P.land,.48),valley);
 for(let i=0;i<42;i++){
  const x=r()*W,y=localSurface(p,x)+120+r()*130,w=25+r()*68;
  if(y<H-10){rect(c,mix(P.far[1],P.light,.44),x,y,w,3+r()*5);rect(c,mix(P.far[1],P.light,.67),x+4,y-2,w*.62,2)}
 }
}
// A handful of visually unmistakable distant natural formations: regional
// identity is in the silhouette and material, not only the tint. These sit
// behind the actual terrain and never imply a walkable shortcut.
export function hikeHorizonKind(id){return ({
 'trail:3:2':'glacier','trail:10:1':'amethyst','trail:10:2':'arch',
 'trail:11:2':'icefall','trail:11:3':'crown','trail:8:2':'hoodoos'
})[id]||null}
function horizonSignature(c,p,P){
 const kind=hikeHorizonKind(p.id);if(!kind)return;
 const anchor=point(p,p.length*(kind==='icefall'?.43:kind==='crown'?.66:.52),0),x=anchor.x,y=anchor.y+22;
 const floor=p.height-y+30,dark=mix(P.far[2],P.rock,.38),stone=mix(P.far[1],P.face,.42),light=mix(P.far[0],P.light,.51),ice=mix(P.water,P.light,.40),iceDark=mix(P.water,P.far[2],.41);
 const polygon=(col,verts)=>poly(c,col,verts.map(([dx,dy])=>pt(x+dx,y+dy)));
 if(kind==='glacier'||kind==='icefall'){
  // Layered glacier face with jagged top, crevasses and blue-white glacial
  // veins. The icefall narrows vertically over a rock escarpment.
  const tall=kind==='icefall',w=tall?148:246,h=tall?112:116;
  polygon(dark,[[-w*.62,8],[-w*.54,-h*.47],[-w*.35,-h*.88],[-w*.11,-h],[w*.14,-h*.84],[w*.42,-h*.92],[w*.58,-h*.28],[w*.64,10],[w*.93,95],[w*1.10,floor],[-w*1.12,floor],[-w*.90,80]]);
  const left=tall?-w*.23:-w*.48,right=tall?w*.24:w*.48;
  polygon(iceDark,[[left,-h*.83],[left+w*.17,-h*.95],[right-w*.04,-h*.76],[right,-h*.45],[right+w*.09,8],[right+w*.30,90],[left-w*.22,90],[left-w*.09,8]]);
  for(let i=0;i<9;i++){
   const bx=left+(right-left)*i/8,by=-h*(.80+.085*Math.sin(i*2.6)),lean=Math.sin(i*1.7)*w*.07;
   polygon(i%3===0?light:ice,[[bx-3,by+7],[bx+2,by],[bx+lean+8,-h*.41],[bx+lean+4,3],[bx+lean-7,5],[bx+lean-4,-h*.40]]);
   if(i%2===0)polygon(iceDark,[[bx+3,by+22],[bx+lean+5,-h*.41],[bx+lean+1,-h*.33],[bx-2,by+39]]);
  }
  for(let i=0;i<5;i++){const bx=left+(right-left)*i/4;polygon(light,[[bx-8,0],[bx+3,-h*.13],[bx+15,0],[bx+11,4]])}
 }else if(kind==='amethyst'){
  const purple=mix(P.far[2],'#9e86ba',.48),violet=mix(P.far[1],'#ba9ccf',.45),glint=mix(P.light,'#d3b7d6',.36);
  polygon(dark,[[-144,5],[-118,-55],[-73,-132],[-31,-110],[-5,-153],[58,-112],[103,-61],[150,5],[193,95],[215,floor],[-212,floor],[-185,95]]);
  for(const [dx,h,w] of [[-87,78,35],[-47,119,45],[-6,152,49],[38,95,32],[67,114,41],[105,53,28]]){
   polygon(purple,[[dx-w*.53,8],[dx-w*.38,-h*.72],[dx+4,-h],[dx+w*.45,-h*.7],[dx+w*.5,8]]);
   polygon(violet,[[dx-w*.53,8],[dx-w*.38,-h*.72],[dx+4,-h],[dx+3,-h*.55],[dx+2,8]]);
   polygon(glint,[[dx+4,-h],[dx-w*.38,-h*.72],[dx+3,-h*.55],[dx+w*.45,-h*.7]]);
  }
 }else if(kind==='arch'){
  // A monumental wind-carved rock arch with a genuine visible opening.
  polygon(dark,[[-140,7],[-118,-73],[-94,-117],[-56,-144],[-22,-148],[-15,-112],[-48,-102],[-66,-65],[-73,8],[-49,103],[-51,floor],[-191,floor],[-169,92]]);
  polygon(stone,[[39,-146],[87,-127],[115,-94],[132,6],[180,92],[199,floor],[53,floor],[51,99],[70,9],[69,-62],[51,-98],[20,-113]]);
  polygon(stone,[[-105,-109],[-75,-147],[-36,-161],[20,-160],[70,-146],[97,-120],[56,-101],[20,-118],[-20,-119],[-59,-108]]);
  polygon(light,[[-79,-145],[-37,-166],[21,-164],[70,-150],[76,-143],[17,-156],[-36,-157],[-72,-137]]);
  polygon(mix(dark,light,.27),[[-109,-61],[-86,-105],[-62,-114],[-68,-74],[-79,-9],[-103,5]]);
  polygon(mix(stone,light,.24),[[82,-109],[104,-84],[123,-6],[103,-2],[91,-74],[63,-111]]);
 }else if(kind==='crown'){
  // Two distant horn-like summits joined by a snow-covered saddle.
  polygon(dark,[[-230,10],[-166,-62],[-107,-167],[-75,-119],[-20,-69],[24,-97],[89,-182],[137,-117],[219,10],[305,146],[329,floor],[-327,floor],[-305,130]]);
  polygon(stone,[[-230,10],[-166,-62],[-107,-167],[-117,-79],[-82,-39],[-20,-69],[24,-97],[89,-182],[68,-73],[110,10],[155,144],[144,floor],[-330,floor],[-305,130]]);
  polygon(light,[[-166,-62],[-107,-167],[-75,-119],[-52,-100],[-93,-115],[-111,-98],[-125,-122]]);
  polygon(light,[[25,-96],[89,-182],[137,-117],[153,-100],[117,-110],[93,-131],[62,-113]]);
  polygon(mix(stone,light,.52),[[-22,-69],[24,-97],[40,-69],[0,-43],[-48,-48]]);
  polygon(mix(stone,dark,.33),[[-107,-167],[-140,-46],[-183,18],[-229,85],[-154,43],[-96,-16]]);
  polygon(mix(stone,light,.22),[[89,-182],[48,-44],[16,7],[70,-9],[112,-51],[100,-100]]);
  polygon(mix(stone,dark,.49),[[-59,-53],[-76,15],[-132,74],[-47,28],[-2,-30]]);
 }else if(kind==='hoodoos'){
  // Rust-colored layered desert hoodoos. The stone caps overhang the wind
  // eroded narrow necks; scattered clusters rather than cloned pyramids.
  const rust=mix(stone,'#bb7951',.44),sienna=mix(dark,'#965b42',.39),sand=mix(light,'#ecd1a0',.38);
  for(const [dx,h,w] of [[-130,72,44],[-73,125,33],[-28,92,41],[23,149,42],[80,106,45],[132,61,40]]){
   polygon(sienna,[[dx-w*.79,6],[dx-w*.32,-h*.63],[dx-w*.42,-h*.83],[dx+w*.33,-h*.83],[dx+w*.22,-h*.59],[dx+w*.66,6]]);
   polygon(rust,[[dx-w*.62,0],[dx-w*.25,-h*.64],[dx-w*.32,-h*.82],[dx+2,-h*.81],[dx+1,6]]);
   polygon(sand,[[dx-w*.62,-h*.78],[dx-w*.70,-h*.95],[dx-w*.22,-h],[dx+w*.37,-h],[dx+w*.61,-h*.87],[dx+w*.48,-h*.78]]);
   for(let k=1;k<=3;k++){const yy=-h*k*.19;polygon(mix(rust,sand,.36),[[dx-w*.30,yy],[dx+w*.31,yy-3],[dx+w*.35,yy],[dx-w*.30,yy+3]])}
  }
  const ground=[];for(let dx=-218;dx<=218;dx+=8)ground.push([dx,-5+11*Math.sin(dx*.018)+15*(Math.abs(dx)/218)**2]);
  polygon(mix(rust,P.far[2],.44),[...ground,[248,90],[270,floor],[-270,floor],[-248,83]]);
  for(let layer=0;layer<3;layer++){
   const top=ground.map(([dx,dy])=>[dx*.96,dy+(layer+1)*20+8*Math.sin(dx*.021+layer)]);
   const bottom=top.map(([dx,dy])=>[dx,dy+7+layer*2]).reverse();
   polygon(mix(layer%2?sienna:rust,P.far[2],.52),[...top,...bottom]);
  }
  polygon(mix(sienna,P.far[2],.55),[[187,7],[218,10],[248,90],[270,floor],[234,floor],[210,82]]);
 }
}
function landMass(c,p,P){
 // Grounded foreground ridge continues into the broad hillside below the
 // route and beyond both map exits. The playable ribbon is never a floating
 // island, suspended ramp, or detachable chunk of land.
 const W=p.width,H=p.height,sand=p.profile.sand,leftBack=point(p,0,0),rightBack=point(p,p.length,0),leftFront=point(p,0,p.breadth),rightFront=point(p,p.length,p.breadth);
 const ridge=[pt(-20,leftBack.y+50),pt(leftBack.x*.45,leftBack.y+19)];
 for(let a=0;a<p.length;a+=8)ridge.push(point(p,a,0));ridge.push(rightBack);
 ridge.push(pt(rightBack.x+(W-rightBack.x)*.45,rightBack.y+(p.profile.ascending?-20:8)),pt(W+30,rightBack.y+(sand?55:24)),pt(W+30,H+20),pt(-20,H+20));
 poly(c,shade(P.face,sand?1.03:.87),ridge);
 // Large connected front slopes, not a cliff floating above a valley.
 // Mountain facets are rugged and angular; desert faces gently fan out.
 for(let a=0;a<p.length;a+=32){
  const q=point(p,a,p.breadth),next=point(p,Math.min(p.length,a+32),p.breadth),f=.93+.12*Math.sin(a/61),base=H+15;
  poly(c,shade(P.face,f),[q,next,pt(next.x+35+10*Math.sin(a/30),base),pt(q.x-18,base)]);
  if(!sand&&a%64===0)poly(c,shade(P.dark,.97),[q,pt(q.x+13,q.y+8),pt(q.x+36,base),pt(q.x-14,base)]);
 }
 // Blend the trail edges into the mountainside outside the fixed world
 // boundary. These decorative foothills are not walkable or interactive.
 poly(c,shade(P.land,.96),[pt(-20,leftBack.y+50),pt(leftBack.x*.45,leftBack.y+19),leftBack,leftFront,pt(leftFront.x*.39,leftFront.y+31),pt(-20,leftFront.y+50)]);
 poly(c,shade(P.land,.95),[rightBack,pt(rightBack.x+(W-rightBack.x)*.45,rightBack.y+(p.profile.ascending?-20:8)),pt(W+30,rightBack.y+(sand?55:24)),pt(W+30,rightFront.y+(sand?68:33)),pt(rightFront.x+(W-rightFront.x)*.4,rightFront.y+11),rightFront]);
}
// Mountain dirt, scree and snow are contiguous materials. Keep the path
// contrasting and the blocked rocks intact, but avoid exposing the logical
// grid as sharp colour bands in a side-on scenic view.
function hillsideMaterial(p,P,rocky){
 if(p.profile.sand)return rocky?mix(P.land,P.rock,.36):P.land;
 if(p.profile.snow)return mix(P.land,P.rock,rocky?.46:.25);
 return rocky?mix(P.land,P.rock,.65):P.land;
}
function hillsideShade(a,d,grain=0){
 return 1+.034*Math.sin(a*.024+d*.012)+.026*Math.sin(a*.056-d*.023)+.020*Math.cos(d*.048+a*.019)+grain*.018;
}
function terrainAprons(c,p,P,r){
 const sand=p.profile.sand,snow=p.profile.snow;
 const nearLimit=Math.ceil(p.marginX/p.alongScale),farLimit=nearLimit+12;
 const apronPoint=(a,d)=>{const q=point(p,a,d),extra=a<0?-a:Math.max(0,a-p.length);return shift(q,0,extra*(a<0?.31:sand?.44:-.10))};
 for(const side of [-1,1]){
  const start=side<0?-nearLimit:p.length,end=side<0?0:p.length+farLimit;
  for(let a=start;a<end;a+=12)for(let d=0;d<p.breadth;d+=20){
   const b=Math.min(end,a+12),e=Math.min(p.breadth,d+20);
   const col=shade(hillsideMaterial(p,P,!sand),hillsideShade(a+6,d+10,r()-.5));
   poly(c,col,[apronPoint(a,d),apronPoint(b,d),apronPoint(b,e),apronPoint(a,e)]);
   const q=apronPoint(a+5,d+8);
   if(sand){if(r()<.35){rect(c,shade(P.land,1.20),q.x,q.y,5+r()*6,1);rect(c,shade(P.land,.83),q.x+1,q.y+2,4+r()*5,1)}}
   else if(r()<.11){const size=8+r()*15;rock(c,q.x,q.y,size,size*.63,P,snow)}
  }
 }
}
function foregroundSlope(c,z,p,P,r){
 // Continue the upper mountainside INTO the foreground. The camera never
 // cuts through a vertical cross-section of the ground or shows a slab.
 const {width:W,height:H}=p,sand=p.profile.sand,snow=p.profile.snow,step=14,edge=[];
 for(let a=0;a<=p.length;a+=step)edge.push(point(p,a,p.breadth));
 if(p.length%step)edge.push(point(p,p.length,p.breadth));
 edge.unshift(pt(-24,edge[0].y+20));edge.push(pt(W+24,edge.at(-1).y+20));
 const surface=hillsideMaterial(p,P,!!z.mountain);
 const at=(i,t)=>{
  const i0=Math.max(0,Math.min(edge.length-1,Math.floor(i))),i1=Math.min(edge.length-1,i0+1),k=i-i0,q=pt(edge[i0].x+(edge[i1].x-edge[i0].x)*k,edge[i0].y+(edge[i1].y-edge[i0].y)*k),f=t*(.88+.12*t);
  return pt(q.x+Math.sin(i*.49)*Math.sin(Math.PI*t)*4,q.y+(H+24-q.y)*f)
 };
 poly(c,surface,[...edge,pt(W+30,H+25),pt(-30,H+25)]);
 // Broken, offset facets follow the hillside contours. No regular rows
 // falling straight down from the visible edge or artificial vertical stripes.
 const rings=16;
 for(let j=0;j<rings;j++){
  const t=j/rings,u=(j+1)/rings,offset=j%2?.48:0;
  for(let i=-1;i<edge.length-1;i++){
   const l=clamp(i+offset,0,edge.length-1),h=clamp(i+offset+1,0,edge.length-1);if(h-l<.05)continue;
   const a=at(l,t),b=at(h,t),d=at(l,u),e=at(h,u),light=hillsideShade(i*14,j*28,r()-.5);
   poly(c,shade(surface,light),[a,b,e,d]);
   if(r()<.64){
    const x=(a.x+b.x+d.x+e.x)/4,y=(a.y+b.y+d.y+e.y)/4;
    if(sand){const w=7+r()*14;rect(c,shade(surface,.92),x-w/2,y,w,1);rect(c,shade(surface,1.11),x-w/2+2,y-2,w*.78,1)}
    else if(snow){const w=7+r()*16;poly(c,mix(surface,P.light,.24),[pt(x-w,y+2),pt(x-w*.4,y-3),pt(x+w*.6,y-2),pt(x+w,y+2),pt(x+w*.2,y+4)])}
    else{rect(c,shade(surface,.80),x-3,y,2,2);rect(c,shade(surface,1.23),x,y-1,4,1);if(r()<.28){rect(c,'#67876e',x+3,y-2,2,2);rect(c,'#7f9a79',x+5,y-4,1,3)}}
   }
   if(j>0&&r()<(sand?.025:.17)){const x=(a.x+b.x)/2,y=(a.y+d.y)/2,sz=(10+r()*18)*(1+t*.38);rock(c,x,y,sz,sz*.60,P,snow)}
  }
 }

}

function rock(c,x,y,w,h,P,snow=false){
 poly(c,'#3e4e4c',[pt(x-w*.57,y),pt(x-w*.42,y-4),pt(x+w*.44,y-3),pt(x+w*.66,y)]);
 const peak=pt(x-w*.11,y-h),left=pt(x-w*.5,y-h*.4),edge=pt(x+w*.30,y-h*.72),right=pt(x+w*.53,y-2);
 poly(c,P.rock,[pt(x-w*.57,y-1),left,peak,edge,right,pt(x+w*.35,y)]);
 poly(c,shade(P.rock,1.23),[left,peak,edge,pt(x+w*.06,y-h*.48),pt(x-w*.29,y-h*.23)]);
 poly(c,shade(P.rock,.71),[edge,right,pt(x+w*.02,y),pt(x+w*.06,y-h*.48)]);
 if(snow)poly(c,P.light,[left,peak,edge,pt(x+w*.08,y-h*.60),pt(x-w*.05,y-h*.71),pt(x-w*.26,y-h*.43)]);
 else poly(c,shade(P.rock,1.38),[peak,edge,pt(x+w*.02,y-h*.62),pt(x-w*.24,y-h*.50)]);
}
function trailFeature(c,l,q,P,r,snow){
 const x=q.x,y=q.y;
 if(l.kind==='lantern'){
  rect(c,'#413e37',x-3,y-2,7,3);rect(c,'#6c5138',x-1,y-24,3,25);rect(c,'#5c4839',x-6,y-26,13,3);
  rect(c,'#513b29',x-5,y-23,11,13);rect(c,'#f7be60',x-3,y-21,7,9);rect(c,'#ffedbb',x-1,y-20,3,7);rect(c,'#7a5638',x-7,y-11,15,3);
 }else if(l.kind==='crystal'){
  poly(c,'#517d87',[pt(x-12,y),pt(x-9,y-14),pt(x-4,y-25),pt(x+1,y-13),pt(x-2,y)]);
  poly(c,'#a5e2df',[pt(x-9,y-4),pt(x-4,y-25),pt(x-4,y-2)]);
  poly(c,'#75b9bf',[pt(x+2,y),pt(x+5,y-23),pt(x+12,y-13),pt(x+10,y)]);rect(c,'#d9ebe1',x+5,y-19,2,7);
 }else if(l.kind==='stones'){rock(c,x,y,27,18,P,snow);rock(c,x-9,y+3,12,8,P,snow)}
 else if(l.kind==='camp'){
  for(let i=0;i<10;i++){const a=i*TAU/10;rect(c,P.rock,x+Math.cos(a)*10-2,y+Math.sin(a)*5-2,5,4)}
  rect(c,'#79543b',x-11,y+1,22,4);poly(c,'#e68645',[pt(x-6,y),pt(x-2,y-9),pt(x+1,y-4),pt(x+5,y-15),pt(x+7,y)]);poly(c,'#f8ce72',[pt(x-2,y),pt(x+1,y-7),pt(x+4,y)]);rect(c,'#fae7ac',x,y-4,3,3);
 }else if(l.kind==='ruins'){
  const stone=P.rock,light=shade(stone,1.25),dark=shade(stone,.75);
  for(let a of [-9,6]){rect(c,dark,x+a,y-17,7,17);rect(c,light,x+a+1,y-16,4,15)}
  rect(c,stone,x-10,y-21,23,5);rect(c,light,x-10,y-22,23,2);
 }else{
  for(let i=0;i<7;i++){const a=(i-3)*3;rect(c,i%2?'#658c56':'#496a45',x+a,y-5-(i%3)*3,2,7+(i%3)*2);rect(c,'#91ac75',x+a+1,y-7-(i%3)*3,1,3)}
 }
}
const TAU=Math.PI*2;
export function paintHikeScene(c,z,p,{phase='day',includeSky=true,includeBuildings=true}={}){
 phase=phaseFor(phase);const r=rng(seedFor(p.id)),P=atmosphere(p,phase),sand=p.profile.sand,snow=p.profile.snow;
 if(includeSky)paintHikeSky(c,z,p,phase);distant(c,p,P,r,phase);horizonSignature(c,p,P);landMass(c,p,P);terrainAprons(c,p,P,r);foregroundSlope(c,z,p,P,r);
 // First lay a united ground polygon so the antialiased little surface facets
 // can't produce hairline holes. All their corners share the actual projection.
 const rear=[],front=[];
 for(let a=0;a<=p.length;a+=8){rear.push(point(p,a,0));front.push(point(p,a,p.breadth))}
 if(p.length%8){rear.push(point(p,p.length,0));front.push(point(p,p.length,p.breadth))}
 poly(c,P.land,[...rear,...front.reverse()]);
 const nx=COLS,ny=ROWS,tiles=[];
 // Far-to-near order in the actual depth dimension.
 for(let ty=0;ty<ny;ty++)for(let tx=0;tx<nx;tx++){
  const q=hikeAxes(p,tx*TILE+8,ty*TILE+8);tiles.push({tx,ty,depth:q.cross,along:q.along})
 }
 tiles.sort((a,b)=>a.depth-b.depth||a.along-b.along);
 const heading=hikeLogical(p,100,10),other=hikeLogical(p,101,10),dx=other.x-heading.x,dy=other.y-heading.y;
 for(const {tx,ty,along,depth} of tiles){
  const x=tx*TILE,y=ty*TILE,w=inside(z.water,tx,ty),bridge=inside(z.bridges,tx,ty),path=inside(z.paths,tx,ty),cliff=inside(z.cliffs,tx,ty);
  const grade=trailGrade(p.profile,x+8,y+8,dx,dy);
  const fac=clamp(hillsideShade(along,depth,r()-.5)+grade*(sand?.13:.075),.86,1.15);
  const base=bridge?P.wood:w?P.water:path?P.path:hillsideMaterial(p,P,cliff);
  poly(c,shade(base,w&&!bridge?1:fac),quad(p,x,y));
  if(bridge){
   for(let a=2;a<14;a+=4)poly(c,shade(P.wood,.76),quad(p,x,y+a,16,1.2));
  }else if(w){
   if(r()<.7){const pos=hikePoint(p,x+2+r()*8,y+2+r()*8);rect(c,shade(P.water,1.25),pos.x,pos.y,6+r()*6,1)}
  }else if(cliff){
   // Narrow snow tongues and fractured exposed strata break the larger
   // continuous contour. No rules or collision changes, no new obstruction.
   const seam=Math.sin(along*.051+depth*.029)+Math.cos(along*.019-depth*.064);
   if(seam>1.37){
    const q=hikePoint(p,x+8,y+8),w=3+Math.round((seam-1)*5);
    rect(c,mix(base,P.light,snow?.29:.19),q.x-w/2,q.y-1,w,1);
    if(seam>1.73)rect(c,shade(base,.93),q.x-w*.35,q.y+2,w*.65,1);
   }
  }else if(!cliff){
   // Surface texture uses small highlights, not a repetitive checkered grid.
   const pos=hikePoint(p,x+3+r()*10,y+3+r()*10);
   if(r()<(sand?.34:.40))rect(c,shade(base,1.18),pos.x,pos.y,2+r()*5,1);
   if(path){
    const isStep=!p.traverse&&!sand&&z.mountain&&/terraced|summit/.test(p.profile.kind)&&Math.floor(along/16)%3===0;
    if(isStep){
     const strip=p.vertical?quad(p,x,y+6,16,3):quad(p,x+6,y,3,16);
     poly(c,shade(P.path,.68),strip);poly(c,P.edge,p.vertical?quad(p,x,y+5,16,1):quad(p,x+5,y,1,16));
    }else if(r()<.17)rect(c,shade(base,.81),pos.x,pos.y,4+r()*4,2);
   }
  }
 }
 // Reproject the same regional deck on the real terrain. Subdivide long
 // strips so they follow changing slope without stretching across a bend.
 for(const b of z.bridges||[]){const deck=bridgePixels(z,b);if(deck)for(const q of deck)for(let x=q.x;x<q.x+q.w;x+=8)for(let y=q.y;y<q.y+q.h;y+=8){
  poly(c,q.color,quad(p,x,y,Math.min(8,q.x+q.w-x),Math.min(8,q.y+q.h-y)))
 }}
 // Tile-local alpine blooms and hardy desert plants hug the path without
 // adding obstacles. The same projection follows the visible slope.
 for(const f of trailFloraPlan(z,COLS,ROWS)){const q=hikePoint(p,f.x*TILE+8,f.y*TILE+12);paintTrailFlora(c,f,q.x,q.y,.75)}
 // Shallow traverses offer a scenic lookout with an old cairn and
 // wind-worn railing on the cliff side; never put blocking scenery in a road.
 if(p.traverse&&z.mountain){
  const far=[...tiles].filter(t=>inside(z.cliffs,t.tx,t.ty)&&!inside(z.paths,t.tx,t.ty)&&t.depth<p.breadth*.42).sort((a,b)=>Math.abs(a.along-p.length*.48)-Math.abs(b.along-p.length*.48)||b.depth-a.depth);
  const f=far[0];if(f){const q=hikePoint(p,f.tx*TILE+8,f.ty*TILE+12);
   rect(c,P.wood,q.x-19,q.y-12,2,13);rect(c,P.wood,q.x+18,q.y-12,2,13);rect(c,P.wood,q.x,q.y-12,2,13);rect(c,P.wood,q.x-19,q.y-11,39,3);rect(c,shade(P.wood,1.25),q.x-19,q.y-12,39,1);
   rock(c,q.x+25,q.y,12,9,P,snow);rock(c,q.x+25,q.y-6,9,7,P,snow);
  }
 }
 // Scenic boulders and deep dark talus are confined to the existing blocked
 // cliff cells. This preserves the authoritative walking corridor.
 for(const {tx,ty} of tiles)if(inside(z.cliffs,tx,ty)&&r()<.17){
  const q=hikePoint(p,tx*TILE+8,ty*TILE+12),v=11+r()*19;rock(c,q.x,q.y,v,v*.63,P,snow);
 }
 for(const l of [...(z.landmarks||[])].sort((a,b)=>hikeAxes(p,a.x*TILE,a.y*TILE).cross-hikeAxes(p,b.x*TILE,b.y*TILE).cross))
  {const q=hikePoint(p,l.x*TILE+8,l.y*TILE+12);if(!paintTrailMonument(c,z,l,q.x,q.y))trailFeature(c,l,q,P,r,snow)}
 for(const [tx,ty] of z.props||[]){const q=hikePoint(p,tx*TILE+8,ty*TILE+12);rect(c,'#5f4936',q.x-7,q.y-12,14,13);rect(c,'#b68e58',q.x-6,q.y-11,12,10);rect(c,'#d7b87f',q.x-5,q.y-10,10,2)}
 if(includeBuildings)for(const b of z.buildings||[])paintWaysideFacade(c,p,b);
 // The far end of each steep route has a visible high cairn or final pennant,
 // exactly beside its real gate, not a fabricated shortcut.
 if(p.profile.ascending){
  const end=z.ends?.[1],q=end?hikePoint(p,end.x,end.y):point(p,p.length-20,p.breadth*.5);
  rock(c,q.x-13,q.y-6,15,12,P,snow);rock(c,q.x-13,q.y-16,11,8,P,snow);
  if(p.profile.kind==='summit'){
   rect(c,'#5f5141',q.x-15,q.y-47,3,34);poly(c,'#d9a44e',[pt(q.x-12,q.y-47),pt(q.x+12,q.y-46),pt(q.x+5,q.y-36),pt(q.x-12,q.y-36)]);
   poly(c,'#f7d182',[pt(q.x-12,q.y-47),pt(q.x+12,q.y-46),pt(q.x+5,q.y-43),pt(q.x-12,q.y-43)]);
  }
 }
}
