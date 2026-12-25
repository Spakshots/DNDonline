// A little optional realm Easter egg: an affectionate visitor approaches
// only the player who sent a chat message containing the standalone word
// "love". Cosmetic, silent, no world state or rewards.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mix=(a,b,k)=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k});
const ease=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)};
export const loveMessage=text=>typeof text==='string'&&/(^|[^\p{L}\p{N}])love($|[^\p{L}\p{N}])/iu.test(text);
export const LOVE_VISITOR_DURATION=3400;
export function loveVisitorRoute(target,canStand){
 if(!target||!Number.isFinite(target.x)||!Number.isFinite(target.y)||!canStand(target.x,target.y))return null;
 for(const a of [0,Math.PI,Math.PI/2,-Math.PI/2,Math.PI/4,Math.PI*3/4,-Math.PI/4,-Math.PI*3/4]){
  const endpoint=r=>({x:target.x+Math.cos(a)*r,y:target.y+Math.sin(a)*r}),end=endpoint(18);
  for(const radius of [66,48,36]){
   const start=endpoint(radius),count=Math.ceil(dist(start,end)/3);let clear=true;
   for(let i=0;i<=count;i++){const p=mix(start,end,i/count);if(!canStand(p.x,p.y)){clear=false;break}}
   if(clear)return {target:{x:target.x,y:target.y},start,end,away:{x:Math.cos(a),y:Math.sin(a)}};
  }
 }
 return null;
}
const direction=(a,b)=>Math.abs(b.x-a.x)>=Math.abs(b.y-a.y)?b.x<a.x?'left':'right':b.y<a.y?'up':'down';
export function loveVisitorFrame(route,elapsed,target,reduced=false){
 if(!route||!target||!Number.isFinite(elapsed)||elapsed<0||elapsed>=LOVE_VISITOR_DURATION||dist(route.target,target)>26)return null;
 const {start,end}=route,still=elapsed>=1250&&elapsed<2150,arrival=ease(elapsed/1250),returning=elapsed>=2150,depart=ease((elapsed-2150)/1250);
 const pos=reduced?end:returning?mix(end,start,depart):mix(start,end,arrival);
 const facing=returning?direction(end,start):direction(end,route.target),kiss=elapsed>=1400&&elapsed<2000?(elapsed-1400)/600:null;
 const alpha=reduced?1:Math.min(1,elapsed/240,(LOVE_VISITOR_DURATION-elapsed)/380);
 return {...pos,facing,moving:!reduced&&!still,alpha,kiss:kiss===null?null:reduced?.4:kiss,heartScale:reduced?1:1+.12*Math.sin(elapsed*.012)};
}
// Pixel heart consistent with the existing HUD. Render at integer pixels,
// with a small pale highlight rather than an oversaturated flashing sprite.
export function heartPixels(g,x,y,scale=1,alpha=1){
 const s=Math.max(1,Math.round(scale)),rect=(c,l,t,w,h)=>{g.fillStyle(c,alpha);g.fillRect(Math.round(x+l*s),Math.round(y+t*s),w*s,h*s)};
 rect(0x6f3748,-4,-4,3,2);rect(0x6f3748,1,-4,3,2);rect(0x6f3748,-5,-2,10,3);rect(0x6f3748,-4,1,8,2);rect(0x6f3748,-3,3,6,1);rect(0x6f3748,-2,4,4,1);rect(0x6f3748,-1,5,2,1);
 rect(0xe98ba1,-3,-3,2,2);rect(0xe98ba1,1,-3,2,2);rect(0xe98ba1,-4,-1,8,2);rect(0xe98ba1,-3,1,6,2);rect(0xe98ba1,-2,3,4,1);rect(0xe98ba1,-1,4,2,1);
 rect(0xffd6d8,-3,-2,1,1);
}
