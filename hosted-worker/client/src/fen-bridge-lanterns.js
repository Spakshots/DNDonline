import {bridgePixels,bridgeArchitecture} from './bridge-architecture.js';
// The actual lantern inlays on Lantern Fen's wooden bridge become living
// lights at dusk. Reflection strips only appear on nearby non-bridge water.
const has=(rects,x,y)=>rects?.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);
const wet=(z,x,y)=>{const tx=Math.floor(x/16),ty=Math.floor(y/16);return !!has(z.water,tx,ty)&&!has(z.bridges,tx,ty)};
export function fenBridgeLanternPlan(z){
 if(z?.id!=='trail:2:2'||bridgeArchitecture(z)?.kind!=='lantern')return null;
 const lights=[];
 for(const rect of z.bridges||[]){
  const [tx,ty,w,h]=rect,midY=(ty+h/2)*16;
  const cores=(bridgePixels(z,rect)||[]).filter(q=>q.color==='#f7dfa2');
  for(const [index,core] of cores.entries()){
   const x=core.x+core.w/2,y=core.y+core.h/2,sign=y<midY?-1:1,edge=sign<0?ty*16:(ty+h)*16,reflection=[];
   // Only the lamp's matching water column, outside the deck, may reflect.
   for(let k=0;k<6;k++){
    const yy=Math.round(edge+(sign<0?-2:1)+sign*k*4),start=Math.round(x-3-k*.22),width=6+Math.floor(k/2);
    if([start,start+width-1].every(a=>[yy,yy+1].every(b=>wet(z,a,b))))reflection.push({x:start,y:yy,w:width,h:2,k});
   }
   lights.push({core,x,y,phase:index*1.9,reflection,bounds:{x:tx*16,y:ty*16,w:w*16,h:h*16}});
  }
 }
 return lights.length?{lights}:null;
}
export function fenBridgeLanternFrame(plan,time,phase='day',weather='clear',reduced=false){
 if(!plan||!Number.isFinite(time)||!['evening','night'].includes(phase))return [];
 const dark=phase==='night',storm=weather==='storm'||weather==='rain',mist=weather==='mist',t=reduced?800:time,visibility=storm?.60:1,out=[];
 for(const a of plan.lights){
  const osc=.6+.4*Math.sin(t*.0032+a.phase)**2,alpha=(dark?1:.65)*visibility;
  const core=(col,opacity,x,y,w,h)=>{
   // Keep the halo local to each inset lantern on the existing deck.
   const {bounds:b}=a,l=Math.max(b.x,Math.round(x)),r=Math.min(b.x+b.w,Math.round(x+w)),u=Math.max(b.y,Math.round(y)),d=Math.min(b.y+b.h,Math.round(y+h));
   if(r>l&&d>u)out.push({kind:'light',x:l,y:u,w:r-l,h:d-u,color:col,alpha:opacity*alpha});
  };
  const spread=mist?2:0;
  core(0xe2a96f,.09*(mist?1.5:1)*osc,a.x-8-spread,a.y-3-spread,16+spread*2,6+spread*2);
  core(0xf1bc79,.14*osc,a.x-5,a.y-5,10,10);
  core(0xffd38a,.28*osc,a.x-3,a.y-3,6,6);
  core(0xffedbb,.80+.18*osc,a.core.x,a.core.y,a.core.w,a.core.h);
  for(const q of a.reflection){
   const wave=.45+.55*Math.sin(t*.0028+a.phase+q.k*1.3)**2,width=Math.max(2,Math.floor(q.w*wave)),x=q.x+Math.floor((q.w-width)/2);
   out.push({kind:'reflection',x,y:q.y,w:width,h:1,color:q.k%2?0xd7ad9a:0xffcf91,alpha:alpha*(.48-q.k*.055)*osc});
  }
 }
 return out;
}
export function paintFenBridgeLanterns(g,plan,time,phase,weather,reduced){
 const frame=fenBridgeLanternFrame(plan,time,phase,weather,reduced);
 for(const q of frame){g.fillStyle(q.color,q.alpha);g.fillRect(q.x,q.y,q.w,q.h)}
 return frame.length;
}
