// Brief pixel-art entrances for each arena. All geometry is presentation-only.
// A single smooth envelope avoids flashing and keeps the battle board legible.
const clamp=n=>Math.max(0,Math.min(1,n)),frac=n=>n-Math.floor(n),TAU=Math.PI*2;
const palette={
 forest:['#b4d08b','#4c754f'],jungle:['#daec8f','#589c79'],desert:['#f7d18c','#bb8753'],
 snow:['#eef9ef','#a4d5ce'],cave:['#e7cdff','#8971ae'],storm:['#ffdf9d','#b58364'],
 coast:['#b9f4de','#6cbcc8'],swamp:['#d7e8a5','#65916a'],city:['#edc99b','#9b7c6a'],ruins:['#ecc5ab','#a6859e'],map:['#f5dea1','#a8ac85']
};
export function arenaEntranceStyle(terrain){return Object.hasOwn(palette,terrain)?terrain:'map'}
const shape=(c,points,color)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()};
const line=(c,points,color,width=1)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()};
function orbit(c,x,y,r,color,width=2){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke()}
export function drawArenaEntrance(c,w,h,terrain,progress,reduced=false){
 const p=clamp(progress);if(reduced||p<=0||p>=1||w<=0||h<=0)return;
 const style=arenaEntranceStyle(terrain),[light,base]=palette[style],u=Math.min(w,h),a=Math.sin(Math.PI*p),fade=a*a;
 c.save();
 // Closing and opening side shutters: dark, neutral tint only at edges.
 c.fillStyle='#0a1010';c.globalAlpha=.095*fade;
 for(let i=0;i<6;i++){const q=1-i/6,bw=w*.13*fade*q;c.fillRect(0,0,bw,h);c.fillRect(w-bw,0,bw,h)}
 c.globalAlpha=.68*fade;
 if(style==='storm'){
  // A single branching lightning shape, no full-screen strobes.
  for(const [x,dir] of [[w*.19,1],[w*.82,-1]]){
   const k=u*.19,top=h*.03+p*h*.12,pts=[[x,top],[x+dir*k*.16,top+k*.34],[x-dir*k*.04,top+k*.49],[x+dir*k*.26,top+k*.79],[x+dir*k*.07,top+k*1.14]];
   c.globalAlpha=.20*fade;line(c,pts,base,9);c.globalAlpha=.83*fade;line(c,pts,light,3);line(c,[pts[1],[x+dir*k*.52,top+k*.43],[x+dir*k*.37,top+k*.65]],light,1.4)
  }
  for(let i=0;i<32;i++){const x=frac(i*.618+p*.16)*w,y=h*(.66+.32*frac(i*.371-p*.46));c.globalAlpha=fade*(.18+(i%4)*.09);c.fillStyle=i%2?base:light;c.fillRect(x,y,2+i%3,4+i%4)}
 }else if(style==='snow'){
  for(let i=0;i<44;i++){const x=frac(i*.618-p*.56)*w,y=frac(i*.391+p*.09)*h,s=1+i%4;c.globalAlpha=fade*(.24+(i%3)*.15);line(c,[[x,y],[x+(8+s*4),y-1-s*.3]],light,1+s*.45)}
  c.globalAlpha=.4*fade;for(let i=0;i<9;i++){const x=w*(.08+i*.11),y=h*(.11+.74*frac(i*.71));line(c,[[x-7,y],[x+7,y]],light,2);line(c,[[x,y-7],[x,y+7]],light,2)}
 }else if(style==='forest'||style==='jungle'){
  // Leaves blow inward from the canopy, then fall out toward the floor.
  for(let i=0;i<(style==='jungle'?46:35);i++){
   const x=frac(i*.618+p*.21+Math.sin(i+p*4)*.024)*w,y=frac(i*.391+p*(style==='jungle'?.42:.26))*h,s=3+i%5;const tilt=Math.sin(i+p*8);
   c.globalAlpha=fade*(.2+(i%4)*.13);shape(c,[[x-s,y-tilt*s],[x,y-s*.65],[x+s*.9,y+tilt*s],[x,y+s*.6]],i%3?base:light);if(i%4===0)line(c,[[x-s,y-tilt*s],[x+s*.9,y+tilt*s]],light,1)
  }
 }else if(style==='desert'){
  for(let i=0;i<7;i++){
   const y=h*(.12+i*.13),pts=[];for(let j=0;j<19;j++){const x=j*w/18,yy=y+Math.sin(j*.43+i+p*4)*u*.025+Math.sin(j*.22-p*4)*u*.014;pts.push([x,yy])}
   c.globalAlpha=fade*(.10+.025*i);line(c,pts,base,3+i*.6)
  }
  for(let i=0;i<52;i++){const x=frac(i*.618+p*.66)*w,y=frac(i*.291+Math.sin(p*6+i)*.03)*h;c.globalAlpha=fade*(.2+i%4*.12);c.fillStyle=i%4?base:light;c.fillRect(x,y,3+i%6,1+i%2)}
 }else if(style==='swamp'){
  for(let i=0;i<15;i++){const y=h*(.08+i*.067),x=frac(i*.281+p*.10)*w;c.globalAlpha=fade*.18;c.fillStyle=i%3?base:light;c.fillRect(x-w*.34,y,w*.67,5+i%5*2)}
  for(let i=0;i<12;i++){const x=w*frac(i*.618),y=h*(.59+.38*frac(i*.371));c.globalAlpha=.32*fade;orbit(c,x,y,4+(i%3)*5+p*20,base,1);c.fillStyle=light;c.fillRect(x-1,y-1,3,3)}
 }else if(style==='coast'){
  for(let i=0;i<7;i++){const cy=h*(.68+i*.047)+Math.sin(p*6+i)*u*.025,pts=[];for(let j=0;j<=24;j++)pts.push([j*w/24,cy+Math.sin(j*.42+p*8+i)*u*.026]);c.globalAlpha=fade*(.13+i*.025);line(c,pts,i%2?light:base,2+i*.4)}
  for(let i=0;i<24;i++){const x=frac(i*.618-p*.23)*w,y=h*(.65+frac(i*.341)*.34);c.globalAlpha=.35*fade;c.fillStyle=light;c.fillRect(x,y,3+i%4,1)}
 }else if(style==='cave'){
  for(let i=0;i<12;i++){
   const side=i%2?1:-1,x=side===1?w*(.80+.18*frac(i*.47)):w*(.02+.18*frac(i*.47)),y=h*(.17+.78*frac(i*.291)),s=u*(.026+.018*(i%3))*a;
   c.globalAlpha=.55*fade;shape(c,[[x-s,y],[x-s*.7,y-s*2],[x+s*.2,y-s*3.2],[x+s,y-s*1.1],[x+s*.8,y]],base);c.globalAlpha=.79*fade;line(c,[[x+s*.2,y-s*3.2],[x-s*.22,y-s*.4]],light,2)
  }
 }else if(style==='city'||style==='ruins'){
  for(let i=0;i<28;i++){const x=frac(i*.6181)*w,y=frac(i*.371+p*.30)*h,s=2+i%5;c.globalAlpha=fade*(.18+(i%4)*.1);c.fillStyle=i%4?base:light;c.fillRect(x,y,s*1.6,s)}
  for(const side of [-1,1]){const x=w*.5+side*w*.38;for(let i=0;i<3;i++){const y=h*.12+i*h*.30;c.globalAlpha=.45*fade;line(c,[[x-side*u*.055,y],[x,y],[x,y+u*.09]],light,2)}}
 }else{
  for(let i=0;i<8;i++){const theta=i*TAU/8+p*.34,rx=w*.5+Math.cos(theta)*u*.40,ry=h*.5+Math.sin(theta)*u*.39;c.globalAlpha=.55*fade;shape(c,[[rx,ry-7],[rx+5,ry],[rx,ry+7],[rx-5,ry]],light)}
  c.globalAlpha=.20*fade;orbit(c,w*.5,h*.5,u*(.29+.08*p),base,2)
 }
 c.restore()
}
