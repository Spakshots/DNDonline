// Unsynchronized scenic movement is cosmetic; the route's progress remains
// server-clock based. Each journey has the same landmark in either direction.
const rect=(c,color,x,y,w,h)=>{if(w<=0||h<=0)return;c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
const mod=(x,n)=>((x%n)+n)%n;
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
const lighting={
 morning:{snow:['#515e83','#e5b4a7','#f7e6c3'],desert:['#9e788b','#f4b588','#ffe3a1'],tint:'#bd8b91',amount:.12},
 day:{snow:['#6598b8','#b3d0e0','#f1f0e3'],desert:['#7aa6ba','#d5cfad','#f9e1aa'],tint:'#b7e3eb',amount:0},
 evening:{snow:['#4b4f75','#b17f92','#e8bb9f'],desert:['#6f4e72','#cc8a73','#ffd099'],tint:'#583e63',amount:.22},
 night:{snow:['#172840','#354760','#627b91'],desert:['#18273e','#36435b','#75788c'],tint:'#202e4a',amount:.48}
};
const lights=new Set(['#f0c879','#fff0a5','#f1cd83','#e8bd75']);
export function travelPainter(c,phase,reverse){
 const l=lighting[phase]||lighting.day;
 return {fillStyle:'#000000',fillRect(x,y,w,h){c.fillStyle=lights.has(this.fillStyle)||!l.amount?this.fillStyle:mix(this.fillStyle,l.tint,l.amount);c.fillRect(reverse?640-x-w:x,y,w,h)}};
}
export function paintJourneySky(c,snow,phase,motion=0){
 const l=lighting[phase]||lighting.day,colors=l[snow?'snow':'desert'];
 for(let y=0;y<210;y+=4){const v=y/105,i=Math.min(1,Math.floor(v));rect(c,mix(colors[i],colors[i+1],v-i),0,y,640,4)}
 if(phase==='night'){
  for(let i=0;i<48;i++){const x=(i*131+19)%640,y=8+i*47%135;rect(c,i%9===0?'#e2dcc2':'#aed0d4',x,y,i%12===0?2:1,1)}
  const mx=snow?112:510;rect(c,'#d5e3e0',mx-11,31,22,24);rect(c,colors[0],mx-1,27,17,19);
  if(snow)for(let i=0;i<120;i++){const x=i*6-30,y=72+Math.sin(i*.051+motion*.00012)*16+Math.sin(i*.12)*4,h=8+Math.round((1+Math.sin(i*.09))*10);rect(c,mix('#547c83','#7ab59f',.45+.25*Math.sin(i*.15)),x,y,6,h);rect(c,'#86bca5',x,y+h-2,6,2)}
 }else{
  const x=phase==='morning'?112:phase==='evening'?512:455,y=phase==='day'?32:83;
  rect(c,colors[2],x-15,y+4,30,22);rect(c,'#fff0c5',x-10,y,20,30);
 }
}
// Natural icefall: an open rock/ice arch rather than another building.
// The desert site is a weathered gate with carved faces and buried columns.
export function paintJourneyLandmark(c,snow,fraction){
 const x=320+(0.5-fraction)*840;
 if(x<-135||x>775)return;
 if(snow){
  for(let row=0;row<96;row+=3){const d=row/96,outer=61+30*d,inner=Math.max(0,51*Math.sqrt(Math.max(0,1-((row-96)/72)**2)));
   rect(c,'#648da5',x-outer,111+row,outer-inner,3);rect(c,'#8fbdcc',x-outer+6,111+row,Math.max(3,(outer-inner)*.52),3);
   rect(c,'#729aaf',x+inner,111+row,outer-inner,3);rect(c,'#c5e6e6',x+inner+4,111+row,Math.max(2,(outer-inner)*.46),2);
   if(row<23){rect(c,'#dbeef1',x-outer,111+row,outer*2,2)}
  }
  for(let j=0;j<9;j++){const dx=-68+j*17;rect(c,'#c2e4e9',x+dx,138+Math.abs(j-4)*3,3,6+j%4*4)}
  rect(c,'#5d93b0',x-11,195,24,5);rect(c,'#bce1da',x-7,198,17,3);
  for(let j=0;j<5;j++){rect(c,'#a4c9cf',x-91+j*39,207+j%2*3,31,4)}
 }else{
  // Red sandstone gate, stepped cornice, four half-buried carved pillars.
  for(const [dx,h,w] of [[-74,55,21],[-42,78,24],[36,78,24],[71,49,22]]){
   const y=208-h;rect(c,'#a46b4d',x+dx-w/2,y,w,h);rect(c,'#d4a16b',x+dx-w/2+3,y+2,w-7,h-2);
   rect(c,'#edc58b',x+dx-w/2-3,y,w+6,5);rect(c,'#966148',x+dx-w/2+4,y+11,3,h-12);
   for(let i=0;i<5;i++)rect(c,'#b48055',x+dx-w/2+3,y+17+i*9,w-8,1);
   rect(c,'#91614a',x+dx-3,y+7,6,8);rect(c,'#e3b981',x+dx-1,y+9,2,3)
  }
  rect(c,'#99674b',x-58,122,112,10);rect(c,'#dda873',x-60,118,115,6);rect(c,'#e9bf88',x-65,114,124,4);
  for(let j=0;j<11;j++)rect(c,'#ae7955',x-50+j*9,124,3,5);
  rect(c,'#a8774f',x-17,109,34,10);rect(c,'#ebc28a',x-8,105,17,7);rect(c,'#785840',x-3,113,6,4);
  for(let j=0;j<6;j++)rect(c,'#e3bb83',x-95+j*32,204+j%3*2,38,5)
 }
}
// Cloudbreak's ravine is a real passing vista, not a new traversable zone.
// Wind-torn spray, sapphire water and snow shelves share the ride's daylight.
export function paintCloudbreakFalls(ctx,fraction,motion=0,reduced=false,phase='day',reverse=false){
 const x=Math.round(220+(0.5-fraction)*1120);
 if(x<-100||x>740)return;
 const c=travelPainter(ctx,phase,reverse),tick=reduced?0:Math.floor(motion/115);
 // The water cuts a slanted channel through three uneven granite shelves.
 const shape=[[251,45,7],[267,59,14],[286,65,3],[309,70,-11],[332,66,-18],[354,79,-10],[377,85,-3]];
 for(let j=0;j<shape.length-1;j++){
  const [y,w,dx]=shape[j],[next,nw,ndx]=shape[j+1];
  for(let yy=y;yy<next;yy+=3){
   const t=(yy-y)/(next-y),cx=x+dx+(ndx-dx)*t,span=w+(nw-w)*t;
   const edge=Math.sin(yy*.28)*3;
   rect(c,'#466477',cx-span+edge,yy,span*2,3);
   rect(c,'#638798',cx-span+edge,yy,span*.73,3);
   rect(c,'#38566b',cx+span*.42,yy,span*.58,3);
   if(j%2===0&&yy<y+6){
    rect(c,'#b8d1d9',cx-span+edge,yy,span*.62,3);
    rect(c,'#86abbc',cx+span*.51,yy,span*.48,3);
   }
  }
 }
 // Snowmelt from a narrow crevasse feeds the falls from above.
 for(let y=220;y<252;y+=2){
  const u=(y-220)/32,cx=x+14+19*(1-u)+Math.sin(u*5)*4,w=3+u*u*17;
  rect(c,'#6e9fb4',cx-w/2,y,w,2);
  rect(c,'#bad9dc',cx-w*.25,y,w*.47,1);
 }
 // Three cascades linked by pools. The water bends toward a foreground
 // basin rather than ending as a hovering vertical stripe.
 for(const [xx,yy,width,length,drift] of [[14,251,24,36,-6],[-3,288,31,40,-12],[-17,328,39,51,9]]){
  for(let n=0;n<length;n+=3){
   const u=n/length,cx=x+xx+drift*u,spread=width*(.74+.26*u);
   rect(c,'#689fb6',cx-spread*.5,yy+n,spread,3);
   rect(c,'#afdce2',cx-spread*.32,yy+n,spread*.59,3);
   rect(c,'#d9e9e8',cx-spread*.15,yy+n,Math.max(2,spread*.19),2);
   if((Math.floor(n/3)+tick)%6<2)rect(c,'#f1f3e8',cx+spread*.18,yy+n,Math.max(2,spread*.14),2);
  }
  rect(c,'#6da5b5',x+xx+drift-width*.65,yy+length-1,width*1.4,6);
  rect(c,'#c4e1df',x+xx+drift-width*.48,yy+length,width*.97,2);
 }
 for(let i=0;i<12;i++){
  const a=(i*7+tick)%15,z=x-11+Math.round(Math.sin(i*1.9)*28)*(0.6+a/20);
  rect(c,i%3===0?'#d6e5e4':'#a2cbd1',z,377-a,2+i%3,1+i%2);
 }
 for(let y=376;y<396;y+=2){
  const u=(y-376)/20,span=42*Math.sqrt(Math.max(0,1-(u*2-1)**2)),cx=x-5+u*14;
  rect(c,'#8bb8c6',cx-span,y,span*2,2);
  rect(c,'#6b9fb6',cx-span*.79,y,span*1.62,2);
  if(y%6===0)rect(c,'#b7d9dc',cx-span*.58,y,span*1.03,1);
 }
}
// Narrow eagle aerie on an isolated granite crag. The ledge scrolls at
// the same geographic position on both directions of the gondola crossing.
// A resting adult launches into the valley; the juvenile remains in its nest.
export function paintCloudbreakAerie(ctx,fraction,motion=0,reduced=false,phase='day',reverse=false){
 const u=Math.max(0,Math.min(1,fraction)),f=reverse?1-u:u,x=Math.round(444+(.65-f)*910);
 if(x<-82||x>722)return;
 const c=travelPainter(ctx,phase,reverse),clock=reduced?0:motion;
 // Angled strata widen toward the mountain floor, never a floating box.
 for(let y=219;y<374;y+=3){
  const q=(y-219)/155,w=28+q*42+Math.sin(y*.051)*7+Math.sin(y*.17)*3,cx=x-12*q+Math.sin(y*.037)*5;
  const left=cx-w*(1+.10*Math.sin(y*.071)),right=cx+w*(.82+.14*Math.cos(y*.048)),crest=cx-w*.14+Math.sin(y*.035)*8;
  rect(c,'#4f6876',left,y,right-left,3);rect(c,'#8198a1',left,y,Math.max(3,crest-left),3);rect(c,'#657f8d',crest,y,Math.max(3,(right-crest)*.70),3);
  if(y<232)rect(c,'#c8ddde',left+3,y,Math.max(3,(crest-left)*.68),2);
  else if(Math.sin(y*.42+2)>.74)rect(c,'#9bb1b7',left+4+(y%7),y,Math.max(2,(crest-left)*.25),1);
  if(Math.cos(y*.27)>0.78)rect(c,'#405762',crest+4,y,Math.max(2,(right-crest)*.34),2);
  // Narrow jagged cracks along the face, not repeating horizontal stripes.
  if(y>240&&y<345){const crack=crest+Math.sin(y*.14)*3;rect(c,'#536b77',crack,y,1+(y%2),3);}
 }
 // Nest built from interlocked twigs on a sloping stone shelf.
 rect(c,'#8ba0a3',x-34,216,66,5);rect(c,'#bfd0ca',x-35,213,65,3);rect(c,'#536d78',x-34,220,66,4);
 for(let j=0;j<7;j++){
  const yy=210+j%3,ww=28-j%4*3;rect(c,j%2?'#806c52':'#5a5142',x-ww/2+j%3-3,yy,ww,2);
 }
 rect(c,'#aa9270',x-12,208,24,2);rect(c,'#4b5148',x-9,213,18,2);
 const eagle=(cx,cy,scale,flight,dir,juvenile=false)=>{
  const b=(col,dx,dy,w,h)=>rect(c,col,cx+(dir>0?dx:-dx-w)*scale,cy+dy*scale,w*scale,h*scale);
  const dark=juvenile?'#5b5146':'#4a4037',brown=juvenile?'#8c7c61':'#72573e',gold=juvenile?'#aa9675':'#d0ad6e';
  if(flight){
   const beat=mod(clock+711,2800),wing=reduced?0:beat<760?Math.round(Math.sin(beat*.015)*5):0;
   b(dark,-4,-5,10,9);b(brown,-2,-4,9,5);b(gold,5,-5,4,4);b('#b9a16e',9,-3,2,2);
   b(dark,-9,0,6,5);b(brown,-12,3,5,2);
   // Broad splayed primaries, not a generic one-pixel V.
   b(dark,-3,-5-wing,6,6+wing);b(brown,-8,-7-wing,6,4);
   b(dark,-14,-8-wing,7,3);b(dark,-18,-7-wing,5,2);b('#5a4d3c',-20,-8-wing,4,1);
   b(dark,0,1+wing,6,4);b(brown,4,4+wing,7,3);b(dark,9,6+wing,6,2);b(dark,14,7+wing,4,1);
  }else{
   const look=juvenile||reduced?0:Math.round(Math.sin(clock*.0017));
   b(dark,-6,-13,12,12);b(brown,-5,-15,9,12);b(dark,-4,-8,8,7);b(gold,1,-18+look,7,7);
   b(brown,4,-16+look,4,4);b('#d1b478',8,-14+look,3,2);b('#252e2b',5,-16+look,1,1);
   b('#866c46',-2,-2,2,2);b('#866c46',3,-2,2,2);
  }
 };
 eagle(x-8,208,.63,false,-1,true);
 const lift=Math.max(0,Math.min(1,(f-.58)/.25));
 if(reduced||phase==='night'||lift===0)eagle(x+9,209,.9,false,1);
 else if(lift<1)eagle(x+9+lift*180,208-Math.sin(lift*Math.PI/2)*94,.9,true,reverse?-1:1);
}
// Arabian oryx linger at the Dunewind oasis rather than chasing the
// caravan. Their fixed positions are relative to the water and both
// silhouettes retain their slender horns and black face/leg markings.
export function paintOasisOryx(c,cx,waterY,motion=0,reduced=false){
 if(cx<-140||cx>780)return;
 const t=reduced?0:motion,animals=[{x:cx-58,y:waterY+12,dir:1,scale:.78,drink:true},{x:cx+66,y:waterY+7,dir:-1,scale:.66,drink:false}];
 for(const {x,y,dir,scale,drink} of animals){
  const r=(color,a,b,w,h)=>rect(c,color,x+(dir===1?a:-a-w)*scale,y+b*scale,w*scale,h*scale);
  const watching=!drink||!reduced&&mod(t+2100,6300)>4800;
  const tail=reduced?0:Math.floor(Math.sin(t*.003)*2);
  r('#ae9672',-14,1,28,2);
  r('#574c3b',-12,-16,2,7+tail);r('#46453c',-13,-10+tail,3,3);
  for(const [dx,offset] of [[-9,0],[-5,1],[7,-1],[10,0]]){
   r('#d9cdb1',dx,-9,3,9);r('#685746',dx+offset,-2,2,4);r('#4f493c',dx+offset,1,3,1);
  }
  r('#a89675',-12,-17,26,10);r('#d9c8a5',-10,-19,24,10);r('#e9debe',-8,-18,21,5);
  r('#584e40',-7,-10,17,2);r('#75654d',12,-18,3,8);
  if(watching){
   r('#d8caaa',10,-27,6,14);r('#ebe0c4',14,-29,8,7);
   r('#514a3e',15,-28,3,5);r('#574d3c',21,-24,4,3);
   r('#675b46',14,-33,2,5);r('#675b46',18,-32,2,4);
   // Straight swept horns rise in long narrow segments.
   for(let i=0;i<7;i++){r('#514b40',13-i*.8,-32-i*2,2,3);r('#766850',17-i*.82,-32-i*2,1.5,3)}
  }else{
   // A lowered head and neck connect to the real water edge.
   for(let i=0;i<6;i++)r('#d9caaa',10+i*2,-17+i*2,5,4);
   r('#eee1c3',20,-7,7,6);r('#574c3d',24,-6,4,3);r('#524a3c',22,-7,2,2);
   for(let i=0;i<7;i++){r('#514b40',20-i*2,-7-i*2,2,3);r('#766850',23-i*2,-8-i*2,1.5,3)}
   // Two interrupted ripples near the drinking muzzle, in water, not sand.
   const ripple=reduced?2:Math.round(mod(t*.002,4)),mx=x+dir*22*scale;
   rect(c,'#a9c7ad',mx-3-ripple,waterY+8,5+ripple,1);rect(c,'#8fb5a2',mx+3,waterY+8,4+ripple,1);
  }
 }
}
// A herd of alpine ibex crosses a snowy terrace above the sled route.
// The terrace and animals share a fixed world position, separate from the
// sled grade and passenger seat. No collision, wildlife rolls or new audio.
export function paintFrostwindIbex(c,fraction,motion=0,reduced=false){
 const u=Math.max(0,Math.min(1,fraction)),x=Math.round(320+(.7-u)*1320);
 if(x<-100||x>740)return;
 const clock=reduced?0:motion,ledge=dx=>184+Math.round(Math.sin((dx+37)*.027)*6+Math.sin(dx*.052)*4);
 // An irregular exposed slate terrace. Snow caps and cracks follow the shelf.
 for(let dx=-115;dx<117;dx+=3){
  const slope=Math.max(0,Math.abs(dx)-70)*1.15,y=ledge(dx)+Math.round(slope),base=258;
  rect(c,'#91a8b2',x+dx,y,3,base-y);
  rect(c,'#6d8895',x+dx,y+4,3,Math.min(13+Math.round(Math.sin((dx+40)*.045)*5),base-y-4));
  rect(c,'#a3bdc7',x+dx,y-1,3,4);rect(c,'#e0eae8',x+dx,y-3,3,3);
  // Lower face disappears naturally beneath the foreground snowfield.
  if(dx%12===1)rect(c,'#526e7b',x+dx,y+7,2,4);
  rect(c,'#a9c2cc',x+dx,base-8,3,8);
 }
 const goat=(dx,scale,dir,watch=false)=>{
  const base=ledge(dx)-3,xx=x+dx,t=watch?Math.floor(clock/700):Math.floor(clock/180),leg=watch?0:[-2,0,2,0][t%4],head=watch?(reduced?0:Math.round(Math.sin(clock*.0016))):0;
  const r=(color,a,b,w,h)=>rect(c,color,xx+(dir===1?a:-a-w)*scale,base+b*scale,w*scale,h*scale);
  // Wool along the back and chest, narrow hooves, distinctive swept horns.
  r('#77919a',-11,0,22,2);r('#665f57',-9,-10,17,9);r('#a89982',-8,-13,15,10);
  r('#cabba0',-7,-13,11,3);r('#877967',-10,-10,4,7);r('#b4a58c',2,-14,7,12);
  r('#655e56',-11,-12,3,3);
  for(const [sx,offset] of [[-8,leg],[-4,-leg],[4,-leg],[8,leg]]){r('#7b7163',sx,-4,2,5);r('#504f4a',sx+offset,0,3,2)}
  r('#a69275',7,-18+head,6,10);r('#c0af8f',9,-19+head,7,7);
  r('#776953',14,-15+head,4,3);r('#423f38',13,-17+head,1,1);r('#554f45',16,-14+head,2,1);
  // Twin backward-curving ridged horns, distinct from pointed deer ears.
  r('#524f47',9,-24+head,2,7);r('#72685a',5,-27+head,5,3);r('#524f47',2,-26+head,4,2);
  r('#948879',5,-27+head,4,1);r('#5f5a50',7,-23+head,3,4);r('#b3a58c',5,-19+head,4,2);
 };
 const drift=reduced?0:Math.round(Math.sin(clock*.0012)*3);
 goat(-48+drift,.72,1);goat(-3-drift,.86,-1,true);goat(43+drift,.61,1);
}
// Egrets live in the marsh scenery, not on the passenger boat. A pair
// wades near the reeds; one takes flight when the punt passes its bank.
// Stable route coordinates keep the colony in the same place on return.
export function paintMarshEgrets(c,routeFraction,motion=0,reduced=false){
 const u=Math.max(0,Math.min(1,routeFraction));
 const t=reduced?0:motion;
 const x=165+(.48-u)*800;
 if(x<-100||x>740)return;
 const bird=(cx,cy,dir,flight=false,flap=0)=>{
  // Far-bank perspective: egrets are smaller than adventurers, and
  // their feet stay well behind the punt's deck.
  const scale=.69,R=(color,a,b,w,h)=>rect(c,color,cx+(dir===1?a:-a-w)*scale,cy+b*scale,Math.max(1,w*scale),Math.max(1,h*scale));
  const white='#e6e3cb',light='#f5efdc',shade='#9baea6',leg='#9b7651',bill='#e4b269';
  // Wading silhouette: two long legs, curved neck and pointed beak.
  if(!flight){R('#657b6a',-8,2,17,3);R(leg,-2,-8,1,10);R(leg,2,-9,1,11);R(leg,-3,2,3,1);R(leg,2,2,3,1)}
  R(shade,-9,-14,17,6);R(white,-8,-17,15,7);R(light,-5,-16,10,4);R(shade,-12,-15,5,3);
  if(flight){
   const span=flap===0?-25:flap===1?-16:-10;
   R(shade,-1,-13,10,5);R(white,-6,span,5,Math.max(3,-10-span));R(white,-12,span+2,7,3);R(light,-15,span+1,6,2);
   R(shade,2,-9,9,2);R(leg,-13,-12,6,1);R(leg,-15,-10,7,1);
   R(white,7,-17,5,4);R(light,10,-20,5,4);R(bill,14,-18,6,2);R('#4c5b50',12,-19,1,1);
  }else{
   R(white,4,-22,4,10);R(white,2,-27,5,6);R(light,5,-30,6,5);R(bill,10,-27,6,2);R('#4c5b50',8,-29,1,1)
  }
 };
 // Far-bank birds remain high in the composition and do not obstruct the
 // playable seat; small circles ripple beneath their feet.
 for(const [dx,y,dir] of [[-30,208,1],[42,216,-1]]){
  const ripple=reduced?1:Math.round((1+Math.sin(t*.002+dx))*2);
  rect(c,'#6a9485',x+dx-8-ripple,y+3,16+ripple*2,1);
  bird(x+dx,y,dir)
 }
 const takeoff=Math.max(0,Math.min(1,(u-.30)/.29));
 if(reduced||takeoff<=0)bird(x+5,211,1);
 else{
  const lift=Math.round(Math.sin(takeoff*Math.PI/2)*75),flightX=x+5+takeoff*105;
  bird(flightX,211-lift,1,true,Math.floor(t/190)%3);
 }
}
export function journeyLandmarkCaption(kind,fraction,route=""){
 if(kind==='minecart')return fraction>.34&&fraction<.68?'Starvein Underground River':'';
 const geographic=kind==='gondola'&&route==='ride:gondola:1'?1-fraction:fraction;
 if(kind==='gondola'&&geographic>.66&&geographic<.82)return 'Cloudbreak Eagle Aerie';
 if(kind==='gondola'&&(fraction<.32||fraction>.66))return '';
 if(fraction<.27||fraction>.73)return '';
 return kind==='gondola'?'Cloudbreak Silverfall':kind==='punt'?'The Drowned Lantern Shrine':kind==='sled'?'The Blueglass Icefall':kind==='camel'?(route.startsWith('ride:sailcart:')?'Copperwind Dunes':'The Buried Gate of Kings'):'';
}
