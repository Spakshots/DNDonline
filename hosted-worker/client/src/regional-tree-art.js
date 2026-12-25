// Regional tree silhouettes share the existing 52x58 texture and trunk anchor.
// Only appearance changes: collision, path clearance, and depth are untouched.
const R=(c,h,x,y,w,k)=>{c.fillStyle=h;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(k))};
const hash=(x,y,s)=>((Math.imul(x+31,73856093)^Math.imul(y+61,19349663)^Math.imul(s+3,83492791))>>>0);
export function regionalTreeStyle(zone,type,tile=null){
 if(!zone)return null;
 if(zone.id==='trail:8:1'&&type==='desert'&&Array.isArray(tile)){
  // Preserve every historic tree anchor. The narrow oasis river supports
  // mature date palms and spreading acacias; only the dry dunes have cacti.
  const [x,y]=tile,d=Math.min(...(zone.water||[]).map(([a,b,w,h])=>Math.hypot(Math.max(a-x,0,x-(a+w-1)),Math.max(b-y,0,y-(b+h-1)))));
  if(d<=3)return 'oasisPalm';
  if(d<=5&&(x+y)%3===0)return 'acacia';
 }
 if(type==='palm')return zone.id==='gullrock'?'windPalm':zone.id==='emberhaven'?'datePalm':null;
 const styles={emberhaven:'olive',verdant:'kapok',sunstone:'cactus',frostfall:'snowFir',moonfen:'willow',highspire:'cypress',juniper:'juniper',lanternrest:'acacia',gullrock:'windOlive',lanternterrace:'larch',skywatch:'alpine'};
 if(styles[zone.id])return styles[zone.id];
 if(type==='pine')return zone.biome==='snow'?'snowFir':zone.biome==='pine'?'larch':'juniper';
 if(type==='willow')return 'willow';
 if(type==='jungle')return 'kapok';
 if(type==='desert')return 'cactus';
 return null;
}
const P={
 olive:['#264e3d','#3b6349','#6e8c62','#9ba97a'],
 windOlive:['#304e42','#4d7460','#81977a','#b3b798'],
 kapok:['#184f3d','#25694d','#4a8b53','#80ad55'],
 willow:['#264b42','#3d6a52','#608763','#87a979'],
 cypress:['#254c43','#386954','#598d6b','#84a67a'],
 juniper:['#294f45','#3b6d50','#668966','#94ae79'],
 acacia:['#44583a','#657a43','#91a45b','#bdc67a'],
 larch:['#3a5142','#587850','#809b58','#acba73'],
 snowFir:['#304d55','#4c7278','#9bb8b6','#e1eae1'],
 alpine:['#354f54','#577a79','#b0c7bb','#ecf0e2'],
};
export function paintRegionalTree(c,x,y,style,seed=7){
 if(!style)return false;
 let mirror=style==='windOlive'||style==='windPalm'?1:seed%2?1:-1;
 const b=(h,a,v,w,k)=>R(c,h,x+(mirror===-1?-a-w:a),y+v,w,k);
 const wood='#69553e',bark='#927653',lit='#c09d69';
 const trunk=(a,top,w=5)=>{b(wood,a,top,w,-top+1);b(bark,a+1,top+2,Math.max(1,w-2),-top-3);b(lit,a+1,top+3,1,-top-4)};
 // Small stepped clusters use a deterministic irregular canopy mask, rather
 // than huge randomly scattered blocks. Branches use the same foot anchor.
 const cluster=(cx,cy,rx,ry,p,s=0)=>{
  for(let v=-ry;v<=ry;v+=2)for(let a=-rx;a<=rx;a+=2){
   const h=hash(a+cx,v+cy,seed+s),d=(a/rx)**2+(v/ry)**2;
   if(d>1.04||(d>.80&&h%5===0))continue;
   const edge=v>ry*.46||a>rx*.62;
   const shade=edge?0:v< -ry*.45?2:h%9===0?3:h%3===0?2:1;
   b(p[shade],cx+a,cy+v,2,2);
  }
 };
 const tier=(cy,top,width,p,snow=false)=>{
  for(let v=top;v<=cy;v+=2){
   const h=Math.max(1,Math.floor((v-top)/(cy-top)*width/2)*2);
   b(p[0],-h,v,h*2,2);
   if(h>2){
    b(p[1],-h+2,v,h*2-4,2);
    // Broken horizontal boughs and a left-facing lit facet.
    if((v-top)%6<2)b(p[0],0,v,Math.max(2,h-2),1);
    b(snow?p[1]:p[2],-h+2,v,Math.max(2,h-3),1);
    if(!snow&&(v-top)%6===2)b(p[3],-h+3,v,Math.min(3,h-2),1);
   }
   if(snow&&h>=6&&((v-top)%8===4||v>=cy-3)){
    b(p[2],-h+2,v,Math.max(2,h*2-6),2);
    b(p[3],-h+3,v,Math.max(2,h-3),1);
    if((v-top)%8===4)b(p[3],h-6,v,3,1);
   }
  }
  // Separate hanging boughs at the tip of each layer instead of one flat triangle.
  b(p[0],-width,cy+1,width*2,2);
  if(width>8){b(p[0],-width+3,cy+3,5,1);b(p[0],width-8,cy+3,5,1)}
 };
 if(style==='datePalm'||style==='windPalm'||style==='oasisPalm'){
  const windy=style==='windPalm',oasis=style==='oasisPalm',lean=windy?9:oasis?4+seed%3:3;
  b(oasis?'#a48b5d':'#355344',-12,0,25,3);
  for(let i=0;i<8;i++){const a=Math.floor(i*lean/8)-3,v=-i*4;b(wood,a,v-4,6,5);b(bark,a+1,v-3,4,3);b(lit,a+2,v-4,3,1)}
  const p=['#2d5845','#397d54','#73a56b','#9dbb78'];
  // Articulated folded fronds, serrated leaflets and a compact integrated crown.
  for(const [dx,dy,len] of [[-1,-.15,20],[-.8,-.65,15],[-.3,-1,12],[.35,-1,11],[.85,-.7,14],[1,-.05,15],[.85,.48,13],[-.65,.5,14]]){
   for(let k=0;k<len;k+=2){const a=Math.round(lean+dx*k),v=Math.round(-33+dy*k+k*k/75);
    if(a<-23||a>22||v<-49)continue;b(p[0],a-1,v,4,3);b(p[1],a,v-1,3,2);if(k%4===2)b(p[2],a,v+1,2,3)}
  }
  b('#93754b',lean-2,-32,5,5);b('#d0ad64',lean-1,-30,2,3);
  if(oasis){for(const [a,v] of [[-4,-27],[-1,-26],[3,-27],[5,-29]]){b('#8c5034',lean+a,v,3,4);b('#d69b50',lean+a,v,2,2);b('#ecc580',lean+a,v,1,1)}}
  return true;
 }
 if(style==='cactus'){
  const p=['#416245','#5d8852','#92ad6d','#ccce8a'];
  b('#a88a5a',-11,1,22,2);
  const tall=27+seed%8;
  b(p[0],-4,-tall,8,tall+1);b(p[1],-3,-tall+1,6,tall-1);b(p[2],-2,-tall+3,2,tall-4);
  for(const [a,h] of [[-12,17+seed%5],[8,20-(seed%4)]]){
   b(p[0],a,-h,5,h-8);b(p[1],a+1,-h+1,3,h-9);
   b(p[0],Math.min(a,0),-11,Math.abs(a)+4,5);b(p[1],Math.min(a,0)+1,-10,Math.abs(a)+2,2);
  }
  for(let v=-tall+3;v<-4;v+=5)b(p[3],-1,v,1,1);
  if(seed%3===0){b('#9b4c46',-3,-tall-3,6,3);b('#e6a467',-1,-tall-4,3,2)}
  return true;
 }
 const p=P[style];if(!p)return false;
 b('#28443866',-16,0,32,4);
 if(['snowFir','larch','alpine'].includes(style)){
  const low=style==='alpine',snow=style!=='larch';
  trunk(-2,low?-19:-25);
  const layers=low?[[ -4,-22,18],[-13,-33,13],[-24,-42,8]]:[[-5,-23,20],[-15,-32,15],[-25,-41,11],[-34,-49,6]];
  for(const [end,start,w] of layers)tier(end,start,w,p,snow);
  return true;
 }
 if(style==='cypress'){
  trunk(-2,-16,4);
  cluster(0,-28,8,20,p,4);cluster(-3,-23,5,15,p,7);cluster(3,-30,5,13,p,2);
  return true;
 }
 if(style==='juniper'){
  trunk(-2,-23,5);b(wood,-9,-20,8,3);b(wood,3,-25,7,3);
  cluster(-7,-23,11,10,p,3);cluster(8,-28,12,13,p,7);cluster(-1,-37,9,10,p,6);
  for(const [a,v] of [[-11,-29],[7,-35],[0,-42],[13,-25]])b('#889eaa',a,v,2,2);
  return true;
 }
 if(style==='olive'||style==='windOlive'){
  const wind=style==='windOlive',a=wind?4:0;
  trunk(-3,-19,7);b(wood,-7,-22,9,5);b(bark,-8,-24,4,5);b(wood,3,-25,10,4);
  if(wind)b(wood,0,-29,11,13);
  cluster(a-8,-25,12,10,p,1);cluster(a+7,-30,13,11,p,5);cluster(a-1,-36,12,8,p,7);
  for(const [j,k] of [[-12,-24],[-4,-32],[4,-25],[10,-34]])b('#b4b89a',a+j,k,2,1);
  return true;
 }
 if(style==='acacia'){
  trunk(-2,-23,5);b(wood,-10,-26,11,4);b(wood,1,-28,13,3);b(bark,-10,-28,3,4);b(bark,11,-31,3,5);
  cluster(-11,-31,12,6,p,5);cluster(11,-33,12,7,p,8);cluster(0,-38,14,7,p,1);
  return true;
 }
 if(style==='willow'){
  trunk(-3,-31,6);b(wood,-10,-27,11,4);b(wood,2,-30,10,4);
  cluster(-10,-32,12,10,p,8);cluster(9,-34,12,10,p,5);cluster(0,-39,15,9,p,1);
  for(let i=0;i<9;i++){const a=-19+i*4,h=7+hash(a,0,seed)%11,v=-26+hash(a,1,seed)%6;
   b(p[0],a,v,2,h);b(p[2],a,v+2,1,h-3);b(p[1],a+1,v+5,1,h-4)}
  return true;
 }
 if(style==='kapok'){
  trunk(-4,-38,8);b(wood,-10,-4,8,5);b(bark,3,-6,7,7);
  b(wood,-14,-32,13,4);b(wood,2,-34,14,4);
  cluster(-13,-32,10,9,p,5);cluster(12,-35,11,9,p,8);cluster(0,-42,16,7,p,4);
  for(const [a,v] of [[-15,-27],[-9,-25],[12,-28],[18,-30]]){b(p[1],a,v,2,8+seed%5);b(p[2],a,v+2,1,5)}
  return true;
 }
 return false;
}
