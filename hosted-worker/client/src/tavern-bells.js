// Soft original handbell tones with low wooden resonance, no abrasive high
// frequency sweep. The same notes have visual labels for muted players.
const frequencies=[261.63,329.63,392,440];
export function bellNoteSamples(note,rate){
 if(!Number.isInteger(note)||note<0||note>3||!Number.isFinite(rate)||rate<1000)return null;
 const f=frequencies[note],n=Math.round(rate*.68),samples=new Float32Array(n);
 for(let i=0;i<n;i++){const t=i/rate,a=Math.min(1,t/.009),end=Math.min(1,(.68-t)/.06),v=.68*Math.sin(Math.PI*2*f*t)*Math.exp(-t*7)+.19*Math.sin(Math.PI*2*f*2.01*t)*Math.exp(-t*12)+.075*Math.sin(Math.PI*2*f*2.69*t)*Math.exp(-t*18)+.04*Math.sin(Math.PI*2*f*.51*t)*Math.exp(-t*14);samples[i]=v*a*end*.78;}
 return samples;
}
export function paintBellStand(g,x,y,note=null,time=0,reduced=false){
 g.fillStyle(0x342c28,.55);g.fillEllipse(x,y+4,86,13);g.fillStyle(0x654d38,1);g.fillRect(x-40,y-6,80,5);g.fillStyle(0xa47a4c,1);g.fillRect(x-38,y-8,76,3);
 g.fillStyle(0x664a32,1);g.fillRect(x-38,y-52,5,45);g.fillRect(x+33,y-52,5,45);g.fillRect(x-40,y-54,80,7);g.fillStyle(0xc99c65,1);g.fillRect(x-39,y-53,78,2);
 for(let i=0;i<4;i++){const px=x-27+i*18,lit=note===i,dy=lit&&!reduced?Math.round(Math.sin(time/70)*2):0,py=y-39+dy;
  if(lit){g.fillStyle(0xf6d88b,.15);g.fillEllipse(px,py+8,29,33);g.fillStyle(0xffe3a3,.26);g.fillEllipse(px,py+8,20,23)}g.fillStyle(0xa38a5e,1);g.fillRect(px-1,y-48,2,8);g.fillStyle(0x8c622f,1);g.fillRect(px-4,py,8,4);g.fillRect(px-6,py+4,12,10);g.fillRect(px-8,py+14,16,4);g.fillStyle(lit?0xffdb82:0xd6b268,1);g.fillRect(px-3,py+1,6,3);g.fillRect(px-5,py+5,10,8);g.fillRect(px-7,py+13,14,3);g.fillStyle(0xf9e0a5,1);g.fillRect(px-4,py+6,2,8);g.fillStyle(0x946331,1);g.fillRect(px-2,py+17,4,4);}
 g.fillStyle(0x77553b,1);g.fillRect(x-4,y-8,8,9);g.fillStyle(0xdfcba1,1);g.fillRect(x-9,y-13,18,6);g.fillStyle(0x987b57,1);g.fillRect(x-6,y-11,12,1);
}
