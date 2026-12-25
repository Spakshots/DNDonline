// Region-specific pixel emblems identify the kind of place before the title
// finishes appearing. No new NPC, collisions, or gameplay state.
const THEMES={
 harbor:['#9bd7d0','#183f48','#648f9b'],island:['#b7e2cf','#234950','#e2c28c'],forest:['#c2dc8c','#223b31','#7fa467'],jungle:['#a6df8c','#233c31','#3f9278'],
 desert:['#f2c57d','#4f362c','#d6a566'],snow:['#d4e9f2','#2c475e','#91b0c7'],marsh:['#b7cec3','#2f3b49','#9ba5c9'],capital:['#f1d29a','#313b43','#c6a67a'],
 cave:['#c8b7f6','#302d49','#8c96c4'],ruin:['#ead098','#544137','#be946b'],room:['#eed8ad','#3c392c','#b79066'],spring:['#9fdbd0','#315554','#cad9b5'],
 volcano:['#ffc17c','#59362e','#ce7454'],canopy:['#b3e1a5','#21483e','#6d9b78'],market:['#f8d592','#594137','#d19068'],ferry:['#c6e5df','#274750','#8db6b2'],
 sled:['#cfe9ed','#30475c','#9db8ce'],camel:['#f6ce8c','#51392d','#c29b6e'],punt:['#b9d8bb','#2c493f','#80aa98'],sailcart:['#e9cd8f','#604631','#d59463'],
 gondola:['#d9d2f3','#3b485f','#9aabc9'],minecart:['#c8c3e9','#32384b','#8ab6d2']
};
export function locationTheme(z={}){
 let key;if(z.transport&&Object.hasOwn(THEMES,z.presentation||z.transport))key=z.presentation||z.transport;else if(z.ferry)key='ferry';
 else if(z.districtStyle==='steamveil-baths')key='spring';else if(z.districtStyle==='cinderfall-forge')key='volcano';else if(z.districtStyle==='crown-arcade')key='market';else if(z.districtStyle==='frostglass-lake')key='snow';else if(z.elevated)key='canopy';
 else if(z.ruinStyle)key='ruin';else if(z.cave)key='cave';else if(z.biome==='interior')key='room';else if(z.id==='highspire'||z.settlement==='city')key='capital';
 else if(z.id==='gullrock')key='island';else if(z.biome==='coast')key='harbor';else if(z.biome==='jungle')key='jungle';else if(z.biome==='desert')key='desert';else if(z.biome==='snow'||z.elevation>=1900)key='snow';else if(z.biome==='swamp')key='marsh';else key='forest';
 const [accent,shadow,midtone]=THEMES[key];return {key,accent,shadow,midtone,fade:[1,3,5].map(i=>parseInt(shadow.slice(i,i+2),16))};
}
export function paintLocationSigil(c,z){
 const {key,accent:a,shadow:d,midtone:m}=locationTheme(z);c.clearRect(0,0,28,20);
 const R=(col,x,y,w,h)=>{const l=Math.max(0,x),t=Math.max(0,y),r=Math.min(28,x+w),b=Math.min(20,y+h);if(r<=l||b<=t)return;c.fillStyle=col;c.fillRect(l,t,r-l,b-t)};
 const px=(x,y)=>R(a,x,y,1,1),line=(col,x,y,w)=>R(col,x,y,w,1);
 const peak=(x,y,h,col)=>{for(let i=0;i<h;i++)R(col,x-i,y+i,i*2+1,1)};
 const waves=()=>{for(let k=0;k<3;k++)for(let x=2;x<24;x+=5)R(k%2?m:a,x+2*(k%2),14+k*2,3,1)};
 const tree=(x,y,h)=>{peak(x,y,Math.min(5,h),m);peak(x,y+3,Math.min(5,h),a);R(m,x-1,y+8,3,4)};
 switch(key){
  case 'harbor':R(m,12,5,4,11);R(a,10,4,8,3);R(d,12,6,4,2);R(a,11,2,6,2);line(a,3,5,6);line(a,19,5,6);waves();break;
  case 'island':peak(14,8,7,m);R(a,7,13,15,2);R(m,10,4,2,7);R(a,5,3,12,2);R(a,7,2,3,3);R(a,12,2,4,3);waves();break;
  case 'forest':tree(8,7,5);tree(17,2,5);line(m,3,17,22);px(24,4);break;
  case 'jungle':for(const [x,y] of [[6,6],[14,2],[22,8]]){R(m,x-1,y+5,2,10);R(a,x-4,y+3,9,3);R(a,x-2,y+1,5,2);px(x,y)}line(m,4,18,20);break;
  case 'desert':R(a,19,2,5,5);R(a,20,1,3,7);peak(8,6,9,m);peak(18,9,8,a);line(m,1,18,26);break;
  case 'snow':peak(9,5,9,m);peak(18,2,13,a);peak(18,2,4,'#f3f9f8');peak(9,5,3,'#f3f9f8');line(m,2,18,24);break;
  case 'marsh':R(a,17,2,5,5);R(d,20,1,3,4);for(const x of [4,8,13,23]){R(m,x,7+x%3,1,9);R(a,x-1,6+x%3,3,2)}waves();break;
  case 'capital':for(const x of [3,10,17,23]){R(m,x,6,x===23?3:5,10);R(a,x,4,2,3);R(a,x+3,4,2,3)}R(a,1,15,26,2);R(d,12,11,4,5);break;
  case 'cave':for(const [x,h] of [[6,9],[13,14],[21,10]]){peak(x,16-h,4,a);R(m,x-2,20-h,5,h-4);R(a,x,20-h,2,h-5)}line(m,2,17,24);break;
  case 'ruin':for(let i=0;i<6;i++)R(i%2?a:m,14-i*2,3+i*2,i*4+1,2);R(d,12,13,4,3);line(a,2,17,24);break;
  case 'room':R(m,11,7,6,8);R(a,12,5,4,2);R(a,13,2,2,4);R(d,10,7,2,7);line(a,6,16,16);break;
  case 'spring':waves();for(const x of [7,14,21]){R(a,x,5,1,3);R(m,x-1,8,1,3);R(a,x,11,1,2)}break;
  case 'volcano':peak(14,4,12,m);R(d,12,4,5,2);R(a,13,6,3,7);R(a,17,10,2,4);R(a,10,1,2,2);R(a,17,2,2,2);line(m,2,17,24);break;
  case 'canopy':tree(6,2,5);tree(21,2,5);for(let x=5;x<24;x+=3){R(a,x,11+Math.abs(x-14)%4,3,1);R(m,x,13,3,2)}break;
  case 'market':R(m,3,6,22,2);for(let i=0;i<5;i++)R(i%2?a:m,3+i*4,8,4,3);R(a,4,11,2,6);R(a,22,11,2,6);R(m,7,15,14,2);break;
  case 'ferry':R(m,4,13,20,3);R(a,7,16,14,1);R(m,13,2,2,11);for(let j=0;j<9;j++)R(a,15,3+j,j+2,1);line(a,1,18,26);break;
  case 'sled':R(m,4,10,11,3);R(a,4,13,12,2);line(a,2,16,17);R(m,16,13,4,1);R(a,20,9,5,4);R(a,24,8,3,3);R(m,20,13,1,3);R(m,24,13,1,3);break;
  case 'camel':R(m,5,9,16,4);peak(10,5,4,a);peak(16,5,4,a);R(m,20,5,3,6);R(a,22,4,4,3);for(const x of [6,10,17,20])R(m,x,13,2,4);break;
  case 'punt':R(m,3,13,22,3);R(a,6,16,16,1);R(m,18,4,1,10);R(a,19,3,2,2);R(a,10,8,3,5);line(a,4,18,20);break;
  case 'sailcart':R(m,4,13,20,2);R(a,7,15,4,3);R(a,17,15,4,3);R(m,13,2,2,11);for(let i=0;i<9;i++)R(a,15,3+i,i+1,1);break;
  case 'gondola':line(m,1,2,26);R(a,13,3,2,3);R(m,8,6,12,11);R(a,9,7,10,2);R(a,10,10,8,5);R(d,13,10,2,5);break;
  case 'minecart':R(m,4,9,20,6);R(a,3,8,22,2);R(d,5,11,18,2);R(a,7,15,4,3);R(a,17,15,4,3);line(m,2,19,24);R(a,23,3,2,4);px(24,2);break;
 }
 return key;
}
