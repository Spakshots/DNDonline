// Small, original town ambiences. Each location has a distinct timbral mix
// and sparse environmental events rather than the same generic city loop.
// The shared audio engine owns master gain, DM volume, fades and source life.
import {animalRecording} from "./animal-recordings.js";
const TAU=2*Math.PI,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const sin=(f,t)=>Math.sin(TAU*f*t),shaped=(p)=>Math.pow(Math.max(0,Math.sin(Math.PI*p)),1.5);
const onset=(u,n)=>Math.min(1,Math.max(0,u)/n);
export const TOWN_SOUND_SPECS=Object.freeze({
 'town-harbor':[49,2300,.070],
 'town-verdant':[53,2350,.057],
 'town-sunstone':[57,2600,.067],
 'town-moonfen':[51,1750,.061],
 'town-frostfall':[54,2000,.063],
 'town-highspire':[58,2400,.075],
 'town-juniper':[61,1100,.048],
 'town-lanternrest':[55,2050,.057],
 'town-gullrock':[52,2100,.058],
 'town-lanternterrace':[48,2300,.056],
 'town-skywatch':[56,2700,.056]
});
// floor = low, soft mid, rustling wind, distant murmur, airy resonance.
// Events are acoustic scenes with timing variations chosen once on entry.
// Every clip remains comfortably below full scale even if several overlap.
const SCENES={
 'town-harbor':{
  floor:[.100,.032,.025,0,.006],tone:80,
  events:[
   [3.4,'lap',2.20,0,.26],[7.9,'wood',1.46,105,.32],[12.8,'rope',1.13,138,.29],[17.6,'lap',2.5,0,.28],
   [22.1,'bell',1.75,255,.26],[25.3,'wood',1.6,92,.29],[31.9,'lap',2.1,0,.21],[36.8,'rope',1.3,122,.26],[43.7,'wood',1.5,115,.28]
  ]
 },
 'town-verdant':{
  floor:[.044,.075,.052,0,0],tone:0,
  events:[
   [2.8,'bird',2.8,1,.26],[8.1,'leaf',2.20,0,.35],
   [12.5,'drip',.52,1100,.31],[13.0,'drip',.38,1450,.23],
   [18.9,'bird',3.2,6,.25],[26.5,'leaf',2.6,0,.30],
   [33.4,'bird',2.8,13,.23],[39.5,'drip',.48,760,.30],[48.7,'leaf',1.6,0,.26]
  ]
 },
 'town-sunstone':{
  floor:[.075,.061,.042,.024,0],tone:0,
  events:[
   [4.4,'cloth',2.1,0,.30],[10.1,'bell',1.68,365,.30],[10.75,'bell',1.42,515,.24],
   [16.8,'hoof',.24,86,.36],[17.28,'hoof',.23,105,.34],[17.86,'hoof',.26,92,.31],
   [21.0,'cloth',2.8,0,.26],[29.5,'bell',1.5,294,.29],[30.18,'bell',1.45,442,.24],
   [37.2,'cloth',2.5,0,.28],[41.2,'camel',.63,0,.035],[44.9,'bell',1.2,335,.29],[45.67,'bell',1.32,503,.21],[50.7,'hoof',.25,83,.26]
  ]
 },
 'town-moonfen':{
  floor:[.102,.053,.045,0,0],tone:0,
  events:[
   [3.3,'frog',3.1,0,.27],[8.3,'reed',1.8,0,.27],
   [13.4,'frog',3.6,4,.24],[20.6,'drip',.52,670,.22],
   [26.1,'frog',2.8,8,.27],[33.8,'reed',2.5,0,.31],
   [39.6,'frog',3.2,11,.24],[46.4,'reed',2.2,0,.25]
  ]
 },
 'town-frostfall':{
  floor:[.085,.036,.018,0,.010],tone:105,
  events:[
   [3.3,'frost',.42,370,.31],[8.2,'wood',1.36,119,.25],[12.8,'settle',1.4,0,.30],
   [18.6,'frost',.33,460,.28],[19.17,'frost',.38,340,.23],[25.1,'wood',1.6,91,.33],
   [31.8,'settle',1.6,0,.25],[39.4,'frost',.57,422,.31],[44.3,'wood',1.28,103,.26],[48.8,'settle',1.4,0,.24]
  ]
 },
 'town-highspire':{
  floor:[.118,.102,.019,.078,0],tone:0,
  events:[
   [3.1,'wheel',2.6,57,.33],[3.8,'hoof',.18,135,.45],[4.13,'hoof',.21,102,.39],[4.61,'hoof',.18,138,.36],[4.96,'hoof',.21,113,.30],
   [11.0,'bell',2.9,176,.42],[17.2,'wheel',3.4,68,.39],[18.1,'hoof',.18,102,.40],[18.39,'hoof',.18,136,.42],[18.96,'hoof',.20,105,.32],
   [25.3,'bell',2.5,211,.35],[31.4,'wheel',2.8,62,.33],[32.8,'hoof',.19,123,.40],[33.18,'hoof',.16,105,.38],[33.61,'hoof',.19,128,.31],
   [37.4,'horse',2.25,0,.07],[41.3,'bell',2.55,176,.32],[49.6,'wheel',3.3,53,.36],[50.9,'hoof',.19,116,.32],[51.23,'hoof',.18,141,.36],[51.67,'hoof',.20,109,.34]
  ]
 },
 'town-juniper':{
  floor:[.085,.065,.046,0,0],tone:0,
  events:[
   [5.4,'coo',3.9,0,.24],[15.7,'leaf',2.6,0,.29],
   [27.9,'wood',1.35,110,.23],[33.2,'coo',5.1,5,.22],
   [47.2,'leaf',3.8,0,.31],[55.5,'wood',1.6,100,.20]
  ]
 },
 'town-lanternrest':{
  floor:[.072,.035,.028,0,0],tone:0,
  events:[
   [4.1,'ember',.28,190,.24],[5.4,'ember',.23,215,.20],[10.7,'cloth',1.8,0,.19],
   [15.2,'hoof',.27,82,.27],[16.1,'hoof',.24,105,.25],[17.1,'hoof',.24,86,.24],[19.1,'wood',1.35,110,.26],
   [24.6,'ember',.21,225,.22],[29.7,'ember',.26,170,.25],[30.4,'ember',.21,194,.24],
   [37.9,'wheel',2.8,54,.24],[44.3,'cloth',2.1,0,.22],[49.7,'ember',.28,180,.23]
  ]
 },
 'town-gullrock':{
  floor:[.065,.045,.025,0,.004],tone:65,
  // Lighthouse/island life is quieter than Emberhaven's working harbour.
  // Real gull voices are still supplied independently by the gull scheduler.
  events:[
   [4.4,'bell',2.8,196,.29],[9.3,'lap',1.75,0,.26],[15.9,'rope',1.23,96,.23],
   [21.7,'lap',2.45,0,.24],[30.8,'bell',2.5,208,.26],[38.2,'lap',2.3,0,.25],[45.6,'rope',1.4,115,.22]
  ]
 },
 'town-lanternterrace':{
  floor:[.082,.058,.026,0,.007],tone:102,
  events:[
   [3.4,'wood',1.35,88,.24],[7.3,'bell',1.85,405,.20],[8.2,'bell',1.30,610,.15],
   [14.5,'leaf',2.7,0,.25],[20.5,'wood',1.6,128,.23],[27.2,'bell',1.76,470,.24],
   [33.4,'leaf',2.3,0,.20],[39.3,'wood',1.4,103,.22],[43.8,'bell',1.65,385,.19]
  ]
 },
 'town-skywatch':{
  floor:[.067,.036,.038,0,.025],tone:171,
  events:[
   [3.5,'air',2.9,229,.20],[11.4,'bell',2.65,635,.20],[18.9,'air',3.6,280,.25],
   [28.4,'frost',.46,485,.21],[31.7,'air',3.15,245,.19],
   [40.6,'bell',2.55,744,.19],[48.9,'air',2.9,210,.22]
  ]
 }
};
function renderEvent(out,rate,event,random){
 const [at,kind,duration,base,weight]=event;
 const start=Math.round(at*rate),count=Math.round(duration*rate);
 let l=0,m=0,phase=0;
 const voice={coo:'woodpigeon',bird:'blackbird',frog:'commonfrog',camel:'camel1',horse:'horse'}[kind];
 const recording=voice?animalRecording(voice,rate):null;
 for(let i=0;i<count;i++){
  const index=start+i;if(index<0||index>=out.length)continue;
  const t=i/rate,p=i/count,noise=random()*2-1;l=.946*l+.054*noise;m=.79*m+.21*noise;
  const envelope=shaped(p);
  let sample=0;
  switch(kind){
   // Water/foliage/clothing: dampened noise with a slow moving envelope, not hiss.
   case 'lap':sample=(.68*l+.28*m)*envelope*(.65+.35*Math.sin(Math.PI*p*3)**2);break;
   case 'leaf':sample=(.38*l+.46*m)*envelope*(.42+.58*Math.sin(TAU*p*.85+.8)**2);break;
   case 'reed':sample=(.61*l+.22*m)*envelope*(.5+.5*Math.sin(TAU*p*2.1)**2);break;
   case 'cloth':sample=(.66*l+.24*m)*envelope*(.3+.7*Math.sin(TAU*p+.6)**2);break;
   case 'settle':sample=(.82*l+.12*m)*envelope;break;
   case 'wood':case 'rope':{
    phase+=TAU*base*(.9+.12*Math.sin(p*2.4)+.07*Math.sin(p*8))/rate;
    sample=envelope*(.16*Math.sin(phase)+.028*Math.sin(phase*2.17)+.36*l+.07*m)*(kind==='rope'?.64:1);
    break;
   }
   // Recognizable, actual field recordings. Soft fades only; no oscillators.
   case 'coo':case 'bird':case 'frog':case 'camel':case 'horse':{
    const j=Math.floor(base*rate)+i;sample=(recording[j]||0)*Math.min(1,t/.14,(duration-t)/.18);break;
   }
   case 'bell':{
    // Metal resonator modes decay at different rates after a soft strike.
    const tail=onset(t,.025)*Math.min(1,(duration-t)/.14);
    sample=tail*(.40*sin(base,t)*Math.exp(-t/(duration*.33))+.16*sin(base*2.03,t)*Math.exp(-t/(duration*.20))+.045*sin(base*2.91,t)*Math.exp(-t/(duration*.12)));
    break;
   }
   case 'hoof':{
    const a=onset(t,.009)*Math.exp(-p*5)*Math.min(1,(1-p)*5);
    sample=a*(.6*l+.30*sin(base,t)+.15*m);
    break;
   }
   case 'wheel':sample=envelope*(.53*l+.18*m+.07*sin(base,t)*(.6+.4*Math.sin(p*7.7)));break;
   case 'drip':sample=onset(t,.011)*Math.exp(-p*5)*Math.min(1,(1-p)*6)*(.39*sin(base*(1-p*.18),t)+.11*sin(base*.54,t)+.05*l);break;
   case 'frost':sample=onset(t,.015)*Math.exp(-p*4.7)*Math.min(1,(1-p)*5)*(.31*sin(base*(1-.05*p),t)+.10*l+.06*m);break;
   case 'ember':sample=onset(t,.013)*Math.exp(-p*6)*Math.min(1,(1-p)*6)*(.42*l+.23*sin(base,t)+.09*m);break;
   case 'air':{
    phase+=TAU*base*(.91+.16*Math.sin(p*Math.PI))/rate;
    sample=envelope*(.34*l+.20*m+.14*Math.sin(phase)+.03*Math.sin(phase*1.99));
    break;
   }
  }
  out[index]+=sample*weight;
 }
}
/** Returns an original mono loop; a varying initial floor and local events
 * modestly jitter in timing, pitch and weight on travel back into town. */
