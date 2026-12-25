// Only anchors on visible authored structures. No physical geometry changes.
// Each effect uses a few low-alpha pixel primitives and reuses one graphics
// layer, not individual objects or timers per chimney.
import {settlementArchitecturePlan,settlementWindowAnchors,CARAVAN_LANTERNS} from './settlement-architecture.js';
import {summitChimneyAnchor,summitWindowAnchors,summitObservatoryAnchor} from './summit-art.js';
const smokeStyles={forge:[76.5,3,'forge'],kiln:[76,5,'kiln'],'harbor-inn':[83,5,'hearth'],'city-inn':[83,5,'hearth'],'snow-chalet':[82,5,'snow'],'snow-cabin':[82,5,'snow'],'snow-trade':[82,5,'snow'],'caravan-inn':[84.5,5,'hearth'],'wood-lodge':[82,6,'wood'],'wood-cottage':[82,6,'wood'],'timber-trade':[82,6,'wood']};
const color=s=>parseInt(s.slice(1),16);
export function townExteriorPlan(z,projection=null){
 if(!z?.buildings?.length||z.trail||z.cave||z.biome==='interior'||z.districtStyle)return [];
 const out=[];
 for(const [i,b] of z.buildings.entries()){
  const plan=settlementArchitecturePlan(z.id,b,i);if(!plan)continue;
  const push=(kind,x,y,extra={})=>out.push({kind,x,y,id:b.id,phase:i*1.83,...extra});
  if(projection?.settlement){
   const at=summitChimneyAnchor(projection,b);if(at&&['inn','home'].includes(b.kind))push('smoke',at.x,at.y,{style:'alpine'});
   const optics=summitObservatoryAnchor(projection,b);if(optics)push('observatory-optics',optics.x,optics.y);
   for(const win of summitWindowAnchors(projection,b))push('window-glow',win.x,win.y,{w:win.w,h:win.h,color:win.color,phase:i*1.83+win.index*2.7});
   continue;
  }
  const p=(a,y)=>({x:(b.x+b.w*a/96)*16,y:(b.y+b.h*y/96)*16}),add=(kind,a,y,extra)=>{const at=p(a,y);push(kind,at.x,at.y,extra)};
  const spec=smokeStyles[plan.style];
  if(spec){add('smoke',spec[0],spec[1],{style:spec[2]});if(plan.style==='forge'||plan.style==='kiln')add('forge-glow',plan.style==='forge'?76:80,78);}
  if(plan.style==='lighthouse')add('beacon',77.5,16);
  if(plan.style==='citadel'){add('flag',14,1,{color:color(plan.palette.accent)});add('flag',81,1,{color:color(plan.palette.accent),phase:i*1.83+2})}
  // Pick at most two real windows per facade. Lower, welcoming windows and
  // stained glass take priority over high towers and decorative upper panes.
  const windows=settlementWindowAnchors(b,z.biome,z.id,i).sort((a,b)=>Number(b.kind==='stained'||b.kind==='warm')-Number(a.kind==='stained'||a.kind==='warm')||b.y-a.y||a.x-b.x);
  const first=windows[0],second=first&&windows.find(a=>Math.abs(a.x-first.x)>16||Math.abs(a.y-first.y)>23);
  const warm=z.id==='moonfen'?0xcbb6e7:z.id==='frostfall'?0xc5e6e3:z.id==='verdant'?0xc6d6a0:z.id==='sunstone'?0xf1c986:0xeec595;
  for(const [j,win] of [first,second].entries())if(win){const light=win.kind==='stained'?color(plan.palette.accent):warm;
   add('window-glow',win.x,win.y,{color:light,w:Math.max(2,Math.round(win.w*b.w*16/96)),h:Math.max(2,Math.round(win.h*b.h*16/96)),phase:i*1.83+j*2.7});
  }
  if(plan.style==='market-tents'&&z.id==='sunstone')add('flag',48,3,{color:0xbf684a});
  if(z.id==='lanternrest'&&plan.style==='caravan-inn'){
   add('flag',50,23,{color:0xcca56d});
   for(const [j,[x,y]] of CARAVAN_LANTERNS.entries())add('caravan-lamp',x,y+4,{phase:j*1.7,w:Math.max(2,Math.round(4*b.w*16/96)),h:Math.max(2,Math.round(6*b.h*16/96))});
  }
 }
 return out
}
export function townExteriorLabelLift(plan,id,projection=null){return !projection&&plan.some(a=>a.id===id&&['beacon','flag'].includes(a.kind))?18:0}
const wrap=(x,n)=>(x%n+n)%n;
export function townExteriorFrame(plan,time,phase='day',weather='clear',reduced=false){
 if(!Number.isFinite(time))return [];
 const dark=phase==='night'||phase==='evening',storm=['storm','blizzard','dust'].includes(weather),out=[];
 const rect=(color,alpha,x,y,w,h)=>{if(alpha>0&&w>0&&h>0)out.push({color,alpha,x,y,w,h})};
 for(const a of plan){
  const t=reduced?800:time,osc=.5+.5*Math.sin(t*.0016+a.phase);
  if(a.kind==='smoke'){
   const strong=a.style==='forge'||a.style==='kiln',cold=['snow','alpine'].includes(a.style),wind=cold?-15:a.style==='wood'?9:14,shade=strong?0x9b9a91:cold?0xe1e9e9:0xc8c4b5;
   for(let i=0;i<(reduced?2:4);i++){
    const q=reduced?.19+i*.25:wrap(t*.00031+a.phase*.12+i*.25,1),s=3+q*(strong?7:6),x=a.x+q*(storm?wind*1.4:wind)+Math.sin(t*.0007+i+a.phase)*q*3,y=a.y-q*(cold?31:26);
    const alpha=(dark?.25:.34)*(1-q)*(storm?.6:1);
    rect(shade,alpha,x-s/2,y-s/2,s,s*.56);rect(shade,alpha*.6,x-s*.27,y-s*.75,s*.55,s*.35)
   }
  }else if(a.kind==='flag'){
   const f=a.color??0xc19a6a,x=a.x,y=a.y-10,flutter=reduced?0:Math.round(Math.sin(t*.006+a.phase)*2);
   rect(0x705e46,1,x,y,1,11);rect(0xf0c77f,1,x-1,y-1,3,2);
   for(let j=0;j<3;j++){rect(f,.95,x+1+j*3,y+1+Math.round(flutter*j/2),3,4-j*.75);rect(0xe8cf91,.55,x+1+j*3,y+1+Math.round(flutter*j/2),3,1)}
  }else if(a.kind==='beacon'){
   const a0=(t*.00055+a.phase)%(Math.PI*2),light=dark?.80:weather==='mist'?.44:.20;
   rect(0xffd977,light*.35,a.x-6,a.y-4,12,8);rect(0xffe8ab,light,a.x-2,a.y-1,4,2);
   if((dark||weather==='mist')&&!storm&&!reduced){
    // A soft, short ray that follows the rotating lamp, without blinding
    // the map or implying a navigable bridge.
    for(let j=0;j<16;j++){const len=5+j*5,w=6+j*.95,xx=a.x+Math.cos(a0)*len,yy=a.y+Math.sin(a0)*len;rect(0xffe6a9,.20*(1-j/17),xx-w/2,yy-w/2,w,w*.75);if(j<7)rect(0xfff1c4,.13*(1-j/8),xx-1.5,yy-1.5,3,3)}
   }
  }else if(a.kind==='forge-glow'){
   rect(0xffad52,(dark?.23:.10)+osc*.11,a.x-5,a.y-5,10,10);rect(0xffe4a1,.25+osc*.26,a.x-2,a.y-1,4,3);
  }else if(a.kind==='observatory-optics'&&dark&&weather==='clear'){
   // The real shutter opens only for clear evening/night skies. A short
   // faceted brass telescope tilts very slowly from its recessed mount;
   // no beam or particle is projected into the sky.
   const angle=-.66+(reduced?0:Math.sin(t*.00013+a.phase)*.10),ux=Math.cos(angle),uy=Math.sin(angle);
   const paintTube=(color,alpha,from,to,width,offset=0)=>{
    for(let j=from;j<=to;j+=1){const x=a.x+ux*j-uy*offset,y=a.y+uy*j+ux*offset;rect(color,alpha,Math.round(x-width/2),Math.round(y-width/2),width,width)}
   };
   // Recessed pivot and the exposed brass shoulder cover only the slit.
   rect(0x334854,1,a.x-5,a.y-5,9,11);rect(0x62757b,1,a.x-3,a.y-3,6,7);
   paintTube(0x334752,1,1,24,7);paintTube(0x8b8066,1,2,23,5);
   paintTube(0xd1bd88,1,3,22,2,-1.2);paintTube(0x586b75,1,8,19,2,1.6);
   // Adjustable rings, broad objective bell and cold glass.
   paintTube(0xb69c70,1,7,8,7);paintTube(0xab9167,1,16,17,7);
   paintTube(0x344a56,1,23,27,9);paintTube(0xbaaa80,1,24,26,7);paintTube(0x506f83,1,27,28,6);
   const lx=Math.round(a.x+ux*28),ly=Math.round(a.y+uy*28);
   rect(0x94c7d3,1,lx-2,ly-2,4,4);rect(0xe1e2c4,.75,lx-1,ly-2,2,1);
  }else if(a.kind==='caravan-lamp'&&dark){
   const w=a.w,h=a.h,dim=storm?.6:1,glow=(.72+.28*Math.sin(t*.0022+a.phase)**2)*dim*(phase==='evening'?.75:1);
   rect(0xf6b76b,.10*glow,a.x-w,a.y-h*.8,w*2,h*1.6);
   rect(0xffd891,.32*glow,a.x-w*.5,a.y-h*.5,w,h);
   rect(0xffefb3,.76*glow,a.x-w*.25,a.y-h*.3,w*.5,h*.6);
  }else if(a.kind==='window-glow'&&dark){
   const w=a.w||10,h=a.h||9;
   rect(a.color,.14+osc*.10,a.x-w/2,a.y-h/2,w,h);
   rect(a.color,.24+osc*.13,a.x-w*.28,a.y-h*.30,w*.56,h*.60);
  }
 }
 return out;
}
export function paintTownExteriorMotion(g,plan,time,phase,weather,reduced){const frame=townExteriorFrame(plan,time,phase,weather,reduced);for(const q of frame){g.fillStyle(q.color,q.alpha);g.fillRect(q.x,q.y,q.w,q.h)}return frame.length}
