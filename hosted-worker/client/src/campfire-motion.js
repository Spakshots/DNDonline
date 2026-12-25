// Warm light, low smoke and a few embers anchored to actual world camps.
// Purely decorative; no changing fire services, weather, sound or collision.
const mod=(n,d)=>(n%d+d)%d;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function campfireFrame(points,time,phase='day',climate={},reduced=false,project=(x,y)=>({x,y})){
 if(reduced||!Number.isFinite(time))return [];
 const out=[],night=phase==='night',weather=climate.weather||'clear',strength=clamp((Number(climate.intensity)||0)/100,0,1);
 const wet=(weather==='rain'||weather==='storm')?strength:0,wind=['blizzard','storm','dust'].includes(weather)?strength:weather==='snow'?strength*.25:.12;
 const whiteSmoke=climate.weatherStyle==='powder'||climate.weatherStyle==='summit';
 const push=(kind,color,alpha,x,y,w,h)=>{
  if(alpha>.01&&w>0&&h>0&&[x,y,w,h].every(Number.isFinite))out.push({kind,color,alpha:clamp(alpha,0,1),x:Math.round(x),y:Math.round(y),w,h});
 };
 for(const [index,f] of (points||[]).entries()){
  if(!Number.isFinite(f.x)||!Number.isFinite(f.y))continue;
  const p=project(f.x,f.y),seed=f.x*.37+f.y*.19+index*1.8,pulse=.5+.5*Math.sin(time*.005+seed),height=4+Math.round(pulse*3*(1-wet*.5));
  push('glow',0xffb764,(night?.155:.09)+pulse*.04,p.x,p.y,23,16);
  push('glow',0xffd381,(night?.12:.055)+pulse*.025,p.x,p.y,13,10);
  // Layered tapered flame, with a small offset tip rather than a tall
  // rectangular block. The painted log/stone hearth stays underneath.
  const lean=pulse>.65?1:0;
  push('flame',0xdf8d4a,.86,p.x-3,p.y-4,7,3);
  push('flame',0xefaa66,.88,p.x-2,p.y-6,5,3);
  push('flame',0xfbd282,.9,p.x-1,p.y-3-height,3,Math.max(2,height-2));
  push('flame',0xffe9ad,.8,p.x+lean,p.y-4-height,1,2);
  push('flame',0xffdc93,.78,p.x,p.y-5,2,3);
  // Three wispy layers: never dense rectangles or a persistent solid cone.
  for(let i=0;i<4;i++){
   const q=mod(time/2700+i*.24+seed*.13,1),drift=q*(4+wind*15)+Math.sin(q*6+seed)*2;
   const y=p.y-12-q*(22+wet*6),x=p.x+drift,alpha=Math.sin(q*Math.PI)*(night?.16:.19)*(1-wet*.36);
   const col=whiteSmoke?0xd1dfde:night?0xa7b3a7:0x899990;
   push('smoke',col,alpha,x-2-q*2,y,4+q*3,2);push('smoke',col,alpha*.60,x+1,y-2,2+q*2,2);
  }
  for(let i=0;i<3;i++){
   const q=mod(time/(1000+i*160)+seed*.09+i*.37,1);
   const x=p.x+(i-1)*3+q*wind*9,y=p.y-7-q*(15+i*2);
   push('ember',i===1?0xffe9ab:0xe9a45d,(1-q)*(1-wet*.7)*.62,x,y,1,1);
  }
 }
 return out;
}
export function paintCampfireAtmosphere(g,points,time,phase,climate,reduced,project){
 for(const q of campfireFrame(points,time,phase,climate,reduced,project)){
  g.fillStyle(q.color,q.alpha);if(q.kind==='glow')g.fillEllipse(q.x,q.y,q.w,q.h);else g.fillRect(q.x,q.y,q.w,q.h)
 }
}
