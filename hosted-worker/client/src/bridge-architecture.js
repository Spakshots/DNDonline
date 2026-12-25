// The collision rectangle remains the exact walkable bridge. Architecture is
// emitted as logical, clipped pixel rectangles and can be drawn in the flat
// world or projected onto a real mountain surface.
const plans=Object.freeze({
 'trail:0:1':['rope','#77523a','#a47c4c','#c9a873','#617c4e'],
 'trail:0:2':['bamboo','#6b6240','#b4a36b','#d3c285','#648452'],
 'trail:1:1':['stone','#756c61','#ae9f84','#d8c6a5','#8b876b'],
 'trail:2:1':['reed','#62553b','#98845b','#c4b080','#6e8b68'],
 'trail:2:2':['lantern','#4d4642','#806f61','#b69d7b','#af95c8'],
 'trail:3:1':['cedar','#55493b','#967a53','#c8ad80','#829e98'],
 'trail:3:2':['frost','#506d7a','#9bb5bd','#dceae5','#8bc8d7'],
 'trail:4:1':['copper','#875b43','#c4a279','#e0c595','#70a6a0'],
 'trail:5:1':['rope','#584b32','#9c7849','#e0b96d','#6f9b66'],
 'trail:5:2':['bamboo','#685e40','#baa06e','#e3c184','#bd9fb1'],
 'trail:7:1':['mosaic','#63574b','#b9a681','#e5cf9b','#c9945a'],
 'trail:8:1':['sandstone','#9a7048','#d4aa73','#efcf9c','#76aaa5'],
 'trail:9:1':['cedar','#4c5d60','#9b8a70','#d6bd91','#a2b6ad']
});
export function bridgeArchitecture(z){const p=plans[z?.id];return p?{kind:p[0],dark:p[1],deck:p[2],light:p[3],accent:p[4]}:null}
export function bridgePixels(z,bridge){
 const p=bridgeArchitecture(z);if(!p)return null;
 const [tx,ty,w,h]=bridge,vertical=z.ends?['north','south'].includes(z.ends?.[1]?.direction):h>=w;
 const x=tx*16,y=ty*16,L=(vertical?h:w)*16,W=(vertical?w:h)*16,rows=[];
 const rect=(color,u,v,a,b)=>{
  const l=Math.max(0,Math.floor(u)),t=Math.max(0,Math.floor(v)),r=Math.min(L,Math.ceil(u+a)),d=Math.min(W,Math.ceil(v+b));
  if(r<=l||d<=t)return;
  rows.push(vertical?{color,x:x+t,y:y+l,w:d-t,h:r-l}:{color,x:x+l,y:y+t,w:r-l,h:d-t});
 };
 rect(p.dark,0,0,L,W);rect(p.deck,2,3,L-4,W-6);
 const stone=['stone','frost','copper','mosaic','sandstone'].includes(p.kind);
 if(stone){
  // Staggered masonry courses and light bevels. The paving stays contiguous.
  for(let v=5,j=0;v<W-4;v+=13,j++)for(let u=2-(j%2)*7;u<L-2;u+=15){
   rect(p.deck,u+1,v+1,13,11);rect(p.light,u+2,v+1,11,2);rect(p.dark,u+14,v,1,12);rect(p.dark,u,v+12,15,1);
  }
  // Broad dressed parapets, end piers and region-specific inlay.
  for(const v of [1,W-7]){rect(p.dark,0,v,L,6);rect(p.light,0,v+1,L,2);for(let u=3;u<L;u+=17)rect(p.deck,u,v+3,13,2)}
  for(const u of [2,L-10])for(const v of [1,W-10]){rect(p.dark,u,v,8,9);rect(p.light,u+1,v+1,6,3);rect(p.accent,u+2,v+5,4,2)}
  if(p.kind==='frost'){
   // Small irregular snow tongues on slate edges, never painted as solid obstacles.
   for(let u=6,i=0;u<L-6;u+=7,i++){rect('#e2eeec',u,5,4+i%3,1+i%3);rect('#c4dddd',u,W-8-i%3,5,2)}
   for(let u=12;u<L-8;u+=19){rect(p.accent,u,W*.5-2,9,3);rect(p.light,u,W*.5-2,9,1)}
  }else if(p.kind==='sandstone'||p.kind==='copper'||p.kind==='mosaic'){
   for(let u=9;u<L-8;u+=12){const v=W*.5;rect(p.accent,u,v-2,5,5);rect(p.dark,u+1,v-1,3,3);rect(p.light,u+2,v,1,1)}
   rect(p.accent,5,10,L-10,1);rect(p.accent,5,W-11,L-10,1);
  }else for(let u=12;u<L-10;u+=15){rect(p.dark,u,W*.5-1,7,1);rect(p.light,u,W*.5,7,1)}
 }else{
  // Wood/rope/reed treatments differ in board widths, edges, lashing and
  // relief rather than only a tint. Orientation follows the actual route.
  const step=p.kind==='bamboo'?5:p.kind==='reed'?4:p.kind==='cedar'?9:7;
  for(let u=3,i=0;u<L-3;u+=step,i++){
   rect(i%4===0?p.light:p.deck,u,5,step-1,W-10);
   rect(p.dark,u+step-1,4,1,W-8);rect(p.light,u+1,6,1,W-12);
   if(p.kind==='bamboo'||p.kind==='reed'){for(let v=9;v<W-8;v+=11){rect(p.dark,u,v,step-1,1);rect(p.accent,u,v+1,step-1,1)}}
   if(p.kind==='cedar'&&i%3===0){rect(p.accent,u+1,8,2,4);rect(p.accent,u+3,W-13,3,5)}
  }
  for(const v of [1,W-8]){
   if(p.kind==='rope'){
    for(let u=2;u<L-2;u+=2){const q=v+3+(v<4?1:-1)*Math.round(Math.sin(u/12)*1.5);rect(p.dark,u,q,2,3);rect(p.light,u,q,2,1)}
   }else{rect(p.dark,1,v,L-2,6);rect(p.light,2,v+1,L-4,1)}
   for(let u=4,i=0;u<L-3;u+=p.kind==='reed'?12:15,i++){
    rect(p.dark,u,v,5,7);rect(p.light,u+1,v+1,3,2);rect(p.accent,u+1,v+4,3,2);
    if(p.kind==='lantern'&&i%3===0){rect('#514234',u-1,v+1,7,5);rect('#d8aa6d',u,v+2,5,3);rect('#f7dfa2',u+1,v+2,3,2)}
   }
  }
  if(p.kind==='reed'||p.kind==='bamboo'){rect(p.accent,4,W*.5-1,L-8,1);for(let u=4;u<L;u+=10)rect(p.dark,u,W*.5-2,1,3)}
  if(p.kind==='rope')for(let u=2;u<L-2;u+=8){rect(p.dark,u,7,2,4);rect(p.light,u,W-10,2,3)}
 }
 return rows;
}
