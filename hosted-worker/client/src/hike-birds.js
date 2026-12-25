// Small distant silhouettes add life to the sky without introducing new
// creatures, collisions, rewards, network events or noisy sound cues.
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const mod=(v,n)=>(v%n+n)%n;
export function hikeBirds(z,p,phase,time,reduced,weather,surfaceAt){
 if(reduced||phase==='night'||!Number.isFinite(time)||['blizzard','storm','dust','sandstorm','snow','rain'].includes(weather))return [];
 const W=p.width,seed=hash(z.id),sand=p.profile.sand,snow=p.profile.snow;
 // Vultures glide in pairs above dunes; eagles patrol alone above snow;
 // ravens travel in loose groups over rocky and wooded ridgelines.
 const species=sand?'vulture':snow?'eagle':'raven',period=sand?57000:snow?51000:42000;
 const flight=sand?23000:snow?22000:17000,shifted=time+seed%period,cycle=Math.floor(shifted/period),elapsed=mod(shifted,period);
 if(elapsed>flight)return [];
 const group=species==='eagle'?1:species==='vulture'?2:2+seed%2,dir=(seed+cycle)%2===0?1:-1;
 const width=species==='eagle'?9:species==='vulture'?10:6,color=sand?0x5c575e:snow?0x354957:0x405158;
 const opacity=phase==='evening'?.64:phase==='morning'?.71:.78,out=[];
 for(let i=0;i<group;i++){
  const offset=i*(species==='vulture'?33:22),f=elapsed/flight;
  const x=Math.round((dir>0?-width+f*(W+2*width):W+width-f*(W+2*width))-dir*offset);
  if(x<width||x>W-width)continue;
  const bend=Math.sin(f*Math.PI*2+i*.9)*8;
  const ceiling=Math.max(20,Math.min(93,surfaceAt(x)-290));
  const y=Math.round(Math.max(17,Math.min(ceiling,28+(seed%23)+i*8+bend)));
  const beat=mod(elapsed+i*410+seed%679,5100);
  // Long glides, short runs of wingbeats, rather than a mechanical loop.
  const wing=beat<900?Math.round(Math.sin(beat*.017)*2):0;
  const add=(dx,dy,w,h,alpha=opacity)=>out.push({x:x+dx,y:y+dy,w,h,color,alpha});
  add(-1,0,2,3);add(dir>0?1:-2,0,1,1);add(dir>0?-3:1,2,2,1,opacity*.8);
  const span=species==='eagle'||species==='vulture'?4:3;
  for(const side of [-1,1]){
   add(side<0?-span-1:1,wing,span,1);
   add(side<0?-span-3:span+1,wing+(species==='vulture'?1:-1),2,1,opacity*.9);
  }
  if(species==='eagle')add(dir>0?2:-3,-1,1,1,opacity*.7);
 }
 return out;
}
