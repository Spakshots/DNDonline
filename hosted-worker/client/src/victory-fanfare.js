// Original short orchestral-inspired arpeggio/chord, with soft mallet attack,
// harmonic brass and bell-like overtones. No licensed sample or dice noise.
const TAU=Math.PI*2;
const notes=[
 [0,196,.51,.18],[.18,261.626,.52,.21],[.36,329.628,.62,.22],[.56,392,.70,.23],
 [.80,523.251,.85,.23],[1.02,659.255,1.1,.18],[1.26,783.991,1.28,.19],
 [1.32,130.813,1.48,.25],[1.32,196,1.42,.18],[1.32,261.626,1.42,.18],
 [1.45,1046.502,1.05,.10],[1.72,1318.51,.85,.075]
];
const clamp=v=>Math.max(0,Math.min(1,v));
export function victoryFanfareSamples(rate=48000){
 if(!Number.isFinite(rate)||rate<8000||rate>96000)return null;
 const dur=3.15,out=new Float32Array(Math.floor(rate*dur));let peak=0;
 for(let i=0;i<out.length;i++){
  const t=i/rate;let sample=0;
  for(const [at,f,d,a] of notes){
   const n=t-at;if(n<0||n>=d)continue;
   const env=clamp(n/.038)*Math.exp(-n/(d*.47))*clamp((d-n)/.16),phase=TAU*f*n+.11*Math.sin(TAU*4*n);
   sample+=a*env*(Math.sin(phase)+.23*Math.sin(phase*2)+.08*Math.sin(phase*3)+.06*Math.sin(TAU*f*4.02*n)*Math.exp(-n*9));
  }
  const beat=t-1.32;
  if(beat>=0&&beat<.62){sample+=.24*clamp(beat/.012)*Math.exp(-beat/.17)*Math.sin(TAU*(69*beat-19*beat*beat))}
  out[i]=sample*clamp(t/.025)*clamp((dur-t)/.13);peak=Math.max(peak,Math.abs(out[i]))
 }
 if(peak)for(let i=0;i<out.length;i++)out[i]*=.78/peak;
 return out
}
