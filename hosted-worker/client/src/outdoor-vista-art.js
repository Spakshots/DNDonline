import {paintSeaArch} from './gullrock-arch-art.js';
import {VISTA_WINDOW,paintVistaWindow} from './vista-window-art.js';
// Compact, non-blocking lookouts in several different regional materials.
// The scope points outward; pixel highlights remain subdued and readable.
const palette={
 dune:[0xa27c47,0xe3bd75,0x6e4a32,0xffd38d],
 glacier:[0x587c90,0xb2d8e0,0x344b5c,0xe0f5e7],
 crystal:[0x78698c,0xc0a9d9,0x453c58,0xe4c3ff],
 cloud:[0x79868f,0xc4cbd4,0x4c5665,0xffedbb],
 summit:[0x79634e,0xd1b27c,0x473b38,0xffe6aa],
 lake:[0x557b87,0xb9d6d9,0x365561,0xd4f3ec],
 canopy:[0x65573b,0xb8a36c,0x3f5b42,0xe9e3a0],
 volcano:[0x554449,0xc28c69,0x2f3036,0xf3a355],
 moonroot:[0x4c674c,0x9eb783,0x313d38,0xb4e7a5],
 grotto:[0x55706f,0x91bcba,0x303c47,0xffcf77],
 rapids:[0x486c51,0x9ab48b,0x304c43,0xb9e5d7],
 oasis:[0x9b6e45,0xdeb27a,0x6c4b38,0xffe1a9],
 'sea-arch':[0x7e9486,0xd5c6ab,0x425d59,0xf8d9a4]
};
export function paintOutdoorVista(g,q,kind,phase='day',time=0,reduced=false,recorded=false){
 const [base,trim,shade,glow]=palette[kind]||palette.summit,x=Math.round(q.x),y=Math.round(q.y);
 const put=(color,dx,dy,w,h,a=1)=>{g.fillStyle(color,a);g.fillRect(x+dx,y+dy,w,h)};
 // River rail and oasis sundial use a different silhouette than the scopes.
 if(kind==='rapids'){
  put(shade,-14,0,28,3,.65);put(base,-13,-1,26,3);put(shade,-12,-15,4,15);put(base,-11,-16,3,15);put(shade,8,-15,4,15);put(base,9,-16,3,15);
  put(base,-13,-13,26,5);put(trim,-12,-14,24,2);put(shade,-8,-11,16,2);
  for(const dx of [-9,6]){put(trim,dx,-8,2,5);put(base,dx+1,-10,3,2)}put(recorded?0x99d2ac:glow,-2,-12,4,3);return;
 }
 if(kind==='oasis'){
  put(shade,-12,1,24,3,.65);put(base,-10,-3,20,5);put(trim,-9,-4,18,2);
  put(shade,-4,-12,8,9);put(base,-2,-13,5,10);put(shade,-10,-16,20,4);put(base,-8,-18,16,3);put(trim,-6,-19,12,2);
  put(shade,0,-27,2,8);put(shade,1,-25,4,6);put(trim,1,-26,1,6);put(recorded?0x99d2ac:glow,-2,-16,3,2);
  for(const dx of [-6,5])put(trim,dx,-16,1,2);return;
 }
 if(kind==='sea-arch'){
  // Cream shell medallion on a salt-worn stone viewing stand.
  put(shade,-13,1,26,3,.75);put(base,-10,-4,20,5);put(trim,-9,-5,18,2);
  put(base,-4,-17,8,13);put(shade,-5,-15,2,10);put(trim,-2,-15,2,11);
  put(shade,-10,-23,20,7);put(base,-9,-24,18,7);put(trim,-7,-25,14,2);
  for(let i=0;i<5;i++)put(trim,-6+i*3,-23+Math.abs(i-2),2,3);
  put(recorded?0x99d2ac:glow,-2,-20,4,3);return;
 }
 // A wide natural plinth, little stone foot and a slanted brass scope.
 put(shade,-13,1,26,3,.65);put(base,-12,-3,24,4);put(trim,-10,-4,20,2);put(shade,-4,-17,7,15);put(base,-2,-17,4,15);
 put(shade,-9,-19,18,6);put(base,-8,-21,14,5);put(trim,-9,-22,16,2);put(shade,-9,-22,3,5);put(trim,5,-23,4,7);
 put(glow,6,-21,2,3);put(trim,-1,-15,3,2);
 // A small medallion on the base changes once this personal view is recorded.
 put(shade,-4,-9,7,5);put(recorded?0x99d2ac:glow,-2,-8,3,3);
 if(phase==='evening'||phase==='night'){const twinkle=reduced?.34:.25+.14*Math.sin(time*.003);put(glow,-13,-2,26,1,twinkle)}
}

