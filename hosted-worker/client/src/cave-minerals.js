// Mineral identity is tied to authored crystal tiles, never random per client.
// Static facets, reflected rock and the matching soft light use one palette.
const palette=(base,left,face,right,shine,edge,glow)=>Object.freeze({base,left,face,right,shine,edge,glow});
const JADE=palette('#45675f','#568b83','#b4dcd1','#79a99e','#e1f6dc','#acd9c2',0x91d9b4);
const AMETHYST=palette('#594d71','#79669a','#c9b5e4','#9681b8','#f1e2ff','#d5bcf7',0xc2a6ef);
const AZURE=palette('#43566b','#5e82a3','#b3dfed','#7eaac4','#e8faff','#b4d5f6',0x9ccfe7);
const CITRINE=palette('#755e42','#aa824e','#e8d6a0','#bd9c62','#fff1cc','#e9d596',0xefd092);
const MINERALS=Object.freeze({'8,6':JADE,'14,6':AMETHYST,'29,7':AZURE,'28,13':AMETHYST,'9,22':CITRINE});
export function cavernMineral(zone,landmark){
 return zone==='cave:crystal-vein'&&landmark?.kind==='crystal'?MINERALS[landmark.x+','+landmark.y]||null:null;
}
export function caveCrystalPlan(zone){
 return (zone?.landmarks||[]).flatMap(l=>{
  const m=cavernMineral(zone.id,l);if(!m)return [];
  return [{x:l.x*16+8,y:l.y*16+10,light:m.glow,seed:l.x*31+l.y*97,period:6700+(l.x*337+l.y*127)%7100}];
 });
}
export function crystalGlintFrame(plan,time,reduced=false,project=(x,y)=>({x,y})){
 if(reduced||!Number.isFinite(time))return [];
 const rows=[];
 for(const q of plan||[]){
  const age=((time+q.seed*17)%q.period+q.period)%q.period;if(age>=780)continue;
  const strength=Math.sin(age/780*Math.PI);if(strength<.05)continue;
  const p=project(q.x+3,q.y-12);
  rows.push({x:Math.round(p.x),y:Math.round(p.y),w:1,h:3,color:0xffffff,alpha:strength*.78},
   {x:Math.round(p.x)-1,y:Math.round(p.y)+1,w:3,h:1,color:q.light,alpha:strength*.55});
 }
 return rows;
}
export function paintCrystalGlints(g,plan,time,reduced,project){
 for(const q of crystalGlintFrame(plan,time,reduced,project)){g.fillStyle(q.color,q.alpha);g.fillRect(q.x,q.y,q.w,q.h)}
}
// Sparse veins grow only on the non-walkable edge of the authored cave floor.
// Color follows the nearest exposed crystal, so clusters feel geological,
// not like confetti. Each pixel is bounded inside its collision tile.
export function caveWallVeins(zone){
 if(zone?.id!=='cave:crystal-vein')return [];
 const path=(x,y)=>(zone.paths||[]).some(([a,b,w,h])=>x>=a&&y>=b&&x<a+w&&y<b+h),sources=(zone.landmarks||[]).filter(l=>cavernMineral(zone.id,l));
 const list=[];
 for(let tx=1;tx<39;tx++)for(let ty=1;ty<29;ty++){
  if(path(tx,ty)||![[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>path(tx+a,ty+b)))continue;
  if((zone.landmarks||[]).some(l=>l.x===tx&&l.y===ty))continue;
  const nearest=sources.map(l=>({l,d:Math.hypot(tx-l.x,ty-l.y)})).sort((a,b)=>a.d-b.d)[0];
  if(!nearest||nearest.d>6)continue;
  const hash=(Math.imul(tx+133,73856093)^Math.imul(ty+97,19349663))>>>0;
  list.push({tx,ty,hash,mineral:cavernMineral(zone.id,nearest.l)});
 }
 const picked=[];
 for(const q of list.sort((a,b)=>a.hash-b.hash)){
  if(picked.some(p=>Math.hypot(p.tx-q.tx,p.ty-q.ty)<2.1))continue;
  picked.push(q);if(picked.length===16)break;
 }
 return picked;
}
export function caveWallVeinPixels(zone){
 const rows=[];
 for(const q of caveWallVeins(zone)){
  const x=q.tx*16,y=q.ty*16,m=q.mineral,flip=q.hash%2?1:-1;
  const emit=(color,dx,dy,w,h)=>rows.push({color,x:x+(flip>0?dx:16-dx-w),y:y+dy,w,h,tx:q.tx,ty:q.ty});
  emit(m.base,3,10,10,3);emit(m.left,5,6,7,5);emit(m.right,6,3,4,7);
  emit(m.face,6,3,2,5);emit(m.edge,8,5,1,3);
  if(q.hash%3===0){emit(m.left,10,8,3,4);emit(m.face,11,7,1,3)}
 }
 return rows;
}
