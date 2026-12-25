// Elevated settlements have their own oblique stage, never a top-down map
// with a backdrop pasted behind it. Footprints remain those of the realm.
import {hikePoint} from './hike-projection.js';
import {paintSettlementProp} from './settlement-props.js';
import {TILE,COLS,ROWS} from '/shared/map.js';
const pt=(x,y)=>({x,y}),shift=(p,x,y)=>pt(p.x+x,p.y+y);
const r=(c,h,x,y,w,k)=>{c.fillStyle=h;c.fillRect(Math.round(x),Math.round(y),Math.max(0,Math.round(w)),Math.max(0,Math.round(k)))};
const poly=(c,h,pts)=>{c.fillStyle=h;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(Math.round(p.x),Math.round(p.y)):c.moveTo(Math.round(p.x),Math.round(p.y)));c.closePath();c.fill()};
const shade=(hex,f)=>'#'+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*f)).toString(16).padStart(2,'0')).join('');
const contains=(a,x,y)=>a?.some(([tx,ty,w,h])=>x>=tx&&x<tx+w&&y>=ty&&y<ty+h);
const rnd=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const quad=(p,x,y,w,h)=>[hikePoint(p,x,y),hikePoint(p,x+w,y),hikePoint(p,x+w,y+h),hikePoint(p,x,y+h)];
const SKY_COLORS={
 day:['#85adc5','#aac8d6','#d2dfe0','#e8e9d8'],
 morning:['#597b9b','#9aaec4','#edbc9c','#f8dc9d'],
 evening:['#514c79','#967a9c','#e4a28d','#f2c68e'],
 night:['#16243b','#253953','#3e5670','#8194a1']
};
const phaseFor=value=>Object.hasOwn(SKY_COLORS,value)?value:'day';
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
function mix(a,b,f){const x=rgb(a),y=rgb(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*f).toString(16).padStart(2,'0')).join('')}
function skyColorAt(phase,y){const a=SKY_COLORS[phaseFor(phase)],f=Math.max(0,Math.min(2.999,y/280*3)),i=Math.floor(f);return mix(a[i],a[i+1],f-i)}
export function paintSummitSky(c,z,p,phase='day'){
 phase=phaseFor(phase);const W=p.width,H=p.height,random=rnd(z.id==='skywatch'?7402:6119);
 for(let y=0;y<H;y+=3)r(c,skyColorAt(phase,y),0,y,W,3);
 if(phase==='night'){
  for(let i=0;i<115;i++){const x=Math.floor(random()*W),y=Math.floor(random()*190),w=i%13===0?2:1;r(c,i%9===0?'#e1dca8':'#c1d8e3',x,y,w,w);if(i%19===0){r(c,'#b4cfdf',x-2,y,5,1);r(c,'#b4cfdf',x,y-2,1,5)}}
  const mx=W*.73,my=42;poly(c,'#d5e1df',[pt(mx-17,my-11),pt(mx-10,my-19),pt(mx+4,my-21),pt(mx+14,my-13),pt(mx+18,my),pt(mx+12,my+15),pt(mx-2,my+19),pt(mx-15,my+10)]);
  poly(c,skyColorAt(phase,my),[pt(mx-5,my-23),pt(mx+8,my-24),pt(mx+21,my-13),pt(mx+25,my),pt(mx+15,my+10),pt(mx+3,my+7),pt(mx-7,my-3)]);
 }else{
  const sx=phase==='morning'?W*.25:phase==='evening'?W*.78:W*.68,sy=phase==='day'?41:110,glow=phase==='day'?'#e9e9d4':'#f9d7a2',core=phase==='evening'?'#ffe2b1':'#fff2c8';
  r(c,glow,sx-18,sy,36,28);r(c,glow,sx-12,sy-7,24,42);r(c,core,sx-11,sy+1,22,22);
  if(phase!=='day'){r(c,mix(skyColorAt(phase,sy+7),'#ffe4b2',.24),sx-52,sy+7,104,5);r(c,mix(skyColorAt(phase,sy+28),'#ffe4b2',.22),sx-78,sy+28,156,3)}
 }
}
// Pixel ribbons live strictly behind the mountain texture. The phase is
// supplied by the campaign's real-time light cycle and explicit DM setting.
export function summitSkyEffects(z,p,phase,time,reduced=false,weather='clear'){
 const W=p.width,t=reduced?0:time*.00024,rows=[];phase=phaseFor(phase);
 if(phase==='night'){
  if(z.id==='skywatch'){
   const haze=weather==='blizzard'?.56:weather==='snow'?.75:1;
   // Long vertical curtains ripple with slow phase shifts. Each lobe tapers
   // organically at the sides and the top; the luminous green hem is strongest.
   for(let x=0;x<W;x+=5){
    const envelope=.15+.85*Math.sin(Math.PI*x/W)**.72;
    const wave=34+28*Math.sin(x*.009+t)+10*Math.sin(x*.022-t*.8);
    const bottom=wave+40+18*Math.sin(x*.016+t*.5)**2,height=23+32*Math.sin(x*.0105+t*.55)**2;
    const folds=.55+.45*Math.sin(x*.048+t*.7)**2,str=haze*envelope*folds;
    for(let k=0;k<6;k++){const f=k/6;rows.push({x,y:Math.round(bottom-height+f*height),w:5,h:Math.ceil(height/6+2),color:[0x486b9b,0x568aa9,0x61aaaa,0x63c79e,0x90e3b5,0xc5efd2][k],alpha:str*[.05,.10,.19,.29,.42,.25][k]})}
    rows.push({x,y:Math.round(bottom+3+Math.sin(x*.027-t)*3),w:5,h:4,color:0xa6b7d8,alpha:str*.13});
    if(x%10===0)rows.push({x,y:Math.round(wave+21+11*Math.sin(x*.018-t*.5)),w:4,h:20,color:0xb5a1cd,alpha:str*.10});
   }
  }
  for(let j=0;j<42;j++){const x=(j*137+71)%W,y=13+(j*47)%160,a=.22+.60*Math.sin(t*5+j*1.7)**2;rows.push({x,y,w:j%9===0?2:1,h:1,color:0xf7f0d8,alpha:a})}
  if(!reduced){const cycle=(time%31000)/31000;if(cycle>.78&&cycle<.83){const d=(cycle-.78)/.05,x=W*.12+d*W*.52,y=20+d*45;for(let i=0;i<9;i++)rows.push({x:x-i*5,y:y-i*.7,w:4,h:1,color:0xf4ecd4,alpha:(1-i/10)*.8})}}
 }else{
  const col=phase==='evening'?0xe1b6c4:phase==='morning'?0xf5d5c4:0xe8ece1;
  for(let i=0;i<8;i++){const x=((i*157+t*48)%(W+150))-75,y=44+(i*29)%95,sz=22+(i%4)*9;
   for(let k=0;k<3;k++)rows.push({x:x+k*sz*.2,y:y-k*4,w:sz*(2.3-k*.38),h:4,color:col,alpha:.12+.05*k})}
 }
 return rows;
}
export function paintSummitScene(c,z,p,{phase='day',includeSky=true}={}){
 phase=phaseFor(phase);const snow=z.id==='skywatch',W=p.width,H=p.height,random=rnd(snow?873819:39833);
 if(includeSky)paintSummitSky(c,z,p,phase);
 // Long panoramic silhouettes, contrasted ridges and snow caps above a deep valley.
 const dayLayers=snow?['#aac4ce','#8faab9','#668c9e','#526f80']:['#a0bac0','#819f9e','#688a85','#516f66'];
 const layers=phase==='night'?dayLayers.map(v=>mix(v,'#253a54',.55)):phase==='evening'?dayLayers.map(v=>mix(v,'#8e697e',.28)):phase==='morning'?dayLayers.map(v=>mix(v,'#e2ab97',.16)):dayLayers;
 const capColor=phase==='night'?'#a0b8c8':phase==='evening'?'#e6c8ba':phase==='morning'?'#f1ddd0':'#e8ece7',capShade=phase==='night'?'#708da4':phase==='evening'?'#c7a9b4':'#ccdbe1';
 for(let j=0;j<4;j++){
  const baseline=224+j*45,step=180+j*18;
  for(let x=-90;x<W+80;x+=step){
   const peak=x+step*(.31+random()*.42),top=baseline-78-random()*120-j*4,end=x+step*(1.19+random()*.36);
   const left=pt(x,baseline),apex=pt(peak,top),shoulder=pt(peak+step*.25,top+54),right=pt(end,baseline+24);
   poly(c,layers[j],[left,pt(peak-step*.27,top+46),apex,shoulder,right,pt(end,H),pt(x,H)]);
   poly(c,shade(layers[j],.82),[apex,shoulder,right,pt(peak+step*.04,baseline+12),pt(peak+step*.1,top+77)]);
   const cap=snow||j<2;
   if(cap){poly(c,capColor,[apex,shoulder,pt(peak+step*.12,top+45),pt(peak+step*.03,top+35),pt(peak-step*.025,top+45),pt(peak-step*.11,top+30),pt(peak-step*.27,top+46)]);poly(c,capShade,[apex,shoulder,pt(peak+step*.12,top+45),pt(peak+step*.02,top+23)])}
  }
 }
 // Bands of clouds are visibly below the town, with layered soft pixels.
 for(let k=0;k<38;k++){
  const x=random()*W-60,y=196+random()*190,w=45+random()*125,h=6+random()*14;
  r(c,k%3===0?capColor:capShade,x,y,w,h);r(c,capColor,x+w*.16,y-4,w*.65,5);r(c,shade(capColor,1.05),x+w*.32,y-9,w*.34,6);
 }
 const rearA=hikePoint(p,0,0),rearB=hikePoint(p,COLS*TILE,0),nearA=hikePoint(p,0,ROWS*TILE),nearB=hikePoint(p,COLS*TILE,ROWS*TILE);
 const local=col=>phase==='night'?mix(col,'#324b61',.35):phase==='evening'?mix(col,'#b68475',.13):col;
 const edge=local(snow?'#dbe8e7':'#a5b4a0'),stone=local(snow?'#758f9b':'#687e72'),dark=local(snow?'#4a697b':'#485e57');
 // Cliff descends past the lower screen; a broad stable terrace forms its cap.
 poly(c,dark,[shift(rearA,-63,31),rearA,rearB,shift(rearB,84,41),pt(W,H),pt(0,H)]);
 // Natural shoulder rocks widen below the fixed map rim. The exact logical
 // edge remains clearly marked, while the mountain itself looks grounded.
 for(let side of [-1,1]){
  const edgePt=side<0?rearA:rearB,nearPt=side<0?nearA:nearB;
  for(let k=0;k<12;k++){
   const t=k/11,a=pt(edgePt.x+(nearPt.x-edgePt.x)*t,edgePt.y+(nearPt.y-edgePt.y)*t),span=28+random()*34,tip=shift(a,side*span,18+random()*30);
   poly(c,shade(stone,.78+random()*.30),[a,tip,shift(tip,side*21,115),shift(a,side*5,95)]);
   poly(c,shade(edge,.92),[a,tip,shift(tip,side*4,5),shift(a,0,4)]);
  }
 }
 for(let i=0;i<27;i++){
  const a=hikePoint(p,i*24,480),b=hikePoint(p,Math.min(640,(i+1)*24),480),end=H+5;
  poly(c,shade(stone,.80+random()*.38),[a,b,pt(b.x+24,end),pt(a.x-8,end)]);
  if(i%2===0)poly(c,shade(dark,.93),[a,shift(a,9,10),pt(a.x+22,end),pt(a.x+2,end)]);
  const m=shift(a,random()*10,36+random()*42),n=shift(b,8,50+random()*38);
  poly(c,shade(stone,1.1),[m,n,shift(n,3,5),shift(m,-5,7)]);
  if(i%3===0)poly(c,shade(edge,.91),[shift(a,1,14),shift(b,3,21),shift(b,5,28),shift(a,4,24)]);
 }
 poly(c,edge,[rearA,rearB,nearB,nearA]);
 for(let ty=0;ty<ROWS;ty++)for(let tx=0;tx<COLS;tx++){
  const path=contains(z.paths,tx,ty),base=local(path?(snow?'#9fbbc8':'#ab9a7c'):(snow?'#d5e3e1':'#92a28b'));
  const x=tx*TILE,y=ty*TILE;
  poly(c,shade(base,.98+random()*.045),quad(p,x,y,TILE,TILE));
  if(path){
   // The low stop is worn wagon stone in warm staggered courses; the
   // observatory uses cold slabs and a gold-edged celestial walkway.
   const seam=local(snow?'#829eaa':'#7f7661'),rim=local(snow?'#e5c994':'#c5b79a');
   poly(c,seam,quad(p,x,y+7,16,1));poly(c,seam,quad(p,x+((tx+ty)%2?5:11),y,1,7));
   if(!contains(z.paths,tx,ty-1))poly(c,rim,quad(p,x,y,16,2));
   if(!contains(z.paths,tx,ty+1))poly(c,seam,quad(p,x,y+14,16,2));
   if(!contains(z.paths,tx-1,ty))poly(c,rim,quad(p,x,y,2,16));
   if(!contains(z.paths,tx+1,ty))poly(c,seam,quad(p,x+14,y,2,16));
  }
  if(random()<.48){const q=hikePoint(p,x+2+random()*10,y+2+random()*10);r(c,shade(base,path?.85:1.10),q.x,q.y,3+random()*6,1)}
 }
 // Inlaid artwork stays on confirmed road tiles under the projective
 // transformation. A constellation, not a generic medallion, crowns Skywatch.
 if(snow){
  const points=[[17,14],[19,13],[21,14],[23,15],[21,16],[19,17],[17,16]],ink=local('#526b82'),gold=local('#dfc39a');
  const pixel=(x,y,color,size=2)=>{if(contains(z.paths,Math.floor(x/16),Math.floor(y/16)))poly(c,color,quad(p,x-size/2,y-size/2,size,size))};
  for(let i=0;i<points.length;i++){
   const [a,b]=points[i],[d,e]=points[(i+1)%points.length];
   for(let k=0;k<=20;k++)pixel((a+(d-a)*k/20)*16+8,(b+(e-b)*k/20)*16+8,ink,2);
   for(const [dx,dy] of [[0,0],[-2,0],[2,0],[0,2],[0,-2]])pixel(a*16+8+dx,b*16+8+dy,gold,3);
  }
 }else{
  // Brass horse-shoe markers along the small switchback rest terrace.
  for(const d of z.streetIdentity?.districts||[])if(d.kind==='slope-rest'){
   const [a,b]=d.center;for(let j=0;j<12;j++){const ang=j*Math.PI/6,x=a*16+8+Math.cos(ang)*29,y=b*16+8+Math.sin(ang)*17;
    if(contains(z.paths,Math.floor(x/16),Math.floor(y/16)))poly(c,local('#c0a66e'),quad(p,x,y,4,3))
   }
  }
 }
 // Irregular snowy lips and several visible stone strata, below playable ground.
 for(let x=0;x<640;x+=14){const a=hikePoint(p,x,480),b=hikePoint(p,Math.min(640,x+14),480);poly(c,shade(edge,1.04),[a,b,shift(b,2,5+random()*6),shift(a,-1,5)]);if(x%28===0)poly(c,shade(stone,1.14),[shift(a,4,22),shift(b,4,18),shift(b,8,23),shift(a,5,26)])}
 // Summit parapet is purely beyond the map footprint, never adding collision.
 for(let x=5;x<630;x+=32){const a=hikePoint(p,x,0);r(c,dark,a.x-3,a.y-10,6,12);r(c,edge,a.x-4,a.y-12,8,3)}
 for(const [tx,ty] of z.props||[]){const q=hikePoint(p,tx*TILE+8,ty*TILE+12);const idx=z.props.findIndex(([a,b])=>a===tx&&b===ty);
  // Preserve each existing regional lantern design at its projected ground anchor.
  const ox=q.x-tx*TILE-8,oy=q.y-ty*TILE-12;
  paintSettlementProp({set fillStyle(v){c.fillStyle=v},fillRect(x,y,w,h){c.fillRect(x+ox,y+oy,w,h)}},z.id,tx,ty,idx)
 }
}

