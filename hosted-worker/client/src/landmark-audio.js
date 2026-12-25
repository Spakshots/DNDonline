// Local, non-networked soundscape. Geometry is in the original world's pixels;
// uploaded worlds retain their existing biome ambience rather than guessing.
import {riverIdentityPlan} from './river-identity.js';
const riverPlans=new Map();
const WATER_VARIANTS=Object.freeze({
 'trail:0:1':'river-woodland','trail:0:2':'river-woodland','trail:1:1':'river-woodland','trail:2:1':'river-marsh','trail:2:2':'river-marsh','trail:3:1':'river-glacial','trail:3:2':'river-glacial','trail:4:1':'river-woodland','trail:5:1':'river-rapids','trail:5:2':'river-woodland','trail:7:1':'river-woodland','trail:8:1':'river-oasis','trail:9:1':'river-glacial','district:frostglass-lake':'river-glacial','district:steamveil-baths':'river-oasis','cave:tidal-grotto':'river-marsh'
});
export const WATER_SOUND_VARIANTS=Object.freeze(['river','river-woodland','river-marsh','river-glacial','river-rapids','river-oasis','river-cascade']);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const fade=(d,r)=>{const x=clamp(1-d/r,0,1);return x*x*(3-2*x)};
export function landmarkMix(zone,x,y,settings,climate,tile=16){
 const silent={river:{gain:0,pan:0},fire:{gain:0,pan:0},cascade:{gain:0,pan:0}};
 if(!zone||settings?.ambient!=='auto'||!Number.isFinite(x)||!Number.isFinite(y)||zone.biome==='interior'||zone.ferry)return silent;
 const vol=clamp((settings.volume||0)/100,0,1)*(climate?.weather==='blizzard'||climate?.weather==='storm'?.45:1);
 if(!vol)return silent;
 const nearest=(points,range,peak)=>{
  let best=Infinity,side=0;
  for(const [px,py] of points){const d=Math.hypot(px-x,py-y);if(d<best){best=d;side=px-x}}
  return {gain:peak*vol*fade(best,range),pan:clamp(side/range,-.8,.8)};
 };
 // Coast and ferry already have ocean ambience. Creek/waterfall banks use the
 // nearest point on each actual water rectangle, including underneath bridges.
 const waters=zone.biome==='coast'?[]:(zone.water||[]).map(([tx,ty,w,h])=>[clamp(x,tx*tile,(tx+w)*tile),clamp(y,ty*tile,(ty+h)*tile)]);
 const camps=(zone.landmarks||[]).filter(l=>l.kind==='camp').map(l=>[l.x*tile+8,l.y*tile+10]);
 const variant=WATER_VARIANTS[zone.id]||({snow:'river-glacial',swamp:'river-marsh',desert:'river-oasis',pine:'river-woodland',jungle:'river-woodland'})[zone.biome]||'river';
 // A wider but quiet audible bank makes the water legible before reaching it.
 const basePeak=variant==='river-marsh'||variant==='river-oasis'?.035:variant==='river-rapids'?.05:.046;
 let cascade=silent.cascade;
 if(zone.id==='trail:0:1'){
  let plan=riverPlans.get(zone.id);if(!plan){plan=riverIdentityPlan(zone);if(plan)riverPlans.set(zone.id,plan)}
  if(plan){const points=plan.cells.filter(c=>(plan.horizontal?c.x:c.y)===plan.cascadeAt).map(c=>[c.x*tile+8,c.y*tile+8]);cascade=nearest(points,106,.034)}
 }
 return {river:{...nearest(waters,215,basePeak),variant},fire:nearest(camps,82,.047),cascade};
}
// Original procedural loops; no third-party recordings or downloads.
// Seeded noise, low amplitude and protected loop edges avoid clipping/clicks.
export function regionalWaterSamples(kind,rate=44100){
 const type=kind.replace('river-',''),duration=11,len=Math.floor(rate*duration),out=new Float32Array(len);
 let seed=0x91e273;for(const ch of type)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
 let bass=0,mid=0,slow=0,last=0,bubble=0;
 const bassA=Math.exp(-1/(rate*.008)),midA=Math.exp(-1/(rate*.0006)),slowA=Math.exp(-1/(rate*.05)),bubbleA=Math.exp(-1/(rate*.035));
 for(let i=0;i<len;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/2147483648-1,t=i/rate,p=t/duration*Math.PI*2;
  bass=bass*bassA+noise*(1-bassA);mid=mid*midA+noise*(1-midA);slow=slow*slowA+noise*(1-slowA);const bright=mid-bass;
  if((seed&65535)<4)bubble=Math.max(bubble,.16+((seed>>>16)&255)/255*.22);bubble*=bubbleA;
  const tide=.5+.5*Math.sin(p*2+.8*Math.sin(p*3)),wash=.7+.3*Math.sin(p*3+1.4*Math.sin(p*5));
  let v;
  if(type==='cascade')v=(bass*1.30+slow*2.3+mid*.55+bright*.23)*(.78+.22*tide);
  else if(type==='rapids')v=(bass*.86+mid*.8+bright*.25+slow*.4)*(.64+.36*tide)+bubble*bright*.20;
  else if(type==='marsh')v=(slow*1.8+bass*.60+mid*.17)*(.44+.56*tide)+bubble*bass*.18;
  else if(type==='oasis')v=(bass*.84+mid*.24+slow*.7)*(.24+.76*tide*tide)+bubble*(mid*.15+last*.1);
  else if(type==='glacial')v=(bass*.70+mid*.54+bright*.17)*(.65+.35*wash)+bubble*bright*.18;
  else v=(bass*.85+mid*.42+slow*.55)*wash+bubble*mid*.13;
  last=mid;out[i]=clamp(v,-.86,.86)*Math.min(1,i/(rate*.055),(len-1-i)/(rate*.055));
 }
 out[0]=out[len-1]=0;return out;
}
export function landmarkSamples(kind,rate=44100){
 if(kind.startsWith('river-')&&WATER_SOUND_VARIANTS.includes(kind))return regionalWaterSamples(kind,rate);
 const len=Math.floor(rate*7),samples=new Float32Array(len),decay=Math.exp(-1/(rate*.012));
 let seed=kind==='river'?0x42313:0x5edafe,low=0,slow=0,env=0;
 for(let i=0;i<len;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/2147483648-1;
  low=.85*low+.15*noise;slow=.995*slow+.005*noise;
  const time=i/rate,phase=time/7*Math.PI*2;
  let v;
  if(kind==='river'){
   const wash=.72+.21*Math.sin(phase*3)+.07*Math.sin(phase*7);
   v=(low*.55+noise*.13+slow*.32)*wash;
  }else{
   // Small dry ember crackles at sparse randomized intervals, above a soft bed.
   if((seed&65535)<9)env=Math.max(env,.26+((seed>>>16)&255)/255*.22);
   env*=decay;v=low*.18+(noise*.55+low*.45)*env;
  }
  samples[i]=clamp(v,-1,1)*Math.min(1,i/(rate*.06),(len-1-i)/(rate*.06));
 }
 samples[0]=samples[len-1]=0;return samples;
}
