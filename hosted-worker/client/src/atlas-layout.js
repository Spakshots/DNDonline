// Keep displayed symbols within the atlas and apart, without changing
// authored geographic anchors or the locations used by click handlers.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const overlaps=(a,b,gap=0)=>a.x<b.x+b.w+gap&&a.x+a.w+gap>b.x&&a.y<b.y+b.h+gap&&a.y+a.h+gap>b.y;
export function atlasLabel(name,max=24){
 const chars=Array.from(String(name));
 return chars.length>max?chars.slice(0,max-1).join('')+'…':chars.join('');
}
export function labelWidth(name,size=12,minWidth=46){
 // The pixel font has wide glyphs. Explicit SVG textLength keeps the ink
 // inside this conservative frame even with fallback fonts/renamed places.
 return Math.max(minWidth,Array.from(name).length*size*.75+14);
}
export function packAtlas(entries,bounds,{gap=5,reserved=[],scaleSteps=[1,.88,.76,.64,.52,.4],maxDisplacement=Infinity}={}){
 const inner={x:bounds.x+gap,y:bounds.y+gap,w:bounds.w-2*gap,h:bounds.h-2*gap};
 const sorted=entries.map((e,i)=>({...e,i})).sort((a,b)=>(b.priority||0)-(a.priority||0)||a.i-b.i);
 for(const scale of scaleSteps){
  const occupied=reserved.slice(),result=new Map();let failed=false;
  for(const e of sorted){
   const f={x:e.footprint.x*scale,y:e.footprint.y*scale,w:e.footprint.w*scale,h:e.footprint.h*scale};
   if(f.w>inner.w||f.h>inner.h){failed=true;break}
   const minX=inner.x-f.x,maxX=inner.x+inner.w-f.x-f.w,minY=inner.y-f.y,maxY=inner.y+inner.h-f.y-f.h;
   const ax=clamp(e.x,minX,maxX),ay=clamp(e.y,minY,maxY);
   let best=null,distance=Infinity;
   const consider=(px,py)=>{
    const x=clamp(px,minX,maxX),y=clamp(py,minY,maxY),rect={x:x+f.x,y:y+f.y,w:f.w,h:f.h};
    if(occupied.some(b=>overlaps(rect,b,gap)))return;
    const d=(x-e.x)**2+(y-e.y)**2;
    if(d<distance){distance=d;best={x,y,scale,rect,anchorX:e.x,anchorY:e.y}}
   };
   consider(ax,ay);
   // Candidate positions around expanding rings then a full map grid.
   for(let radius=8;!best&&radius<=Math.max(inner.w,inner.h);radius+=8){
    const n=Math.max(12,Math.ceil(radius*.5));
    for(let i=0;i<n;i++){const a=i*2*Math.PI/n;consider(ax+Math.cos(a)*radius,ay+Math.sin(a)*radius)}
   }
   if(!best){
    for(let y=minY;y<=maxY;y+=6)for(let x=minX;x<=maxX;x+=6)consider(x,y);
   }
   if(!best){failed=true;break}
   occupied.push(best.rect);result.set(e.id,best);
  }
  if(!failed&&(scale===scaleSteps.at(-1)||[...result.values()].every(p=>Math.hypot(p.x-p.anchorX,p.y-p.anchorY)<=maxDisplacement)))return result;
 }
 return null;
}
export function atlasTransform(p){return 'translate('+p.x+' '+p.y+') scale('+p.scale+')'}
export function markerLeader(svg,map,p,color='#d1c499'){
 if(Math.hypot(p.x-p.anchorX,p.y-p.anchorY)<3)return;
 map.append(svg('path',{d:'M'+p.anchorX+' '+p.anchorY+'L'+p.x+' '+p.y,fill:'none',stroke:color,'stroke-width':1.4,'stroke-dasharray':'2 3',opacity:.78,'pointer-events':'none','aria-hidden':'true',class:'atlas-marker-leader'}));
}
export function atlasFootprint(name,town,active=false,flag=false,pin=false){
 if(!town){const left=pin?35:active?20:11,right=flag?32:active?20:11,top=pin?43:flag?35:active?23:11;return {x:-left,y:-top,w:left+right,h:top+(active?20:11)}}
 const w=Math.max(84,labelWidth(atlasLabel(name),12)+4);
 return {x:-w/2,y:pin?-43:active?-39:flag?-35:-32,w,h:(active?62:49)+(pin?43:active?39:flag?35:32)};
}
