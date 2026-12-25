// Existing collision-matched water tiles get different currents and features.
// Every primitive is clipped to a non-bridge water tile. Cosmetic only.
const S=16;
const PROFILES=Object.freeze({
 'trail:0:1':{kind:'cascade',color:0xd9f4e5,water:0x80c0bf,speed:.012,density:2},
 'trail:0:2':{kind:'pool',color:0xb2e4d0,water:0x4f9a8d,speed:.003,density:4},
 'trail:1:1':{kind:'pebbles',color:0xe0c2a3,water:0x9caa95,speed:.005,density:3},
 'trail:2:1':{kind:'lilies',color:0xd9dec0,water:0x73967b,speed:.002,density:2},
 'trail:2:2':{kind:'fen',color:0xbca9df,water:0x729b9a,speed:.002,density:3},
 'trail:3:1':{kind:'shoals',color:0xe2f2db,water:0x8faaa9,speed:.007,density:3},
 'trail:3:2':{kind:'ice',color:0xe1f5ef,water:0x99ccd5,speed:.003,density:3},
 'trail:4:1':{kind:'copper',color:0xe9d0a0,water:0x9dba9a,speed:.004,density:4},
 'trail:5:1':{kind:'rapids',color:0xf2f4e1,water:0x86c5bf,speed:.018,density:2},
 'trail:5:2':{kind:'petals',color:0xd9a2b1,water:0x94c7a7,speed:.004,density:4},
 'trail:7:1':{kind:'gold',color:0xf0d8a3,water:0x9cc9bc,speed:.006,density:3},
 'trail:8:1':{kind:'oasis',color:0xc6eddb,water:0x7ee2da,speed:.002,density:3},
 'trail:9:1':{kind:'boulders',color:0xd8ead7,water:0x91b7b0,speed:.009,density:3}
});
const hash=(x,y)=>((Math.imul(x+313,73856093)^Math.imul(y+137,19349663))>>>0);
const mod=(x,n)=>(x%n+n)%n;
const contained=(rects,x,y)=>rects?.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);
export function riverIdentityPlan(z){
 const spec=PROFILES[z?.id];if(!spec||!z.water?.length)return null;
 const cells=[];for(const [a,b,w,h] of z.water)for(let x=a;x<a+w;x++)for(let y=b;y<b+h;y++)if(!contained(z.bridges,x,y))cells.push({x,y,h:hash(x,y),bank:spec.kind==='oasis'?[-1,1].find(d=>!contained(z.water,x+d,y)&&!contained(z.bridges,x+d,y)&&x+d>=0&&x+d<40)||0:0});
 const xs=cells.map(c=>c.x),ys=cells.map(c=>c.y),horizontal=Math.max(...xs)-Math.min(...xs)>Math.max(...ys)-Math.min(...ys);
 const axis=c=>horizontal?c.x:c.y,along=cells.map(axis),lo=Math.min(...along),hi=Math.max(...along);
 const center=lo+Math.floor((hi-lo)*.24);
 return {...spec,horizontal,cascadeAt:center,cells:cells.filter(c=>c.h%spec.density===0||spec.kind==='cascade'&&Math.abs(axis(c)-center)<=1||spec.kind==='oasis'&&c.bank&&c.h%4===0)};
}
export function riverIdentityFrame(plan,time,phase='day',weather='clear',reduced=false){
 if(!plan||!Number.isFinite(time))return [];
 const dark=phase==='night',storm=weather==='storm'||weather==='rain',visibility=dark?.64:storm?.82:1,t=reduced?0:time,rows=[];
 const emit=(c,color,alpha,x,y,w,h)=>{
  const px=Math.max(0,Math.min(S,Math.round(x))),py=Math.max(0,Math.min(S,Math.round(y))),ww=Math.min(S-px,Math.ceil(w)),hh=Math.min(S-py,Math.ceil(h));if(ww>0&&hh>0)rows.push({x:c.x*S+px,y:c.y*S+py,w:ww,h:hh,color,alpha:Math.max(0,Math.min(1,alpha*visibility))})
 };
 for(const c of plan.cells){
  const h=c.h>>>8,k=plan.kind,flow=mod(t*plan.speed+h%13,12),a=.35+.20*Math.sin(t*.002+(h%17))**2;
  const along=(col,opacity,u,v,w,h)=>plan.horizontal?emit(c,col,opacity,u,v,w,h):emit(c,col,opacity,v,u,h,w);
  if(k==='cascade'&&Math.abs((plan.horizontal?c.x:c.y)-plan.cascadeAt)<=1){
   // One broken rock lip, not a repetitive striped fence. Fast foam streaks
   // are carried downstream into the next tile; the upper flow is calmer.
   const edge=(plan.horizontal?c.x:c.y)-plan.cascadeAt,offset=h%3;
   if(edge===0){along(0x386a78,.82,2+offset,0,3,16);along(0x749ba0,.63,5+offset,1,2,14);along(plan.color,.95,7+offset,0,3,16);along(0xb0e7de,.62,10+offset,1,4,14)}
   else if(edge>0){for(let i=0;i<4;i++)along(plan.color,.3+.3*Math.sin(t*.003+i+h%7)**2,mod(flow+i*3,10),2+i*4,5,1)}
   else {along(plan.water,.5,mod(flow,7),3+h%8,7,1);along(plan.color,.35,mod(flow+4,11),10,4,1)}
   continue;
  }
  if(k==='rapids'){
   for(let j=0;j<3;j++)along(plan.color,a+.20,mod(flow+j*4,10),2+j*5,5,1);
   if(h%5===0){emit(c,0x587b77,.86,7,6,6,5);emit(c,0xb0d2c1,.73,6,5,7,2);along(0xf1ecce,.65,11,6,4,2)}
   continue;
  }
  if(k==='ice'){
   if(h%4===0){emit(c,0x94bfca,.89,3,4,9,7);emit(c,0xb8e2e4,.95,4,3,7,5);emit(c,0xeff7e9,.88,5,3,5,1);emit(c,0x78a9bd,.65,4,9,6,1)}
   else along(plan.color,a,flow,3+h%8,3,1);
   continue;
  }
  if(k==='lilies'||k==='fen'){
   if(h%3!==0){const x=3+h%4,y=4+(h>>>5)%4;emit(c,0x416e58,.95,x,y+3,8,3);emit(c,0x799960,.97,x+1,y+1,6,4);emit(c,0x94ad77,.90,x+2,y,3,2);emit(c,0x4a715c,.8,x+5,y+1,2,2);
    if(h%7===0){emit(c,k==='fen'?0xc3abd6:0xe5b3b7,.93,x+2,y-2,4,3);emit(c,0xf4d7a8,.92,x+3,y-2,2,1)}}
   else along(dark&&k==='fen'?0xceb8e8:plan.water,a,flow,7,3,1);
   continue;
  }
  if(['pebbles','shoals','boulders','copper'].includes(k)&&h%3===0){
   const col=k==='copper'?0xb9845f:k==='pebbles'?0xb8a68b:0x829593,w=k==='boulders'?9:6;
   emit(c,0x4f7777,.85,5,7,w,5);emit(c,col,.88,4,5,w,5);emit(c,plan.color,.73,5,4,w-2,2);along(plan.color,a,11,9,4,1);
  }else if(k==='petals'&&h%3===0){
   along(plan.color,.8,flow,5,3,2);along(0xf1d4b2,.83,flow+2,4,2,1);
  }else if(k==='oasis'){
   for(let i=0;i<2;i++)along(plan.water,.30+.15*Math.sin(t*.001+i)**2,mod(flow+i*6,7),4+i*7,7,1);
   if(h%7===0)along(0xe4dfac,.7,1,7,6,1);
   // Tiny bankside reed fans ripple from the wet edge of the tile,
   // with submerged stems and warm seed heads. Never on the bridge.
   if(c.bank&&c.h%4===0){
    const x=c.bank<0?1:14,dir=-c.bank,y=3+h%6,sway=reduced?0:Math.round(Math.sin(t*.002+h%11));
    emit(c,0x436a59,.68,x-1,y,3,8);
    for(let i=0;i<3;i++){
     const a=x+dir*i,b=y+i*2;
     emit(c,0x629a65,.87,a,b,1,5);
     emit(c,0xb7c38b,.86,a+sway,b-1,1,2);
    }
   }
  }else{
   along(plan.water,.35,mod(flow,8),4+h%5,6,1);
   along(plan.color,a,mod(flow+4,11),8+h%4,4,1);
   if(k==='gold'&&h%5===0)along(0xe9c47a,dark?.32:.6,3,2,5,1);
  }
 }
 return rows;
}
export function paintRiverIdentity(g,plan,time,phase,weather,reduced=false,project=null){
 const rows=riverIdentityFrame(plan,time,phase,weather,reduced);
 for(const q of rows){g.fillStyle(q.color,q.alpha);if(project)g.fillPoints([project(q.x,q.y),project(q.x+q.w,q.y),project(q.x+q.w,q.y+q.h),project(q.x,q.y+q.h)],true);else g.fillRect(q.x,q.y,q.w,q.h)}
 return rows.length;
}
