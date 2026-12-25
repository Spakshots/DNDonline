// Decorative harbor vessels and gulls, kept outside the collision map and
// real ferry boarding routes. Emberhaven is a trade port, Gullrock a fishery.
const mod=(x,n)=>(x%n+n)%n,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const SPECS={
 emberhaven:{boats:[{kind:'merchant',x:[256,282],y:435,period:19000,phase:.14,dir:1},{kind:'skiff',x:[373,403],y:406,period:23000,phase:.42,dir:-1}],gulls:3},
 // Fishers approach the eastern cove beyond the outer arch, never passing
 // through its limestone crown or narrow stone feet.
 gullrock:{boats:[{kind:'fishing',x:[540,590],y:416,period:31000,phase:.38,dir:-1}],gulls:2}
};
export function harborLifePlan(zone,time,phase='day',weather='clear',reduced=false){
 const spec=SPECS[zone];if(!spec||!Number.isFinite(time))return null;
 const night=phase==='night',severe=['storm','blizzard','dust'].includes(weather),mist=weather==='mist'||weather==='rain';
 const boats=spec.boats.map((b,i)=>{
  const q=reduced?.5:mod(time/b.period+b.phase,1),width=b.x[1]-b.x[0],side=q<.5?b.dir:-b.dir;
  const f=(1-Math.cos(q*Math.PI*2))*.5,x=b.x[0]+width*(b.dir>0?f:1-f),bob=reduced?0:Math.round(Math.sin(time*.0021+i*2.41)*1.5);
  return {...b,x,y:b.y+bob,side,night,alpha:severe?.45:mist?.72:1,motion:reduced?0:time}
 });
 const gulls=[];if(!severe&&!night&&!reduced){
  // A small flock crosses the harbor irregularly, then disappears for a
  // quiet stretch. Their real recorded calls come from the existing mixer.
  const cycle=zone==='emberhaven'?37000:49000,active=zone==='emberhaven'?12500:9200;
  const t=mod(time+(zone==='gullrock'?13000:2000),cycle);
  if(t<active)for(let i=0;i<spec.gulls;i++){
   const q=clamp((t-i*720)/active,0,1),side=zone==='emberhaven'?1:-1,x=side>0?18+604*q:622-604*q,y=(zone==='gullrock'?403:380)+i*9+Math.round(Math.sin(q*Math.PI*2+i*1.4)*8);
   const alpha=clamp(Math.min(q*14,(1-q)*14),0,1)*(mist?.6:.9);
   if(alpha>0.02)gulls.push({x,y,side,alpha,wing:Math.round(3*Math.sin(time*.010+i*1.6))})
  }
 }
 return {boats,gulls}
}
export function paintHarborLife(g,zone,time,phase,weather,reduced=false){
 const plan=harborLifePlan(zone,time,phase,weather,reduced);if(!plan)return null;
 const r=(color,a,x,y,w,h)=>{if(w<=0||h<=0)return;g.fillStyle(color,a);g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
 for(const b of plan.boats){
  const {x,y,side,alpha,night}=b,large=b.kind==='merchant',fishing=b.kind==='fishing',w=large?28:fishing?22:17;
  const box=(col,dx,dy,width,height,a=alpha)=>r(col,a,x+(side>0?dx:-dx-width),y+dy,width,height);
  // Narrow water wake, painted underneath the hull.
  for(let j=0;j<4;j++)box(0xd0e4cd,-w/2-7-j*4,-1+j%2*3,5,1,alpha*(.44-j*.08));
  box(0x2c4a4c,-w/2+1,-2,w-2,5,alpha*.55);
  box(night?0x544538:0x85583a,-w/2,-4,w,4);box(night?0x675845:0xb88856,-w/2+2,-5,w-4,2);
  box(0x6b4d38,-w/2+2,0,w-4,2);box(0x473f37,w/2-3,-7,2,4);
  if(large){
   box(0x6c5241,-3,-21,2,17);
   for(let row=0;row<15;row++){const span=Math.round(4+row*.58);box(night?0xadb6ad:0xe9d9b3,0,-20+row,span,1)}
   for(let row=0;row<12;row++){const span=Math.round(2+row*.5);box(night?0x8e9f9b:0xd9c496,-2-span,-17+row,span,1)}
   box(0x9f5551,-1,-22,7,3)
  }else if(fishing){
   box(0x7a6a4e,0,-12,2,8);box(0xb29c67,-8,-8,6,2);box(0x9a875b,-9,-6,8,1);box(0xa3b8a6,3,-10,2,2);box(0x809c85,5,-9,2,6)
  }else{box(0x5c4c3e,0,-9,2,5);box(0xb3aa8d,-3,-8,5,3)}
  if(night){const lx=large?9:-5;box(0xfbd488,lx,-8,2,3,.92*alpha);box(0xd9a75c,lx-2,-8,6,3,.20*alpha);for(let k=0;k<4;k++)box(0xe5c782,lx-2-k%2,k*2+3,3+k%2*3,1,alpha*(.23-k*.036))}
 }
 for(const q of plan.gulls){const {x,y,alpha,wing,side}=q;
  r(0x506d73,alpha*.46,x-3,y+7,8,1);
  r(0xe7e6d6,alpha,x-2,y,5,2);r(0xb7c4be,alpha,x-7,y-wing,5,2);r(0xb7c4be,alpha,x+3,y-wing,5,2);
  r(0x54666a,alpha,x-8,y-wing,2,2);r(0x54666a,alpha,x+7,y-wing,2,2);r(0xd2ad75,alpha,x+(side>0?3:-4),y+1,1,1)
 }
 return plan;
}
