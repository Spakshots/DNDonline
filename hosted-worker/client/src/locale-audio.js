import {ROOM_SOUND_SPECS,roomSamples} from './room-audio.js';
// Lightweight original environmental sound textures, baked at 22 kHz.
// Long irregular event timing avoids the "obvious loop" feel.
// Samples are normalized/bounded; the shared master handles user volume/mute.
import {gullCallSamples,nextGullCall} from './gull-calls.js';
import {TOWN_SOUND_SPECS,townSamples} from './town-audio.js';
import {animalRecording} from './animal-recordings.js';
const TAU=2*Math.PI;
const env=(t,start,duration)=>{const q=(t-start)/duration;return q>0&&q<1?Math.sin(Math.PI*q)**1.5:0};
const bump=(t,start,decay)=>t>=start&&t<start+decay*5?Math.exp(-(t-start)/decay):0;
export const LOCALE_SOUND_SPECS=Object.freeze({
 'moonroot-grove':[63,1800,.07],'rootheart-sanctum':[61,1200,.055],'cinderfall-forge':[59,1600,.08],'frostglass-lake':[67,1050,.055],'steamveil-baths':[43,1250,.06],'town-crown-arcade':[54,1800,.075],'desert-ruin':[49,1050,.064],'solar-vault':[57,1300,.078],'lookout-sea':[43,1100,.075],'lookout-harbor':[41,1300,.07],'lookout-sky':[47,950,.065],'lookout-city':[37,1150,.057],'lookout-marsh':[53,900,.07],'crystal-minecart':[41,1250,.10],'dunewind-sailcart':[37,1150,.065],'cloudbreak-ropeway':[41,1050,.065],'marsh-punt':[47,1700,.095],'canopy-bridges':[61,1500,.072],'sea-grotto':[53,1350,.080],city:[35,1800,.070],gulls:[43,6400,.045],ship:[37,1500,.065],frost:[39,1500,.055],
 ...TOWN_SOUND_SPECS,...ROOM_SOUND_SPECS,
 'battle-thunder':[31,1300,.075],'battle-ruins':[29,1800,.058],'battle-fen':[27,1800,.052],'battle-forest':[33,2600,.052],
 'battle-crystal':[46,3400,.18],'battle-desert':[41,1900,.10],'battle-jungle':[37,2900,.095],'battle-city':[44,2200,.095]
});
export function localeSamples(kind,rate=22050,random=Math.random){
 if(Object.hasOwn(ROOM_SOUND_SPECS,kind))return roomSamples(kind,rate,random);
 if(Object.hasOwn(TOWN_SOUND_SPECS,kind))return townSamples(kind,rate,random);
 const spec=LOCALE_SOUND_SPECS[kind];if(!spec)return new Float32Array(0);
 const [duration]=spec,n=Math.floor(rate*duration),out=new Float32Array(n);
 let low=0,mid=0,high=0;
 // Each voice uses a soft changing fundamental, without recorded speech.
 const carriage=[5.3,5.7,6.02,6.4,19.2,19.56,19.96,20.28,30.4,30.74,31.12];
 // Offline preview uses the same randomly timed calls as the live scheduler.
 const gulls=[];if(kind==='gulls'){let plan=null,t=0;while(t<duration){plan=nextGullCall(plan,random);t+=plan.gap;const clip=gullCallSamples(plan.variant,rate);if(t<duration)gulls.push({start:Math.round(t*rate),clip,volume:plan.volume});t+=clip.length/rate}}
 const creaks=[4.2,13.7,26.4,33.2],ice=[8.6,21.1,32.5];
 const voices=kind==='moonroot-grove'?{name:'woodpigeon',clips:[[9.5,0,3.5],[37.3,5,4.5]],gain:.18}:kind==='marsh-punt'?{name:'commonfrog',clips:[[7.3,0,3.0],[22.8,4,3.2],[38.4,10,3.2]],gain:.17}:kind==='battle-fen'?{name:'commonfrog',clips:[[2.4,0,3.2],[11.6,4,3.1],[21.3,10,3.3]],gain:.26}:kind==='battle-jungle'?{name:'blackbird',clips:[[2.2,1,2.8],[12.5,6,3.0],[29.2,13,2.6]],gain:.24}:kind==='battle-forest'?{name:'woodpigeon',clips:[[5.2,0,3.9],[21.8,5,4.5]],gain:.2}:null;
 const rawVoice=voices?animalRecording(voices.name,rate):null;
 const voiceAt=t=>{if(!voices)return 0;let sum=0;for(const [at,from,len] of voices.clips){const u=t-at;if(u>=0&&u<len)sum+=(rawVoice[Math.floor((from+u)*rate)]||0)*Math.min(1,u/.15,(len-u)/.18)*voices.gain}return sum};

 for(let i=0;i<n;i++){
  const t=i/rate,u=t/duration,noise=random()*2-1;low=.96*low+.04*noise;mid=.78*mid+.22*noise;high=.47*high+.53*noise;
  let value=0;
  if(kind==='moonroot-grove'){
   const breeze=.15+.48*Math.pow(.5+.5*Math.sin(t*.31+Math.sin(t*.12)),3);value=low*.23*breeze+mid*.055*breeze+voiceAt(t);
   for(const [at,f] of [[7.2,196],[19.6,220],[34.2,164.8],[49.5,261.6]]){const a=env(t,at,3.2);if(a)value+=a*(.04*Math.sin(TAU*f*(t-at))+.014*Math.sin(TAU*f*1.5*(t-at)))}
  }else if(kind==='rootheart-sanctum'){
   value=low*.07;for(const [at,f] of [[3.4,98],[12.8,146.8],[25.1,130.8],[38.6,110],[50.2,164.8]]){const a=env(t,at,5.3);if(a)value+=a*(.052*Math.sin(TAU*f*(t-at))+.021*Math.sin(TAU*f*1.5*(t-at)))}
  }else if(kind==='cinderfall-forge'){
   const wash=.2+.62*Math.pow(.5+.5*Math.sin(t*.38+1.6*Math.sin(t*.09)),2);
   value=low*.42*wash+mid*.045*wash;
   for(const [at,f] of [[2.8,76],[11.7,93],[23.1,67],[31.6,84],[48.2,62],[54.8,102]]){const u=t-at,a=bump(t,at,.46),b=bump(t,at,.055);if(a)value+=a*.13*Math.sin(TAU*(f*u-3*u*u))+b*.08*mid}
   for(const at of [7.5,8.06,8.78,35.2,35.85,36.31]){const u=t-at,a=bump(t,at,.14);if(a)value+=a*(.12*Math.sin(TAU*172*u)+.044*Math.sin(TAU*259*u)+.08*mid)}
  }else if(kind==='steamveil-baths'){
   const wash=.4+.28*Math.sin(t*.65+.75*Math.sin(t*.18));value=low*.35*wash+mid*.075*wash;
   for(const [at,f] of [[1.4,79],[4.9,92],[9.3,66],[15.8,88],[22.4,74],[28.7,98],[36.1,70],[40.2,90]]){const u=t-at,a=bump(t,at,.32);if(a)value+=a*(.09*low+.035*Math.sin(TAU*(f*u-6*u*u)))}
  }else if(kind==='frostglass-lake'){
   // Deep lake resonance, occasional ice-settling clicks, no shrill whistling.
   const a=.2+.45*Math.pow(.5+.5*Math.sin(t*.33+1.1*Math.sin(t*.1)),2);value=low*.20*a+mid*.024*a;
   for(const [start,pitch] of [[3.5,62],[9.9,93],[23.2,72],[40.4,55],[44.1,81],[60.1,68]]){const u=t-start,b=bump(t,start,.42),q=bump(t,start,.065);if(b)value+=.16*b*Math.sin(TAU*(pitch*u-3.4*u*u))+.10*q*mid}
  }else if(kind==='town-crown-arcade'){
   value=low*.10+mid*.036;
   for(const start of [2,2.3,7.8,8.1,8.4,18.3,18.6,25.4,31.4,31.7,43.7,44,51.2]){const a=bump(t,start,.036);if(a)value+=a*(.13*mid+.11*Math.sin(TAU*133*(t-start)))}
   for(const [start,freq] of [[4.7,196],[5.0,261.6],[5.3,329.6],[15.6,220],[15.9,293.7],[34.5,196],[34.8,245],[35.1,293.7],[48.4,261.6]]){const u=t-start,a=env(t,start,.75);if(a)value+=a*(.10*Math.sin(TAU*freq*u)+.03*Math.sin(TAU*freq*2*u))}
  }else if(kind==='desert-ruin'){
   const gust=.15+.60*Math.pow(.5+.5*Math.sin(t*.47+.9*Math.sin(t*.19)),3);value=low*.36*gust+mid*.07*gust;
   for(const start of [4,9.7,21,33.2,44]){const a=env(t,start,1.8);if(a)value+=a*mid*.14}
  }else if(kind==='solar-vault'){
   value=low*.055;for(const [at,freq] of [[3.3,196],[13.7,261.63],[28.1,220],[43.3,164.81]])for(const [delay,amp] of [[0,1],[.23,.31],[.59,.14]]){const u=t-at-delay,a=env(t,at+delay,2.8);if(a)value+=a*amp*(.07*Math.sin(TAU*freq*u)+.027*Math.sin(TAU*freq*1.5*u)+.018*low)}
  }else if(kind.startsWith('lookout-')){
   // Distant environmental audio heard through a sheltered window, soft
   // enough for indoor conversation. No synthetically imitated animal calls.
   const sea=kind==='lookout-sea'||kind==='lookout-harbor',sky=kind==='lookout-sky',marsh=kind==='lookout-marsh',city=kind==='lookout-city';
   const gust=.17+.48*Math.pow(.5+.5*Math.sin(t*(sea?.83:sky?.42:marsh?.27:.58)+Math.sin(t*.13)),2);
   value=low*(sea?.43:sky?.23:marsh?.17:.13)*gust+mid*(sea?.055:.025);
   if(kind==='lookout-sea')for(const at of [6.4,17.2,29.8,36.1]){const u=t-at,a=env(t,at,1.3);if(a)value+=a*(.045*low+.027*Math.sin(TAU*74*u+Math.sin(u*2)))}
   if(kind==='lookout-harbor')for(const [at,f] of [[4.3,131],[15.6,109],[28.3,146],[36.1,112]]){const u=t-at,a=env(t,at,.75);if(a)value+=a*(.042*Math.sin(TAU*f*u)+.016*mid)}
   if(sky||city||marsh)for(const [at,f] of [[8.2,sky?147:city?131:98],[22.7,sky?196:city?165:110],[32.2,sky?131:city?196:87]]){const u=t-at,a=env(t,at,2.1);if(a)value+=a*(.023*Math.sin(TAU*f*u)+.007*Math.sin(TAU*f*1.5*u))}
  }else if(kind==='crystal-minecart'){
   // Low wheel rumble and irregular iron rail joints, not a whistle.
   const roll=.5+.3*Math.sin(t*5.7+.15*Math.sin(t*.6));value=low*.28*roll+mid*.045+Math.sin(TAU*51*t)*.016*roll;
   for(const at of [1.4,1.8,5.1,5.6,10.2,10.7,16.2,16.6,22.9,23.5,30.7,31.4,37.2,37.8]){const u=t-at,a=bump(t,at,.09);if(a)value+=a*(.075*Math.sin(TAU*126*u)+.08*mid)}
  }else if(kind==='dunewind-sailcart'){
   // Low rushing sand, rhythmic wooden axle and cloth flutter. No sharp whistling.
   const gust=.2+.55*Math.pow(.5+.5*Math.sin(t*.78+1.2*Math.sin(t*.19)),2);
   value=low*.35*gust+mid*.09*gust+Math.sin(TAU*42*t)*.013*(.6+.4*Math.sin(t*2.3)**2);
   for(const [at,f] of [[2.7,91],[5.4,82],[11.8,106],[17.1,75],[24.6,98],[30.5,88],[34.2,104]]){const u=t-at,a=env(t,at,.81);if(a)value+=a*(.055*mid+.04*Math.sin(TAU*f*u+2*Math.sin(u*4)))}
  }else if(kind==='cloudbreak-ropeway'){
   // Gentle open-air gusts, subdued roller rumble and occasional wooden
   // cabin creak; intentionally no high whistles or synthetic animals.
   const gust=.22+.52*Math.pow(.5+.5*Math.sin(t*.51+1.1*Math.sin(t*.17)),2);
   value=low*.33*gust+mid*.06*gust+Math.sin(TAU*48*t)*.018*(.6+.4*Math.sin(t*1.7)**2);
   for(const [at,f] of [[3.4,105],[9.1,87],[15.7,123],[22.2,97],[31.8,76],[37.5,111]]){const u=t-at,a=env(t,at,.72);if(a)value+=a*(.075*mid+.055*Math.sin(TAU*f*u+3*Math.sin(u*4)));}
  }else if(kind==='marsh-punt'){
   const slow=.25+.55*Math.pow(.5+.5*Math.sin(t*1.03+.9*Math.sin(t*.21)),2);value=low*.38*slow+mid*.11*slow+voiceAt(t);
   for(const start of [2.1,4.7,9.3,12.2,18.4,24.6,28.2,33.9,40.3,44.4]){const a=bump(t,start,.13);if(a)value+=a*(mid*.28+high*.15);const b=env(t,start+.19,1.1);if(b)value+=b*low*.15}
  }else if(kind==='canopy-bridges'){
   const gust=.18+.62*Math.pow(.5+.5*Math.sin(t*.51+1.6*Math.sin(t*.13)),2);
   value=low*.22*gust+mid*.08*gust;
   for(const start of [4.1,13.8,27.2,29.3,43.6,56.1]){const a=env(t,start,1.1);if(a)value+=a*(.10*mid+.09*Math.sin(TAU*87*(t-start)+4*Math.sin((t-start)*3)))}
  }else if(kind==='sea-grotto'){
   // A distant, muffled sea swell with irregular foam and reverberant drips.
   // No high-pitched tonal whistle or repetitive animal-like synthesizer.
   const swell=.1+.46*Math.pow(.5+.5*Math.sin(t*.71+1.4*Math.sin(t*.19)),3);
   value=low*swell*.75+mid*swell*.13;
   for(const start of [3.1,10.8,11.7,19.6,29.9,36.2,48.5])for(const [delay,gain] of [[0,1],[.19,.34],[.43,.16]]){
    const a=bump(t,start+delay,.07);if(a)value+=a*gain*(mid*.17+low*.10);
   }
  }else if(kind==='city'){
   const density=.5+.5*Math.sin(TAU*(t*.14+.09*Math.sin(t*.46)))**2;
   const chatter=(Math.sin(TAU*116*t+2.2*Math.sin(t*.91))+Math.sin(TAU*168*t+2.1*Math.sin(t*.72))*.5+Math.sin(TAU*248*t+Math.sin(t*2.1))*.2)*density;
   value=.11*low+.12*mid+.028*chatter;
   for(const start of carriage){const a=bump(t,start,.034);if(a)value+=a*(.22*Math.sin(TAU*135*(t-start))+.18*mid)}
  }else if(kind==='gulls'){
   // Real herring gull calls: distant paired squawks, not synthesized pitch whines.
   for(const {start,clip,volume} of gulls){const j=i-start;if(j>=0&&j<clip.length)value+=clip[j]*volume}
   value+=.019*low
  }else if(kind==='ship'){
   // Hull waves, soft rope/timber creak and fading flutter from loose sail.
   const wave=.16+.78*(.5+.5*Math.sin(t*1.1+.8*Math.sin(t*.13)))**2;
   value=low*.43*wave+mid*.07*wave;
   for(const start of creaks){const a=env(t,start,1.6);if(a)value+=a*(.15*Math.sin(TAU*96*(t-start)+7*Math.sin((t-start)*2.7))+.1*mid)}
   for(const start of [10.1,24.2,34.5]){const a=env(t,start,1.3);if(a)value+=.15*a*high*(.4+.6*Math.sin((t-start)*34)**2)}
  }else if(kind==='frost'){
   const gust=.15+.85*(.5+.5*Math.sin(t*.61+.6*Math.sin(t*.23)))**2;
   value=low*.37*gust+mid*.08*gust+.075*Math.sin(TAU*155*t+5*Math.sin(t*.55))*gust;
   for(const start of ice){const a=bump(t,start,.085);if(a)value+=a*(.15*Math.sin(TAU*(620*(t-start)-550*(t-start)**2))+.18*high)}
  }else if(kind==='battle-thunder'){
   // Long, soft rolling thunder with a distant crack, not white-noise hiss.
   value=.04*low;
   for(const start of [3.2,15.1,25.6]){const a=bump(t,start,.62),slow=bump(t,start+.19,1.15);if(a||slow){const u=t-start;value+=a*(.16*mid+.13*Math.sin(TAU*52*u+1.2*Math.sin(u*6)))+slow*(.20*low+.085*Math.sin(TAU*37*u))}}
  }else if(kind==='battle-ruins'){
   value=.045*low;
   for(const start of [5.4,14.8,24.3]){const u=t-start;for(const [delay,weight] of [[0,1],[.27,.34],[.65,.15]]){const a=bump(t,start+delay,.31);if(a)value+=a*weight*(.12*Math.sin(TAU*310*u)+.038*Math.sin(TAU*463*u)+.02*mid)}}
  }else if(kind==='battle-fen'){
   value=.055*low;
   value+=voiceAt(t);
  }else if(kind==='battle-crystal'){
   // A cavern with quiet mineral resonance and uneven glassy echoes,
   // not constant bells: each drip/chime blooms and dies in open space.
   value=.06*low+.022*Math.sin(TAU*73*t)*(.4+.6*Math.sin(t*.72)**2);
   for(const [start,f] of [[.8,540],[7.2,770],[12.8,480],[20.9,630],[27.7,850],[35.1,560],[42.2,720]]){
    for(const [delay,gain] of [[0,1],[.23,.38],[.57,.19],[1.07,.08]]){
     const u=t-start-delay,a=bump(t,start+delay,.56)*Math.min(1,Math.max(0,u)/.018);if(!a)continue;
     value+=a*gain*(.20*Math.sin(TAU*f*u)+.07*Math.sin(TAU*f*2.69*u)+.035*Math.sin(TAU*f*4.2*u))
    }
   }
  }else if(kind==='battle-desert'){
   const gust=.25+.75*Math.sin(t*.35+.6*Math.sin(t*.17))**2;value=(.17*low+.045*mid)*gust;
   for(const start of [3.8,14.9,24.2,35.0]){const a=env(t,start,2.9);if(a)value+=a*(.09*high*(.4+.6*Math.sin(t*19)**2)+.015*Math.sin(TAU*185*t))}
  }else if(kind==='battle-jungle'){
   value=.045*mid+.023*low;
   value+=voiceAt(t);
   for(const start of [4.4,16.6,22.1,34.3]){const a=env(t,start,.4);if(a)value+=a*.18*mid}
  }else if(kind==='battle-city'){
   value=.035*low+.022*mid;
   for(const start of [2.3,12.6,24.9,38.8]){const u=t-start,a=env(t,start,1.7);if(a)value+=a*(.10*Math.sin(TAU*94*u+8*Math.sin(u*2.7))+.09*mid)}
   for(const start of [6.4,6.7,7.1,20.9,21.25,31.6,32.2,41.1]){const a=bump(t,start,.065);if(a)value+=a*(.16*Math.sin(TAU*245*(t-start))+.04*high)}
  }else if(kind==='battle-forest'){
   value=.035*mid;
   value+=voiceAt(t);
   for(const start of [12.2,25.6]){const a=bump(t,start,.03);if(a)value+=a*.27*mid}
  }
  const edge=Math.min(1,t/.12,(duration-t)/.12);
  out[i]=Math.max(-.9,Math.min(.9,value))*Math.max(0,edge)
 }
 return out
}
// A soft, damped crunch rather than a bright scratchy white-noise transient.
export function snowStepSamples(rate=48000,random=Math.random){
 const n=Math.floor(rate*.19),out=new Float32Array(n);let low=0;
 for(let i=0;i<n;i++){const t=i/rate,q=i/n,noise=random()*2-1;low=.81*low+.19*noise;const shape=Math.sin(Math.PI*q)**1.8,thump=Math.sin(TAU*103*t)*Math.exp(-q*6)*Math.min(1,q*16);out[i]=shape*low*.67+thump*.14}
 return out
}
