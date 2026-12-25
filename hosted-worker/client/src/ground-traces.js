// Cosmetic footprints and brief ground puffs, derived from real accepted
// walking movement and existing surface types. No network, collision or audio.
const TYPES=Object.freeze({
 snow:{ink:0x819eaa,shine:0xe6f1ea,dust:0xf0f4e8,life:4200,alpha:.34,puff:560},
 sand:{ink:0xa57c50,shine:0xf0d09d,dust:0xf4d49e,life:2700,alpha:.40,puff:440},
 mud:{ink:0x384e49,shine:0x7e9b88,dust:0x9bb09e,life:3200,alpha:.40,puff:480},
 dirt:{ink:0xa08c62,shine:0xc6b98e,dust:0xdbcba4,life:1150,alpha:.20,puff:300},
 ice:{ink:0x9ed0d5,shine:0xe6f7ef,dust:0xd5f4f2,life:440,alpha:.13,puff:440}
});
export const MAX_GROUND_TRACES=32;
// Footprints tell a small environmental story: snowfall fills them in,
// wind sweeps exposed sand, and rain softens mud. This is presentation
// only and uses the same local weather/intensity already shown in game.
function traceWeather(surface,{weather='clear',intensity=0}={}){
 const strength=Math.max(0,Math.min(1,(Number(intensity)||0)/100));
 const storm=(surface==='snow'&&weather==='blizzard')||(surface==='sand'&&weather==='dust');
 const covering=surface==='snow'&&weather==='snow'||['sand','dirt','mud'].includes(surface)&&['rain','storm'].includes(weather);
 const removal=storm?.72:covering?.39:0;
 return {life:1-removal*strength,wind:storm?strength:0,wet:covering&&['rain','storm'].includes(weather)?strength:0};
}

export function addGroundTrace(history,step){
 const a=Array.isArray(history)?history:[];
 const {surface,x,y,dx,dy,time,left,ghost,jump,reduced}=step||{};
 const t=TYPES[surface],v=Math.hypot(dx,dy);
 if(!t||ghost||jump||reduced||![x,y,dx,dy,time].every(Number.isFinite)||!(v>.001))return a;
 const ux=dx/v,uy=dy/v,side=left?-1:1;
 return [...a.filter(p=>time-p.time<TYPES[p.surface].life),{surface,x:x-ux*2-uy*side*2.4,y:y-uy*2+ux*side*2.4,dx:ux,dy:uy,time,left:!!left}].slice(-MAX_GROUND_TRACES);
}
export function groundTraceFrame(history,time,reduced=false,project=(x,y)=>({x,y}),climate={}){
 if(reduced||!Number.isFinite(time))return {alive:[],ops:[]};
 const alive=(history||[]).filter(p=>TYPES[p.surface]&&time>=p.time&&time-p.time<TYPES[p.surface].life*traceWeather(p.surface,climate).life);
 const ops=[];
 for(const p of alive){
  const k=TYPES[p.surface],weather=traceWeather(p.surface,climate),age=time-p.time,f=age/(k.life*weather.life),q=project(p.x,p.y),d=project(p.x+p.dx,p.y+p.dy);
  const horizontal=Math.abs(d.x-q.x)>Math.abs(d.y-q.y),sign=horizontal?Math.sign(d.x-q.x):Math.sign(d.y-q.y);
  const x=Math.round(q.x),y=Math.round(q.y),fade=k.alpha*Math.max(0,1-f)*(1-weather.wet*.21);
  if(p.surface!=='ice'){
   const w=horizontal?5:3,h=horizontal?3:5;
   ops.push({x:x-Math.floor(w/2),y:y-Math.floor(h/2),w,h,color:k.ink,alpha:fade});
   ops.push({x:x+(horizontal?Math.min(sign,0)*2:0),y:y+(horizontal?0:Math.min(sign,0)*2),w:horizontal?2:1,h:horizontal?1:2,color:k.shine,alpha:fade*.60});
  }
  if(age<k.puff){
   const t=age/k.puff,alpha=(1-t)*(p.surface==='ice'?.43:.38)*(1-weather.wet*.6);
   for(let i=0;i<3;i++){const e=i-1,spread=1+t*5;
    ops.push({x:Math.round(x+(horizontal?-sign: e)*spread+t*weather.wind*8),y:Math.round(y+(horizontal?e:-sign)*spread-t*2-t*weather.wind*2),w:p.surface==='snow'?2:1,h:p.surface==='snow'?2:1,color:k.dust,alpha:alpha*(i===1?1:.70)});
   }
  }
 }
 return {alive,ops};
}
export function paintGroundTraces(g,history,time,reduced,project,climate){
 const f=groundTraceFrame(history,time,reduced,project,climate);
 for(const q of f.ops){g.fillStyle(q.color,q.alpha);g.fillRect(q.x,q.y,q.w,q.h)}
 return f.alive;
}