// The observation entry includes a small, landscape-specific illustrated
// panorama, drawn in the realm's pixel art palette. No generic photo or
// repeated window: six horizons based on the terrain seen from the lookout.
const W=240,H=96;
const windowKinds=new Set(['lighthouse','harbor','alpine','city','marsh','desert-balcony','canopy-loft','frost-watch','harbor-town','caravan-gallery']);
export function paintVistaPostcard(c,kind,phase='day'){
 if(windowKinds.has(kind)){
  // Record the actual view from the window, not an unrelated generic
  // landscape. Uniform scale preserves composition and the window's frame.
  const scale=Math.min(W/VISTA_WINDOW.w,H/VISTA_WINDOW.h),dx=(W-VISTA_WINDOW.w*scale)/2,dy=(H-VISTA_WINDOW.h*scale)/2;
  c.fillStyle='#2a403e';c.fillRect(0,0,W,H);
  const adapter={set fillStyle(v){c.fillStyle=v},fillRect(x,y,w,h){const left=Math.round(dx+(x-VISTA_WINDOW.x)*scale),top=Math.round(dy+(y-VISTA_WINDOW.y)*scale),right=Math.round(dx+(x+w-VISTA_WINDOW.x)*scale),bottom=Math.round(dy+(y+h-VISTA_WINDOW.y)*scale);if(right>left&&bottom>top)c.fillRect(left,top,right-left,bottom-top)}};
  paintVistaWindow(adapter,kind,phase,0,true,'clear');
  return;
 }

 const night=phase==='night',dusk=phase==='evening'||phase==='morning';
 const colors=night?['#182941','#456179','#9aa6a6']:dusk?['#6f6991','#dfa397','#f8d4a0']:['#6ba3ba','#c2dcdb','#f4e5bf'];
 const put=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
 const poly=(color,points)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()};
 const blend=(a,b,f)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-f)+parseInt(b.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('');
 for(let y=0;y<H;y+=2){const t=Math.min(1,y/52),i=t<.5?0:1;put(blend(colors[i],colors[i+1],(t-i*.5)*2),0,y,W,2)}
 if(night){for(let i=0;i<31;i++)put(i%7?'#bfd5de':'#ffe5ac',(13+i*57)%W,3+i*23%30,i%7?1:2,1);put('#e5e9d7',191,8,10,12);put(colors[0],195,6,8,10)}
 else{const y=dusk?24:8;put('#eac08b',187,y,14,12);put('#fff0b8',190,y-2,8,16)}
 const mountain=(x,y,w,h,far=false,snow=true)=>{
  const base=y+h,rock=night?(far?'#435971':'#304c61'):far?'#819ba4':'#75939b',light=night?'#87a6b8':'#e3eae0';
  poly(rock,[[x-w/2,base],[x-w*.22,y+h*.38],[x,y],[x+w*.19,y+h*.33],[x+w/2,base]]);
  poly(blend(rock,'#172c39',.25),[[x,y],[x+w*.19,y+h*.33],[x+w/2,base],[x+w*.09,base]]);
  if(snow)poly(light,[[x-w*.23,y+h*.39],[x,y],[x+w*.19,y+h*.33],[x+w*.06,y+h*.27],[x-3,y+h*.34],[x-w*.11,y+h*.24]]);
 };
 if(kind==='canopy'){
  // Verdant treetop sea: a suspended cedar bridge in front of layered
  // jungle crowns and two narrow distant falls.
  const crowns=night?['#36574d','#29483d','#1e392f']:['#739c64','#4e8050','#315e40'];
  for(let layer=0;layer<3;layer++)for(let i=-1;i<9;i++){const x=i*35+((layer*17)%25),y=43+layer*12+(i+12)%3*5;poly(crowns[layer],[[x-23,H],[x-23,y+13],[x-11,y+3],[x,y],[x+8,y+5],[x+20,y+11],[x+25,H]]);put(blend(crowns[layer],night?'#9ab89a':'#b4d192',.25),x-8,y+5,17,3)}
  for(const [x,y] of [[46,51],[176,48]]){put(night?'#517888':'#9ec8cb',x,y,4,27);put(night?'#8fafb1':'#d4e9de',x+1,y,1,26);for(let i=0;i<4;i++)put(night?'#638584':'#b3d0ba',x-4+i*3,y+26,5,2)}
  for(const x of [15,223]){put('#5d4734',x-3,43,7,53);put('#927557',x-2,44,2,52)}
  for(let x=15;x<=223;x+=3){const y=64+13*Math.sin((x-15)/208*Math.PI);put('#493d32',x,y,3,2);put('#a68d61',x,y-1,3,1);put('#836a4c',x,y-17,3,1);if(x%12===0){put('#b49b70',x,y-17,1,17);put('#d2b27c',x,y+1,3,2)}}
  for(let i=0;i<10;i++){const x=i*26+12,y=82+i%3*3;put(night?'#708355':'#bfd19d',x,y,2,2)}
 }else if(kind==='volcano'){
  // Obsidian gorge with a gleaming molten river, glowing emberglass and
  // the smithy's chimney at the rim; no snowy mountain reuse.
  const rock=night?'#302c39':'#6b5550',face=night?'#4b3a42':'#9d7160';
  poly(rock,[[0,35],[24,24],[39,35],[63,50],[91,67],[90,H],[0,H]]);
  poly(face,[[0,35],[24,24],[23,49],[49,50],[68,75],[0,H]]);
  poly(rock,[[240,19],[211,27],[192,18],[155,49],[150,H],[240,H]]);
  poly(face,[[211,27],[192,18],[194,52],[171,65],[211,H],[240,H]]);
  for(let y=59;y<H;y+=3){const d=(y-59)/37,x=120+Math.sin(y*.13)*22,w=6+d*49;put('#773f37',x-w-5,y,w*2+10,3);put('#e77a42',x-w,y,w*2,3);put('#f7c365',x-w*.4,y,w*.8,2);if(y%5===0)put('#ffe386',x-3,y,6,1)}
  for(const [x,y,w,h] of [[12,46,19,27],[36,60,22,18],[63,73,20,15],[175,44,15,30],[212,38,16,36]]){poly(blend(rock,face,.42),[[x,y],[x+w*.6,y-8],[x+w,y+7],[x+w,y+h],[x,y+h]]);put(blend(rock,face,.75),x+2,y+5,2,h-5);put(blend(rock,face,.66),x+4,y+h-4,w-5,2)}
  for(const [x,y] of [[29,73],[62,77],[191,62],[218,79]]){poly('#a94c43',[[x-4,y],[x+1,y-12],[x+7,y-3],[x+4,y]]);poly('#ffac59',[[x+1,y-12],[x+4,y-3],[x+1,y]])}
  put('#453936',187,29,28,15);poly('#594339',[[182,29],[199,20],[220,29]]);put('#f5a35d',194,33,7,8);put('#b58c75',206,18,5,11);
 }else if(kind==='moonroot'){
  // Giant root arch with fireflies and a green-glowing forest sanctuary.
  for(let i=0;i<11;i++){const x=i*24+4,y=24+i%3*3;put(night?'#213b35':'#577650',x,y,5,H-y);poly(night?'#1d3932':'#416841',[[x-12,y+8],[x+2,y-11],[x+14,y+8]])}
  poly(night?'#223f35':'#6d8c56',[[0,65],[64,57],[109,64],[167,55],[240,64],[240,H],[0,H]]);
  const bark=night?'#51463f':'#77654b',rim=night?'#82745a':'#a98d60';
  for(let y=15;y<72;y+=3){const q=(y-15)/57,w=13+Math.sin(q*2)*17;put(bark,120-w,y,w*2,3);put(rim,120-w+4,y,w*.30,3);if(y%6===0)put(blend(bark,rim,.44),120+w*.52,y,w*.2,3)}
  poly(bark,[[101,53],[97,29],[74,16],[77,11],[117,27],[128,18],[151,9],[158,13],[134,33],[140,54]]);
  poly(rim,[[102,46],[100,26],[79,15],[109,32],[113,47]]);
  poly(blend(bark,rim,.45),[[132,28],[151,11],[148,20],[137,36],[135,50]]);

  for(const [tx,dy] of [[40,8],[75,1],[172,5],[197,13]]){const sy=68+dy;poly(bark,[[111,46],[128,50],[tx+12,sy],[tx,sy+8],[tx+22,sy+7],[120,72]]);put(rim,tx+5,sy+3,12,2)}
  for(let i=0;i<9;i++){const x=41+i*19,y=8+(i%3)*8;poly(night?'#335a40':'#477b4a',[[x-24,y+15],[x-13,y+4],[x+10,y],[x+24,y+13],[x+17,y+25],[x-20,y+23]])}
  // A luminous hollow in the old trunk and a curl of moss at the roots.
  poly('#30463a',[[111,63],[111,45],[120,37],[127,43],[129,61],[122,68]]);
  poly(night?'#8cc7a0':'#80b283',[[114,61],[114,46],[120,41],[124,46],[125,61],[120,64]]);
  put('#d7ecad',119,48,2,9);put('#d7ecad',116,52,7,2);
  for(let i=0;i<26;i++){const x=4+i*41%232,y=75+i*17%20;put(night?'#5d815a':'#8eaf69',x,y,3+i%3,2);if(i%5===0)put(night?'#b6abd1':'#d4b5d5',x+1,y-2,2,2)}
  for(let i=0;i<29;i++){const x=7+(i*53)%226,y=46+i*23%42;put(night?'#d6e9a9':'#bdda91',x,y,2,2);if(i%6===0){put('#edf1be',x+1,y-1,1,4);put('#edf1be',x-1,y+1,4,1)}}
  put(night?'#6ca88a':'#9ec38a',112,75,16,3);put('#e9edb5',119,68,2,8);
 }else if(kind==='grotto'){
  // Crystal tide pool inside a cavern: draw over the sky completely.
  for(let y=0;y<H;y+=3)put(blend('#253b48',night?'#17323d':'#49616a',y/H),0,y,W,3);
  poly('#24313a',[[0,0],[240,0],[240,22],[208,16],[191,33],[168,20],[151,28],[128,14],[93,25],[66,12],[49,36],[20,20],[0,38]]);
  poly(night?'#1d303a':'#344a52',[[0,29],[29,22],[55,49],[38,73],[0,81]]);poly(night?'#1d303a':'#344a52',[[240,23],[208,23],[187,51],[196,72],[240,83]]);
  for(let y=52;y<H;y+=2){const w=(y-52)*2.4+20;put(blend('#42777e',night?'#253e50':'#5e9b9c',(y-52)/44),120-w,y,w*2,2)}
  for(const [x,y] of [[35,55],[64,57],[174,53],[207,59]]){poly('#538e9d',[[x-8,y],[x,y-20],[x+7,y-8],[x+4,y]]);poly('#b5e3dc',[[x,y-20],[x+4,y-8],[x,y]]);put('#7fd3ce',x-3,y+8,5,2);put('#5c9b9f',x-2,y+12,3,3)}
  for(const [x,y] of [[22,47],[95,45],[198,47]]){put('#6b5544',x,y,2,12);put('#503f33',x-4,y-5,10,9);put('#e6ba73',x-2,y-3,6,5);put('#ffed9e',x-1,y-2,3,3);for(let j=0;j<4;j++)put(j%2?'#d0b075':'#997b54',x-j,y+12+j*3,2+j*2,1)}
  for(let i=0;i<30;i++){const x=38+i*53%170,y=57+i*13%35;put(night?'#48777c':'#6ea2a1',x,y,3+i%7,1)}
 }else if(kind==='rapids'){
  // Jungle river and foaming current, beneath overlapping fern crowns.
  const jungle=night?['#314d49','#25433d','#1a352f']:['#729c70','#4c825b','#295b43'];
  for(let j=0;j<3;j++)for(let i=-1;i<9;i++){const x=i*34+(j%2)*14,y=24+j*13+(i+12)%3*4;poly(jungle[j],[[x-22,74],[x-22,y+12],[x-8,y],[x+9,y+2],[x+23,y+16],[x+25,78]]);put(blend(jungle[j],night?'#86b39a':'#acd392',.34),x-9,y+5,16,2)}
  poly(night?'#263f39':'#507258',[[0,51],[70,54],[109,68],[85,96],[0,96]]);poly(night?'#233f3c':'#426b50',[[240,46],[160,53],[131,67],[165,96],[240,96]]);
  for(let y=50;y<H;y+=2){const d=(y-50)/46,x=118+Math.sin(y*.14)*17,ww=5+d*47;put(blend(night?'#395b68':'#4f9b9d',night?'#487f84':'#91c8b6',d),x-ww,y,ww*2,2);for(let i=0;i<3;i++){const q=x-ww+((y*29+i*17)%Math.max(2,2*ww));put(night?'#a5bdb8':'#e0f0d9',q,y,Math.min(3+i*2,Math.max(1,x+ww-q)),1)}}
  for(const [x,y,w] of [[24,64,19],[54,77,24],[77,63,11],[164,68,21],[211,81,28]]){poly(night?'#344e4b':'#697c70',[[x-w/2,y+7],[x-w*.25,y-5],[x+w*.2,y-8],[x+w/2,y+4],[x+w/2,y+9]]);put(night?'#668173':'#9ebc87',x-w*.22,y-4,w*.4,2)}
  for(const x of [9,35,205,231]){put(night?'#263e31':'#4d563b',x,4,3,23);for(let i=0;i<4;i++){put(jungle[2],x-2-i,11+i*5,4,2);put(jungle[1],x+2,12+i*5,4+i,1)}}
  for(let i=0;i<12;i++){const x=(i*37+8)%238,y=72+i*9%21;if(x<76||x>168){put(jungle[1],x,y,3,3);put(i%2?'#c4a0bb':'#c6d799',x+1,y-2,2,1)}}
 }else if(kind==='oasis'){
  // A cool turquoise bend contrasts with sun-warmed copper dunes and palms.
  const sand=night?['#6d666d','#947d6b','#b29a77']:['#b6a080','#cba77c','#e6c38e'];
  for(let j=0;j<3;j++){const pts=[[0,H]];for(let x=0;x<=W;x+=4)pts.push([x,36+j*15+7*Math.sin(x/(30+j*8)+j*2)]);pts.push([W,H]);poly(sand[j],pts)}
  const water=night?'#48717c':'#5dadad',rim=night?'#86a5a0':'#bde0c8';for(let y=52;y<H;y+=2){const d=(y-52)/44,x=115+Math.sin(y*.09)*25,w=9+d*38;put(water,x-w,y,w*2,2);put(rim,x-w,y,2,2);put(rim,x+w-2,y,2,2);if(y%4===0)put(rim,x-5+(y*11%18),y,7,1)}
  for(const [x,y,h] of [[29,78,39],[59,68,31],[181,76,40],[215,88,46]]){const bark=night?'#6d6554':'#a28b63';put(bark,x-1,y-h,3,h);for(let i=0;i<4;i++){const d=i*3;put(night?'#335747':'#638d53',x-9+d,y-h-3+d,8,2);put(night?'#426c50':'#8aad64',x+2-d,y-h-3+d,8,2)}for(let i=0;i<3;i++)put(night?'#59746c':'#97c0a4',x+(x<120?37:-35)+i,y+2+i*3,3,1)}
  for(const [x,y] of [[10,77],[196,67]]){poly(night?'#78695b':'#b28c66',[[x,y],[x+12,y-12],[x+25,y],[x+25,y+7],[x,y+7]]);put(night?'#c0a37c':'#eccd9c',x+5,y,15,2);put('#76563e',x+10,y+2,4,5)}
  for(let i=0;i<20;i++){const x=i*53%240,y=76+i*19%19;if(x<67||x>173)put(sand[1],x,y,4+i%4,1)}
 }else if(kind==='sea-arch'){
  // Gullrock's eastern cove as seen from the beach, beyond a foreground
  // shelf of pale sand. The rock arch matches the actual map silhouette.
  const sea=night?'#335d72':dusk?'#5b8e93':'#70b7b2',deep=night?'#254354':'#428a90';
  for(let y=35;y<H;y+=2)put(blend(sea,deep,(y-35)/61),0,y,W,2);
  poly(night?'#465b65':'#8faba2',[[0,40],[16,30],[32,33],[43,40],[69,43],[0,45]]);
  poly(night?'#394c58':'#718d80',[[176,41],[195,34],[211,30],[224,35],[240,37],[240,44]]);
  // A narrow lighthouse on the far headland; the arch remains the focus.
  put(night?'#8b9a9a':'#d8d2b7',210,17,5,14);put('#a16b62',209,22,7,3);put('#5a5956',208,15,9,3);
  put(night?'#f5e3a4':'#f2d7a1',210,17,5,3);
  for(let i=0;i<54;i++){const x=(i*47+3)%236,y=42+i*11%49;put(night?'#6e929b':'#a5d0c4',x,y,3+i%5,1);}
  paintSeaArch(c,132,75,.86,night);
  // Asymmetric foreground tide pools and sandy lip of the cove.
  poly(night?'#9b9c89':'#dacaab',[[0,76],[28,80],[51,83],[77,90],[104,94],[240,96],[0,96]]);
  for(let i=0;i<7;i++){const x=2+i*12,y=78+Math.round(i*2.5);put(night?'#a8b6ac':'#e8e2c6',x,y,6+i%3*2,1);}
  for(const [x,y] of [[18,85],[46,90],[63,94]]){put(night?'#68828a':'#9abeb1',x,y,9,2);put(night?'#a8aaa0':'#f0dec1',x+2,y-1,3,2);}
 }else if(kind==='dune'){
  const sand=night?['#716777','#9e7e72','#b98c65']:['#b8a17d','#d3aa70','#efc77f'];
  for(let layer=0;layer<3;layer++){const pts=[[0,H]];for(let x=0;x<=W;x+=4)pts.push([x,48+layer*13+9*Math.sin(x/(30+layer*9)+layer*1.7)+4*Math.sin(x/14+layer)]);pts.push([W,H]);poly(sand[layer],pts)}
  for(let i=0;i<35;i++){const x=(i*43)%239,y=69+i*17%24;put(blend(sand[2],sand[0],.5),x,y,4+i%8,1)}
  for(let i=0;i<4;i++){const x=105+i*14,y=64+i%2*2;put('#634d38',x,y,9,3);put('#634d38',x+7,y-5,2,6);put('#634d38',x+9,y-5,3,2);put('#634d38',x+1,y+3,1,4);put('#634d38',x+6,y+3,1,4);put('#b76243',x+2,y-2,4,3)}
 }else{
  for(let i=0;i<6;i++)mountain(i*47-5,18+i%3*5,76+i%2*16,49-i%3*5,true);
  if(kind==='lake'){
   for(let y=54;y<H;y+=3)put(blend(night?'#33556a':'#75b1c3',night?'#557c99':'#b7dadd',(y-54)/42),0,y,W,3);
   for(let i=0;i<6;i++){const x=14+i*42;poly(night?'#46697c':'#8ab7c5',[[x-26,58],[x,78+i%3*3],[x+25,58]])}
   for(let i=0;i<27;i++){const x=(i*37)%238,y=59+i*11%30;put(night?'#52778e':'#d1e3dd',x,y,3+i%7,1)}
   poly(night?'#8b99a2':'#dce9e2',[[0,76],[49,80],[103,88],[169,86],[240,94],[240,96],[0,96]]);
   put('#705742',30,79,2,14);put('#4b4839',27,76,8,8);put('#f8d996',29,77,4,5);put('#f9edb5',30,78,2,3);
  }else if(kind==='cloud'||kind==='summit'){
   for(let i=0;i<7;i++){const x=(i*43+7)%W,y=58+i*9%17;put(night?'#57778e':'#dcebea',x-14,y,53,6);put(night?'#6e899c':'#f1efdf',x-8,y-3,40,4)}
   for(const [x,y,w,h] of [[27,42,60,30],[148,30,91,45],[215,44,57,37]])mountain(x,y,w,h,false);
   if(kind==='cloud'){poly('#776f61',[[0,30],[240,53],[240,55],[0,32]]);put('#76614d',101,41,2,7);put('#5b4b40',94,47,17,9);put('#d5b976',96,49,13,4);put('#625241',99,49,2,4);put('#625241',105,49,2,4)}
   else{for(let i=0;i<7;i++){const x=18+i*8,y=81-i%3*2;put('#777a72',x,y,6,10);put('#a58c6d',x,y-2,6,3)}put('#e9cb84',45,77,2,4);poly('#58676d',[[0,84],[57,89],[102,92],[170,84],[240,79],[240,96],[0,96]])}
  }else{
   const mineral=kind==='crystal';mountain(17,27,92,69,false,!mineral);mountain(218,20,108,76,false,!mineral);
   poly(night?'#4c6474':mineral?'#799198':'#a3b9c0',[[0,79],[34,68],[73,69],[115,80],[163,64],[207,75],[240,67],[240,96],[0,96]]);
   if(mineral){for(let i=0;i<10;i++){const x=5+(i*31)%230,y=72+i*11%23;poly('#7e6ba0',[[x-4,y],[x+1,y-15-i%3*3],[x+7,y-4],[x+3,y]]);poly('#c1b0dc',[[x+1,y-15-i%3*3],[x+4,y-5],[x+1,y]])}poly('#655c57',[[65,96],[141,71],[146,72],[77,96]]);poly('#b29e72',[[79,96],[148,74],[151,75],[91,96]])}
   else{poly('#7eafc6',[[48,96],[98,73],[121,69],[139,78],[167,96]]);poly('#bfdae3',[[72,96],[105,75],[121,72],[134,80],[151,96]]);for(let i=0;i<11;i++){const x=8+(i*33)%230,y=70+i*13%25;poly('#6699b5',[[x-4,y],[x,y-10-i%2*8],[x+7,y]]);put('#c2dfdf',x,y-6,2,5)}}
  }
 }
 // Fine brass scope frame across both edges.
 put('#2a403e',0,0,W,2);put('#2a403e',0,H-2,W,2);put('#cab68c',0,2,W,1);put('#cab68c',0,H-3,W,1);
}
