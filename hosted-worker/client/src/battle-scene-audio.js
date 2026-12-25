// Six original short environmental stingers. Seeded noise avoids sharp DC
// spikes and makes recording or offline regression deterministic.
const specs={fog:[1.35,117],quake:[1.55,55],arcane:[1.30,262],embers:[1.12,147],frost:[1.42,208],rally:[1.55,392]};
const TAU=Math.PI*2,env=(t,a,d)=>Math.min(1,t/a)*Math.exp(-t/d);
export function battleSceneSamples(kind,sampleRate=48000){
 const name=String(kind).replace(/^arena-cue-/,'');if(!Object.hasOwn(specs,name)||!Number.isFinite(sampleRate)||sampleRate<8000||sampleRate>96000)return null;
 const [duration,f]=specs[name],n=Math.floor(duration*sampleRate),out=new Float32Array(n);let seed=97+name.length*193,low=0,slow=0;
 const sin=(hz,t)=>Math.sin(TAU*hz*t);
 for(let i=0;i<n;i++){
  const t=i/sampleRate,q=t/duration;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/0xffffffff*2-1;low=.94*low+.06*noise;slow=.995*slow+.005*noise;
  let v=0;
  if(name==='fog')v=(low*.55+sin(f,t)*.12+sin(f*1.501,t)*.10)*env(t,.20,.75)*( .65+.35*sin(.75,t));
  if(name==='quake')v=(slow*1.1+.18*sin(f+3,t)+.14*sin(f*1.21,t)+.1*low)*env(t,.035,.48)+.12*low*env(Math.max(0,t-.27),.02,.25);
  if(name==='arcane')for(const [j,ratio] of [1,1.5,1.887,2.25].entries()){const x=t-j*.13;if(x>=0)v+=Math.sin(TAU*f*ratio*x+1.1*Math.sin(TAU*.5*f*ratio*x))*env(x,.008,.34)*.105}
  if(name==='embers')v=(.45*low+.06*noise*(Math.sin(t*95)**8)+.10*sin(f*.7,t))*env(t,.055,.43);
  if(name==='frost')v=(.29*(noise-low)+.32*low+.07*sin(f,t)+.06*sin(f*2.01,t))*env(t,.19,.58)*(.65+.35*sin(1.7,t));
  if(name==='rally')for(const [j,ratio] of [1,1.25,1.5,2].entries()){const x=t-j*.15;if(x>=0)v+=(sin(f*ratio,x)+.20*sin(f*ratio*2,x))*env(x,.015,.38)*.10}
  const fade=Math.min(1,t/.012,(duration-t)/.16);out[i]=Math.max(-.9,Math.min(.9,v*Math.max(0,fade)))
 }
 return out
}
