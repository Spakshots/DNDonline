// Three pre-existing loose-sail flutter windows in the ship ambience.
// Re-use the original material (not a new sound or a new audio buffer).
const loopSeconds=37;
const originalStarts=Object.freeze([10.1,24.2,34.5]);
const length=1.36;
export function nextSailFlap(previous=null,phase=0,random=Math.random){
 const unit=()=>Math.max(0,Math.min(.999999999,Number(random())||0));
 let index=Math.floor(unit()*originalStarts.length);
 if(index===previous?.index)index=(index+1)%originalStarts.length;
 const rate=.9+unit()*.23,volume=2.1+unit()*1.1;
 let gap=previous?4.1+unit()*5.3:2.5+unit()*3.4;
 const now=((Number(phase)||0)%loopSeconds+loopSeconds)%loopSeconds,wall=length/rate,margin=.24;
 // Preserve the bed's original flutter: never intentionally layer another
 // flap over it, even after wrapping the loop or resuming at a random offset.
 for(let turn=0;turn<3;turn++){
  const a=now+gap,b=a+wall;
  const hits=originalStarts.flatMap(s=>[0,loopSeconds,loopSeconds*2].map(shift=>s+shift))
    .filter(s=>a<s+1.3+margin&&b>s-margin);
  if(!hits.length)break;
  gap=Math.max(...hits)+1.3+margin-now;
 }
 return {index,offset:originalStarts[index]-.03,duration:length,gap,rate,volume};
}