export function townSamples(kind,rate=16000,random=Math.random){
 const spec=TOWN_SOUND_SPECS[kind],scene=SCENES[kind];
 if(!spec||!scene||!Number.isFinite(rate)||rate<1000)return new Float32Array(0);
 const duration=spec[0],n=Math.floor(duration*rate),out=new Float32Array(n);
 let low=0,mid=0,phase=0;const [lowGain,midGain,windGain,murmurGain,airGain]=scene.floor;
 const windPhase=random()*TAU,secondPhase=random()*TAU;
 for(let i=0;i<n;i++){
  const t=i/rate,noise=random()*2-1;low=.958*low+.042*noise;mid=.83*mid+.17*noise;
  const gust=.4+.6*Math.sin(t*.58+windPhase+.55*Math.sin(t*.23+secondPhase))**2;
  const density=.6+.4*Math.sin(t*.72+secondPhase)**2;
  const murmur=murmurGain*density*(.35*sin(112,t)+.36*Math.sin(TAU*143*t+1.4*Math.sin(t*.91))+.16*Math.sin(TAU*231*t+1.2*Math.sin(t*.71)));
  if(scene.tone)phase+=TAU*scene.tone*(.95+.08*Math.sin(t*.63+secondPhase))/rate;
  out[i]=low*lowGain+mid*midGain+(mid*.7+low*.3)*windGain*gust+murmur+airGain*Math.sin(phase)*gust;
 }
 for(const [at,type,d,pitch,weight] of scene.events){
  const t=clamp(at+(random()-.5)*.60,.3,duration-d-.35),frequency=pitch*(.95+random()*.10),w=weight*(.88+random()*.24);
  renderEvent(out,rate,[t,type,d,frequency,w],random);
 }
 // Taper loop edges deterministically. Limit aggregate RMS and transients to
 // comfortable background level, without boosting sparse events into a shriek.
 let sq=0;for(let i=0;i<n;i++){out[i]*=Math.min(1,i/(rate*.22),(n-1-i)/(rate*.22));sq+=out[i]*out[i]}
 const rms=Math.sqrt(sq/n)||1,gain=Math.min(1,.065/rms);
 for(let i=0;i<n;i++)out[i]=clamp(out[i]*gain,-.68,.68);
 return out
}