const lerpPt=(a,b,t)=>pt(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);
const uv=(a,b,c,d,u,v)=>lerpPt(lerpPt(a,b,u),lerpPt(d,c,u),v);
const faceRect=(ctx,color,face,u,v,w,h)=>poly(ctx,color,[uv(...face,u,v),uv(...face,u+w,v),uv(...face,u+w,v+h),uv(...face,u,v+h)]);
const alpineStyles={
 observatory:{wall:'#8d9fa6',roof:'#536e7e',trim:'#c9b47d',wood:'#526573',base:'#586d77',pitch:25,height:62,cut:39,material:'stone',door:'arch',glass:'#b2d4d8'},
 shrine:{wall:'#b0bdba',roof:'#728c96',trim:'#e0dacf',wood:'#667980',base:'#79868a',pitch:37,height:55,cut:34,material:'stone',door:'arch',glass:'#b5aad1'},
 lodge:{wall:'#b6a184',roof:'#73574b',trim:'#d7bd92',wood:'#68503e',base:'#817966',pitch:32,height:52,cut:31,material:'timber',door:'square',glass:'#f1c684'},
 shelter:{wall:'#ada48e',roof:'#776858',trim:'#dfcba5',wood:'#64584a',base:'#78817c',pitch:36,height:44,cut:28,material:'timber',door:'square',glass:'#eacc8b'},
 trade:{wall:'#a3a88e',roof:'#687d70',trim:'#dac49b',wood:'#566958',base:'#7f8570',pitch:25,height:43,cut:32,material:'timber',door:'square',glass:'#f0d49c'},
 butcher:{wall:'#be9d83',roof:'#996d57',trim:'#e1c2a0',wood:'#78584a',base:'#847762',pitch:27,height:39,cut:29,material:'stone',door:'square',glass:'#edc798'}
};
const facadeStyle=(p,b)=>b.kind==='study'?'observatory':b.kind==='temple'?'shrine':b.kind==='inn'?(p.id==='skywatch'?'shelter':'lodge'):/Butcher/.test(b.name)?'butcher':'trade';
// Plan a true chamfered front, rather than an enormous flat rectangle: the
// recessed right-hand wall exposes a visible oblique side *within* the old
// collision footprint. The exact door and depth ordering never move.
export function summitFacadePlan(p,b){
 const style=facadeStyle(p,b),s=alpineStyles[style],x=b.x*TILE,y=b.y*TILE,w=b.w*TILE,h=b.h*TILE;
 const on=(a,k)=>hikePoint(p,a,k),a=on(x+4,y),d=on(x+w-3,y),f=on(x+w-s.cut,y+h),g=on(x+4,y+h);
 const A=shift(a,0,-s.height),D=shift(d,0,-s.height),F=shift(f,0,-s.height),G=shift(g,0,-s.height);
 const ridgeL=shift(lerpPt(A,G,.47),-3,-s.pitch),ridgeR=shift(lerpPt(D,F,.47),4,-s.pitch);
 const eaveL=shift(G,-6,3),eaveR=shift(F,4,3),rearL=shift(A,-4,3),rearR=shift(D,5,3);
 const door=on(x+w*.5,y+h+9),base=door.y-5;
 const chimney=['observatory','shrine'].includes(style)?null:shift(lerpPt(ridgeL,ridgeR,style==='butcher'?.74:.76),0,-17);
 return {style,s,door,base,chimney,a,d,f,g,A,D,F,G,ridgeL,ridgeR,eaveL,eaveR,rearL,rearR,front:[G,F,f,g],side:[F,D,d,f],roof:[ridgeL,ridgeR,eaveR,eaveL],depth:(b.y+b.h)*TILE};
}
export function summitFacadeBounds(p,b){
 const q=summitFacadePlan(p,b),ground=quad(p,b.x*TILE,b.y*TILE,b.w*TILE,b.h*TILE),min=Math.min(...ground.map(v=>v.x)),max=Math.max(...ground.map(v=>v.x));
 // Tall dome finial and roof cross-gables remain inside their texture,
 // including the translucent-edge padding needed by the sprite atlas.
 const top=Math.min(q.ridgeL.y,q.ridgeR.y)-84,bottom=Math.max(...ground.map(v=>v.y),q.door.y)+12;
 return {x:Math.floor(min-13),y:Math.floor(top),width:Math.ceil(max-min+26),height:Math.ceil(bottom-top),depth:q.depth};
}
// The same authored chimney position is shared by painter and exterior
// motion, so the white puff begins above the actual mountain chimney.
export function summitChimneyAnchor(p,b){
 const q=summitFacadePlan(p,b);return q.chimney?{...q.chimney}:null;
}
// Exact origin of the dome shutter, shared with the static dome artist.
// The telescope is purely exterior set dressing and never changes entry.
export function summitObservatoryAnchor(p,b){
 const q=summitFacadePlan(p,b);
 if(p.id!=='skywatch'||q.style!=='observatory')return null;
 return {x:(q.ridgeL.x+q.ridgeR.x)/2+15,y:(q.ridgeL.y+q.ridgeR.y)/2+2-18};
}

