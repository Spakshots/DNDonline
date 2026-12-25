// Label lanes remain stable by position and token ID, not the arrival order
// of multiplayer updates. Only text moves; tokens and their HP bars stay on
// the authoritative grid.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
export function battleLabelOffsets(tokens,w,h,describe){
 const occupied=[],result=new Map(),list=tokens.filter(o=>o.type==='token'&&Number.isFinite(o.x)&&Number.isFinite(o.y)).sort((a,b)=>a.y-b.y||a.x-b.x||String(a.id).localeCompare(String(b.id))).map(o=>{
  const x=o.x*w,y=o.y*h,info=describe(o);return {o,x,y,info,nameWidth:Math.min(w,Math.max(16,info.nameWidth)),nameHeight:info.nameHeight,statsWidth:Math.min(w,Math.max(16,info.statsWidth||0)),statsHeight:info.statsHeight||0,topBase:info.nameBaseY??y-info.spriteHeight-5,topX:info.nameBaseX??x,bottomBase:info.statsBaseY??y+31,bottomX:info.statsBaseX??x}
 });
 // Actual sprite and fixed health-bar footprints are reserved before text.
 // In closely packed parties the label may move, but may not cover a sprite
 // or another token's HP bar. Legacy descriptions can omit these rectangles.
 for(const {info} of list)for(const b of [info.spriteBox,info.barBox])if(b&&[b.left,b.right,b.top,b.bottom].every(Number.isFinite)&&b.left<b.right&&b.top<b.bottom)occupied.push(b);
 const reserveArt=occupied.length>0;
 function place(x,y,width,height,ascent,direction){
  const minX=width/2,maxX=Math.max(minX,w-width/2),minY=ascent+3,maxY=Math.max(minY,h-height+ascent-3),origin={x:clamp(x,minX,maxX),y:clamp(y,minY,maxY)};
  const tested=[],candidates=[];for(let i=0;i<9;i++){const yy=origin.y+direction*i*(height+4);if(yy>=minY&&yy<=maxY)candidates.push({x:origin.x,y:yy})}
  for(let i=1;i<6;i++){const yy=origin.y-direction*i*(height+4);if(yy>=minY&&yy<=maxY)candidates.push({x:origin.x,y:yy})}
  for(let i=1;i<=3;i++)for(const sign of [-1,1])for(let j=0;j<4;j++){const xx=clamp(origin.x+sign*i*(width+7),minX,maxX),yy=clamp(origin.y+direction*j*(height+4),minY,maxY);candidates.push({x:xx,y:yy})}
  const box=p=>({left:p.x-width/2,right:p.x+width/2,top:p.y-ascent,bottom:p.y-ascent+height});
  if(reserveArt){
   // In a dense group, a small sideways offset is far preferable to
   // moving the label several rows away. Candidate edges are local,
   // bounded, deterministic, and include the exact gap around an object.
   const centre=b=>({x:(b.left+b.right)/2,y:(b.top+b.bottom)/2});
   const close=occupied.map(b=>({b,c:centre(b)})).filter(({c})=>Math.abs(c.x-origin.x)<=width*1.8&&Math.abs(c.y-origin.y)<=Math.max(height*5,100)).sort((a,b)=>Math.hypot(a.c.x-origin.x,a.c.y-origin.y)-Math.hypot(b.c.x-origin.x,b.c.y-origin.y)).slice(0,8);
   const xs=[origin.x],ys=[origin.y];
   for(const {b} of close){xs.push(clamp(b.left-width/2-2,minX,maxX),clamp(b.right+width/2+2,minX,maxX));ys.push(clamp(b.top-height+ascent-2,minY,maxY),clamp(b.bottom+ascent+2,minY,maxY))}
   for(const xx of new Set(xs))for(const yy of new Set(ys))candidates.push({x:xx,y:yy});
   const cost=p=>Math.hypot(p.x-origin.x,p.y-origin.y)+Math.max(0,-direction*(p.y-origin.y))*.18;
   candidates.sort((a,b)=>cost(a)-cost(b));
  }
  for(const p of candidates){const q=box(p);tested.push({p,q});if(!occupied.some(v=>overlaps(v,q))){occupied.push(q);return p}}
  const best=tested.sort((a,b)=>occupied.filter(v=>overlaps(v,a.q)).length-occupied.filter(v=>overlaps(v,b.q)).length)[0]||{p:origin,q:box(origin)};occupied.push(best.q);return best.p
 }
 // All names are allocated before health/status text so a later health lane
 // cannot overwrite a name (including a boss name).
 for(const q of list){const p=place(q.topX,q.topBase,q.nameWidth,q.info.nameBoxHeight??q.nameHeight+3,q.info.nameAscent??q.nameHeight,-1);result.set(q.o.id,{nameX:p.x-q.x,nameY:p.y-(q.y-q.info.spriteHeight-5),nameAtX:p.x,nameAtY:p.y})}
 for(const q of list){const p=q.statsHeight?place(q.bottomX,q.bottomBase,q.statsWidth,q.statsHeight,q.info.statsAscent??q.nameHeight,1):{x:q.bottomX,y:q.bottomBase};Object.assign(result.get(q.o.id),{statsX:p.x-q.x,statsY:p.y-(q.y+31),statsAtX:p.x,statsAtY:p.y})}
 return result
}
export function visibleGrappleLinks(objects){
 const visible=new Map(objects.filter(o=>o.type==='token'&&!o.hidden).map(o=>[o.id,o]));
 return [...visible.values()].flatMap(o=>o.grapple?.sourceId&&visible.has(o.grapple.sourceId)?[{target:o,source:visible.get(o.grapple.sourceId)}]:[])
}
export function drawGrappleLinks(ctx,objects,w,h,t,reduced=false){
 for(const {source,target} of visibleGrappleLinks(objects)){
  const x=source.x*w,y=source.y*h,u=target.x*w,v=target.y*h,midX=(x+u)/2,midY=(y+v)/2;
  ctx.save();ctx.globalAlpha*=.8;ctx.strokeStyle='#e4bb79';ctx.lineWidth=2.5;ctx.setLineDash([4,4]);ctx.lineDashOffset=reduced?0:-t*.025;
  ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(midX,midY-15,u,v);ctx.stroke();ctx.setLineDash([]);ctx.restore()
 }
}
