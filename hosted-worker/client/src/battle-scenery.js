// Artwork is 6×4 sixteen-pixel tiles. Geometry is normalized on the wire,
// but the fit is calculated in actual canvas pixels, never normalized units.
export const BUILDING_ART_WIDTH=96;
export const BUILDING_ART_HEIGHT=64;
const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n));
export function rectBounds(o){return {x:Math.min(o.x,o.x2),y:Math.min(o.y,o.y2),x2:Math.max(o.x,o.x2),y2:Math.max(o.y,o.y2)}}
export function buildingDragBounds(a,b,w,h){
 const dx=(b.x-a.x)*w,dy=(b.y-a.y)*h,sx=dx<0?-1:1,sy=dy<0?-1:1;
 // Use the dominant normalized drag dimension to choose the natural size;
 // a one-axis drag still creates a useful building. Fit to the board edge.
 const want=Math.max(Math.abs(dx)/96,Math.abs(dy)/64);
 const maxX=(sx>0?1-a.x:a.x)*w/96,maxY=(sy>0?1-a.y:a.y)*h/64;
 // A drag begun right on the edge can still grow inward.
 const xdir=maxX<=1e-9?-sx:sx,ydir=maxY<=1e-9?-sy:sy;
 const s=Math.max(0,Math.min(want,(xdir>0?1-a.x:a.x)*w/96,(ydir>0?1-a.y:a.y)*h/64));
 return rectBounds({x:a.x,y:a.y,x2:clamp(a.x+xdir*s*96/w),y2:clamp(a.y+ydir*s*64/h)});
}
// Translating an existing rectangle preserves its full bounds even when the
// drag hits a board edge. Imported-map buildings retain their original shape.
export function translateRect(o,dx,dy){
 const r=rectBounds(o),mx=clamp(dx,-r.x,1-r.x2),my=clamp(dy,-r.y,1-r.y2);
 return {...o,x:o.x+mx,y:o.y+my,x2:o.x2+mx,y2:o.y2+my};
}
export function buildingArtBox(o,w,h){
 const r=rectBounds(o),bw=(r.x2-r.x)*w,bh=(r.y2-r.y)*h,s=Math.min(bw/96,bh/64);
 return {x:r.x*w+(bw-s*96)/2,y:r.y*h+(bh-s*64)/2,width:s*96,height:s*64};
}
export function buildingLabel(label,{dm=false,encounter=false}={}){
 const value=String(label||'').trim();
 return dm||!encounter||value.toLowerCase()!=='building'?value:'';
}
export function fogCoversPoint(fogs,p){
 return fogs.some(o=>{const r=rectBounds(o);return !o.hidden&&p.x>=r.x&&p.x<=r.x2&&p.y>=r.y&&p.y<=r.y2});
}
// Only visual suppression, not a gameplay/authorization rule. Server hidden
// objects remain excluded; an anchor inside opaque mist must not leak a
// sprite, floating label, health bar, or combat particle outside its bounds.
export function mistVisibleObjects(objects,{dm=false,authoritative=objects}={}){
 if(dm)return objects;
 const fogs=authoritative.filter(o=>o.type==='fog'),byId=new Map(authoritative.map(o=>[o.id,o]));
 return objects.filter(o=>!o.hidden&&(!['token','npc','marker','text'].includes(o.type)||(!fogCoversPoint(fogs,o)&&!fogCoversPoint(fogs,byId.get(o.id)||o))));
}
const hues={desert:['#615a4c','#a49778'],snow:['#566e78','#b7d0d3'],cave:['#494d68','#91a3ba'],ruins:['#4e515e','#9ca8ad'],coast:['#48676b','#a1c7bf'],swamp:['#4b5b4c','#a4b794'],storm:['#4e5d70','#a0b2c5']};
function rgba(hex,a){return 'rgba('+parseInt(hex.slice(1,3),16)+','+parseInt(hex.slice(3,5),16)+','+parseInt(hex.slice(5,7),16)+','+a+')'}
// Deterministic local noise; the art drifts without flicker or touching world state.
function mistNoise(i){const n=Math.sin(i*127.1+23.81)*43758.5453;return n-Math.floor(n)}
// Feathered, overlapping vapor banks. The opaque plateaus overlap the
// original concealment footprint while the individual lobes fade at varying
// distances; there is no single hard outer contour.
function mistFeather(ctx,x,y,rx,ry,color,alpha){
 ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
 const glow=ctx.createRadialGradient(0,0,0,0,0,1);
 glow.addColorStop(0,rgba(color,alpha));glow.addColorStop(.55,rgba(color,alpha));
 glow.addColorStop(.74,rgba(color,alpha*.63));glow.addColorStop(.89,rgba(color,alpha*.19));glow.addColorStop(1,rgba(color,0));
 ctx.fillStyle=glow;ctx.fillRect(-1,-1,2,2);ctx.restore();
}
function featherBanks(ctx,left,top,right,bottom,pad,seed,clock,base,mote,preview,layer){
 const bw=right-left,bh=bottom-top;
 const sides=[[left,top,bw,1,0,0,-1],[left,bottom,bw,1,0,0,1],[left,top,bh,0,1,-1,0],[right,top,bh,0,1,1,0]];
 for(const [j,[sx,sy,length,tx,ty,nx,ny]] of sides.entries()){
  const count=Math.min(34,Math.max(1,Math.ceil(length/(pad*1.55)))),step=length/count;
  for(let i=0;i<=count;i++){
   const k=seed+j*577+i*29,drift=Math.sin(clock*(.43+mistNoise(k+8)*.66)+k),offset=pad*(.15+mistNoise(k+1)*.38+drift*.13);
   const along=i*step+(i&&i<count?(mistNoise(k+5)-.5)*step*.38:0);
   const x=sx+tx*along+nx*offset,y=sy+ty*along+ny*offset;
   // Tangential overlap remains sufficient even for elongated fog strips.
   const rt=Math.max(step*1.55,pad*(2.0+mistNoise(k+3)*1.35)),rn=pad*(2.2+mistNoise(k+4)*2.15);
   const rx=tx?rt:rn,ry=ty?rt:rn;
   if(layer==='haze')mistWisp(ctx,x+nx*pad*.42,y+ny*pad*.42,rx*1.18,ry*1.18,mote,preview?.037:.13);
   else if(layer==='details'){if((i+j)%2===0)mistWisp(ctx,x+nx*pad*.42,y+ny*pad*.42,rx*.68,ry*.68,mote,preview?.065:.24)}
   else mistFeather(ctx,x,y,rx,ry,base,preview?.115:1);
  }
 }
}
function mistWisp(ctx,x,y,rx,ry,color,alpha){
 ctx.save();
 ctx.translate(x,y);ctx.scale(rx,ry);
 const glow=ctx.createRadialGradient(-.12,-.1,.06,0,0,1);
 glow.addColorStop(0,rgba(color,alpha));
 glow.addColorStop(.42,rgba(color,alpha*.69));
 glow.addColorStop(.73,rgba(color,alpha*.28));
 glow.addColorStop(1,rgba(color,0));
 ctx.fillStyle=glow;ctx.fillRect(-1,-1,2,2);
 ctx.restore();
}
export function paintBattleMist(ctx,o,w,h,{dm=false,terrain='',time=0,reduced=false,draft=false,layer='all'}={}){
 const {x,y,x2,y2}=rectBounds(o),left=x*w,top=y*h,right=x2*w,bottom=y2*h,bw=right-left,bh=bottom-top;
 if(bw<=0||bh<=0)return;
 const [base,mote]=hues[terrain]||['#455b58','#94afa3'];
 const preview=dm||draft,pad=Math.min(30,Math.max(9,Math.min(bw,bh)*.13)),clock=reduced?0:time*.00065;
 // Adjacent shapes use distinct contour and cloud fields, independent of render order.
 const seed=String(o.id||'mist').split('').reduce((sum,c)=>((sum*33+c.charCodeAt(0))>>>0),5381)%4093;
 ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 // Soft air flows outside the concealed rectangle, followed by fully
 // opaque overlapping edge banks and a guaranteed pixel-aligned core.
 if(layer==='all'||layer==='haze')featherBanks(ctx,left,top,right,bottom,pad,seed,clock,base,mote,preview,'haze');
 if(layer==='haze'){ctx.restore();return}
 if(layer!=='details'){
  featherBanks(ctx,left,top,right,bottom,pad,seed,clock,base,mote,preview,'body');
  if(!preview){ctx.fillStyle=base;ctx.fillRect(Math.floor(left),Math.floor(top),Math.ceil(right)-Math.floor(left),Math.ceil(bottom)-Math.floor(top))}
 }
 if(layer==='body'){ctx.restore();return}
 featherBanks(ctx,left,top,right,bottom,pad,seed,clock,base,mote,preview,'details');
 // Broad shadow clouds plus smaller, soft overlapping billows. A jittered
 // distribution, unequal sizes and smooth opposing drift avoid tiled stripes.
 const unit=Math.max(pad*2.2,Math.min(bw,bh)*.28);
 const cols=Math.min(9,Math.max(2,Math.ceil(bw/unit))),rows=Math.min(7,Math.max(2,Math.ceil(bh/unit)));
 const sx=bw/cols,sy=bh/rows;
 for(let i=0;i<cols*rows;i++){
  const k=seed+3300+i*19,drift=clock*(.55+mistNoise(k+7)*.65)+k;
  const xx=left+(i%cols+.12+mistNoise(k)*.76)*sx+Math.sin(drift)*pad*.5;
  const yy=top+(Math.floor(i/cols)+.14+mistNoise(k+1)*.69)*sy+Math.cos(drift*.7+k)*pad*.3;
  const rx=Math.max(pad*.67,sx*(.76+mistNoise(k+2)*.85)),ry=Math.max(pad*.42,sy*(.62+mistNoise(k+3)*.57));
  mistWisp(ctx,xx-rx*.10,yy+ry*.29,rx*1.18,ry*1.02,'#253438',preview?.09:.22);
  mistWisp(ctx,xx,yy,rx,ry,mote,preview?.17:.31);
  mistWisp(ctx,xx+rx*(.28+mistNoise(k+4)*.29),yy-ry*.16,rx*(.46+mistNoise(k+5)*.34),ry*.70,mote,preview?.10:.18);
 }
 ctx.restore();
}
// Compose overlapping geometry before the wisps. Caching the translucent
// art at half resolution every 120ms keeps the soft fog from dominating
// each 60fps combat frame. Concealment changes invalidate immediately.
const mistCache=new WeakMap();
const paintMistLayers=(ctx,fogs,w,h,options)=>{
 for(const layer of ['haze','body','details'])for(const o of fogs)paintBattleMist(ctx,o,w,h,{...options,layer});
};
export function paintBattleMistGroup(ctx,objects,w,h,options={}){
 const fogs=objects.filter(o=>o.type==='fog'&&(options.dm||!o.hidden));
 if(!fogs.length||!w||!h){mistCache.delete(ctx);return}
 const makeCanvas=()=>typeof OffscreenCanvas==='function'?new OffscreenCanvas(1,1):typeof document!=='undefined'?document.createElement('canvas'):null;
 if(!ctx.drawImage)return paintMistLayers(ctx,fogs,w,h,options);
 const size=[Math.max(1,Math.ceil(w/2)),Math.max(1,Math.ceil(h/2))],signature=JSON.stringify([w,h,!!options.dm,options.terrain,!!options.reduced,fogs.map(o=>[o.id,o.x,o.y,o.x2,o.y2])]),tick=options.reduced?0:Math.floor((options.time||0)/120);
 let c=mistCache.get(ctx);
 if(!c){const canvas=makeCanvas();if(!canvas)return paintMistLayers(ctx,fogs,w,h,options);const drawing=canvas.getContext('2d');if(!drawing)return paintMistLayers(ctx,fogs,w,h,options);c={canvas,drawing,signature:null,tick:null};mistCache.set(ctx,c)}
 if(c.signature!==signature||c.tick!==tick){
  if(c.canvas.width!==size[0]||c.canvas.height!==size[1]){c.canvas.width=size[0];c.canvas.height=size[1]}
  const d=c.drawing;d.setTransform(size[0]/w,0,0,size[1]/h,0,0);d.clearRect(0,0,w,h);
  paintMistLayers(d,fogs,w,h,{...options,time:tick*120});c.signature=signature;c.tick=tick;
 }
 ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.imageSmoothingEnabled=true;ctx.drawImage(c.canvas,0,0,w,h);ctx.restore();
}
