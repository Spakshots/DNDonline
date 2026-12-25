// Synthesized original defeat cues: soft attack envelopes and bounded peaks.
// No dice sound or reused copyrighted audio.
const durations={crash:1.53,collapse:1.28,shatter:1.24,frost:1.12,dissolve:1.33,defeat:.55};
const clamp=n=>Math.max(0,Math.min(1,n)),TAU=Math.PI*2;
const hash=s=>{let h=2166136261;for(const ch of s)h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0};
const pulse=(t,at,fall,rise=.008)=>{const d=t-at;return d<0?0:clamp(d/rise)*Math.exp(-d/fall)};
const tone=(t,at,f,decay,drop=.0)=>{const d=t-at;if(d<0)return 0;return pulse(t,at,decay)*Math.sin(TAU*(f*d-drop*d*d*.5))};
export function enemyDefeatSamples(cue,rate=48000){
 if(typeof cue!=='string'||!Number.isFinite(rate)||rate<8000||rate>96000)return null;
 const match=/^enemy-(boss-)?(crash|collapse|shatter|frost|dissolve|defeat)$/.exec(cue);if(!match)return null;
 const boss=!!match[1],style=match[2],dur=durations[style]*(boss?1.04:.88),n=Math.floor(rate*dur),out=new Float32Array(n);
 let rng=hash(cue),low=0,mid=0,peak=0;
 const at=style==='crash'?.48:style==='collapse'?.21:style==='shatter'?.18:style==='frost'?.12:.04;
 for(let i=0;i<n;i++){
  const t=i/rate;rng=(Math.imul(rng,1664525)+1013904223)>>>0;
  const noise=rng/2147483648-1;low=.96*low+.04*noise;mid=.65*mid+.35*noise;
  let v=0;
  if(style==='crash'){
   // Falling creature, low impact around the visual contact, then rubble.
   const wind=clamp(t/.10)*clamp((at-t)/.10);
   v=wind*(.16*Math.sin(TAU*(115*t-32*t*t))+.045*Math.sin(TAU*(233*t-57*t*t))+.13*low);
   v+=.49*tone(t,at,62,.25,28)+.21*tone(t,at,112,.08,40)+.30*low*pulse(t,at,.25)+.10*mid*pulse(t,at+.18,.20);
  }else if(style==='collapse'){
   v=.34*tone(t,at,85,.19,36)+.26*tone(t,at+.18,58,.25,21)+.22*low*pulse(t,at,.28);
   for(const j of [0,.09,.18,.29])v+=.075*mid*pulse(t,at+j,.065);
  }else if(style==='shatter'){
   for(const [j,f,a] of [[0,540,.18],[.035,970,.17],[.08,1420,.13],[.145,710,.12],[.26,1110,.08]])v+=a*tone(t,at+j,f,.15,30);
   v+=.17*mid*pulse(t,at,.07)+.13*tone(t,at,170,.15,30);
  }else if(style==='frost'){
   v=.24*mid*pulse(t,at,.095)+.20*low*pulse(t,at+.04,.23);
   for(const [j,f,a] of [[.045,660,.12],[.12,1010,.10],[.20,1320,.07]])v+=a*tone(t,at+j,f,.18,45);
  }else if(style==='dissolve'){
   const env=clamp(t/.13)*Math.exp(-t/.52);
   v=env*(Math.sin(TAU*(440*t-104*t*t)+.13*Math.sin(t*30))*.19+.13*Math.sin(TAU*(221*t-43*t*t))+.065*Math.sin(TAU*(665*t-150*t*t))+.17*low)+.09*mid*pulse(t,.32,.19);
  }else{
   v=.30*tone(t,at,158,.1,65)+.17*tone(t,at,84,.13,25)+.13*low*pulse(t,at,.12);
  }
  out[i]=v*clamp(t/.007)*clamp((dur-t)/.075);peak=Math.max(peak,Math.abs(out[i]));
 }
 if(peak)for(let i=0;i<n;i++)out[i]*=(boss?.80:.65)/peak;
 return out;
}
