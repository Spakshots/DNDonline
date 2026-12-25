// Four distinctive engraved maritime beacons. Existing lanterns are retained
// as fixed geometry; these additional caps and colored glow are personal.
import {GROTTO_SIGNALS,grottoProgress} from '/shared/grotto-signals.js';
export function paintGrottoSignals(g,profile,time,reduced=false){
 const progress=grottoProgress(profile);
 const rect=(col,a,x,y,w,h)=>{g.fillStyle(col,a);g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
 for(const [i,m] of GROTTO_SIGNALS.entries()){
  const {x,y}=m,on=progress.includes(m.id),p=reduced?.6:.6+.4*Math.sin(time*.003+i*1.9);
  if(on){for(const [size,a] of [[36,.07],[26,.10],[16,.17]]){g.fillStyle(m.color,a*(.8+p*.2));g.fillCircle(x,y-17,size/2)}}
  rect(0x253942,1,x-10,y-23,20,14);rect(0x665e4b,1,x-8,y-24,16,4);rect(0xb29f76,1,x-7,y-23,14,2);
  rect(0x475052,1,x-6,y-19,12,9);rect(on?m.color:0x5e776f,on?.95:.75,x-4,y-18,8,7);
  rect(on?m.light:0x889a89,on?(.8+.2*p):.7,x-2,y-16,4,3);
  rect(0x928365,1,x-9,y-10,18,3);
  // Tiny engraved symbols: harbor, wave, star, house.
  const ink=on?m.light:0xa5b1a1,alpha=on?1:.88;
  if(i===0){rect(ink,alpha,x-1,y-30,2,6);rect(ink,alpha,x-4,y-27,8,2);rect(ink,alpha,x-4,y-29,2,3);rect(ink,alpha,x+2,y-29,2,3)}
  else if(i===1){for(let j=0;j<3;j++)rect(ink,alpha,x-6+j*4,y-29+(j%2)*2,4,2)}
  else if(i===2){rect(ink,alpha,x-1,y-34,2,8);rect(ink,alpha,x-4,y-31,8,2)}
  else{rect(ink,alpha,x-4,y-30,8,4);rect(ink,alpha,x-2,y-32,4,2);rect(0x3c504e,1,x-1,y-29,2,3)}
  if(on&&!reduced)for(let k=0;k<3;k++){const frame=(time*.002+k/3+i*.17)%1;rect(m.light,.6*(1-frame),x-4+k*4,y-23-frame*12,1,1)}
 }
}
