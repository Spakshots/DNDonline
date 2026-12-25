// Keep a large boss's health display clear of nearby adventurers. This is
// only a presentation offset; the boss's grid cell and attack reach are fixed.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const intersects=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
export function bossHudPosition(o,others,w,h,layout,barWidth,statsWidth,statsHeight=35){
 const x=o.x*w,y=o.y*h,width=Math.max(barWidth,statsWidth),font=Math.max(11,w*.011),sprite=Math.min(w,h)*.075;
 const boxes=others.filter(t=>t.type==='token'&&t.id!==o.id).map(t=>{const tx=t.x*w,ty=t.y*h;return {left:tx-Math.max(55,sprite*.77),right:tx+Math.max(55,sprite*.77),top:ty-sprite-22,bottom:ty+42}});
 const name={left:layout.x-width*.55,right:layout.x+width*.55,top:layout.footY-layout.size*.86-24,bottom:layout.footY-layout.size*.86+2};
 const position=(px,baseline)=>({x:clamp(px,width/2+5,Math.max(width/2+5,w-width/2-5)),y:clamp(baseline,24,Math.max(24,h-statsHeight+font))});
 const rect=p=>({left:p.x-width/2-3,right:p.x+width/2+3,top:p.y-23,bottom:p.y+statsHeight-font+4});
 const cost=p=>boxes.reduce((n,box)=>n+intersects(rect(p),box),0)+intersects(rect(p),name)*2;
 const normal=position(x,y+31);if(cost(normal)===0)return {...normal,shifted:false};
 // Prefer the clear side of the boss, then the upper or lower perimeter.
 const side=layout.size*.55+width*.5+12;
 const candidates=[position(layout.x+side,y+20),position(layout.x-side,y+20),position(layout.x,layout.footY-layout.size*.86-29),position(layout.x,h-statsHeight-5),position(layout.x,y+65),normal];
 const best=candidates.map((p,i)=>({p,i,c:cost(p)})).sort((a,b)=>a.c-b.c||a.i-b.i)[0].p;
 return {...best,shifted:Math.abs(best.x-normal.x)>1||Math.abs(best.y-normal.y)>1};
}
export function battleDrawOrder(objects,isBoss){
 const scenery=objects.filter(o=>o.type!=='token'&&o.type!=='fog'),tokens=objects.filter(o=>o.type==='token').sort((a,b)=>Number(isBoss(b))-Number(isBoss(a))||a.y-b.y||String(a.id).localeCompare(String(b.id)));
 return [...scenery,...tokens]
}
