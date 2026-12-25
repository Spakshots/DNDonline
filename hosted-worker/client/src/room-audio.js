// Quiet interior-specific acoustic beds. All sources are inanimate:
// fire, wood, cloth, water, paper, distant iron and soft room resonance.
export const ROOM_SOUND_SPECS=Object.freeze({
 'room-hearth':[41,1500,.12],'room-tavern':[47,1600,.13],'room-bellcourt':[39,1400,.09],
 'room-forge':[43,1500,.12],'room-sanctuary':[53,1000,.11],'room-archive':[49,1400,.11],
 'room-crypt':[51,1100,.10],'room-cistern':[37,1250,.11],'room-market':[41,1750,.10],
 'room-coast':[43,1000,.12],'room-snow':[47,1000,.11],'room-woodland':[43,1250,.10],
 'room-desert':[39,1000,.09],'room-marsh':[47,1100,.10],'room-hall':[43,1400,.09]
});
const TAU=Math.PI*2;
const envelope=(t,from,d)=>{const q=(t-from)/d;return q>0&&q<1?Math.sin(Math.PI*q)**2:0};
const hit=(t,from,d)=>{const q=t-from;return q>=0&&q<d*7?(1-Math.exp(-q/.004))*Math.exp(-q/d):0};
const clickTimes=[1.4,4.6,5.2,9.7,14.3,17.4,18.6,22.8,28.1,28.6,34.5,38.2,43.6,47.2,50.3];
export function roomSamples(kind,rate=16000,random=Math.random){
 const spec=ROOM_SOUND_SPECS[kind];if(!spec)return new Float32Array(0);
 const duration=spec[0],out=new Float32Array(Math.floor(rate*duration));
 let low=0,mid=0,soft=0;const jitter=clickTimes.map(t=>t+(random()-.5)*.7),evenJitter=jitter.filter((_,j)=>j%2===0);
 for(let i=0;i<out.length;i++){
  const t=i/rate,n=random()*2-1;low=.975*low+.025*n;mid=.88*mid+.12*n;soft=.74*soft+.26*n;
  let v=low*.12;const breath=.25+.65*Math.sin(t*.39+.8*Math.sin(t*.13))**2;
  if(kind==='room-hearth'||kind==='room-tavern'||kind==='room-bellcourt'||kind==='room-snow'){
   v=low*(kind==='room-snow'?.47:.36)*breath+mid*.10;
   for(const at of jitter){const e=hit(t,at,.042);if(e)v+=e*(mid*.36+soft*.11);}
   if(kind==='room-tavern'||kind==='room-bellcourt')for(const at of [7.3,7.9,21.2,34.5]){const e=hit(t,at,.12),u=t-at;if(e)v+=e*(.09*Math.sin(TAU*105*u)+mid*.13);}
   if(kind==='room-tavern')for(const [at,f] of [[3.7,130.8],[12.4,164.8],[27.5,146.8],[41.1,110]]){const e=envelope(t,at,1.9);if(e)v+=e*.055*Math.sin(TAU*f*(t-at));}
  }else if(kind==='room-forge'){
   v=low*.34*breath+mid*.05;for(const [j,at] of [3.2,3.89,4.7,14.8,15.48,26.3,27.1,36.2,36.82].entries()){const u=t-at,e=hit(t,at,.15);if(e)v+=e*(.19*Math.sin(TAU*(121+j%3*24)*u)+.035*Math.sin(TAU*262*u)+mid*.11);}
  }else if(kind==='room-sanctuary'||kind==='room-crypt'){
   v=low*(kind==='room-crypt'?.25:.12);for(const [j,at] of [2.1,11.3,25.7,38.6,46.4].entries()){const u=t-at,e=envelope(t,at,kind==='room-crypt'?2.7:5.2);if(e)v+=e*(.061*Math.sin(TAU*[98,110,130.8,146.8,110][j]*u)+.018*Math.sin(TAU*[146.8,164.8,196,220,164.8][j]*u));}
   if(kind==='room-crypt')for(const at of [5.4,16.1,29.2,31.5,42.8]){const u=t-at;for(const [delay,gain] of [[0,1],[.25,.30],[.63,.12]]){const e=hit(t,at+delay,.14);if(e)v+=e*gain*(.11*Math.sin(TAU*(198*u-8*u*u))+.10*mid);}}
  }else if(kind==='room-archive'){
   v=low*.06+mid*.012;for(const at of [3.9,7.8,18.8,26.2,26.9,39.2,45.5]){const e=envelope(t,at,.45);if(e)v+=e*(mid*.21+soft*.08);}
   for(const at of [12.7,34.4]){const e=hit(t,at,.12);if(e)v+=e*.13*low;}
  }else if(kind==='room-cistern'||kind==='room-marsh'){
   v=low*.22*breath+mid*.095;for(const at of [2.7,7.1,12.5,22.3,30.5,35.2,43.4]){const u=t-at,e=hit(t,at,.18);if(e)v+=e*(.11*Math.sin(TAU*(116*u-8*u*u))+mid*.13);}
  }else if(kind==='room-market'||kind==='room-hall'){
   v=low*.11+mid*.024;for(const at of evenJitter){const e=hit(t,at,.10),u=t-at;if(e)v+=e*(.11*Math.sin(TAU*102*u)+mid*.11);}
   for(const at of [8.7,20.6,33.4]){const e=envelope(t,at,.8);if(e)v+=e*(.09*mid+.035*soft);}
  }else if(kind==='room-coast'||kind==='room-woodland'||kind==='room-desert'){
   const swells=kind==='room-coast'?.23+.68*Math.sin(t*.74+.7*Math.sin(t*.12))**2:breath;
   v=low*(kind==='room-coast'?.43:kind==='room-desert'?.27:.16)*swells+mid*.045*swells;
   for(const at of [4.4,15.7,28.6,35.9]){const e=envelope(t,at,.85),u=t-at;if(e)v+=e*(.035*Math.sin(TAU*(87*u+Math.sin(u*3)))+mid*.10);}
  }
  const edge=Math.max(0,Math.min(1,t/.35,(duration-t)/.35));out[i]=Math.max(-.65,Math.min(.65,v))*edge;
 }
 return out;
}
