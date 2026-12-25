// Shallow rock pools animate without expanding the actual blocked ocean tiles.
const R=(c,col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
// Tiny shore crabs emerge from the lower rock rim during low tide, pausing
// midway before retreating. They never overlap the collectible at the top.
export function tideCrabPose(pool,tide,now=0,reduced=false){
 if(!tide?.low||!['western-shell','east-glass'].includes(pool.id))return null;
 const east=pool.id==='east-glass',period=east?23000:19700,offset=east?7700:2100;
 const age=((now+offset)%period+period)%period;
 if(!reduced&&age>=10800)return null;
 const t=reduced?.5:age/10800,pauses=t<.15?0:t<.43?(t-.15)/.28*.55:t<.65?.55:.55+(t-.65)/.35*.45;
 const side=east?-1:1,x=pool.x+side*(-10+20*pauses),y=pool.y+3+Math.sin(pauses*Math.PI)*2;
 return {x,y,side,step:reduced?0:Math.floor(age/145)%2,body:east?'#a57d56':'#b66a42',claw:east?'#d1a87b':'#e29b65'};
}
function paintTideCrab(c,pool,tide,now,reduced){
 const p=tideCrabPose(pool,tide,now,reduced);if(!p)return;
 const {x,y,body,claw,step}=p;
 R(c,'#75533c',x-4,y-1,8,3);R(c,body,x-3,y-2,6,4);R(c,claw,x-2,y-2,4,1);
 for(const sign of [-1,1]){
  R(c,'#805a40',x+sign*3-1,y+1,2,2+step);R(c,'#805a40',x+sign*5-1,y+step,2,1);
  R(c,claw,x+sign*5-1,y-3,2,2);R(c,body,x+sign*4-1,y-1,2,1);
  R(c,'#3b3734',x+sign*2,y-3,1,1);
 }
}
export function paintTidepool(c,pool,tide,now=0,reduced=false,available=true){
 const x=pool.x,y=pool.y-3,level=tide.level,t=reduced?0:now/1000,rx=18,ry=10;
 for(let j=-ry;j<=ry;j+=2){const w=Math.floor(rx*Math.sqrt(Math.max(0,1-(j/(ry+1))**2)));R(c,'#928d76',x-w-2,y+j,w*2+4,2);R(c,'#b3a88a',x-w,y+j,w*2,1)}
 // A smooth tide raises the visible waterline inside the fixed rock shape.
 const rr=7+level*9,hh=3+level*6;
 for(let j=-hh;j<=hh;j+=2){const w=Math.max(1,Math.round(rr*Math.sqrt(Math.max(0,1-(j/(hh+1))**2))));R(c,level>.7?'#57989a':'#83b9b3',x-w,y+j,w*2,2);if(j%4<2)R(c,level>.7?'#8dc3bd':'#a7d0bf',x-w+1,y+j,w,1)}
 for(const [dx,dy,w,h] of [[-14,-4,6,4],[12,-6,7,5],[-6,7,7,4],[5,-8,7,3],[14,4,5,4]]){R(c,'#817d6b',x+dx,y+dy,w,h);R(c,'#c5baa0',x+dx,y+dy,w-1,1)}
 const ripple=level*.9+(.5+.5*Math.sin(t*.9))*3;
 for(let i=0;i<4;i++){const dx=-rr+2+((i*7+t*.9)%(rr*2-3));R(c,'#c2e1d0',x+dx,y-2+i%2*3,3+Math.round(ripple),1)}
 paintTideCrab(c,pool,tide,now,reduced);
 if(tide.low&&available){
  if(pool.item==='pearl-shell'){R(c,'#bca8ac',x-7,y-6,8,5);R(c,'#f5e3c6',x-6,y-8,6,3);R(c,'#d8bfd4',x-4,y-6,2,5);R(c,'#fdf1d5',x-3,y-7,2,2)}
  else{R(c,'#4d9795',x+5,y-7,6,5);R(c,'#a7ded0',x+6,y-7,4,2);R(c,'#d5f0d8',x+6,y-5,2,2)}
  if(reduced||Math.sin(t*1.8+pool.x*.1)>.38){const sx=x+(pool.item==='pearl-shell'?-3:8),sy=y-8;R(c,'#f5f3d5',sx-2,sy,5,1);R(c,'#f5f3d5',sx,sy-2,1,5)}
 }
}
