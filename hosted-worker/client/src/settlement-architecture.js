// Authored pixel-art architecture for the permanent settlements. All drawing is
// clipped mathematically to the existing solid building rectangle. The single
// usable threshold stays exactly at the south centre; no collision, IDs,
// positions, or server-side building data are changed.
const N=96;
const tint=(hex,f)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*f))).toString(16).padStart(2,'0')).join('');
const palettes={
 emberhaven:{foundation:'#a99a72',base:'#e3c5a0',trim:'#795d44',roof:'#bb6c49',accent:'#34938a',metal:'#cfa867',glass:'#76a6a0'},
 verdant:{foundation:'#7b7951',base:'#b8a26d',trim:'#65543b',roof:'#8a8750',accent:'#527d48',metal:'#d0b77c',glass:'#8caf90'},
 sunstone:{foundation:'#c59c60',base:'#e8c88f',trim:'#a27642',roof:'#dfb671',accent:'#b55e4a',metal:'#e3bb70',glass:'#72a8a4'},
 frostfall:{foundation:'#8f9f9a',base:'#b9c8bd',trim:'#52635f',roof:'#637e86',accent:'#8ea9b0',metal:'#c7c2a1',glass:'#a1d6de'},
 moonfen:{foundation:'#646a56',base:'#827c6c',trim:'#524f4b',roof:'#6c6573',accent:'#9576a0',metal:'#b2a07b',glass:'#879baf'},
 highspire:{foundation:'#9d9983',base:'#c4c1a8',trim:'#62635c',roof:'#79868a',accent:'#98616a',metal:'#c7ad69',glass:'#8faaaa'},
 juniper:{foundation:'#8c8862',base:'#ba9369',trim:'#634c37',roof:'#80684b',accent:'#71865b',metal:'#ccb07d',glass:'#9bb5a4'},
 lanternrest:{foundation:'#a08b66',base:'#c49c70',trim:'#684e34',roof:'#a96844',accent:'#8d8054',metal:'#cfae75',glass:'#9eb79f'},
 gullrock:{foundation:'#9b987a',base:'#bba984',trim:'#675d4b',roof:'#a97750',accent:'#579c98',metal:'#c3a36d',glass:'#93c5c3'},
 lanternterrace:{foundation:'#7f8576',base:'#a4a493',trim:'#565b52',roof:'#737869',accent:'#a48258',metal:'#c2b18d',glass:'#a8b9a9'},
 skywatch:{foundation:'#9eada7',base:'#ccd9d2',trim:'#52686d',roof:'#708990',accent:'#9ab9be',metal:'#c6c5a1',glass:'#b5e4e4'}
};
// Deliberately authored per-building silhouettes instead of identifying all
// inns, shops and temples by the same generic roof with a different tint.
const plans={
 emberhaven:[
  ['bell-chapel','coral'],['harbor-inn','coral'],['civic-hall','stone'],['forge','terracotta'],['stilt-cottage','seagrass'],['fish-wharf','teal'],['greenhouse','sage'],['harbor-inn','ivory']
 ],
 verdant:[
  ['canopy-lodge','fern'],['greenhouse','sage'],['jungle-temple','moss'],['wood-watch','olive'],['market-tents','jungle-cloth'],['thatch-hall','honey'],['split-hall','fern'],['round-hut','honey']
 ],
 sunstone:[
  ['market-tents','desert-cloth'],['courtyard','sand'],['pyramid','royal-gold'],['kiln','sand'],['domed-inn','oasis'],['domed-archive','blue'],['pyramid-shrine','sand'],['market-pavilion','ruby']
 ],
 frostfall:[
  ['snow-chalet','snow-blue'],['forge','winter'],['ice-chapel','frost'],['stone-watch','snow-blue'],['snow-cabin','pine'],['snow-trade','slate'],['ice-archive','frost'],['snow-cabin','snow-blue']
 ],
 moonfen:[
  ['reed-lodge','reed'],['round-hut','purple'],['moon-shrine','lunar'],['witch-tower','purple'],['market-pavilion','reed'],['stilt-cottage','moss'],['split-hall','purple'],['round-hut','reed']
 ],
 highspire:[
  ['bell-chapel','stone'],['city-inn','ruby'],['citadel','royal'],['forge','stone'],['market-vault','royal-gold'],['civic-archive','slate'],['city-inn','olive'],['armory','slate'],['market-pavilion','coral'],['greenhouse','sage'],['townhouse','royal'],['observatory','slate']
 ],
 juniper:[['wood-lodge','pine'],['timber-trade','fern'],['wood-cottage','honey']],
 lanternrest:[['caravan-inn','terracotta'],['market-pavilion','ruby']],
 gullrock:[['harbor-inn','teal'],['fish-wharf','seagrass'],['lighthouse','coral']],
 lanternterrace:[['cliff-lodge','slate'],['stone-watch','olive'],['wood-cottage','honey']],
 skywatch:[['observatory','frost'],['ice-chapel','frost'],['snow-cabin','snow-blue']]
};
const variantTints={
 coral:{roof:'#b76a53',accent:'#538f90'},stone:{roof:'#78827e',accent:'#973f51'},terracotta:{roof:'#a97558',accent:'#c1935e'},seagrass:{roof:'#a99967',accent:'#5b9e9c'},teal:{roof:'#698e89',accent:'#d1b26f'},sage:{roof:'#718e69',accent:'#b68c63'},ivory:{roof:'#a78460',accent:'#679a9b'},fern:{roof:'#72885a',accent:'#b5a268'},moss:{roof:'#657a59',accent:'#9bb26f'},olive:{roof:'#8c8251',accent:'#847c47'},honey:{roof:'#a89661',accent:'#708b62'},'jungle-cloth':{roof:'#d3ae6f',accent:'#668d66'},'desert-cloth':{roof:'#d2a15e',accent:'#b95f4a'},sand:{roof:'#e0bd80',accent:'#af8955'},'royal-gold':{roof:'#d4ab62',accent:'#527f83'},oasis:{roof:'#7aa7a1',accent:'#cb9565'},blue:{roof:'#6f9ba0',accent:'#b8854f'},ruby:{roof:'#9f5b58',accent:'#d6b17a'},'snow-blue':{roof:'#5c7984',accent:'#718d91'},winter:{roof:'#656e68',accent:'#af8262'},frost:{roof:'#819da4',accent:'#89c6d0'},pine:{roof:'#765c47',accent:'#8caa87'},slate:{roof:'#6c7d83',accent:'#a4b4b1'},reed:{roof:'#817d59',accent:'#a99c67'},purple:{roof:'#70607c',accent:'#aa88ac'},lunar:{roof:'#798292',accent:'#baa7c6'},royal:{roof:'#6c788a',accent:'#a25c68'}
};
export function settlementArchitecturePlan(region,building,index){
 const row=plans[region];if(!row)return null;
 const suffix=String(building?.id||'').split(':').at(-1),slot=/^\d+$/.test(suffix)?Number(suffix):Number(index);
 if(!Number.isInteger(slot)||!row[slot])return null;
 const [style,tone]=row[slot],palette={...palettes[region],...variantTints[tone]};
 return {style,tone,palette,index:slot,region};
}
function painter(c,h,lights=null){
 const x=h.x*16,y=h.y*16,w=h.w*16,height=h.h*16;
 const px=v=>x+Math.round(Math.max(0,Math.min(N,v))*w/N),py=v=>y+Math.round(Math.max(0,Math.min(N,v))*height/N);
 const r=(col,a,b,ww,hh)=>{if(ww<=0||hh<=0)return;const left=px(a),top=py(b),right=px(a+ww),bottom=py(b+hh);if(right<=left||bottom<=top)return;c.fillStyle=col;c.fillRect(left,top,right-left,bottom-top)};
 const p=(col,points)=>{if(points.length<3)return;c.fillStyle=col;c.beginPath();for(const [i,[a,b]] of points.entries())i?c.lineTo(px(a),py(b)):c.moveTo(px(a),py(b));c.closePath();c.fill()};
 const oval=(col,cx,cy,rx,ry,n=16)=>p(col,Array.from({length:n},(_,i)=>{const a=2*Math.PI*i/n;return[cx+Math.cos(a)*rx,cy+Math.sin(a)*ry]}));
 return {r,p,oval,lights};
}
function foundation(v,P,material='stone'){
 const {r}=v;
 // A raised footprint, curb or retaining platform makes every pre-existing
 // solid footprint visibly occupied even when the silhouette tapers inward.
 r(tint(P.foundation,.58),0,0,96,96);r(P.foundation,2,2,92,92);
 if(material==='deck'||material==='timber'){
  for(let y=3;y<90;y+=7){r(tint(P.foundation,.83),3,y+5,90,1);r(tint(P.foundation,1.12),3,y,90,1);for(let x=5+(y%3)*3;x<90;x+=16)r(tint(P.foundation,.88),x,y+1,1,4)}
  r(tint(P.trim,.70),0,89,96,7);for(let x=4;x<93;x+=12)r(tint(P.foundation,.73),x,90,4,5);
 }else{
  for(let y=3;y<93;y+=9)for(let x=4+(y%2)*6;x<92;x+=12){r(tint(P.foundation,.94+(x+y)%3*.04),x,y,10,7);r(tint(P.foundation,.83),x,y+7,10,1)}
  r(tint(P.foundation,1.24),2,2,92,2);r(tint(P.foundation,.72),0,92,96,4);
 }
}
function wall(v,P,l,t,w,h,material='stone'){
 const {r}=v;const dark=tint(P.trim,.65),base=P.base,end=t+h;
 r(dark,l,t,w,h);r(base,l+2,t+2,w-4,h-4);r(tint(base,1.12),l+3,t+2,w-6,2);
 if(material==='bamboo'||material==='reed'){
  for(let x=l+5;x<l+w-4;x+=6){r(tint(P.trim,.88),x,t+3,2,h-6);r(tint(base,1.14),x+2,t+3,1,h-6);for(let y=t+6;y<end-3;y+=9)r(tint(P.trim,.7),x,y,3,1)}
 }else if(material==='clapboard'||material==='log'){
  for(let y=t+4;y<end-3;y+=5){r(tint(P.trim,.82),l+3,y,w-6,1);r(tint(base,1.16),l+3,y+1,w-6,1)}
  if(material==='log')for(const x of [l+3,l+w-6])for(let y=t+4;y<end-4;y+=8){r(tint(P.trim,.72),x,y,5,4);r(tint(base,.92),x+1,y+1,3,2)}
 }else if(material==='plaster'){
  for(let y=t+5;y<end-5;y+=11)for(let x=l+6+(y%3)*3;x<l+w-5;x+=14)r(tint(base,.95),x,y,6,1);
 }else{
  for(let y=t+4;y<end-3;y+=8){r(tint(P.trim,.8),l+3,y,w-6,1);for(let x=l+4+(Math.floor(y/8)%2)*5;x<l+w-4;x+=11){r(tint(P.trim,.82),x,y+1,1,6);r(tint(base,1.12),x+1,y+1,8,1)}}
 }
 r(tint(P.trim,.75),l,end-4,w,4);r(tint(base,1.08),l+3,end-5,w-6,1);r(tint(P.trim,.82),l+w-4,t+3,2,h-6);
}
function window(v,P,x,y,w=12,h=15,kind='plain'){
 const {r,p}=v,dark=tint(P.trim,.58),glass=kind==='warm'?'#e6b66f':P.glass;
 if(v.lights){const arch=kind==='arch'||kind==='stained';v.lights.push({x:x+w/2,y:y+h*(arch?.65:.5),w:Math.max(2,w-(arch?6:4)),h:Math.max(2,h-(arch?8:4)),kind})}
 if(kind==='arch'||kind==='stained'){
  p(dark,[[x,y+h],[x,y+6],[x+w*.25,y+1],[x+w*.50,y-2],[x+w*.75,y+1],[x+w,y+6],[x+w,y+h]]);
  p(glass,[[x+2,y+h-2],[x+2,y+6],[x+w*.5,y+1],[x+w-2,y+6],[x+w-2,y+h-2]]);
  if(kind==='stained'){p(P.accent,[[x+w*.5,y+2],[x+w-3,y+8],[x+w*.5,y+h-4],[x+3,y+8]]);p(P.metal,[[x+w*.5,y+4],[x+w*.7,y+8],[x+w*.5,y+12],[x+w*.3,y+8]])}
 }else{r(dark,x,y,w,h);r(glass,x+2,y+2,w-4,h-4);r(tint(glass,1.25),x+2,y+2,2,h-5)}
 r(tint(P.trim,.78),x+w*.5-1,y+2,2,h-4);if(kind!=='stained')r(tint(P.trim,.78),x+2,y+h*.55,w-4,1);
 r(tint(P.base,1.12),x-1,y+h,w+2,2);
 if(kind==='shutter'){for(const a of [x-4,x+w]){r(P.accent,a,y,4,h);for(let y2=y+2;y2<y+h-1;y2+=4)r(tint(P.accent,.70),a,y2,4,1)}}
}
function door(v,P,{cx=48,top=66,bottom=96,width=20,arch=false,kind='wood'}={}){
 const {r,p}=v,l=cx-width/2,rr=cx+width/2,dark=tint(P.trim,.45),wood=kind==='stone'?tint(P.trim,.63):tint(P.trim,.89);
 if(arch){p(tint(P.base,1.16),[[l-3,bottom],[l-3,top+8],[cx,top-2],[rr+3,top+8],[rr+3,bottom]]);p(dark,[[l,bottom],[l,top+9],[cx,top+1],[rr,top+9],[rr,bottom]]);p(wood,[[l+3,bottom-2],[l+3,top+10],[cx,top+5],[rr-3,top+10],[rr-3,bottom-2]])}
 else{r(tint(P.base,1.05),l-3,top-2,width+6,bottom-top+2);r(dark,l,top,width,bottom-top);r(wood,l+3,top+4,width-6,bottom-top-6)}
 for(let x=l+5;x<rr-3;x+=4)r(tint(P.trim,.60),x,top+10,1,Math.max(2,bottom-top-13));
 r(P.metal,cx+width*.2,bottom-12,2,3);r(tint(P.foundation,1.27),l-4,bottom-3,width+8,3);
}
function lamp(v,P,x,y,kind='warm'){
 const {r}=v;r(tint(P.trim,.58),x-3,y-2,7,10);r(kind==='frost'?'#d3f4f1':'#e3b86a',x-1,y,3,6);r('#fff1b1',x,y+1,1,3);r(P.metal,x-3,y-3,7,1);
}
function stair(v,P,cx,top,bottom,w=24){
 const {r}=v;for(let y=top;y<bottom;y+=4){const a=(y-top)/(bottom-top),ww=w+a*7;r(tint(P.trim,.68),cx-ww/2,y,ww,4);r(tint(P.foundation,1.1),cx-ww/2+1,y,ww-2,2)}r(tint(P.foundation,1.21),cx-(w+8)/2,bottom-2,w+8,2)
}
function gable(v,P,l,rr,top,eave,col=P.roof,snow=false){
 const {r,p}=v,m=(l+rr)/2;
 p(tint(col,.54),[[l-1,eave],[m,top],[rr+1,eave],[rr-1,eave+4],[l+1,eave+4]]);
 p(col,[[l+2,eave],[m,top+4],[rr-2,eave]]);p(tint(col,.76),[[m,top+4],[rr-2,eave],[m,eave]]);
 for(let y=top+9;y<eave-2;y+=6){
  const a=(y-top)/(eave-top),left=m-a*(m-l-2),right=m+a*(rr-m-2);
  r(tint(col,1.16),left+1,y,Math.max(0,m-left-1),1);r(tint(col,.56),m,y,Math.max(0,right-m-1),1);
  for(let x=left+4+(Math.floor(y/6)%2)*3;x<right-3;x+=9)r(tint(col,x<m?.78:.64),x,y+1,1,Math.min(4,eave-y-2));
 }
 r(tint(col,.48),l,eave,rr-l,3);r(tint(col,1.16),l+2,eave-1,rr-l-4,1);
 if(snow){
  const midY=top+(eave-top)*.44;
  p('#c5d8d8',[[l+2,eave-3],[m,top+2],[rr-2,eave-3],[rr-7,eave-2],[m+1,midY],[m-4,midY+4],[m-7,midY],[l+8,eave-1]]);
  p('#eff4ea',[[l+3,eave-5],[m,top],[m+3,top+5],[l+8,eave-4]]);p('#e7efe9',[[m+3,top+5],[rr-4,eave-5],[rr-8,eave-2],[m+8,midY]]);
  r('#e3ece4',l+1,eave-1,rr-l-2,3);for(let x=l+4;x<rr-3;x+=8){const h=2+(Math.floor(x)%4);r('#d8e6e1',x,eave+2,2,h)}
 }
}
function hip(v,P,l,rr,t,b,col=P.roof,thatch=false){
 const {r,p}=v,w=rr-l,step=Math.min((b-t)*.55,w*.20),a=(l+rr)/2;
 p(tint(col,.52),[[l,b],[l+step,t],[rr-step,t],[rr,b],[rr,b+3],[l,b+3]]);
 p(col,[[l+2,b-1],[l+step,t+2],[rr-step,t+2],[rr-2,b-1]]);
 p(tint(col,.82),[[rr-step,t+2],[rr-2,b-1],[rr-step,b-1],[a,t+2]]);
 for(let y=t+5;y<b-2;y+=thatch?4:5){
  const phase=(y-t)/(b-t),left=l+step*(1-phase)+2,right=rr-step*(1-phase)-2;
  r(tint(col,.68),left,y,Math.max(0,right-left),1);
  if(thatch){for(let x=left+2;x<right-2;x+=4)r(tint(col,(Math.floor(x+y)%3)?1.16:.84),x,y-2,2,3)}
  else{r(tint(col,1.1),left+1,y-1,right-left-2,1);for(let x=left+(y%2)*3;x<right-2;x+=9)r(tint(col,.76),x,y+1,1,3)}
 }
 r(tint(col,1.13),l+step,t+1,w-2*step,2);r(tint(col,.47),l,b,w,3);
}
function curved(v,P,l,rr,top,b,col=P.roof,reed=true){
 const {r,p}=v,m=(l+rr)/2,rx=(rr-l)/2;
 p(tint(col,.54),[[l,b],[l+3,b-15],[l+rx*.16,top+16],[l+rx*.5,top+5],[m,top],[rr-rx*.5,top+5],[rr-rx*.16,top+16],[rr-3,b-15],[rr,b],[rr,b+3],[l,b+3]]);
 p(col,[[l+2,b-1],[l+5,b-16],[l+rx*.18,top+17],[l+rx*.5,top+7],[m,top+3],[rr-rx*.5,top+7],[rr-rx*.18,top+17],[rr-5,b-16],[rr-2,b-1]]);
 for(let y=top+9;y<b-2;y+=5){const q=(y-top)/(b-top),span=rx*Math.sqrt(Math.min(1,q*1.5)),left=m-span+3,right=m+span-3;r(tint(col,.65),left,y,right-left,1);for(let x=left+2;x<right-2;x+=reed?5:9)r(tint(col,(Math.floor(x+y)%3)?1.15:.85),x,y-2,2,3)}
 p(tint(col,.79),[[m,top+3],[rr-rx*.5,top+7],[rr-rx*.18,top+17],[rr-5,b-16],[rr-2,b-1],[m+5,b-1]]);
 r(tint(col,.45),l,b,rr-l,3);r(tint(col,1.16),l+1,b-1,rr-l-2,1);
}
function dome(v,P,cx,top,b,width,col=P.roof,slit=false){
 const {r,p}=v,rx=width/2,ry=b-top;
 for(let y=top;y<=b;y+=2){
  const u=(b-y)/ry,span=Math.max(2,rx*Math.sqrt(Math.max(0,1-u*u)));
  r(tint(col,.53),cx-span-1,y,span*2+2,2);
  r(col,cx-span,y,span,2);r(tint(col,.78),cx,y,span,2);
  if(y%6<2){r(tint(col,1.13),cx-span+1,y,span-2,1);r(tint(col,.67),cx+1,y,span-2,1)}
  for(const k of [-.67,-.33,.33,.67])if(y>top+3)r(tint(col,.87),cx+span*k,y,1,2);
 }
 r(tint(P.trim,.69),cx-rx,b,width,4);r(P.metal,cx-rx+2,b,width-4,1);r(P.metal,cx-2,top-3,4,6);
 if(slit){p(tint(P.trim,.48),[[cx+3,top+2],[cx+9,top+4],[cx+17,b],[cx+7,b]]);p(tint(P.glass,.75),[[cx+5,top+4],[cx+8,top+5],[cx+12,b-2],[cx+8,b-2]])}
}
function tent(v,P,l,rr,t,b,col=P.roof,stripe=P.accent){
 const {r,p}=v,m=(l+rr)/2;
 p(tint(P.trim,.6),[[l,b],[m,t],[rr,b],[rr,b+3],[l,b+3]]);
 p(col,[[l+2,b],[m,t+2],[rr-2,b]]);
 const width=rr-l;for(let i=0;i<5;i++)if(i%2===0){const a=l+2+(width-4)*i/5,cx=l+2+(width-4)*(i+1)/5;p(stripe,[[m,t+2],[a,b],[cx,b]])}
 r(tint(P.trim,.65),l,b,width,3);for(let x=l+2,i=0;x<rr-2;x+=width/8,i++)r(i%2?stripe:col,x,b+3,width/9,4);
 r(P.metal,m-1,t-2,2,5);
}
function chimney(v,P,x,y,w=12,h=24){
 const {r}=v;r(tint(P.trim,.55),x,y,w,h);r(tint(P.base,.82),x+2,y+2,w-4,h-3);for(let a=y+5;a<y+h-2;a+=5)r(P.trim,x+2,a,w-4,1);r(tint(P.trim,.65),x-2,y,w+4,3);r(tint(P.base,1.13),x-1,y,w+2,1);r('#514a3f',x+2,y-2,w-4,2);
}
function balcony(v,P,l,rr,y){
 const {r}=v;r(tint(P.trim,.57),l,y,rr-l,4);r(tint(P.base,1.03),l+1,y-2,rr-l-2,2);for(let a=l+3;a<rr-2;a+=6)r(tint(P.trim,.7),a,y-9,2,9);r(tint(P.trim,.8),l,y-10,rr-l,2);
}
function moss(v,P,l,rr,y,h=10,seed=0){
 const {r}=v;for(let x=l;x<rr;x+=6){const a=(x+seed)%9,b=y+a%4;r('#496a48',x,b,6,3);if(a%2===0)r('#709453',x+1,b+1,4,2);if(a%3===0)r('#537546',x+2,b+3,2,h*(.3+(a%3)*.2))}
}
function banners(v,P,x,y,flag=P.accent){
 const {r,p}=v;r(tint(P.trim,.59),x-1,y,2,24);p(flag,[[x,y+2],[x+9,y+2],[x+9,y+19],[x+4.5,y+22],[x,y+19]]);r(P.metal,x+3,y+5,3,8);r(tint(flag,1.2),x+1,y+3,7,1);
}
function crates(v,P,x,y,n=2){
 const {r}=v;for(let i=0;i<n;i++){const a=x+i*8,b=y-(i%2)*2;r(tint(P.trim,.55),a,b,8,7);r(tint(P.foundation,1.04),a+1,b+1,6,5);r(tint(P.trim,.65),a+3,b+1,1,5);r(tint(P.trim,.7),a+1,b+3,6,1)}
}
function columns(v,P,x1,x2,t,b,w=5){
 const {r}=v;for(let x=x1;x<=x2;x+=14){r(tint(P.trim,.6),x-1,t,w+2,b-t);r(tint(P.base,1.13),x,t+2,w,b-t-4);r(tint(P.base,.86),x+w-2,t+2,2,b-t-4);r(P.metal,x-1,t,w+2,2);r(tint(P.base,1.18),x-1,b-2,w+2,2)}
}
function paintBellChapel(v,P,snow=false){
 const {r,p,oval}=v;
 foundation(v,P);
 wall(v,P,9,37,78,56,'stone');
 gable(v,P,9,87,20,56,P.roof,snow);
 // Tall central bell-tower rises above two roof aisles.
 wall(v,P,34,14,28,79,'stone');
 gable(v,P,30,66,0,24,P.roof,snow);
 window(v,P,40,22,16,15,'arch');r(P.metal,46,26,4,7);r(P.metal,44,32,8,2);
 window(v,P,39,42,18,21,'stained');
 for(const a of [15,68])window(v,P,a,62,12,18,'stained');
 columns(v,P,29,63,65,90,4);
 door(v,P,{top:69,arch:true,width:18});
 lamp(v,P,31,81,snow?'frost':'warm');lamp(v,P,65,81,snow?'frost':'warm');
}
function paintCivic(v,P,archive=false){
 const {r,p}=v;foundation(v,P);
 wall(v,P,4,30,88,63,'stone');
 hip(v,P,3,93,9,43,P.roof);
 // A classical centre pediment, with side wings and arched colonnade.
 wall(v,P,24,38,48,54,'plaster');
 gable(v,P,20,76,20,45,tint(P.roof,1.1));
 p(tint(P.base,1.12),[[23,47],[48,27],[73,47]]);p(P.metal,[[44,39],[48,34],[52,39],[48,44]]);
 for(const a of [9,75]){window(v,P,a,50,12,15,'arch');window(v,P,a,72,12,14,'arch')}
 columns(v,P,27,65,52,89,5);door(v,P,{top:68,arch:true,width:18});
 if(archive){for(const x of [24,66]){r(P.accent,x,53,6,10);r(P.metal,x+2,55,2,5)}}
 else{banners(v,P,15,41);banners(v,P,73,41)}
 stair(v,P,48,91,96,30);
}
function paintCitadel(v,P,small=false){
 const {r,p}=v;foundation(v,P);
 // Solid stone towers and parapets, with a proper gatehouse between them.
 wall(v,P,2,23,92,69,'stone');
 for(const a of [4,70]){
  wall(v,P,a,7,22,87,'stone');r(tint(P.trim,.65),a-1,5,24,12);
  for(let x=a;x<a+22;x+=8){r(P.base,x,1,6,7);r(tint(P.base,1.21),x,1,6,2)}
  window(v,P,a+7,29,8,13,'arch');window(v,P,a+7,53,8,13,'arch');
 }
 r(tint(P.trim,.59),26,18,44,9);for(let x=27;x<70;x+=8){r(P.base,x,10,6,9);r(tint(P.base,1.17),x,10,6,2)}
 wall(v,P,30,38,36,57,'stone');gable(v,P,28,68,25,46,P.roof);
 if(small){r(P.metal,42,55,12,10);for(const x of [43,49]){r(tint(P.trim,.57),x,56,2,7);r('#bfc7b8',x,54,2,5)}}
 else{banners(v,P,31,49);banners(v,P,57,49)}
 door(v,P,{top:67,width:20,arch:true,kind:'stone'});lamp(v,P,32,82);lamp(v,P,64,82);
}
function paintForge(v,P,snow){
 const {r,p}=v;foundation(v,P);
 wall(v,P,5,35,86,59,'stone');hip(v,P,4,92,12,49,P.roof);
 // Smithing wing, tall soot-stained chimney and small forge glow.
 wall(v,P,61,42,31,52,'stone');
 chimney(v,P,69,4,15,52);r('#49453b',68,4,17,2);
 r(tint(P.trim,.45),66,68,18,20);r('#713f32',68,70,14,16);
 p('#cf6b3c',[[68,84],[69,77],[73,73],[76,79],[79,73],[82,83]]);p('#f4ce7a',[[71,84],[73,78],[76,82],[78,77],[80,84]]);
 r('#68706a',14,76,16,4);r('#999e90',18,71,10,5);r('#454e4c',20,80,6,8);
 window(v,P,17,54,13,15,'arch');r(P.accent,38,49,20,6);r('#c8c9b7',44,51,8,2);
 door(v,P,{top:70,width:17,arch:false});lamp(v,P,60,83);
 if(snow){r('#edf2e8',5,46,61,3);r('#c7d8d4',6,49,59,2);r('#f4f4e9',69,3,15,3)}
}
function paintHarborInn(v,P,large=false,stone=false){
 const {r,p}=v;foundation(v,P,stone?'stone':'deck');
 const mat=stone?'stone':'clapboard';
 wall(v,P,3,35,45,56,mat);wall(v,P,47,27,46,65,mat);
 hip(v,P,2,49,10,45,tint(P.roof,.96));gable(v,P,45,95,6,47,P.roof);
 wall(v,P,24,52,48,42,stone?'plaster':'clapboard');
 for(const [x,y] of [[9,51],[76,51],[29,58],[60,58]])window(v,P,x,y,11,13,stone?'arch':'shutter');
 balcony(v,P,18,80,73);
 r(tint(P.trim,.66),22,74,52,5);for(let x=22;x<74;x+=7)r(Math.floor(x/7)%2?P.accent:P.metal,x,74,7,4);
 door(v,P,{top:78,width:19,arch:stone});lamp(v,P,34,84);lamp(v,P,62,84);
 chimney(v,P,78,7,10,22);
 if(large){r(P.accent,42,46,14,7);r(P.metal,44,48,10,2);banners(v,P,16,75)}
}
// The Wayfarer Lantern Inn is a distinct caravanserai: side lodges,
// a central plastered arch, a recessed striped portico and brass lamps.
// Coordinates are normalized to the original building footprint and deck.
export const CARAVAN_LANTERNS=Object.freeze([[31,67],[38,68],[58,68],[65,67]].map(q=>Object.freeze(q)));
function paintCaravanInn(v,P){
 const {r,p}=v;foundation(v,P,'stone');
 wall(v,P,3,28,31,60,'plaster');wall(v,P,62,28,31,60,'plaster');
 gable(v,P,1,36,5,39,P.roof);gable(v,P,60,95,5,39,P.roof);
 wall(v,P,31,38,34,56,'stone');hip(v,P,28,68,23,47,'#a87951');
 chimney(v,P,80,5,9,19);
 for(const x of [9,75]){
  window(v,P,x,47,12,16,'arch');window(v,P,x,69,12,13,'shutter');
  r('#886747',x-1,84,15,4);r('#d5b682',x,83,13,2);
 }
 r('#634932',34,46,28,7);r('#d8b674',36,47,24,4);
 // Caravan wagon wheel crest, and gently stepped cloth awning.
 r('#795234',46,47,5,5);r('#e6c684',47,48,3,3);
 p('#674e36',[[25,64],[30,55],[66,55],[71,64],[69,66],[27,66]]);
 for(let x=28,i=0;x<69;x+=6,i++){
  const left=Math.max(27,x),right=Math.min(69,x+6);
  p(i%2?'#b66a53':'#e4c38a',[[left,64],[Math.max(30,left+2),56],[Math.min(66,right+2),56],[right,64]]);
  r(i%2?'#88503c':'#b99a67',left,64,right-left,3);
 }
 // Sandstone pillars and entry recess lead to the genuine south threshold.
 for(const x of [25,67]){r('#75563c',x,66,5,25);r('#e3bf83',x+1,66,2,22);r('#9a7955',x-1,89,7,3)}
 door(v,P,{top:73,width:20,arch:true});stair(v,P,48,92,96,22);
 for(const [x,y] of CARAVAN_LANTERNS){
  r('#4f4130',x-1,y-4,2,4);r('#755533',x-3,y,6,9);r('#e5b368',x-2,y+1,4,6);r('#fff0b1',x-1,y+2,2,4);
  r('#b68952',x-4,y-1,8,1);r('#6d4d32',x-3,y+7,6,2);
 }
}
function paintStilt(v,P,{reed=false,hut=false,fish=false}={}){
 const {r,p}=v;foundation(v,P,'deck');
 // A small raised house is visibly supported by pilings; the front landing
 // and stairs meet the actual centre door at the bottom of the footprint.
 for(const x of [10,21,71,82]){r(tint(P.trim,.58),x,64,5,22);r(tint(P.foundation,1.1),x+1,64,1,21)}
 wall(v,P,8,37,80,44,reed?'reed':'clapboard');
 if(hut||reed)curved(v,P,3,93,8,43,P.roof,true);else gable(v,P,3,93,3,47,P.roof);
 r(tint(P.trim,.6),2,76,92,7);r(tint(P.foundation,1.12),3,76,90,2);
 for(const x of [6,28,68,88])r(tint(P.trim,.74),x,74,3,11);
 window(v,P,14,51,13,13,reed?'warm':'shutter');window(v,P,69,51,13,13,reed?'warm':'shutter');
 door(v,P,{top:54,bottom:80,width:19});stair(v,P,48,80,96,23);
 lamp(v,P,31,68);lamp(v,P,65,68);
 if(reed)moss(v,P,7,90,40,6,7);
 if(fish){for(const x of [8,77])crates(v,P,x,84,2);r('#587b7e',14,48,9,3);r('#d1ccb2',15,49,4,1)}
}
function paintFishWharf(v,P){
 const {r,p}=v;foundation(v,P,'deck');
 wall(v,P,2,33,92,56,'clapboard');hip(v,P,1,95,6,39,P.roof,true);
 // Covered fish counter with canvas awning, side scales and coiled nets.
 wall(v,P,8,58,25,31,'clapboard');wall(v,P,64,58,25,31,'clapboard');
 for(const [l,rr] of [[7,33],[64,91]]){r(tint(P.trim,.55),l,58,rr-l,22);for(let x=l+3;x<rr-3;x+=6){r('#80a6a4',x,66,5,2);p('#afc6be',[[x+3,65],[x+7,64],[x+7,68],[x+3,67]])}r(P.base,l,76,rr-l,4)}
 r(tint(P.trim,.7),3,51,90,10);for(let x=4;x<92;x+=8)r(Math.floor(x/8)%2?P.accent:P.metal,x,49,7,8);
 door(v,P,{top:66,width:20});lamp(v,P,34,80);
 crates(v,P,5,87,3);crates(v,P,75,87,2);
 for(let x=5;x<30;x+=5)for(let y=42;y<49;y+=4)r('#c2b68e',x,y,2,1);
}
function paintGreenhouse(v,P,bamboo=false){
 const {r,p}=v;foundation(v,P,bamboo?'deck':'stone');
 wall(v,P,3,45,90,47,bamboo?'bamboo':'plaster');
 // A bright, angled glass conservatory roof with visible plant beds.
 p(tint(P.trim,.54),[[3,47],[35,7],[61,7],[93,47],[91,50],[5,50]]);
 p(tint(P.glass,.82),[[7,46],[37,11],[60,11],[89,46]]);
 p(tint(P.glass,1.12),[[7,46],[37,11],[48,11],[46,46]]);
 for(const a of [17,31,48,65,79])p(tint(P.trim,.73),[[a,46],[35+(a-3)*.26,11],[37+(a-3)*.26,11],[a+2,46]]);
 for(let y=19;y<47;y+=9){const frac=(47-y)/40,left=7+30*frac,right=89-29*frac;r(tint(P.trim,.68),left,y,right-left,1)}
 for(const a of [8,63]){
  r(tint(P.trim,.63),a,53,25,25);r(P.glass,a+2,55,21,21);
  for(let x=a+4;x<a+21;x+=7){r('#795b40',x,70,5,5);r('#557f50',x-1,63,7,6);r('#8db267',x+2,61,3,4)}
  r(tint(P.trim,.8),a+12,54,1,24);
 }
 door(v,P,{top:65,arch:!bamboo,width:19});lamp(v,P,33,82);lamp(v,P,65,82);
}
function paintCanopy(v,P,split=false){
 const {r,p}=v;foundation(v,P,'deck');
 for(const x of [7,21,43,73,88]){r(tint(P.trim,.58),x,67,4,20);r(tint(P.base,1.07),x+1,67,1,18)}
 wall(v,P,3,29,43,47,'bamboo');wall(v,P,52,24,40,52,'bamboo');
 hip(v,P,1,48,7,42,tint(P.roof,1.01),true);gable(v,P,50,94,2,39,tint(P.roof,.90));
 if(!split){moss(v,P,4,45,17,9,7);moss(v,P,54,92,12,10,4)}
 // Connector gallery spans the two real pavilions. Its central doorway and
 // steps remain the sole usable entrance.
 wall(v,P,29,48,39,31,'bamboo');
 hip(v,P,28,68,37,57,tint(P.roof,.84),true);
 for(const a of [8,75])window(v,P,a,53,13,13,'shutter');
 r(tint(P.trim,.58),2,77,92,6);balcony(v,P,6,90,75);
 door(v,P,{top:57,bottom:81,width:18});stair(v,P,48,81,96,24);
 lamp(v,P,33,68);lamp(v,P,64,68);
}
function paintTemple(v,P,jungle=false,small=false){
 const {r,p}=v;foundation(v,P);
 // Tiered stone masses, each with shaded side and a separate stair-axis.
 const n=jungle?6:small?5:7;
 for(let i=0;i<n;i++){
  const y=8+i*(68/n),w=16+i*(74/n),l=48-w/2;
  // Each lower tier is visibly broader; the outer foundations are also solid.
  r(tint(P.trim,.60),l-2,y,w+4,68/n+3);r(tint(P.base,.94+i%2*.12),l,y,w,68/n);
  r(tint(P.base,1.2),l+1,y+1,w-2,2);r(tint(P.trim,.76),48,y+3,w/2-1,68/n-4);
  for(let x=l+4;x<l+w-3;x+=9)r(tint(P.trim,.85),x,y+4,1,Math.max(2,68/n-4));
  if(jungle&&i%2===0)moss(v,P,l+2,l+w-2,y+1,6,i)
 }
 if(jungle){
  wall(v,P,5,48,18,40,'stone');wall(v,P,73,48,18,40,'stone');
  r('#72805c',4,45,20,4);r('#72805c',72,45,20,4);
  for(const a of [9,76]){window(v,P,a,60,10,13,'arch');moss(v,P,a,a+12,50,11,5)}
 }else{
  for(const a of [6,80]){
   p(tint(P.trim,.68),[[a,79],[a+2,44],[a+7,38],[a+12,44],[a+14,79]]);
   p(P.base,[[a+2,77],[a+4,46],[a+7,42],[a+10,46],[a+12,77]]);
   r(P.metal,a+2,49,10,2);r(tint(P.base,1.2),a+3,44,3,30)
  }
 }
 // South approach consists of real-looking low stairs and an arched portal.
 stair(v,P,48,53,96,21);wall(v,P,35,64,26,29,'stone');door(v,P,{top:69,width:17,arch:true,kind:'stone'});
 lamp(v,P,30,82);lamp(v,P,65,82);
 p(P.metal,[[45,5],[48,1],[51,5],[48,9]]);
}
function paintWatch(v,P,{wood=false,ice=false,witch=false}={}){
 const {r,p}=v;foundation(v,P,wood?'deck':'stone');
 // A tall central tower with a smaller attached lower annex.
 wall(v,P,5,59,29,34,wood?'bamboo':'stone');wall(v,P,66,59,25,34,wood?'bamboo':'stone');
 gable(v,P,4,35,40,64,tint(P.roof,.8),ice);gable(v,P,65,92,37,64,tint(P.roof,.9),ice);
 if(witch){
  // Curving slate spire with asymmetric moss and brass moon finial.
  p(tint(P.trim,.59),[[20,90],[18,39],[23,28],[37,25],[59,25],[74,29],[78,43],[76,90]]);
  p(P.base,[[23,88],[22,40],[27,32],[39,29],[57,29],[70,33],[74,43],[72,88]]);
  p(tint(P.base,.83),[[48,29],[57,29],[70,33],[74,43],[72,88],[48,88]]);
  for(let y=35;y<89;y+=7)r(tint(P.trim,.85),24,y,48,1);
  curved(v,P,16,80,1,32,P.roof,false);r(P.metal,47,0,2,5);
  moss(v,P,18,79,29,7,4);
 }else{
  wall(v,P,27,12,42,82,wood?'bamboo':'stone');
  gable(v,P,20,76,0,29,P.roof,ice);
  if(wood){r(tint(P.trim,.66),21,31,54,4);balcony(v,P,21,75,42);for(const x of [24,66])r(P.trim,x,34,3,13)}
 }
 window(v,P,41,33,14,15,'arch');window(v,P,41,51,14,15,witch?'stained':'warm');
 for(const a of [12,75])window(v,P,a,74,10,11,witch?'warm':'arch');
 door(v,P,{top:69,width:18,arch:!wood,kind:'stone'});lamp(v,P,33,84,ice?'frost':'warm');lamp(v,P,66,84,ice?'frost':'warm');
}
function paintMarket(v,P,{pavilion=false,stone=false}={}){
 const {r,p}=v;foundation(v,P,stone?'stone':'deck');
 // A cluster of open stalls within the established building footprint.
 wall(v,P,4,47,88,44,stone?'stone':'bamboo');
 for(const [l,rr,t,col] of [[2,36,11,tint(P.roof,.96)],[31,66,2,P.roof],[61,94,14,tint(P.roof,.9)]]){
  tent(v,P,l,rr,t,47,col,P.accent);
  for(const x of [l+3,rr-5]){r(tint(P.trim,.59),x,46,3,41);r(tint(P.base,1.15),x,48,1,36)}
  if(l===31)continue;
  r(tint(P.trim,.55),l+5,58,rr-l-10,25);
  for(let x=l+7;x<rr-6;x+=7){r(P.accent,x,60,5,9);r(P.metal,x,70,5,2)}
  r(P.base,l+4,77,rr-l-8,3);
 }
 wall(v,P,35,53,26,40,stone?'plaster':'bamboo');
 if(pavilion){r(P.metal,35,51,26,3);r(P.accent,39,55,18,8)}
 door(v,P,{top:68,width:19,arch:stone});lamp(v,P,31,82);lamp(v,P,64,82);
 crates(v,P,8,84,2);crates(v,P,73,84,2);
}
function paintCourtyard(v,P){
 const {r,p,oval}=v;foundation(v,P);
 // A riad caravanserai: an open central sandstone court surrounded by three
 // ranges of roofed rooms. A solid south gate makes interaction unambiguous.
 wall(v,P,3,9,90,24,'stone');hip(v,P,2,94,2,17,P.roof);
 for(const [l,rr] of [[3,27],[69,93]]){
  wall(v,P,l,16,rr-l,73,'stone');hip(v,P,l-1,rr+1,12,37,P.roof);
  for(let y=43;y<77;y+=17)window(v,P,l+6,y,12,12,'arch');
 }
 r(tint(P.trim,.7),28,33,40,45);r(tint(P.base,1.1),30,35,36,41);
 for(let y=37;y<74;y+=6)for(let x=32;x<65;x+=6)r((x+y)%2?P.base:P.metal,x,y,4,4);
 oval(tint(P.trim,.65),48,55,10,11);oval(P.glass,48,55,8,9);r('#e9d5ac',47,53,2,4);
 for(const a of [8,72]){wall(v,P,a,76,16,15,'stone');window(v,P,a+3,78,10,8,'arch')}
 wall(v,P,27,78,42,16,'stone');gable(v,P,26,70,63,80,P.roof);door(v,P,{top:79,width:20,arch:true});
 lamp(v,P,32,86);lamp(v,P,65,86);
}
function paintDomeBuilding(v,P,kind){
 const {r,p}=v;foundation(v,P);
 wall(v,P,5,39,86,55,'stone');
 hip(v,P,4,92,22,48,tint(P.roof,.86));
 const archive=kind==='archive',shrine=kind==='shrine';
 dome(v,P,48,4,43,58,P.roof);
 // Two low wings support the central dome with carved arches.
 for(const [l,rr] of [[4,29],[68,92]]){
  wall(v,P,l,55,rr-l,38,'stone');hip(v,P,l-1,rr+1,40,55,tint(P.roof,.94));
  window(v,P,l+6,65,13,15,'arch');
 }
 window(v,P,40,50,16,14,shrine?'stained':'arch');
 if(archive){for(const a of [29,62]){banners(v,P,a,55);r(P.metal,a+1,64,5,2)}}
 else if(shrine){p(P.metal,[[45,4],[48,0],[51,4],[48,8]]);columns(v,P,30,63,66,91,4)}
 else{r(tint(P.trim,.6),30,62,36,4);for(let x=30;x<66;x+=6)r(Math.floor(x/6)%2?P.accent:P.metal,x,61,6,5)}
 door(v,P,{top:69,width:19,arch:true});lamp(v,P,31,82);lamp(v,P,66,82);
}
function paintKiln(v,P){
 const {r,p,oval}=v;foundation(v,P);
 wall(v,P,3,36,58,58,'stone');hip(v,P,2,62,7,45,P.roof);
 wall(v,P,58,41,35,53,'stone');dome(v,P,76,18,48,35,tint(P.roof,.68));
 chimney(v,P,70,7,12,28);
 window(v,P,12,52,15,18,'arch');window(v,P,29,52,12,18,'arch');
 r(tint(P.trim,.5),71,66,15,18);r('#9b5038',73,68,11,15);p('#f5b763',[[74,80],[76,72],[80,76],[84,71],[85,80]]);
 door(v,P,{top:69,width:18,arch:true});lamp(v,P,34,82);crates(v,P,9,85,2);
}
function paintSnowCabin(v,P,variant='cabin',snow=true){
 const {r,p}=v;foundation(v,P,'timber');
 const lodge=variant==='lodge'||variant==='trade';
 wall(v,P,5,43,86,50,'log');
 if(lodge){
  wall(v,P,4,48,44,44,'log');wall(v,P,48,33,44,59,'log');
  gable(v,P,2,50,12,58,tint(P.roof,.93),snow);gable(v,P,45,95,1,54,P.roof,snow);
  wall(v,P,29,57,39,36,'log');gable(v,P,27,70,35,61,tint(P.roof,1.1),snow);
 }else{
  gable(v,P,1,95,1,56,P.roof,snow);
  wall(v,P,28,54,40,38,'log');gable(v,P,25,71,31,60,tint(P.roof,1.13),snow);
 }
 chimney(v,P,77,8,10,25);if(snow)r('#edf2e8',76,7,12,3);
 for(const x of [12,72])window(v,P,x,68,13,14,'warm');
 window(v,P,42,47,12,10,'warm');
 door(v,P,{top:72,width:19});
 r(tint(P.trim,.63),4,89,88,3);if(snow)r('#dce6de',5,88,86,2);
 lamp(v,P,31,83,snow?'frost':'warm');lamp(v,P,65,83,snow?'frost':'warm');
 if(variant==='trade'){crates(v,P,5,84,2);crates(v,P,76,84,2)}
}
function paintIceArchive(v,P){
 const {r,p}=v;foundation(v,P);
 wall(v,P,4,32,88,62,'stone');
 hip(v,P,3,93,12,45,P.roof);r('#e5efeb',4,42,88,3);
 // Tall glass central reading hall and staggered stone wings.
 wall(v,P,30,21,36,69,'stone');gable(v,P,26,70,2,45,P.roof,true);
 p(tint(P.trim,.65),[[35,79],[35,48],[48,35],[61,48],[61,79]]);
 p(P.glass,[[38,77],[38,49],[48,39],[58,49],[58,77]]);r('#deefee',47,41,2,35);r(P.trim,38,62,20,1);
 for(const a of [9,74]){window(v,P,a,51,13,17,'stained');window(v,P,a,72,13,11,'arch')}
 door(v,P,{top:76,width:18,arch:true});
 lamp(v,P,31,82,'frost');lamp(v,P,65,82,'frost');
}
function paintReedHall(v,P,lodge=false){
 const {r,p}=v;foundation(v,P,'deck');
 for(const a of [8,21,73,86])r(tint(P.trim,.55),a,66,4,20);
 wall(v,P,3,39,90,43,lodge?'reed':'bamboo');
 if(lodge){curved(v,P,1,95,4,50,P.roof,true);curved(v,P,27,69,16,50,tint(P.roof,1.13),true)}
 else hip(v,P,1,95,3,48,P.roof,true);
 for(const x of [8,34,62,86]){r(tint(P.trim,.64),x,50,3,34);r(tint(P.base,1.12),x+1,51,1,32)}
 for(const x of [15,69])window(v,P,x,57,12,14,'warm');
 if(lodge){r(P.accent,39,48,18,6);moss(v,P,4,93,48,7,3)}
 r(tint(P.trim,.64),2,79,92,5);door(v,P,{top:56,bottom:83,width:19});stair(v,P,48,83,96,24);
 lamp(v,P,32,68);lamp(v,P,64,68);
}
function paintMarketVault(v,P){
 const {r,p}=v;foundation(v,P);
 wall(v,P,2,24,92,70,'stone');
 for(const [l,rr] of [[3,35],[33,65],[63,93]]){
  const m=(l+rr)/2;gable(v,P,l,rr,4,38,P.roof);p(P.base,[[l+3,39],[m,12],[rr-3,39]]);p(P.accent,[[m-3,26],[m,20],[m+3,26],[m,32]]);
  window(v,P,l+9,45,13,18,'arch');
 }
 for(const [l,rr] of [[5,32],[64,91]]){p(tint(P.trim,.57),[[l,86],[l,68],[(l+rr)/2,60],[rr,68],[rr,86]]);r(P.accent,l+4,73,rr-l-8,9);r(P.metal,l+4,84,rr-l-8,2)}
 columns(v,P,30,61,63,91,4);door(v,P,{top:69,width:22,arch:true});lamp(v,P,31,84);lamp(v,P,66,84);
}
function paintObservatory(v,P,snow=false){
 const {r,p}=v;foundation(v,P);
 wall(v,P,6,37,84,57,'stone');hip(v,P,3,93,14,47,tint(P.roof,.86));
 wall(v,P,27,24,42,69,'stone');dome(v,P,48,1,42,54,P.roof,true);
 for(const a of [8,70]){wall(v,P,a,51,18,42,'stone');window(v,P,a+3,60,12,13,'arch')}
 window(v,P,40,48,16,16,'stained');
 door(v,P,{top:70,width:20,arch:true});
 r(P.metal,31,45,34,2);lamp(v,P,32,82,snow?'frost':'warm');lamp(v,P,64,82,snow?'frost':'warm');
 if(snow){r('#ebf1ea',5,45,22,2);r('#ebf1ea',70,45,21,2);r('#edf4ec',22,40,52,2)}
}
function paintTownhouse(v,P){
 const {r,p}=v;foundation(v,P);
 // Two narrow urban facade bays with roofs at different heights.
 wall(v,P,5,24,49,70,'stone');wall(v,P,54,15,37,79,'stone');
 gable(v,P,4,55,3,31,P.roof);gable(v,P,53,92,2,25,tint(P.roof,.80));
 for(const x of [10,29,60,77]){window(v,P,x,35,10,13,'arch');window(v,P,x,54,10,13,'arch')}
 balcony(v,P,10,86,70);window(v,P,10,76,13,11,'arch');window(v,P,75,76,13,11,'arch');
 door(v,P,{top:74,width:20,arch:true});lamp(v,P,32,86);lamp(v,P,65,86);
}
function paintLighthouse(v,P){
 const {r,p}=v;foundation(v,P,'stone');
 wall(v,P,4,45,57,48,'clapboard');gable(v,P,2,65,22,55,P.roof);
 // Distinct cylindrical seafaring tower sits to the right of its cottage.
 p(tint(P.trim,.58),[[63,89],[65,26],[69,17],[86,17],[90,26],[92,89]]);
 p('#d9cfb3',[[65,88],[67,26],[71,20],[84,20],[88,26],[90,88]]);
 p('#b5a78c',[[78,20],[84,20],[88,26],[90,88],[78,88]]);
 r('#ab6656',67,34,21,11);r('#ab6656',65,59,25,11);
 r(tint(P.trim,.6),62,19,31,6);r(P.glass,66,12,23,8);for(let x=68;x<89;x+=6)r(tint(P.trim,.65),x,12,1,8);
 hip(v,P,62,93,2,13,P.roof);r(P.metal,76,1,2,5);
 window(v,P,11,62,14,15,'shutter');window(v,P,72,48,9,11,'arch');
 door(v,P,{top:68,width:18});lamp(v,P,32,82);crates(v,P,6,84,2);
}
function paintCliff(v,P,snow=false){
 const {r,p}=v;foundation(v,P);
 const dark=tint(P.trim,.66),mid=tint(P.base,.78),lite=tint(P.base,1.12);
 p(dark,[[3,90],[2,37],[8,12],[24,3],[42,10],[59,2],[77,7],[92,14],[95,42],[92,90]]);
 p(mid,[[5,88],[5,40],[13,15],[25,7],[42,14],[59,6],[77,11],[89,18],[92,43],[89,88]]);
 p(lite,[[12,20],[25,9],[42,17],[35,31],[19,36]]);
 p(dark,[[5,41],[24,30],[39,35],[26,55],[10,58]]);
 p(lite,[[58,13],[77,13],[87,25],[78,43],[61,35]]);
 p(dark,[[68,56],[86,41],[91,62],[83,81],[73,74]]);
 // Timber front section in the cliff face, with a rock arch over the door.
 wall(v,P,8,49,26,40,'clapboard');gable(v,P,7,36,33,53,P.roof,snow);
 wall(v,P,65,50,23,40,'stone');window(v,P,70,61,12,15,'warm');
 p(dark,[[29,94],[29,62],[36,48],[48,41],[60,48],[67,62],[67,94]]);
 p(tint(P.base,.72),[[33,94],[33,64],[39,52],[48,46],[57,52],[63,64],[63,94]]);
 door(v,P,{top:59,width:20,arch:true,kind:'stone'});
 window(v,P,15,61,12,12,'warm');lamp(v,P,29,80,snow?'frost':'warm');lamp(v,P,68,80,snow?'frost':'warm');
 if(snow){for(let x=8;x<85;x+=9)r('#e5ece4',x,13+x%5,7,3)}
}
export function paintSettlementBuilding(c,h,biome='',region='',index=0,lights=null){
 const plan=settlementArchitecturePlan(region,h,index);if(!plan)return false;
 const v=painter(c,h,lights),P=plan.palette,snow=region==='frostfall'||region==='skywatch'||biome==='snow',wood=region==='verdant'||region==='moonfen';
 switch(plan.style){
  case 'bell-chapel':paintBellChapel(v,P,false);break;
  case 'ice-chapel':paintBellChapel(v,P,true);break;
  case 'civic-hall':paintCivic(v,P,false);break;
  case 'civic-archive':paintCivic(v,P,true);break;
  case 'citadel':paintCitadel(v,P,false);break;
  case 'armory':paintCitadel(v,P,true);break;
  case 'forge':paintForge(v,P,snow);break;
  case 'harbor-inn':paintHarborInn(v,P,plan.index!==0,false);break;
  case 'city-inn':paintHarborInn(v,P,true,true);break;
  case 'stilt-cottage':paintStilt(v,P,{reed:region==='moonfen'});break;
  case 'round-hut':paintStilt(v,P,{reed:true,hut:true});break;
  case 'fish-wharf':paintFishWharf(v,P);break;
  case 'greenhouse':paintGreenhouse(v,P,region==='verdant');break;
  case 'canopy-lodge':paintCanopy(v,P,false);break;
  case 'split-hall':paintCanopy(v,P,true);break;
  case 'jungle-temple':paintTemple(v,P,true,false);break;
  case 'pyramid':paintTemple(v,P,false,false);break;
  case 'pyramid-shrine':paintTemple(v,P,false,true);break;
  case 'wood-watch':paintWatch(v,P,{wood:true});break;
  case 'stone-watch':paintWatch(v,P,{ice:snow});break;
  case 'witch-tower':paintWatch(v,P,{witch:true});break;
  case 'market-tents':paintMarket(v,P,{stone:region==='sunstone'});break;
  case 'market-pavilion':paintMarket(v,P,{pavilion:true,stone:region==='sunstone'||region==='highspire'});break;
  case 'courtyard':paintCourtyard(v,P);break;
  case 'domed-inn':paintDomeBuilding(v,P,'inn');break;
  case 'domed-archive':paintDomeBuilding(v,P,'archive');break;
  case 'moon-shrine':paintDomeBuilding(v,P,'shrine');break;
  case 'kiln':paintKiln(v,P);break;
  case 'snow-chalet':paintSnowCabin(v,P,'lodge',true);break;
  case 'snow-cabin':paintSnowCabin(v,P,'cabin',true);break;
  case 'snow-trade':paintSnowCabin(v,P,'trade',true);break;
  case 'caravan-inn':paintCaravanInn(v,P);break;
  case 'wood-lodge':paintSnowCabin(v,P,'lodge',false);break;
  case 'wood-cottage':paintSnowCabin(v,P,'cabin',false);break;
  case 'timber-trade':paintSnowCabin(v,P,'trade',false);break;
  case 'ice-archive':paintIceArchive(v,P);break;
  case 'thatch-hall':paintReedHall(v,P,false);break;
  case 'reed-lodge':paintReedHall(v,P,true);break;
  case 'market-vault':paintMarketVault(v,P);break;
  case 'observatory':paintObservatory(v,P,snow);break;
  case 'townhouse':paintTownhouse(v,P);break;
  case 'lighthouse':paintLighthouse(v,P);break;
  case 'cliff-lodge':paintCliff(v,P,snow);break;
  default:return false
 }
 return true;
}

// The same painter supplies the actual window centers, so night effects can
// never drift onto a roof or a doorway when facade art changes.
export function settlementWindowAnchors(h,biome,region,index){
 const anchors=[],canvas={fillRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){}};
 paintSettlementBuilding(canvas,h,biome,region,index,anchors);return anchors;
}
