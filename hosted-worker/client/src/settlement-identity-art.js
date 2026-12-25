// Unique walkable exterior street art for authored town street networks. All markings
// are on the same authoritative road tiles used by surfaceAt, and all extra
// scenery is low, traversable ground decoration (never hidden blockers).
import {TILE,COLS,ROWS,canStand} from '/shared/map.js';
import {populationFor} from '/shared/population.js';
import {stableAnimals} from '/shared/companions.js';
const R=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(0,Math.round(w)),Math.max(0,Math.round(h)))};
const hash=(x,y,s=0)=>((Math.imul(x+29,73856093)^Math.imul(y+17,19349663)^Math.imul(s+1,83492791))>>>0);
const key=(x,y)=>y*COLS+x,xy=k=>[k%COLS,Math.floor(k/COLS)];
const STYLE={
 harbor:{foot:'#75815f',track:'#a49678',shadow:'#817c68',wood:'#bdb39c',light:'#d4c7ae',seam:'#9b927c',edge:'#ded2b5',peg:'#568b88'},
 canopy:{foot:'#687d45',track:'#7d8960',shadow:'#374a32',wood:'#9a8050',light:'#b7a06a',seam:'#6e6042',edge:'#c0ad73',peg:'#645638'},
 radial:{foot:'#c5a672',track:'#c9b17a',shadow:'#947447',wood:'#d9bc85',light:'#ecce92',seam:'#b19061',edge:'#fae0ab',peg:'#b57e4c'},
 terraces:{foot:'#b7c5bd',track:'#c3cec2',shadow:'#7b8a89',wood:'#a3aaa1',light:'#c5d0c7',seam:'#88958f',edge:'#e5e9db',peg:'#788881'},
 reedways:{foot:'#617867',track:'#72836c',shadow:'#3e5448',wood:'#84765a',light:'#a29070',seam:'#625946',edge:'#bdab85',peg:'#514e3c'},
 woodland:{foot:'#747b4c',track:'#8e8260',shadow:'#505643',wood:'#8c7955',light:'#ad976c',seam:'#78664b',edge:'#729057',peg:'#646d57'},
 caravan:{foot:'#918562',track:'#b19970',shadow:'#8b714f',wood:'#b49a70',light:'#cbb086',seam:'#a48860',edge:'#c2ac7c',peg:'#8f7959'},
 capital:{foot:'#9e9b83',track:'#b4aa89',shadow:'#645f59',wood:'#96968c',light:'#c0bbab',seam:'#797b72',edge:'#d7caae',peg:'#71807c'},
 switchback:{foot:'#9aa18a',track:'#ac9f83',shadow:'#69695b',wood:'#a7a18a',light:'#c8baa0',seam:'#888575',edge:'#d0c4a9',peg:'#88765d'},
 starwalk:{foot:'#d7e4e5',track:'#b0c5cb',shadow:'#6b8795',wood:'#a4bac8',light:'#d4e1df',seam:'#829ca9',edge:'#ebf0e3',peg:'#aa9a79'},
 coastal:{foot:'#a9aa82',track:'#c1b690',shadow:'#8e927f',wood:'#c8b68d',light:'#e2cfa0',seam:'#b29e7b',edge:'#c7bd98',peg:'#a9a48e'}
};
const palette=style=>STYLE[style];
const roadSet=z=>new Set(z.paths.flatMap(([x,y,w,h])=>Array.from({length:h},(_,i)=>Array.from({length:w},(_,j)=>key(x+j,y+i))).flat()));
const on=(roads,x,y)=>x>=0&&y>=0&&x<COLS&&y<ROWS&&roads.has(key(x,y));
const outside=(roads,x,y)=>!on(roads,x,y);
function free(z,x,y){return canStand(x*16+8,y*16+12,z.id)}
function stoneTile(c,z,roads,tx,ty){
 const p=palette(z.streetIdentity.style),x=tx*TILE,y=ty*TILE,snow=['terraces','starwalk'].includes(z.streetIdentity.style),n=hash(tx,ty);
 R(c,p.wood,x,y,16,16);
 // Older weathered stone, laid in alternating courses.
 for(let row=0;row<2;row++){
  const sy=y+row*8,offset=(tx+ty+row)%2?4:0;
  R(c,p.seam,x,sy+7,16,1);
  for(let ax=-offset;ax<16;ax+=8){
   const xx=Math.max(x,x+ax),end=Math.min(x+16,x+ax+8);
   if(end-xx<2)continue;
   const col=(n+ax+row)%3===0?p.light:p.wood;
   R(c,col,xx,sy,end-xx-1,7);R(c,p.light,xx,sy,end-xx-1,1);R(c,p.seam,end-1,sy,1,7);
  }
 }
 if(snow){
  // Snow catches on the rim of each raised stone shelf, leaving the middle
  // walkable paving exposed. Risers are visual, no new collision/elevation.
  if(outside(roads,tx,ty-1)){R(c,p.edge,x,y,16,3);R(c,'#d4ddd3',x+2,y+3,12,1)}
  if(outside(roads,tx,ty+1)){R(c,p.shadow,x,y+13,16,3);R(c,p.light,x,y+12,16,1)}
  if(outside(roads,tx-1,ty))R(c,p.edge,x,y,2,16);
  if(outside(roads,tx+1,ty))R(c,p.shadow,x+14,y,2,16);
 }else{
  // Warm sandstone frame and embedded glints on the sun-city spokes.
  if(outside(roads,tx,ty-1))R(c,p.edge,x,y,16,2);
  if(outside(roads,tx,ty+1))R(c,p.shadow,x,y+14,16,2);
  if(outside(roads,tx-1,ty))R(c,p.edge,x,y,2,16);
  if(outside(roads,tx+1,ty))R(c,p.shadow,x+14,y,2,16);
  if(z.streetIdentity.style==='harbor'&&n%5===0){R(c,'#578c89',x+5,y+5,6,6);R(c,'#b1c4ac',x+6,y+6,4,2)}
  else if(z.streetIdentity.style==='capital'&&n%13===0){R(c,'#687b79',x+4,y+4,8,8);R(c,'#d0c8a3',x+6,y+6,4,4)}
  else if(n%13===0){R(c,'#c6925d',x+5,y+5,5,5);R(c,'#e6bb81',x+6,y+6,3,3)}
 }
}
function woodTile(c,z,roads,tx,ty){
 const p=palette(z.streetIdentity.style),x=tx*TILE,y=ty*TILE,n=hash(tx,ty),wet=z.streetIdentity.style==='reedways';
 const horizontal=on(roads,tx-1,ty)&&on(roads,tx+1,ty),vertical=on(roads,tx,ty-1)&&on(roads,tx,ty+1);
 const across=vertical&&!horizontal||(!horizontal&&!vertical&&(tx+ty)%2===0);
 R(c,p.shadow,x,y,16,16);R(c,p.wood,x+1,y+1,14,14);
 for(let a=0;a<16;a+=4){
  const tone=(n+a)%5===0?p.light:p.wood;
  if(across){R(c,tone,x,y+a,16,3);R(c,p.seam,x,y+a+3,16,1);R(c,p.light,x+2,y+a,12,1);if(a%8===0)R(c,p.seam,x+(n+a)%12+2,y+a+1,1,2)}
  else{R(c,tone,x+a,y,3,16);R(c,p.seam,x+a+3,y,1,16);R(c,p.light,x+a,y+2,1,12);if(a%8===0)R(c,p.seam,x+a+1,y+(n+a)%12+2,2,1)}
 }
 // Flush edging and inset fasteners indicate a raised deck, not a fence
 // that could mislead a player into thinking the walkable grass is solid.
 for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])if(outside(roads,tx+dx,ty+dy)){
  const bx=x+(dx>0?14:0),by=y+(dy>0?14:0);
  R(c,p.shadow,bx,by,dx?2:16,dy?2:16);
  R(c,p.edge,bx+(dx<0?1:0),by+(dy<0?1:0),dx?1:16,dy?1:16);
  if(n%2===0){R(c,p.peg,bx+(dx?0:5),by+(dy?0:5),2,2);R(c,p.peg,bx+(dx?0:11),by+(dy?0:11),2,2)}
 }
 if(wet&&n%7===0){R(c,'#8c8f64',x+5,y+5,3,2);R(c,'#687b60',x+6,y+6,1,2)}
}
function dirtTile(c,z,roads,tx,ty){
 const style=z.streetIdentity.style,p=palette(style),x=tx*TILE,y=ty*TILE,n=hash(tx,ty);
 R(c,p.wood,x,y,16,16);
 for(let a=0;a<6;a++){const h=hash(tx,ty,a);R(c,a%3?p.light:p.seam,x+h%13,y+(h>>>8)%14,2+h%3,1)}
 // Broken, soft turf edges rather than an abrupt pavement border.
 for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])if(outside(roads,tx+dx,ty+dy)){
  const bx=x+(dx>0?14:0),by=y+(dy>0?14:0);
  R(c,p.foot,bx,by,dx?2:16,dy?2:16);
  for(let k=1;k<14;k+=4)if((n+k)%3!==0)R(c,p.edge,bx+(dx?0:k),by+(dy?0:k),dx?2:3,dy?2:3);
 }
 if(style==='woodland'){
  if(n%3===0){R(c,p.shadow,x+5,y+7,7,4);R(c,'#a8a28a',x+5,y+6,6,3);R(c,'#c0b69a',x+6,y+6,4,1)}
  if(n%4===0){R(c,'#c39d5f',x+3,y+3,3,2);R(c,'#775737',x+4,y+5,1,1)}
 }else if(style==='coastal'){
  // Worn sandy footpaths interspersed with pale rounded beach stones,
  // rather than repeating the broad paved harbor grid.
  if(n%3!==0){R(c,p.shadow,x+5,y+8,7,3);R(c,'#c9c2a7',x+4,y+6,8,4);R(c,'#e3d9bb',x+6,y+6,4,1)}
  if(n%5===0){R(c,'#9caa99',x+10,y+3,3,2);R(c,'#f1dfbd',x+11,y+3,1,1)}
 }else{
  const hor=on(roads,tx-1,ty)&&on(roads,tx+1,ty),ver=on(roads,tx,ty-1)&&on(roads,tx,ty+1);
  // Twin cart tracks follow the actual corridor, disappearing at crossings.
  if(hor&&!ver)for(const k of [4,11]){R(c,p.seam,x,y+k,16,1);R(c,p.light,x,y+k+1,16,1)}
  if(ver&&!hor)for(const k of [4,11]){R(c,p.seam,x+k,y,1,16);R(c,p.light,x+k+1,y,1,16)}
 }
}
function groundDetails(c,z,roads){
 const style=z.streetIdentity.style,p=palette(style);
 for(let y=2;y<ROWS-2;y++)for(let x=2;x<COLS-2;x++){
  if(on(roads,x,y)||!free(z,x,y)||style==='harbor'&&y>=21)continue;
  const n=hash(x,y,17),px=x*16,py=y*16;
  if(style==='canopy'){
   if(n%4===0){R(c,'#386547',px+2,py+9,11,2);R(c,'#749552',px+3,py+6,4,3);R(c,'#8eb66b',px+7,py+8,5,2);if(n%9===0)R(c,'#d59d70',px+9,py+5,2,2)}
  }else if(style==='radial'){
   // Sand ripple curves on the empty ground between the radial streets.
   if(n%3===0){R(c,'#d1b27d',px+1,py+7,12,1);R(c,'#efcfa0',px+3,py+6,9,1);R(c,'#d1b27d',px+7,py+10,7,1)}
  }else if(style==='terraces'||style==='starwalk'){
   if(n%3===0){R(c,'#c4d0c8',px+1,py+9,13,3);R(c,'#e9eee5',px+3,py+7,9,2);R(c,'#a6b6b0',px+7,py+12,7,1)}
  }else if(style==='woodland'){
   if(n%3===0){R(c,'#526d45',px+3,py+9,10,2);R(c,'#85996b',px+4,py+7,3,2);R(c,'#718c51',px+8,py+6,4,3)}
   if(n%11===0){R(c,'#945f47',px+6,py+8,4,2);R(c,'#c99b75',px+7,py+8,2,1);R(c,'#a89974',px+7,py+10,1,2)}
  }else if(style==='caravan'||style==='switchback'){
   if(n%3===0){R(c,'#9e9469',px+2,py+10,11,2);R(c,'#b5a579',px+4,py+9,8,1)}
   if(n%8===0){R(c,'#b5a579',px+6,py+4,3,1);R(c,'#837050',px+10,py+11,3,1)}
  }else if(style==='harbor'){
   if(n%4===0){R(c,'#6a855a',px+3,py+9,10,2);R(c,'#b2ab73',px+5,py+8,4,1)}
  }else if(style==='coastal'){
   if(n%5===0){R(c,'#879b89',px+5,py+10,7,2);R(c,'#c5c3a1',px+6,py+9,4,1)}
  }else if(style==='capital'){
   if(n%3===0){R(c,'#7d8e62',px+3,py+7,10,3);R(c,'#b3b890',px+5,py+6,6,2)}
  }else{
   // Shallow, reflective mud rather than opaque pools or deep water. The
   // edges are organic and visibly traversable; existing NPCs still pass.
   // Sample the same continuous wetness field across tile boundaries,
   // so neighboring patches merge into irregular shallow mud pools rather
   // than square puddles arranged on a checkerboard. Small pixel chunks
   // retain the game's crisp art and don't imply inaccessible deep water.
   let wet=0;
   for(let dy=0;dy<16;dy+=4)for(let dx=0;dx<16;dx+=4){
    const a=px+dx,b=py+dy,patch=Math.sin(a*.042+b*.016)+Math.cos(b*.047-a*.012)+.18*Math.sin(a*.095+b*.083);
    if(patch<.61)continue;wet++;
    R(c,patch>1.21?'#4e746a':patch>.85?'#53766a':'#557263',a,b,4,4);
    if(patch>1.2&&hash(a,b,9)%12===0)R(c,'#819779',a,b+1,4,1);
   }
   if(wet<8&&n%3===0){R(c,'#4d6754',px+4,py+10,8,2);R(c,'#8d9a6f',px+7,py+8,2,2)}
  }
  // A sparse soft shoulder on either side of existing paving.
  if(neighborsOn(roads,x,y)&&n%3===0){R(c,p.foot,px+5,py+10,6,1);R(c,p.track,px+7,py+11,5,1)}
 }
}
const neighborsOn=(roads,x,y)=>[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>on(roads,x+dx,y+dy));
function legacyTracks(c,z,roads){
 const p=palette(z.streetIdentity.style);
 // The preserved citizens still walk their original routes. Thin old worn
 // foot tracks keep off-road sections natural without resurrecting the old
 // broad rectangular road grid. Handler pads keep original stock locations.
 const marked=new Set();
 for(const npc of populationFor(z.id).npcs)for(const seg of npc.segments||[]){
  if(!seg.moving)continue;
  const dx=seg.b.x-seg.a.x,dy=seg.b.y-seg.a.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/6));
  for(let i=0;i<=n;i++){
   const x=seg.a.x+dx*i/n,y=seg.a.y+dy*i/n,tx=Math.floor(x/16),ty=Math.floor(y/16),k=Math.round(x/4)+','+Math.round(y/4);
   if(on(roads,tx,ty)||!canStand(x,y,z.id)||marked.has(k))continue;marked.add(k);
   R(c,p.foot,x-3,y-1,6,3);R(c,p.track,x-2,y,4,1)
  }
 }
 for(const a of stableAnimals(z.id)){
  if(!on(roads,Math.floor(a.x/16),Math.floor(a.y/16))){
   R(c,p.foot,a.x-14,a.y-4,28,7);R(c,p.track,a.x-11,a.y-2,22,3)
  }
 }
}
function motif(c,roads,d,style){
 const [tx,ty]=d.center,[rx,ry]=d.radius,x=tx*16+8,y=ty*16+8;
 const paint=(col,a,b,w,h)=>{if(on(roads,Math.floor((a+w/2)/16),Math.floor((b+h/2)/16)))R(c,col,a,b,w,h)};
 // Per-region motifs are real pavement inlays. They never add collision or
 // cover a door, and are clipped to the new connected street network.
 if(d.kind==='harbor-quay'){
  // Quiet turquoise ceramic bands and fish silhouettes in the quay.
  for(let dx=-rx*15;dx<=rx*15;dx+=4){paint('#739c98',x+dx,y-10,4,3);paint('#7fa5a0',x+dx,y+10,4,2)}
  for(let dx=-rx*11;dx<=rx*11;dx+=24){paint('#568a87',x+dx-4,y-1,8,3);paint('#568a87',x+dx-6,y-3,4,6);paint('#edd5a9',x+dx+2,y,1,1)}
 }else if(d.kind==='harbor-chapel'){
  for(let dy=-ry*11;dy<=ry*11;dy+=4)for(let dx=-rx*12;dx<=rx*12;dx+=4){if(Math.abs(dx)/(rx*12)+Math.abs(dy)/(ry*11)<1.1&&(dx+dy)%8===0)paint('#94b0a1',x+dx,y+dy,3,3)}
 }else if(d.kind==='harbor-fountain'){
  for(let dx=-rx*13;dx<=rx*13;dx+=6){paint('#8aa8a1',x+dx,y-ry*11,5,3);paint('#8aa8a1',x+dx,y+ry*11,5,3)}
 }else if(d.kind==='sun-court'){
  for(let dy=-58;dy<=58;dy+=3)for(let dx=-90;dx<=90;dx+=3){
   const rr=Math.hypot(dx*.78,dy),angle=Math.atan2(dy,dx*.78),rim=[18,35,52,57].some(r=>Math.abs(rr-r)<1.7);
   const rays=rr>19&&rr<53&&Math.abs(Math.sin(angle*8))<.12;
   if(rim||rays)paint(rr<24?'#9c5a41':'#ad8854',x+dx,y+dy,3,3);
   else if(rr<15)paint('#e7aa58',x+dx,y+dy,3,3)
  }
  for(const [dx,dy] of [[-72,0],[72,0],[0,-48],[0,48]])paint('#fff0b7',x+dx-3,y+dy-3,6,6)
 }else if(d.kind==='market-court'||d.kind==='oasis-court'){
  const dark=d.kind==='oasis-court'?'#638e82':'#a5684b',light=d.kind==='oasis-court'?'#9fb7a0':'#e7ad72';
  for(let dy=-ry*13;dy<=ry*13;dy+=4)for(let dx=-rx*13;dx<=rx*13;dx+=4){const rr=Math.abs(dx)/(rx*13)+Math.abs(dy)/(ry*13);if(Math.abs(rr-1)<.09||Math.abs(rr-.6)<.08)paint(dark,x+dx,y+dy,4,4);else if(rr<.35&&((dx+dy)%8===0))paint(light,x+dx,y+dy,3,3)}
 }else if(d.kind==='temple-court'){
  for(let dy=-ry*12;dy<=ry*12;dy+=3)for(let dx=-rx*13;dx<=rx*13;dx+=3){
   const rr=Math.hypot(dx/(rx*11),dy/(ry*12));
   if(Math.abs(rr-.94)<.09||Math.abs(rr-.67)<.07)paint(rr>.8?'#d3bd77':'#667952',x+dx,y+dy,3,3);
   else if(rr<.42&&(Math.abs(dx)%12<3||Math.abs(dy)%12<3))paint('#d5c98c',x+dx,y+dy,3,3)
  }
 }else if(d.kind==='canopy-deck'||d.kind==='woven-market'){
  for(let dy=-ry*10;dy<=ry*10;dy+=5)for(let dx=-rx*11;dx<=rx*11;dx+=5){
   if(Math.abs(dx)/(rx*11)+Math.abs(dy)/(ry*10)>1.5)continue;
   const edge=Math.abs(dx)>=rx*11-5||Math.abs(dy)>=ry*10-5;
   paint(edge?'#d3c08a':((dx+dy)%10===0?'#977b54':'#637d57'),x+dx,y+dy,4,4)
  }
 }else if(d.kind.endsWith('landing')){
  // Alpine terrace snowflake/ice rune: angular and entirely distinct from
  // the sun compass medallion.
  for(let i=-22;i<=22;i+=3){for(const [dx,dy] of [[i,0],[0,i],[i*.7,i*.7],[i*.7,-i*.7]])paint(d.kind==='ice-landing'?'#e0f0ef':'#7e9799',x+dx-1,y+dy-1,3,3)}
  for(const [dx,dy] of [[-22,0],[22,0],[0,-22],[0,22]])paint('#f0f2df',x+dx-2,y+dy-2,5,5)
 }else if(d.kind==='moon-deck'||d.kind==='lantern-ring'){
  // Crescent moon inlays and muted violet rings, not a universal fountain.
  for(let dy=-29;dy<=29;dy+=3)for(let dx=-41;dx<=41;dx+=3){const rr=Math.hypot(dx*.78,dy);if(Math.abs(rr-27)<1.8)paint('#a69aab',x+dx,y+dy,3,3);else if(rr<17&&Math.hypot(dx-7,dy-2)>13)paint('#d7ccad',x+dx,y+dy,3,3)}
 }else if(d.kind==='forest-ring'||d.kind==='grove-rune'||d.kind==='forester-track'){
  const col=d.kind==='grove-rune'?'#aebd85':'#b9ae8d';
  for(let i=0;i<16;i++){const a=i*Math.PI/8,dx=Math.cos(a)*rx*12,dy=Math.sin(a)*ry*12;paint('#595c4a',x+dx-3,y+dy,7,4);paint(col,x+dx-3,y+dy-2,6,4)}
  if(d.kind==='grove-rune')for(let j=-10;j<=10;j+=3){paint('#789c75',x+j,y-1,3,3);paint('#789c75',x-1,y+j,3,3)}
 }else if(d.kind==='caravan-ring'){
  for(let i=0;i<24;i++){const a=i*Math.PI/12,dx=Math.cos(a)*rx*12,dy=Math.sin(a)*ry*11;paint('#88704e',x+dx-4,y+dy,8,4);paint('#d0b78a',x+dx-4,y+dy-2,7,3)}
  for(let i=-8;i<=8;i+=4){paint('#846746',x+i-2,y-1,4,3);paint('#846746',x-1,y+i-2,3,4)}
 }else if(d.kind==='archery-ground'||d.kind==='loading-yard'){
  for(let dx=-rx*12;dx<=rx*12;dx+=7){paint('#dbc295',x+dx,y+ry*9,4,2);if(d.kind==='loading-yard')paint('#92764f',x+dx,y-ry*9,5,2)}
 }else if(d.kind==='crown-court'){
  for(let dy=-ry*13;dy<=ry*13;dy+=3)for(let dx=-rx*13;dx<=rx*13;dx+=3){
   const a=Math.abs(dx),b=Math.abs(dy);if(a>rx*12-4||b>ry*12-4)paint('#d6c79d',x+dx,y+dy,3,3);
   else if(b<21&&a<27&&((dy>3&&dy<13)||(dy<=3&&dy>-18&&((a<5)||(a>18)||(a>8&&a<13&&dy>-6)))))paint('#ba9963',x+dx,y+dy,3,3);
   else if(a<32&&b<25)paint('#5e7775',x+dx,y+dy,3,3)
  }
 }else if(d.kind==='shell-court'){
  for(let i=0;i<20;i++){const a=i*Math.PI/10,dx=Math.cos(a)*rx*12,dy=Math.sin(a)*ry*12;paint('#9daba1',x+dx-2,y+dy,5,3);paint('#ebdcb3',x+dx-2,y+dy-2,4,2)}
  for(let j=-12;j<=12;j+=3){paint('#b3beac',x+j,y+Math.abs(j)*.45,3,2);paint('#e7dec3',x+j,y+Math.abs(j)*.45-2,2,2)}
 }else if(d.kind==='anchor-court'){
  for(let j=-13;j<=13;j+=2)paint('#738f91',x-1,y+j,3,2);
  for(let j=-11;j<=11;j+=2){paint('#738f91',x+j,y+10-Math.abs(j)*.55,3,2);paint('#dfd3a9',x+j,y-4,2,1)}
 }else if(d.kind==='lighthouse-walk'){
  for(let j=-rx*10;j<=rx*10;j+=7){paint('#a7aa99',x+j,y-4,6,3);paint('#e0d5b6',x+j,y-5,5,2)}
 }else if(d.kind==='guild-inlay'||d.kind==='citadel-inlay'){
  for(let dx=-rx*11;dx<=rx*11;dx+=5)for(let dy=-ry*10;dy<=ry*10;dy+=5){if(Math.abs(dx)/(rx*11)+Math.abs(dy)/(ry*10)<1.1&&((dx+dy)%10===0))paint(d.kind==='guild-inlay'?'#b9a482':'#81918e',x+dx,y+dy,4,4)}
 }else if(d.kind==='reed-wharf'){
  for(let dx=-rx*10;dx<rx*10;dx+=8){paint('#c1ad7c',x+dx,y-14,5,2);paint('#c1ad7c',x+dx,y+14,5,2);paint('#777d61',x+dx,y-1,5,2)}
 }
}
// Integrate after the base terrain texture, before buildings, trees and props.
// The return value lets the caller omit the old shared grid/fountain rendering.
export function paintSettlementIdentity(c,z){
 if(!z?.streetIdentity||!STYLE[z.streetIdentity.style])return false;
 const roads=roadSet(z),style=z.streetIdentity.style;
 groundDetails(c,z,roads);legacyTracks(c,z,roads);
 for(const k of roads){const [x,y]=xy(k);if(style==='canopy'||style==='reedways')woodTile(c,z,roads,x,y);else if(style==='woodland'||style==='caravan'||style==='coastal')dirtTile(c,z,roads,x,y);else stoneTile(c,z,roads,x,y)}
 for(const d of z.streetIdentity.districts)motif(c,roads,d,style);
 return true;
}
