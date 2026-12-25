// Short-lived cosmetic prints from wildlife already visible on the trail.
// The rare woodland visitor leaves no track. No encounters, network calls,
// extra sightings, or persistent records are created here.
const species=Object.freeze({
 deer:['hoof',9,1],ibex:['hoof',9,1],boar:['hoof',8,.9],
 bear:['paw',11,1.3],wolf:['paw',9,1],fox:['paw',8,.8],fennec:['paw',8,.7],otter:['paw',8,.7],ermine:['paw',7,.65],squirrel:['paw',7,.65],
 rabbit:['hop',8,.8],snowhare:['hop',8,.9],frog:['hop',7,.65],
 bird:['bird',8,.7],toucan:['bird',8,.9],lizard:['bird',7,.55]
});
const surfaces=Object.freeze({
 snow:[0x7893a1,6500,.41],sand:[0xa27b54,3900,.38],mud:[0x344b45,4600,.38],dirt:[0xa28d66,1800,.22]
});
export const MAX_WILDLIFE_TRACKS=18;
const valid=p=>p&&[p.x,p.y].every(Number.isFinite),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function updateWildlifeTracks(state,sight,time,{surfaceAt,canStand,reduced=false}={}){
 const old=state||{},history=(old.history||[]).filter(q=>surfaces[q.surface]&&time>=q.time&&time-q.time<surfaces[q.surface][1]);
 if(reduced||!Number.isFinite(time))return {anchor:null,history:[]};
 const profile=species[sight?.kind];
 if(!valid(sight)||!profile||!sight.id||!(sight.alpha>.2))return {anchor:null,history};
 const anchor=old.anchor;
 if(!anchor||anchor.id!==sight.id||dist(anchor,sight)>38)return {anchor:{id:sight.id,x:sight.x,y:sight.y,side:1},history};
 const delta=dist(anchor,sight);
 if(!sight.moving||delta<profile[1])return {anchor,history};
 const dx=(sight.x-anchor.x)/delta,dy=(sight.y-anchor.y)/delta,side=-anchor.side;
 const q={x:sight.x-dx*3-dy*side*2,y:sight.y-dy*3+dx*side*2};
 const surface=surfaceAt?.(q.x,q.y);
 if(surfaces[surface]&&canStand?.(q.x,q.y))history.push({...q,dx,dy,side,surface,shape:profile[0],scale:profile[2],time});
 return {anchor:{id:sight.id,x:sight.x,y:sight.y,side},history:history.slice(-MAX_WILDLIFE_TRACKS)};
}
function lifetime(surface,[,life],climate){
 const v=Math.max(0,Math.min(1,(Number(climate?.intensity)||0)/100)),w=climate?.weather;
 if(surface==='snow'&&w==='blizzard'||surface==='sand'&&w==='dust')return life*(1-.72*v);
 if(surface==='snow'&&w==='snow'||['sand','dirt','mud'].includes(surface)&&['rain','storm'].includes(w))return life*(1-.4*v);
 return life;
}
export function wildlifeTrackFrame(history,time,project=(x,y)=>({x,y}),climate={},reduced=false){
 if(reduced||!Number.isFinite(time))return {alive:[],ops:[]};
 const alive=(history||[]).filter(q=>surfaces[q.surface]&&time>=q.time&&time-q.time<lifetime(q.surface,surfaces[q.surface],climate));
 const ops=[];
 for(const p of alive){
  const k=surfaces[p.surface],age=(time-p.time)/lifetime(p.surface,k,climate),q=project(p.x,p.y),d=project(p.x+p.dx,p.y+p.dy);
  const horizontal=Math.abs(d.x-q.x)>=Math.abs(d.y-q.y),side=(horizontal?Math.sign(d.x-q.x):Math.sign(d.y-q.y))||1,alpha=k[2]*(1-age);
  const rect=(along,cross,w,h)=>{let a=along*p.scale,b=cross*p.scale;const ww=Math.max(1,Math.round(w*p.scale)),hh=Math.max(1,Math.round(h*p.scale));ops.push({x:Math.round(q.x+(horizontal?a*side:b)- (horizontal?ww:hh)/2),y:Math.round(q.y+(horizontal?b:a*side)-(horizontal?hh:ww)/2),w:horizontal?ww:hh,h:horizontal?hh:ww,color:k[0],alpha})};
  if(p.shape==='hoof'){rect(-1,-1.6,4,1);rect(-1,1.6,4,1)}
  else if(p.shape==='paw'){rect(-1.2,0,2,3);rect(1.5,-2,1,1);rect(2.2,0,1,1);rect(1.5,2,1,1)}
  else if(p.shape==='hop'){rect(0,-1.5,4,1.5);rect(0,1.5,4,1.5);rect(3,0,1,1)}
  else{rect(-.5,0,3,1);rect(1,-1.5,1,2);rect(2,0,2,1);rect(1,1.5,1,2)}
 }
 return {alive,ops};
}
export function paintWildlifeTracks(g,state,time,project,climate,reduced){
 const f=wildlifeTrackFrame(state?.history,time,project,climate,reduced);
 for(const q of f.ops){g.fillStyle(q.color,q.alpha);g.fillRect(q.x,q.y,q.w,q.h)}
 return {anchor:reduced?null:state?.anchor||null,history:f.alive};
}