// Project the illuminated glass itself, not a world-grid rectangle. These
// small inscribed squares stay entirely inside the painted window quadrants.
export function summitWindowAnchors(p,b){
 const q=summitFacadePlan(p,b),specs=[[q.front,.11,.28,.17,.43],[q.front,.79,.28,.14,.43],[q.side,.28,.25,.43,.43]],out=[];
 const palette=q.style==='shrine'?0xcab8e6:q.style==='observatory'?0xbce3e8:0xeed09a;
 for(const [j,[face,u,v,w,h]] of specs.entries()){
  if(j===1&&['trade','butcher'].includes(q.style))continue; // lean-to awning covers this pane
  // PaneOnFace paints a frame and a dark crossbar. Pick the top-left glass
  // quadrant, inset from both vertical and horizontal mullions.
  const a=u+.022,bb=u+w*.44,c=v+.043,d=v+h*.46;
  if(a>=bb||c>=d)continue;
  const quad=[uv(...face,a,c),uv(...face,bb,c),uv(...face,bb,d),uv(...face,a,d)];
  const center={x:quad.reduce((n,q)=>n+q.x,0)/4,y:quad.reduce((n,q)=>n+q.y,0)/4};
  let radius=Infinity;
  for(let i=0;i<4;i++){const a=quad[i],b=quad[(i+1)%4],dx=b.x-a.x,dy=b.y-a.y;radius=Math.min(radius,Math.abs(dx*(center.y-a.y)-dy*(center.x-a.x))/Math.max(.01,Math.hypot(dx,dy)))}
  const span=Math.min(9,Math.floor(radius*Math.SQRT2*.88));if(span<1)continue;
  out.push({...center,w:span,h:span,color:palette,quad,index:j});
 }
 return out;
}
function wallCourses(c,face,s,side=false){
 const base=side?shade(s.wall,.72):s.wall,bright=shade(base,1.13),dark=shade(base,.79);
 poly(c,base,face);
 faceRect(c,shade(s.base,side?.78:1),face,0,.83,1,.17);
 const rows=s.material==='stone'?6:8;
 for(let j=1;j<rows;j++){
  const v=j/rows;faceRect(c,dark,face,0,v,1,.019);faceRect(c,bright,face,.006,v+.019,.988,.012);
  if(s.material==='stone')for(let i=0;i<6;i++){const u=(i+(j%2?.5:0))/6;if(u<.015||u>.97)continue;faceRect(c,dark,face,u,v-.146,.014,.146)}
 }
 // Corner quoins or posts define the edge in actual perspective.
 faceRect(c,shade(s.wood,side?.72:1),face,0,0,.035,1);
 faceRect(c,shade(s.wood,side?.78:1),face,.965,0,.035,1);
 if(s.material==='timber'){
  for(const u of [.31,.68]){faceRect(c,shade(s.wood,side?.77:1),face,u,.03,.027,.80)}
  faceRect(c,shade(s.wood,side?.83:1.05),face,0,.025,1,.045);
 }
}
function paneOnFace(c,face,s,u,v,w,h,side=false){
 const shadow=shade(s.wood,.56),trim=shade(s.trim,side?.80:1),glass=shade(s.glass,side?.86:1);
 faceRect(c,shadow,face,u-.012,v-.015,w+.024,h+.037);
 faceRect(c,trim,face,u,v,w,h);
 faceRect(c,glass,face,u+.016,v+.036,w-.032,h-.07);
 faceRect(c,shade(glass,1.15),face,u+.02,v+.036,w-.04,.025);
 faceRect(c,shade(s.wood,.80),face,u+w*.46,v+.025,.020,h-.05);
 faceRect(c,shade(s.wood,.80),face,u+.015,v+h*.49,w-.03,.022);
 faceRect(c,shade(s.base,.68),face,u-.02,v+h,w+.04,.04);
}
function roofTiles(c,roof,s,snow){
 const [a,b,d,e]=roof;
 poly(c,shade(s.roof,.97),roof);
 for(let i=1;i<=5;i++){
  const v=i/6;faceRect(c,shade(s.roof,.75),roof,0,v,1,.017);faceRect(c,shade(s.roof,1.15),roof,0,v+.017,1,.012);
  for(let j=0;j<9;j++){const u=(j+(i%2?.5:0))/9;if(u<.012||u>.97)continue;faceRect(c,shade(s.roof,.88),roof,u,v-.15,.006,.14)}
 }
 // Irregular snowy cap, styled as drifts instead of a straight white stripe.
 if(snow){const edge=[a,b,uv(...roof,1,.20),uv(...roof,.88,.28),uv(...roof,.77,.18),uv(...roof,.63,.29),uv(...roof,.50,.21),uv(...roof,.39,.37),uv(...roof,.24,.22),uv(...roof,.12,.29),uv(...roof,0,.17)];
  poly(c,'#dce7e6',edge);poly(c,'#f1f0e4',[a,b,uv(...roof,1,.075),uv(...roof,.62,.13),uv(...roof,.38,.085),uv(...roof,0,.11)]);
 }
 poly(c,shade(s.wood,.73),[e,d,shift(d,0,5),shift(e,0,5)]);poly(c,snow?'#eaf0e8':shade(s.roof,1.18),[e,d,shift(d,0,2),shift(e,0,2)]);
}
function doorFront(c,q,s,style){
 const {door,base}=q,cx=door.x,wide=style==='shrine'||style==='observatory',dw=wide?22:18,h=wide?35:29;
 const dark='#3e4544',inner=style==='observatory'?'#4f646e':'#655444',low=base-h,l=cx-dw/2;
 if(s.door==='arch'){
  poly(c,shade(s.base,.67),[pt(l-4,base),pt(l-4,low+7),pt(cx-9,low-1),pt(cx,low-5),pt(cx+9,low-1),pt(l+dw+4,low+7),pt(l+dw+4,base)]);
  poly(c,s.trim,[pt(l-2,base),pt(l-2,low+8),pt(cx-7,low+1),pt(cx,low-2),pt(cx+7,low+1),pt(l+dw+2,low+8),pt(l+dw+2,base)]);
  poly(c,inner,[pt(l+1,base),pt(l+1,low+9),pt(cx-5,low+4),pt(cx,low+1),pt(cx+5,low+4),pt(l+dw-1,low+9),pt(l+dw-1,base)]);
 }else{
  r(c,dark,l-3,low-3,dw+6,h+3);r(c,s.trim,l-2,low-2,dw+4,3);r(c,inner,l,low+1,dw,h-1);
 }
 for(let x=l+4;x<l+dw-1;x+=5)r(c,shade(inner,.83),x,low+8,1,h-8);
 r(c,shade(inner,1.26),l+2,low+9,dw-4,2);r(c,'#dfba6c',l+dw-5,base-13,3,2);
 // Threshold and stair top stay at the exact original door, never a shifted side entrance.
 r(c,shade(s.base,.69),l-7,base,dw+14,5);r(c,shade(s.base,1.3),l-6,base+1,dw+12,2);
}
function alpineGable(c,mx,my,w,h,s,snow,kind){
 const base=pt(mx,my),peak=shift(base,0,-h),left=shift(base,-w/2,0),right=shift(base,w/2,0);
 poly(c,shade(s.wall,.71),[left,peak,right,shift(right,0,7),shift(left,0,7)]);
 poly(c,s.wall,[left,peak,right]);poly(c,shade(s.wall,.84),[peak,right,shift(base,w*.17,0)]);
 const border=snow?'#e1e9e5':s.trim;
 poly(c,border,[shift(left,-4,2),shift(peak,0,-4),shift(right,4,2),right,shift(peak,0,3),left]);
 if(kind==='shrine'){
  const g=my-h*.41;r(c,shade(s.wood,.64),mx-7,g-9,14,16);r(c,'#bcb0d6',mx-5,g-7,10,12);r(c,'#f1e4bd',mx-1,g-6,2,10);r(c,'#f1e4bd',mx-4,g-2,8,2)
 }else if(kind==='lodge'||kind==='shelter'){
  const y=my-h*.27;r(c,shade(s.wood,.61),mx-7,y-7,14,12);r(c,s.glass,mx-5,y-5,10,8);r(c,s.trim,mx-1,y-5,2,8);r(c,s.trim,mx-5,y-2,10,1);
  poly(c,s.wood,[shift(left,4,-1),shift(peak,0,8),shift(left,8,-1)]);poly(c,s.wood,[shift(right,-4,-1),shift(peak,0,8),shift(right,-8,-1)]);
 }
}
function observatoryDome(c,q,s){
 const mx=(q.ridgeL.x+q.ridgeR.x)/2,my=(q.ridgeL.y+q.ridgeR.y)/2+2;
 const base=[pt(mx-36,my+7),pt(mx-29,my-3),pt(mx-15,my-8),pt(mx+15,my-8),pt(mx+31,my-2),pt(mx+37,my+8),pt(mx+29,my+25),pt(mx-29,my+25)];
 poly(c,'#455964',base);
 poly(c,'#92a5ac',[pt(mx-36,my+7),pt(mx-29,my-3),pt(mx-15,my-8),pt(mx+15,my-8),pt(mx+31,my-2),pt(mx+37,my+8),pt(mx+20,my+13),pt(mx-20,my+13)]);
 poly(c,'#627d89',[pt(mx-34,my+7),pt(mx-20,my+13),pt(mx-20,my+25),pt(mx-29,my+25)]);
 poly(c,'#3f5362',[pt(mx+20,my+13),pt(mx+37,my+8),pt(mx+29,my+25),pt(mx+20,my+25)]);
 for(let i=-2;i<=2;i++)r(c,'#c6be9d',mx+i*12-2,my+14,4,10);
 const dome=[pt(mx-34,my+6),pt(mx-31,my-12),pt(mx-22,my-29),pt(mx-10,my-39),pt(mx+6,my-41),pt(mx+21,my-32),pt(mx+31,my-14),pt(mx+35,my+6)];
 poly(c,'#55778d',dome);
 poly(c,'#b7d1d5',[dome[0],dome[1],dome[2],dome[3],dome[4],pt(mx+1,my-25),pt(mx-8,my+5)]);
 poly(c,'#729cae',[dome[4],dome[5],dome[6],dome[7],pt(mx+12,my+6),pt(mx+8,my-16)]);
 poly(c,'#3e647c',[dome[4],pt(mx+7,my-23),pt(mx+13,my+6),pt(mx+19,my+6),pt(mx+13,my-22)]);
 // A real dark shutter and highlights curve with the ribbed, polygonal dome.
 poly(c,'#304858',[pt(mx+8,my-29),pt(mx+16,my-24),pt(mx+21,my-9),pt(mx+11,my-12)]);
 poly(c,'#b9d6de',[pt(mx+10,my-28),pt(mx+13,my-26),pt(mx+16,my-12),pt(mx+13,my-13)]);
 r(c,'#dac591',mx-1,my-47,3,9);r(c,'#f1e1ae',mx-6,my-45,12,3);
 r(c,'#d9c391',mx-4,my+4,8,2);
}
export function paintSummitFacade(c,p,b,bounds=summitFacadeBounds(p,b)){
 const world=summitFacadePlan(p,b),translate=v=>pt(v.x-bounds.x,v.y-bounds.y),q={...world};
 for(const key of ['a','d','f','g','A','D','F','G','ridgeL','ridgeR','eaveL','eaveR','rearL','rearR','door','chimney'])if(world[key])q[key]=translate(world[key]);
 for(const key of ['front','side','roof'])q[key]=world[key].map(translate);q.base=world.base-bounds.y;
 const {s,style,a,d,f,g,A,D,F,G,ridgeL,ridgeR,eaveL,eaveR,rearL,rearR}=q,snow=p.id==='skywatch';
 // Ground shadow and plinth articulate the receding corner. All visible wall
 // textures, masonry seams, windows and corner posts are drawn *on their face*.
 poly(c,'#465451',[a,d,shift(f,7,6),shift(g,1,5)]);
 poly(c,shade(s.base,.68),[d,f,shift(f,0,4),shift(d,0,4)]);
 wallCourses(c,q.side,s,true);wallCourses(c,q.front,s,false);
 paneOnFace(c,q.front,s,.11,.28,.17,.43);paneOnFace(c,q.front,s,.79,.28,.14,.43);
 paneOnFace(c,q.side,s,.28,.25,.43,.43,true);
 if(style==='lodge'){paneOnFace(c,q.front,s,.11,.075,.17,.15);paneOnFace(c,q.front,s,.79,.075,.14,.15)}
 if(style==='observatory'||style==='shrine'){
  // Pale stone buttresses break the silhouette and follow the angle of the side.
  poly(c,shade(s.base,.93),[shift(g,-2,0),shift(g,7,0),shift(G,7,10),shift(G,2,10)]);
  poly(c,shade(s.base,.65),[shift(f,-1,0),shift(f,6,-3),shift(F,5,10),shift(F,1,10)]);
 }
 // The back slope, front shingles and dimensional triangular side gable.
 poly(c,shade(s.roof,.72),[rearL,rearR,ridgeR,ridgeL]);
 poly(c,shade(s.wall,.68),[D,F,ridgeR]);poly(c,shade(s.wood,.85),[D,ridgeR,F,shift(F,0,4),shift(ridgeR,0,3),shift(D,0,4)]);
 roofTiles(c,q.roof,s,snow);
 poly(c,shade(s.roof,.75),[ridgeR,eaveR,shift(eaveR,1,4),shift(ridgeR,1,3)]);
 poly(c,snow?'#d8e6e5':shade(s.trim,.95),[ridgeL,ridgeR,shift(ridgeR,0,2),shift(ridgeL,0,2)]);
 const mx=q.door.x,my=(G.y+F.y)/2+2;
 if(style==='observatory'){observatoryDome(c,q,s)}
 else if(style==='shrine'){alpineGable(c,mx,my,76,39,s,true,'shrine')}
 else if(style==='lodge'||style==='shelter'){alpineGable(c,mx,my,style==='lodge'?69:57,style==='lodge'?31:35,s,snow,style)}
 else{
  // Open-sided market lean-to, different character to a lodge or a temple.
  const canopyW=style==='trade'?37:34,ax=q.door.x+canopyW*.53+13,ay=q.base-26;
  poly(c,shade(s.wood,.64),[pt(ax-canopyW/2-3,ay-3),pt(ax+canopyW/2+3,ay-3),pt(ax+canopyW/2+8,ay+6),pt(ax-canopyW/2-8,ay+6)]);
  const awning=style==='trade'?'#687d70':'#a76358';
  for(let k=0;k<7;k++){const l=ax-canopyW/2+k*canopyW/7;r(c,k%2? '#ded0ae':awning,l,ay,canopyW/7+1,7)}
  r(c,s.trim,ax-canopyW/2-4,ay+7,canopyW+8,2);
  r(c,s.wood,ax-canopyW/2-4,ay+9,3,13);r(c,s.wood,ax+canopyW/2+1,ay+9,3,13);
 }
 doorFront(c,q,s,style);
 if(q.chimney){
  const a=q.chimney;poly(c,shade(s.wood,.59),[pt(a.x-5,a.y),pt(a.x+5,a.y),pt(a.x+9,a.y-3),pt(a.x+9,a.y+17),pt(a.x+5,a.y+22),pt(a.x-5,a.y+22)]);
  r(c,shade(s.wall,.64),a.x-5,a.y,10,22);r(c,shade(s.trim,.79),a.x-7,a.y-2,14,4);
  poly(c,shade(s.trim,.63),[pt(a.x+5,a.y-2),pt(a.x+9,a.y-5),pt(a.x+11,a.y-2),pt(a.x+7,a.y+2)]);
  if(snow)r(c,'#e9ede5',a.x-8,a.y-3,14,2);
 }
}
