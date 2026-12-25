// A successful reel produces a short world-space catch animation. Purely
// cosmetic: the server's fish, length, rarity, inventory and odds are intact.
import {FISH_SPECIES,FISH_ITEMS} from '/shared/fishing.js';
const styles={
 sardine:['silver',0x7e9ca4,0xd9e9e1],mackerel:['stripe',0x527e87,0xade0d4],
 'silverfin-tuna':['tuna',0x4a809e,0xc5e4eb],'sea-bass':['perch',0x6e8167,0xd1dfae],
 'river-carp':['carp',0xaa794d,0xe9c187],'rainbow-trout':['trout',0x659881,0xe6a5ba],
 'fen-eel':['eel',0x536d58,0xbccb88],'golden-fish':['tuna',0xd9a044,0xffe5a0],
 pearlfin:['perch',0xb79ec7,0xf7e6dc],'opal-trout':['trout',0x559888,0xb5a9dd],
 'lantern-eel':['eel',0x4d776e,0xf1dd82],glacierfin:['tuna',0x74b6d7,0xe1f4f6],
 'ice-perch':['perch',0x6c92a4,0xd6e9eb],'frost-char':['trout',0x6c9eb6,0xf1b58d]
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function fishCatchFrame(kind,length,origin,tip,age,water='river',reduced=false){
 const shape=styles[kind],species=FISH_SPECIES[kind];if(!shape||!species||!Number.isFinite(age)||age<0||age>=1450||![origin?.x,origin?.y,tip?.x,tip?.y,length].every(Number.isFinite))return null;
 const scale=clamp(.82+(length-species.min)/Math.max(1,species.max-species.min)*.35,.82,1.17),t=clamp(age/740,0,1),lift=reduced?0:Math.sin(t*Math.PI)*30;
 const x=reduced?tip.x:origin.x+(tip.x-origin.x)*t,y=reduced?tip.y-17:origin.y+(tip.y-origin.y-17)*t-lift;
 return {shape:shape[0],body:shape[1],highlight:shape[2],x,y,scale,flip:tip.x<origin.x,age,origin,water,epic:FISH_ITEMS[kind].rarity==='epic',alpha:reduced?1:clamp((1450-age)/340,0,1),reduced};
}
export function paintFishCatch(g,f){
 if(!f)return;
 const {x,y,scale,flip,alpha,shape,body,highlight}=f,sg=flip?-1:1,r=(c,a,b,w,h,opacity=alpha)=>{g.fillStyle(c,opacity);g.fillRect(Math.round(x+(sg>0?a:-a-w)*scale),Math.round(y+b*scale),Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)))};
 if(!f.reduced&&f.age<580){
  const t=f.age/580,col=f.water==='ice'?0xc9ecf0:f.water==='fen'?0xa6d7ba:0xc1e9e3;
  for(let i=0;i<7;i++){const ang=i*Math.PI*2/7;g.fillStyle(col,.75*(1-t));g.fillRect(Math.round(f.origin.x+Math.cos(ang)*t*15),Math.round(f.origin.y+Math.sin(ang)*t*8-Math.sin(t*Math.PI)*5),2,1)}
 }
 const ink=0x294649;
 if(shape==='eel'){
  r(ink,-9,-3,17,6);r(body,-8,-2,15,4);r(body,-11,-4,4,3);r(highlight,-7,-2,10,1);r(highlight,4,-3,3,2);r(ink,5,-1,1,1);
 }else{
  const w=shape==='tuna'?17:shape==='carp'?14:12,h=shape==='tuna'||shape==='carp'?8:6;
  r(ink,-w*.5-1,-h*.5,w+2,h);r(ink,-w*.5-4,-3,5,6);r(body,-w*.5,-h*.5+1,w,h-2);r(body,-w*.5-3,-2,4,4);
  r(highlight,-w*.5+1,-h*.5+1,w-3,2);r(highlight,-w*.5+3,h*.5-2,w-6,1);r(ink,w*.5-3,-1,1,1);
  if(shape==='tuna'){r(body,-2,-h*.5-2,4,3);r(body,-2,h*.5-1,3,2)}
  if(shape==='stripe'||shape==='trout'){for(let i=0;i<3;i++)r(highlight,-4+i*3,-1,1,3)}
  if(shape==='perch'){for(let i=0;i<3;i++)r(ink,-5+i*3,-2,1,2)}
  if(shape==='carp'){r(body,-1,-h*.5-2,4,3);r(highlight,-4,0,3,1)}
 }
 if(f.epic){for(const [a,b] of [[-11,-5],[10,5],[4,-8]])r(0xf6db98,a,b,1,2,alpha*.7)}
}
