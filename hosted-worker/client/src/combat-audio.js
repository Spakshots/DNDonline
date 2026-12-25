// Procedural combat sounds use a separate, short effects voice, never the
// dedicated dice cue lane. Soft transients, distinct resonances, no clipping.
const specs={
 blade:[.25,420,1700,.24],arrow:[.22,680,1800,.15],blunt:[.25,96,320,.30],
 fire:[.36,175,550,.28],frost:[.38,680,2100,.12],storm:[.34,260,1350,.26],
 radiant:[.38,540,1100,.04],arcane:[.35,330,800,.06],venom:[.32,130,440,.15],
 shadow:[.38,140,360,.10],healing:[.50,440,880,.025],ward:[.38,300,850,.07],
 mark:[.34,392,780,.05],focus:[.39,523,1046,.025],evade:[.22,260,980,.16],
 guard:[.24,510,1590,.11],confirm:[.19,392,784,.025]
};
const hash=s=>{let h=2166136261;for(const ch of s)h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0};
export function combatFxSamples(cue,sampleRate=48000){
 if(typeof cue!=='string'||!cue.startsWith('combat-fx-')||!Number.isFinite(sampleRate)||sampleRate<8000||sampleRate>96000)return null;
 const raw=cue.slice(10),impact=raw.startsWith('impact-'),key=impact?raw.slice(7):raw,config=specs[key];if(!config)return null;
 const [duration,base,high,texture]=config,dur=impact?.52:duration,n=Math.floor(sampleRate*dur),a=new Float32Array(n);
 let seed=hash(cue),filtered=0,phase=0,peak=0;
 for(let i=0;i<n;i++){
  const t=i/sampleRate,q=t/dur,envelope=Math.min(1,t/.008)*Math.exp(-q*(impact?7:3.7))*Math.min(1,(1-q)*11);
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/2147483648-1;filtered=filtered*.73+noise*.27;
  const f=base*(impact?.54+.46*Math.exp(-q*7):key==='radiant'||key==='healing'||key==='focus'?1+q*.5:.52+.48*Math.exp(-q*2.4));phase+=2*Math.PI*f/sampleRate;
  let v=Math.sin(phase)*.44+(Math.sin(2*Math.PI*high*t)*Math.exp(-q*4))*.10+filtered*texture;
  if(['blade','arrow','evade','fire','storm'].includes(key))v*=Math.min(1,t/.023);
  if(['radiant','healing','focus','confirm','frost','ward'].includes(key))v+=.16*Math.sin(phase*1.5)+.10*Math.sin(phase*2);
  if(impact){const dt=t-.29,contact=dt>=0?Math.min(1,dt/.004)*Math.exp(-dt/.065)*Math.min(1,(dur-t)*20):0;v*=.60;a[i]=v*envelope+contact*(.32*Math.sin(2*Math.PI*88*dt)+.16*filtered);}
  else a[i]=v*envelope;peak=Math.max(peak,Math.abs(a[i]));
 }
 if(peak>0)for(let i=0;i<n;i++)a[i]*=.74/peak;
 return a;
}
