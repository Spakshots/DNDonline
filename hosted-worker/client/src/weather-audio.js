// Uneven rolling wind and soft windblown snow, rather than a continuously
// repeating tonal howl. Randomize the gust intervals once on zone entry.
export const BLIZZARD_SECONDS=59;
export function blizzardSamples(rate=16000,random=Math.random){
 const n=Math.round(BLIZZARD_SECONDS*rate),out=new Float32Array(n),gusts=[];
 for(let at=1.8+random()*3;at<BLIZZARD_SECONDS-2;){const duration=3.6+random()*6.8;gusts.push({at,duration,weight:.33+random()*.53});at+=duration*.7+2+random()*6}
 let low=0,mid=0,soft=0;const life=()=>random()*2-1,kl=1-Math.exp(-2*Math.PI*90/rate),km=1-Math.exp(-2*Math.PI*260/rate),ks=1-Math.exp(-2*Math.PI*620/rate);
 for(let i=0;i<n;i++){
  const t=i/rate;let intensity=.16;
  for(const {at,duration,weight} of gusts){const p=(t-at)/duration;if(p>0&&p<1)intensity+=weight*Math.sin(Math.PI*p)**1.8}
  // The layers are broad-band filtered noise. No piercing periodic whistle.
  low+=(life()-low)*kl;mid+=(life()-mid)*km;soft+=(life()-soft)*ks;
  const edge=Math.min(1,i/(rate*.38),(n-1-i)/(rate*.38));
  out[i]=(.49*low+.30*mid+.05*soft)*(Math.min(.95,intensity))*Math.max(0,edge);
 }
 return out;
}
