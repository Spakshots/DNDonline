// Render distinct, low-contrast ground surfaces beneath all scenery and
// combatants. Pixel-scale marks are cached with the rest of the terrain.
// The scene remains decorative: no unseen obstacles or gameplay changes.
const W=320,H=224;
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
function stroke(c,pts,color,alpha,width=1){
 c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=width;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.stroke();
}
function shape(c,pts,color,alpha){
 c.globalAlpha=alpha;c.fillStyle=color;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fill()
}
function pixel(c,x,y,w,h,color,alpha){c.globalAlpha=alpha;c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),w,h)}
function spot(c,x,y,s,deep,edge){
 const pts=[[-10,1],[-7,-4],[-1,-6],[8,-4],[12,0],[6,4],[-5,5]].map(([a,b])=>[x+a*s,y+b*s]);
 shape(c,pts,deep,.36);stroke(c,pts.slice(0,5),edge,.28)
}
export function paintBattleFloorDetail(c,theme,seed){
 const r=rng((seed^0xc71e5a39)>>>0);
 c.save();
 try{
  if(theme==='forest'||theme==='jungle'){
   const jungle=theme==='jungle',colors=jungle?['#73864c','#3e764b','#a1a85c']:['#8d7950','#72704b','#a79764'];
   for(let i=0;i<75;i++){
    const x=5+r()*(W-10),y=18+r()*(H-24),s=1+r()*2,angle=r()*6.28,dx=Math.cos(angle)*s,dy=Math.sin(angle)*s;
    shape(c,[[x-dx,y-dy],[x-dy*.65,y+dx*.65],[x+dx,y+dy],[x+dy*.65,y-dx*.65]],colors[i%3],.21+r()*.11);
    if(i%6===0)stroke(c,[[x-dx*1.8,y-dy*1.8],[x,y],[x+dx*1.8,y+dy*1.8]],colors[1],.29);
   }
   for(let i=0;i<9;i++){
    const side=i%2?1:-1,x=side>0?W-8:8,y=36+i*21,pts=[[x,y],[x-side*13,y-4],[x-side*27,y+2],[x-side*(jungle?47:36),y+8]];
    stroke(c,pts,'#182920',.64,jungle?3:2);stroke(c,pts,colors[0],.39,1);
    if(jungle)stroke(c,[pts[1],[x-side*23,y-12],[x-side*35,y-15]],colors[1],.34);
   }
  }else if(theme==='desert'){
   // Fine dune contour ripples, elongated in the prevailing wind.
   for(let i=0;i<42;i++){
    const x=12+r()*(W-40),y=15+r()*(H-23),l=12+r()*23;
    stroke(c,[[x,y],[x+l*.25,y-2],[x+l*.63,y-3],[x+l,y-1]],'#e0b57d',.29);
    stroke(c,[[x+2,y+2],[x+l*.45,y],[x+l,y+1]],'#3f3129',.30);
   }
  }else if(theme==='snow'){
   // Packed blue ice with powder drifts and shallow fractured crust.
   for(let i=0;i<25;i++){
    const x=7+r()*(W-15),y=13+r()*(H-18),s=.5+r()*1.1;
    shape(c,[[x-13*s,y-2],[x-5*s,y-7*s],[x+8*s,y-5*s],[x+16*s,y+1],[x+6*s,y+5*s],[x-8*s,y+3*s]],'#c1dadd',.12+r()*.10);
    stroke(c,[[x-11*s,y-2],[x-5*s,y-7*s],[x+8*s,y-5*s]],'#eef7ed',.24);
   }
   for(let i=0;i<12;i++){
    const x=15+r()*290,y=18+r()*186;
    stroke(c,[[x-9,y-4],[x-3,y],[x+3,y-2],[x+9,y+3]],'#263f4b',.35);stroke(c,[[x-2,y+1],[x+3,y+5],[x+10,y+4]],'#d0e2de',.20);
   }
  }else if(theme==='cave'||theme==='storm'){
   // Mineral seams in the Crystal Deep; obsidian fissures in the Caldera.
   const cave=theme==='cave',dark=cave?'#151422':'#201a27',edge=cave?'#8f79ac':'#a65d4c',glint=cave?'#d0baff':'#eaa76c';
   for(let i=0;i<15;i++){
    const x=10+r()*300,y=12+r()*200,angle=r()*Math.PI*2,scale=.55+r()*.7,cos=Math.cos(angle),sin=Math.sin(angle),count=3+Math.floor(r()*5);
    const transform=(a,b)=>[x+scale*(a*cos-b*sin),y+scale*(a*sin+b*cos)];
    const points=Array.from({length:count},(_,j)=>transform((j/(count-1)-.5)*(22+r()*18),(r()-.5)*12));
    stroke(c,points,dark,.49,2);stroke(c,points,edge,.36,1);
    const branch=1+Math.floor(r()*(count-2)),p=points[branch],b=transform((branch/(count-1)-.5)*30+7,(r()>.5?1:-1)*(9+r()*7));
    stroke(c,[p,[(p[0]+b[0])/2+2,(p[1]+b[1])/2-2],b],dark,.38,1);
    if(i%2===0){pixel(c,p[0],p[1],1,1,glint,.56);pixel(c,p[0]+2,p[1]+1,1,1,glint,.27)}
   }
  }else if(theme==='swamp'||theme==='coast'){
   const swamp=theme==='swamp';
   for(let i=0;i<25;i++){
    const x=12+r()*228,y=18+r()*195,s=.55+r()*.9;
    if(swamp)spot(c,x,y,s,'#123c34','#88a16a');
    else{
     stroke(c,[[x-13*s,y+1],[x-4*s,y-1],[x+7*s,y],[x+14*s,y+2]],'#96b0a0',.23);pixel(c,x+4*s,y+3,2,1,'#ae9a78',.36);
    }
    if(i%3===0)pixel(c,x,y+2,1,2,swamp?'#77945a':'#d5c3a0',.35);
   }
  }else if(theme==='city'||theme==='ruins'){
   // The Abandoned Ward has regular paving; the Sanctum has broken tiles.
   for(let i=0;i<36;i++){
    const x=8+r()*304,y=10+r()*201,s=2+r()*5;
    if(theme==='city'){pixel(c,x,y,s,1,'#b3a093',.22);pixel(c,x,y+2,1,2,'#211f26',.25)}
    else{stroke(c,[[x-s,y-s*.4],[x,y],[x+s,y-s]],'#211923',.48);stroke(c,[[x,y+1],[x+s*.7,y+2]],'#b39282',.30)}
   }
  }
 }finally{c.restore()}
}
