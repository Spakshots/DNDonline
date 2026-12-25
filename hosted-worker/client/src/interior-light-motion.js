// Ambient-only room motion. The baked art, collision and fixture placement
// remain identical; one bounded graphics layer lives below all characters.
const inside=(rects,x,y)=>rects.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);
const color=s=>Number.parseInt(s.slice(1),16);
const hash=(x,y)=>((Math.imul(x+19,7393)^Math.imul(y+7,971))>>>0)%137/137;
const mod=(x,n)=>((x%n)+n)%n;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function roomMotionPlan(d,lampPlan){
 if(!d||d.theme==='spiral'||!lampPlan)return null;
 const footprint=d.footprint||[[5,5,30,21]],solid=d.partitions||[],fixtures=d.fixtures||[],light=lampPlan.lighting;
 // Light patches stay inside traversable wood or stone, not void or partitions.
 const floor=(x,y)=>inside(footprint,Math.floor(x/16),Math.floor(y/16))&&!inside(solid,Math.floor(x/16),Math.floor(y/16));
 const open=(x,y)=>floor(x,y)&&!inside(fixtures,Math.floor(x/16),Math.floor(y/16));
 const sources=lampPlan.lights.map(p=>({...p,type:light.style,tint:color(light.color),radius:light.radius,amp:light.strength*.20}));
 for(const [x,y,w,h,kind] of fixtures){
  if(!['hearth','forge','candle','altar','reliquary','basin'].includes(kind))continue;
  const cx=x*16+w*8,cy=y*16+Math.max(7,h*8-6);
  sources.push({x:cx,y:cy,type:kind,tint:kind==='basin'?0x8cdac8:kind==='forge'?0xff9550:0xffd28e,radius:kind==='hearth'||kind==='forge'?54:kind==='basin'?24:27,amp:kind==='hearth'||kind==='forge'?.21:.11});
 }
 for(const s of sources){s.phase=hash(s.x,s.y)*Math.PI*2;s.cells=[];
  for(let dy=-s.radius;dy<s.radius;dy+=8)for(let dx=-s.radius;dx<s.radius;dx+=8){const x=Math.floor((s.x+dx)/8)*8,y=Math.floor((s.y+dy)/8)*8,r=Math.hypot(x+4-s.x,y+4-s.y);if(r>=s.radius||!open(x+4,y+4))continue;s.cells.push({x,y,a:Math.pow(1-r/s.radius,1.5)});}
 }
 // Stained glass spills colored bands into the nave. Direction and reach
 // change by time of day and the beams vanish after sunset.
 const windows=[];
 if(d.layout==='nave')for(let x=104;x<540;x+=d.wallStyle%2?82:66){
  const cx=x+10,cols=[0x9fc2d0,0xdca39a,0xf0cf7b,0x9aaccf];const bands=[];
  for(let step=-3;step<=3;step++){
   const cells=[];for(let y=112;y<224;y+=8){let px=Math.floor((cx+(y-112)*step*.18)/8)*8;for(let dx=-8;dx<=8;dx+=8)if(open(px+dx+4,y+4))cells.push({x:px+dx,y,a:(1-(y-112)/124)*(dx===0?1:.6)});}
   bands.push(cells);
  }
  windows.push({x:cx,tint:cols[Math.floor(x/66)%4],bands});
 }
 // Four stained glass panes on the gallery's tapered northern wall project
 // coloured pencils of light down the real walkable floor.
 if(d.theme==='prism-gallery')for(const [i,tint] of [0x79b9af,0xe3b475,0xc69bcf,0x8bbde1].entries()){
  const cx=288+i*21,bands=[];
  for(let step=-3;step<=3;step++){
   const cells=[];for(let y=132;y<286;y+=8){
    const px=Math.floor((cx+(y-132)*(step*.19+(i-1.5)*.035))/8)*8;
    for(let dx=-8;dx<=8;dx+=8)if(open(px+dx+4,y+4))cells.push({x:px+dx,y,a:(1-(y-132)/163)*(dx===0?1:.59)});
   }
   bands.push(cells);
  }
  windows.push({x:cx,tint,bands});
 }
 if(d.theme==='harbor-belfry')for(const [i,tint] of [0x9dc2c7,0xe3cf9b,0x9eb9c9].entries()){
  const cx=267+i*53,bands=[];
  for(let step=-3;step<=3;step++){
   const cells=[];for(let y=120;y<245;y+=8){
    const px=Math.floor((cx+(y-120)*(step*.16+(i-1)*.08))/8)*8;
    for(let dx=-8;dx<=8;dx+=8)if(open(px+dx+4,y+4))cells.push({x:px+dx,y,a:(1-(y-120)/134)*(dx===0?1:.5)});
   }bands.push(cells);
  }windows.push({x:cx,tint,bands});
 }
 // The caravan gallery's three wide, clear panes spill warm afternoon
 // light along the north wall and narrow passage between the guest beds.
 // The band polygons are sampled only over existing clear floor cells.
 if(d.theme==='lantern-gallery')for(const [i,tint] of [0xffdb99,0xffeac3,0xf7d69b].entries()){
  const cx=255+i*65,bands=[];
  for(let step=-3;step<=3;step++){
   const cells=[];for(let y=80;y<200;y+=8){
    const px=Math.floor((cx+(y-80)*step*.135)/8)*8;
    const width=24+(y-80)*.085;
    for(let dx=-32;dx<=32;dx+=8){
     if(Math.abs(dx)>width||!open(px+dx+4,y+4))continue;
     const a=(1-(y-80)/128)*Math.max(0,1-Math.abs(dx)/width);
     if(a>.035)cells.push({x:px+dx,y,a});
    }
   }bands.push(cells);
  }windows.push({x:cx,tint,bands});
 }
 const pools=d.theme==='underroot'?fixtures.filter(f=>f[4]==='basin').map(([x,y,w,h])=>({x:x*16+9,y:y*16+10,w:w*16-18,h:h*16-20,phase:hash(x,y)})):[];
 return {sources,windows,pools,floor};
}
export function paintRoomMotion(g,plan,time,phase='day',reduced=false){
 if(!plan||reduced)return;const t=time*.001;
 for(const s of plan.sources){
  const cold=s.type==='crystal-lantern'||s.type==='basin',fire=['brass-brazier','iron-sconce','hearth','forge','candle','altar','reliquary'].includes(s.type),wave=cold?.55+.32*Math.sin(t*.95+s.phase):fire?.58+.19*Math.sin(t*4.5+s.phase)+.12*Math.sin(t*8.1+s.phase*.7):.58+.21*Math.sin(t*1.8+s.phase);
  for(const c of s.cells){const a=clamp(c.a*s.amp*wave,0,.24);if(a<.009)continue;g.fillStyle(s.tint,a);g.fillRect(c.x,c.y,8,8);}
  if(['crystal-lantern','reed-lamp','bamboo-lamp','harbor-lantern'].includes(s.type)){g.fillStyle(s.tint,.21+.35*wave);g.fillRect(s.x-2,s.y-5,4,6)}
  if(fire){const n=s.type==='forge'?5:s.type==='hearth'?3:1;for(let i=0;i<n;i++){const f=mod(t*(s.type==='forge'?.42:.26)+s.phase*.14+i/n,1),x=Math.round(s.x+Math.sin(t*2+s.phase+i)*((n>1)?12:2)),y=Math.round(s.y-7-f*(n>1?20:5));if(!plan.floor(x,y))continue;g.fillStyle(s.tint,(1-f)*.57);g.fillRect(x,y,n>1?2:1,n>1?2:1)}}
  if(cold){const f=mod(t*.30+s.phase*.13,1);g.fillStyle(0xe0fcff,(1-f)*.46);g.fillRect(s.x-1,Math.round(s.y-6-f*4),2,1)}
 }
 // The enclosed root pools have small changing reflections, never waves
 // on the walking floor. No fishing or movement rules are attached.
 for(const pool of plan.pools||[])for(let i=0;i<5;i++){
  const q=mod(t*.13+i*.23+pool.phase,1),x=pool.x+3+Math.floor(q*(pool.w-14)),y=pool.y+3+(i*7)%(pool.h-6);
  g.fillStyle(i%2?0xb0dbd1:0xbab9df,.16+.18*Math.sin(q*Math.PI));g.fillRect(x,y,7,1);
 }
 if(phase!=='night'){
  const index=phase==='morning'?6:phase==='evening'?0:3,level=phase==='day'?.29:.20;
  for(const w of plan.windows)for(const c of w.bands[index]){g.fillStyle(w.tint,c.a*level);g.fillRect(c.x,c.y,8,8)}
 }
}
