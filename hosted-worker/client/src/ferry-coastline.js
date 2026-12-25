// Offshore scenery is behind the ship visually: omit the fixed sail and
// rigging footprints, and keep every painted pixel north of the walkable deck.
// Geographical progress is reversible on the identical crossing.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const blockers=[[245,54,393,144],[450,88,511,156],[313,62,327,167],[458,93,468,167]];
export function ferryCoastlineFrame(passage,phase='day',reduced=false){
 if(!passage||!Number.isFinite(passage.p)||passage.p<0||passage.p>1)return [];
 const q=Math.round((passage.side>0?passage.p:1-passage.p)*100000)/100000,night=phase==='night',dusk=phase==='evening'||phase==='morning',rows=[];
 const stone=night?0x36525e:dusk?0x6c7571:0x637f7f,shadow=night?0x243c48:0x48666c,edge=night?0x647781:0xa6b1a1;
 function rect(color,alpha,x,y,w,h){
  x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);if(w<1||h<1)return;
  const lo=Math.max(0,x),hi=Math.min(640,x+w);if(lo>=hi)return;
  for(let yy=Math.max(0,y);yy<Math.min(160,y+h);yy++){
   let spans=[[lo,hi]];
   for(const [a,b,c,d] of blockers)if(yy>=b&&yy<d){
    spans=spans.flatMap(([l,r])=>r<=a||l>=c?[[l,r]]:[[l,Math.min(a,r)],[Math.max(c,l),r]].filter(([u,v])=>u<v));
   }
   for(const [l,r] of spans)rows.push({x:l,y:yy,w:r-l,h:1,color,alpha:clamp(alpha,0,1)});
  }
 }
 function stack(x,y,h,w,a){
  for(let dy=0;dy<h;dy++){
   const f=dy/h,bend=Math.round(Math.sin(dy*.19+x*.027)*2),ww=Math.max(3,Math.round(w*(.22+.78*f))+(dy%9<3?2:0));
   rect(shadow,a,x+bend-ww*.5-2,y-h+dy,ww+4,1);
   rect(stone,a,x+bend-ww*.5,y-h+dy,ww,1);
   if(dy%5<2)rect(edge,a*.73,x+bend-ww*.5+1,y-h+dy,Math.max(1,ww*.42),1);
  }
  rect(0xa7c6c1,a*.36,x-w*.65,y,w*1.3,2);rect(0xd5ded0,a*.32,x-w*.75+3,y+4,w*1.5-6,1);
 }
 // Needle Rocks: asymmetric tall and squat sea stacks. Beacon Rock appears
 // later towards the island and the same two silhouettes pass in reverse.
 for(const [from,to,kind] of [[.09,.64,'needles'],[.59,.98,'beacon']]){
  if(q<=from||q>=to)continue;
  const t=(q-from)/(to-from),x=690-740*t,a=Math.min(1,Math.min(t,1-t)*6)*.94;
  if(kind==='needles'){
   stack(x-26,145,29,25,a);stack(x+5,148,41,31,a);stack(x+33,151,22,27,a);
  }else{
   stack(x,151,25,65,a);stack(x-33,153,13,24,a);
   // The tiny daymark tower stands on the island rock, not on the sea.
   rect(shadow,a,x-8,126,17,5);rect(0xaaa99b,a,x-5,102,11,25);
   rect(0xd3c7aa,a,x-5,105,3,19);rect(0x96675b,a,x-5,113,11,5);
   rect(0x4b5557,a,x-8,99,17,4);rect(0xe1c27b,a,x-5,95,11,5);
   rect(0x6c6258,a,x-8,92,17,3);rect(0x9a7563,a,x-4,89,9,3);
   if(night||dusk){const gain=reduced?.8:.55+.35*Math.sin(q*50)**2;rect(0xeadaa1,a*gain,x-3,95,7,4)}
  }
 }
 return rows;
}
export function paintFerryCoastline(g,passage,phase,reduced){
 for(const q of ferryCoastlineFrame(passage,phase,reduced)){g.fillStyle(q.color,q.alpha);g.fillRect(q.x,q.y,q.w,q.h)}
}
