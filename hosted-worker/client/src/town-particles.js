// Subtle pixel-scale ambient motion tailored to the eleven distinct outdoor
// cultures. No collisions, gameplay RNG, timers or sound effects are added.
// The original generic gold motes remain in trails, caves and interiors.
const PROFILES=Object.freeze({
 emberhaven:{kind:'salt',n:27,dx:.012,dy:-.003,colors:[0xf5e6ad,0xc8e4d8],y:[264,426]},
 verdant:{kind:'leaf',n:27,dx:.006,dy:.010,colors:[0x8ac86d,0xe4d289,0x6da980],y:[22,424]},
 sunstone:{kind:'dust',n:25,dx:.027,dy:.001,colors:[0xf5d9a2,0xebc78e],y:[112,420]},
 frostfall:{kind:'ice',n:22,dx:.011,dy:.006,colors:[0xcbecf5,0xeff9e4,0xe7d6ab],y:[20,440]},
 moonfen:{kind:'wisp',n:32,dx:.003,dy:-.002,colors:[0x91e5d3,0xbbc996,0xa3a4f5],y:[34,448]},
 highspire:{kind:'petal',n:23,dx:.012,dy:.009,colors:[0xf1d4b5,0xcda0ad,0xccb574],y:[42,445]},
 juniper:{kind:'needle',n:22,dx:.015,dy:.006,colors:[0xb9a974,0x9fc37d,0xd9bf82],y:[32,445]},
 lanternrest:{kind:'dust',n:17,dx:.020,dy:.002,colors:[0xe8c891,0xf0daaf],y:[105,390]},
 gullrock:{kind:'salt',n:27,dx:-.016,dy:-.005,colors:[0xc9edf1,0xf5e3b0],y:[255,462]},
 lanternterrace:{kind:'needle',n:19,dx:.021,dy:.004,colors:[0xc1c79e,0xadcbbf,0xe0ccab],y:[40,430]},
 skywatch:{kind:'ice',n:18,dx:-.017,dy:.002,colors:[0xc3e3ef,0xe3f0ed,0xe7d9bd],y:[24,438]}
});
const mod=(x,n)=>(x%n+n)%n;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hash=(s)=>{let n=2166136261;for(const ch of s)n=Math.imul(n^ch.charCodeAt(0),16777619)>>>0;return n};
export function townParticlePlan(id){
 if(!Object.hasOwn(PROFILES,id))return null;
 const p=PROFILES[id],seed=hash(id);
 return {...p,points:Array.from({length:p.n},(_,i)=>{const h=(Math.imul(seed^i,1597334677)>>>0);return {x:h%618,y:(h>>>9)%(p.y[1]-p.y[0]),phase:(h>>>20)*.014+2.399*i,color:p.colors[i%p.colors.length],v:.78+(i%5)*.13}})};
}
// Trails have lower density than settlements, with atmosphere that follows
// their biome rather than the same gold motes everywhere.
const TRAIL_PROFILES=Object.freeze({
 mediterranean:{kind:'pollen',n:15,dx:.010,dy:-.002,colors:[0xe7cc9a,0xdfdbaa,0xc2cf8d],y:[25,445]},
 jungle:{kind:'petal',n:20,dx:.008,dy:.012,colors:[0xca9dc9,0xe6c17c,0x9acf88],y:[25,445]},
 swamp:{kind:'firefly',n:18,dx:.003,dy:-.002,colors:[0xb3df9e,0x9ad9c4,0xd8d790],y:[30,440]},
 pine:{kind:'needle',n:12,dx:.016,dy:.005,colors:[0xa6bc8e,0xd4bc8e,0x819c71],y:[32,440]},
 desert:{kind:'dust',n:14,dx:.023,dy:.0008,colors:[0xf4d09d,0xe8bf87,0xd7b681],y:[60,436]},
 snow:{kind:'ice',n:13,dx:.016,dy:.003,colors:[0xd2edf0,0xeef4e9,0xb8d0e0],y:[28,442]}
});
export function trailParticlePlan(zone){
 if(!zone?.trail)return null;
 const p=TRAIL_PROFILES[zone.biome];if(!p)return null;
 const h=hash(zone.id),wind=zone.mountain?1.35:1;
 return {...p,dx:p.dx*wind,trail:true,points:Array.from({length:p.n},(_,i)=>{
  const q=Math.imul(h^(i+7),2246822519)>>>0;
  return {x:q%618,y:(q>>>9)%(p.y[1]-p.y[0]),phase:(q>>>20)*.011+2.399*i,color:p.colors[(i+(h%p.colors.length))%p.colors.length],v:.68+(i%6)*.12};
 })};
}
export function townParticleFrame(plan,time,phase='day',weather='clear',reduced=false){
 if(!plan||reduced||!Number.isFinite(time))return [];
 if(['blizzard','storm','dust'].includes(weather))return []; // existing climate owns severe weather
 const night=phase==='night',quiet=['mist','rain','snow'].includes(weather),visibility=quiet?.48:1,out=[];
 const [lo,hi]=plan.y,span=hi-lo;
 for(let i=0;i<plan.points.length;i++){
  const p=plan.points[i],wave=Math.sin(time*.001+p.phase),pulse=.5+.5*Math.sin(time*.0014+p.phase);
  const x=6+mod(p.x+time*plan.dx*p.v+wave*7,618),y=lo+mod(p.y+time*plan.dy*p.v+Math.cos(time*.0008+p.phase)*3,span);
  const edge=Math.min(1,(x-6)/16,(624-x)/16,(y-lo)/14,(hi-y)/14);
  const intensity=plan.kind==='firefly'?(night?.15+.48*pulse*pulse:.015+.08*pulse):plan.trail?(night?.16+.30*pulse:.06+.19*pulse):(night?.23+.42*pulse:.08+.21*pulse);
  const alpha=clamp(edge*visibility*intensity,0,.7);
  if(alpha<.025)continue;
  const shape=plan.kind;
  // Two low-alpha pieces at most: the high contrast centre remains crisp.
  if(shape==='wisp'||shape==='ice'||shape==='salt'||shape==='firefly'||shape==='pollen'){
   out.push({x:x-1,y:y-1,w:4,h:4,color:p.color,alpha:alpha*.17});
   out.push({x,y,w:shape==='salt'?2:1.5,h:1.5,color:p.color,alpha});
  }else if(shape==='dust'){
   out.push({x,y,w:3+i%4,h:1,color:p.color,alpha:alpha*.68});
  }else{
   const flip=wave>0;
   out.push({x,y,w:flip?3:1.5,h:flip?1:2.5,color:p.color,alpha:alpha*(night?.75:1)});
   if(shape==='petal'||i%3===0)out.push({x:x+(flip?1:0),y:y+1,w:1.5,h:1,color:0xe9dfb0,alpha:alpha*.4});
  }
 }
 return out;
}
export function paintTownParticles(g,plan,time,phase,weather,reduced,project=(x,y)=>({x,y})){
 const frame=townParticleFrame(plan,time,phase,weather,reduced);
 for(const q of frame){const p=project(q.x,q.y);g.fillStyle(q.color,q.alpha);g.fillRect(p.x,p.y,q.w,q.h)}
 return frame.length;
}
