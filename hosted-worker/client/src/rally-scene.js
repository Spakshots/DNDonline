// Pixel-art landscapes for the gathering screen. Only the publicly visible
// terrain key is accepted: no battle tokens, monsters, or private DM notes.
const W=480,H=270;
const palettes={
 forest:['#172c34','#587568','#304b3f','#1f392d','#10271f','#d9cf89'],
 jungle:['#133b38','#5d8170','#315b48','#1e483b','#123228','#c9ec92'],
 desert:['#493c4b','#d49d68','#92654e','#654737','#3f302e','#ffe1a0'],
 swamp:['#1b333e','#78836c','#415c50','#29473d','#142d2b','#ccebb0'],
 snow:['#243b54','#9bb5c8','#6d8da0','#466879','#263f56','#effaff'],
 cave:['#1c1b33','#71618f','#453b60','#302840','#191a2b','#e0b9ff'],
 coast:['#203746','#93b7b5','#587d81','#345967','#1c394b','#ffdfa4'],
 city:['#343347','#947d7b','#5a5964','#3a4149','#242932','#f7c18c'],
 ruins:['#372c41','#9e7c7c','#644e59','#443746','#282737','#ffbd91'],
 storm:['#302333','#ad725b','#79505c','#4e3246','#2c2537','#ffd39a'],
 map:['#25392f','#647b61','#455b45','#2e4436','#192b28','#ddc998']
};
export const rallyTheme=key=>Object.hasOwn(palettes,key)?key:'map';
function box(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function poly(c,color,points){c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fill()}
function ridge(c,color,base,amp,offset,period=34){
 const pts=[[0,H]];for(let x=0;x<=W;x+=8)pts.push([x,base+amp*(.68*Math.sin(x/period+offset)+.32*Math.sin(x/11+offset*2))]);pts.push([W,H]);poly(c,color,pts);
}
function tree(c,x,y,h,color,pine=false){
 box(c,color,x-3,y-h*.65,6,y>0?h*.66:0);
 if(pine){for(let j=0;j<3;j++){const top=y-h+12*j,b=top+h*.58;poly(c,color,[[x,top],[x-h*.30-j*2,b],[x+h*.30+j*2,b]])}}
 else{box(c,color,x-h*.24,y-h*.78,h*.49,h*.24);box(c,color,x-h*.37,y-h*.67,h*.74,h*.21);box(c,color,x-h*.20,y-h*.89,h*.40,h*.19)}
}
function mountain(c,x,y,w,h,color,cap){poly(c,color,[[x-w,y+h],[x-w*.3,y+h*.42],[x,y],[x+w*.4,y+h*.47],[x+w,y+h]]);if(cap)poly(c,cap,[[x-w*.31,y+h*.43],[x,y],[x+w*.4,y+h*.47],[x+w*.12,y+h*.38],[x,y+h*.28],[x-w*.09,y+h*.35]])}
function pillar(c,x,y,h,color,trim){box(c,color,x-7,y-h,14,h);box(c,trim,x-9,y-h,18,5);box(c,trim,x-10,y-5,20,5);box(c,trim,x-5,y-h+8,2,h-16)}
function lantern(c,x,y,p){box(c,p[4],x-2,y-4,4,25);box(c,p[4],x-6,y-11,12,12);box(c,p[5],x-4,y-9,8,8);box(c,p[1],x+1,y-8,2,6)}
function crystal(c,x,y,h,p){poly(c,p[2],[[x-h*.28,y],[x-h*.21,y-h*.62],[x+2,y-h],[x+h*.25,y-h*.55],[x+h*.30,y]]);poly(c,p[1],[[x,y],[x+2,y-h],[x+h*.25,y-h*.55],[x+h*.12,y]]);box(c,p[5],x+3,y-h*.63,2,h*.20)}
export function paintRallyLandscape(c,key){
 const theme=rallyTheme(key),p=palettes[theme];const g=c.createLinearGradient(0,0,0,H*.78);g.addColorStop(0,p[0]);g.addColorStop(.75,p[1]);g.addColorStop(1,p[2]);c.fillStyle=g;c.fillRect(0,0,W,H);
 const cave=theme==='cave';
 if(!cave){
  box(c,p[5],W*.79,33,23,18);box(c,p[5],W*.79+4,29,15,26);box(c,p[0],W*.79+13,27,14,18);
  for(let i=0;i<28;i++)box(c,i%5===0?p[5]:p[1],(i*137+13)%W,8+(i*19)%83,i%7===0?2:1,1);
 }
 if(theme==='desert'){
  ridge(c,p[2],132,20,.3,65);ridge(c,p[3],181,28,4,51);ridge(c,p[4],229,19,1.7,77);
  for(const [x,y,s] of [[47,167,1],[411,184,.75]]){pillar(c,x-19*s,y,50*s,p[3],p[2]);pillar(c,x+19*s,y,43*s,p[3],p[2]);box(c,p[3],x-30*s,y-50*s,51*s,8*s)}
  for(let i=0;i<30;i++)box(c,p[2],(i*97)%W,191+i*13%77,4+i%10,1);
 }else if(cave){
  poly(c,p[4],[[0,0],[W,0],[W,98],[411,43],[373,73],[330,15],[286,45],[245,20],[184,50],[105,24],[54,86],[0,113]]);
  // Depth facets, stalactites and crystal clusters attached to the terrain.
  for(let i=0;i<14;i++){const x=i*39-12,h=30+i*23%43;poly(c,p[3],[[x-18,0],[x+17,0],[x+8,h*.46],[x,h],[x-8,h*.55]]);poly(c,p[4],[[x,0],[x+17,0],[x+8,h*.46],[x,h]])}
  ridge(c,p[3],158,24,2,38);
  for(let i=0;i<12;i++){const x=(i*97+8)%W,y=160+Math.round(24*(.68*Math.sin(x/38+2)+.32*Math.sin(x/11+4)));poly(c,p[2],[[x-8,y],[x-4,y-9],[x+7,y-11],[x+13,y-3],[x+9,y+4],[x-8,y+4]]);crystal(c,x,y,15+i*9%30,p)}
  ridge(c,p[4],220,14,4,24);
  for(let i=0;i<9;i++){const x=15+(i*107)%450,y=229+i*23%35;poly(c,p[3],[[x-14,y+1],[x-10,y-8],[x+4,y-12],[x+15,y-2],[x+10,y+5],[x-14,y+5]]);crystal(c,x,y,26+i*17%46,p);if(i%3===0)crystal(c,x+11,y+4,13+i%4*3,p)}
  for(let i=0;i<30;i++){const x=i*83%W,y=239+i*13%29;box(c,p[3],x,y,2+i%7,1)}
 }else if(theme==='snow'||theme==='storm'){
  for(let i=0;i<7;i++)mountain(c,i*84-10,45+(i*23)%49,66,114,p[2],theme==='snow'?p[5]:null);
  for(let i=0;i<5;i++)mountain(c,i*128-12,85+i*39%35,112,130,p[3],theme==='snow'?p[1]:null);
  ridge(c,p[4],222,16,1.5,41);
  if(theme==='snow')for(let i=0;i<13;i++)tree(c,(i*47+9)%W,190+i*17%75,31+i*11%35,p[4],true);
  else{for(let i=0;i<4;i++){const x=i*161-46,y=232+i%3*12;poly(c,p[1],[[x,y],[x+20,y-5],[x+30,y-24],[x+36,y-35],[x+42,y-57],[x+49,y-32],[x+47,y-19],[x+68,y+4]]);box(c,p[5],x+18,y,38,2)}}
 }else if(theme==='coast'||theme==='swamp'){
  ridge(c,p[2],133,15,2,54);ridge(c,p[3],157,12,4,49);
  for(let y=158;y<H;y+=4)box(c,y%12?p[3]:p[2],0,y,W,4);
  for(let i=0;i<46;i++)box(c,i%3?p[1]:p[2],(i*113)%W,164+i*17%99,3+i%16,1);
  if(theme==='coast'){
   // A shattered pier and moonlit lantern on the outer breakwater.
   for(const [x,y,h] of [[53,215,43],[99,220,35],[374,204,30],[415,218,48]]){box(c,p[4],x-4,y-h,8,h);box(c,p[2],x-3,y-h,8,4)}
   poly(c,p[4],[[0,222],[84,214],[150,250],[172,270],[0,270]]);poly(c,p[4],[[480,219],[420,216],[391,239],[369,270],[480,270]]);
   lantern(c,55,208,p);lantern(c,419,219,p);
  }else{
   ridge(c,p[4],234,20,2,18);for(let i=0;i<14;i++)tree(c,(i*51)%W,157+i*7%74,38+i*9%39,p[4],false);
   for(const [x,y] of [[38,227],[123,243],[403,222]])lantern(c,x,y,p);
  }
 }else if(theme==='city'||theme==='ruins'){
  ridge(c,p[2],137,14,2,51);
  for(let i=0;i<11;i++){const x=i*51-16,y=152+i*13%38,h=40+i*17%51;box(c,p[3],x,y-h,42,h+42);for(let q=0;q<3;q++)box(c,p[3],x+q*14,y-h-7,9,8);if(i%2)box(c,p[1],x+13,y-h+16,4,7)}
  ridge(c,p[4],230,12,3,30);
  if(theme==='ruins'){for(const [x,y] of [[49,244],[84,236],[390,246],[433,236]])pillar(c,x,y,76-(x%23),p[3],p[2]);poly(c,p[3],[[42,168],[51,150],[75,149],[93,165],[93,186],[83,177],[71,159],[59,159],[49,182]])}
  else{for(const x of [42,112,370,437])lantern(c,x,211+x%29,p)}
 }else{
  ridge(c,p[2],139,26,1,47);ridge(c,p[3],185,24,4,37);ridge(c,p[4],229,17,3,25);
  const jungle=theme==='jungle';for(let i=0;i<13;i++){const x=i*43-16,y=191+i*17%68;tree(c,x,y,jungle?84+i*11%62:54+i*15%58,p[4],false);if(jungle&&i%2===0)box(c,p[3],x+12,y-95,2,45)}
  for(const [x,y] of [[38,242],[418,234]])lantern(c,x,y,p);
 }
 const vignette=c.createRadialGradient(W*.5,H*.52,55,W*.5,H*.52,270);vignette.addColorStop(0,'#050d1000');vignette.addColorStop(.75,'#050d1022');vignette.addColorStop(1,'#050d1080');c.fillStyle=vignette;c.fillRect(0,0,W,H)
}
export function paintRallyMotes(c,key,time){
 const theme=rallyTheme(key),p=palettes[theme],t=time/1000,snow=theme==='snow',storm=theme==='storm',sand=theme==='desert';
 for(let i=0;i<(snow?40:28);i++){
  const move=snow?[-16,13]:sand?[18,2]:storm?[5,-12]:[3,-3],x=((i*127+move[0]*t*(.4+i%5*.12))%W+W)%W,y=((i*79+move[1]*t*(.5+i%4*.14))%H+H)%H;
  c.globalAlpha=.16+.30*Math.pow(.5+.5*Math.sin(t*.8+i*2.7),2);box(c,p[5],x,y,sand?3:i%7===0?2:1,1)
 }
 c.globalAlpha=1;
}
export function setupRallyScene(canvas){
 const c=canvas?.getContext('2d');if(!c)return {show(){},hide(){}};
 const background=document.createElement('canvas');background.width=W;background.height=H;const ctx=background.getContext('2d');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');let key=null,frame=0,last=-Infinity,active=false;
 const paint=t=>{c.drawImage(background,0,0);if(!motion.matches)paintRallyMotes(c,key,t)};
 function loop(t){frame=0;if(!active||document.hidden||motion.matches)return;if(t-last>=80){last=t;paint(t)}frame=requestAnimationFrame(loop)}
 function restart(){if(frame)cancelAnimationFrame(frame);frame=0;if(active){paint(0);if(!motion.matches&&!document.hidden)frame=requestAnimationFrame(loop)}}
 document.addEventListener('visibilitychange',restart);motion.addEventListener?.('change',restart);
 return {show(terrain){const next=rallyTheme(terrain);if(active&&next===key)return;active=true;key=next;canvas.dataset.terrain=key;canvas.hidden=false;paintRallyLandscape(ctx,key);restart()},hide(){if(!active)return;active=false;canvas.hidden=true;if(frame)cancelAnimationFrame(frame);frame=0}};
}
