// Distinct historical remnants occupy the original blocking landmark cells.
// Art remains cosmetic and small enough to keep adjacent paths clearly open.
const P=Object.freeze({
 'trail:0:2':['vine-arch','#5e7561','#a0ab7c','#3a5545','#76a35a'],
 'trail:1:2':['split-rock','#ad734f','#d4a16d','#87553f','#efca87'],
 'trail:2':['ring-fragment','#74786a','#c0bca0','#485d50','#95a783'],
 'trail:2:2':['fen-rune','#657272','#98b4aa','#405b5e','#c5a5dd'],
 'trail:3:2':['ice-spires','#8bb8ca','#d5eff0','#5d8da5','#e5f7ef'],
 'trail:3:3':['winter-cairn','#8b9085','#d3dcd0','#546c66','#e6ede1'],
 'trail:4:3':['snow-quartz','#8fa9c5','#d2e5f0','#637c9c','#c5c5ee'],
 'trail:5:1':['jungle-face','#74896a','#b2bd85','#45654d','#d1bd79'],
 'trail:7':['stacked-slate','#7b877b','#b7c3a0','#526a5d','#96b17c'],
 'trail:8':['buried-sphinx','#b9925b','#edc68c','#95683f','#f8dfa0'],
 'trail:8:3':['marble-pillars','#a49c88','#e6d7b3','#665f58','#98a886'],
 'trail:9:1':['crown-marker','#898c7f','#c6c8ac','#53635b','#d9ba69'],
 'trail:10:1':['amethyst-geode','#8d80a2','#d6bedf','#655a83','#e4c9f0'],
 'trail:10:2':['rope-cairn','#8d8a72','#c0b79b','#5d6b5c','#c49b60'],
 'trail:11:1':['frost-arch','#85a8bd','#ddedf0','#5b88a1','#ecf5ec']
});
export function trailMonumentPlan(z,l){
 return z?.trail&&['ruins','stones','crystal'].includes(l?.kind)&&P[z.id]?P[z.id]:null;
}
export function paintTrailMonument(c,z,l,x,y){
 const plan=trailMonumentPlan(z,l);if(!plan)return false;
 const [shape,stone,light,dark,accent]=plan;
 const R=(col,a,b,w,h)=>{c.fillStyle=col;c.fillRect(Math.round(x+a),Math.round(y+b),w,h)};
 const poly=(col,points)=>{c.fillStyle=col;c.beginPath();points.forEach(([a,b],i)=>i?c.lineTo(Math.round(x+a),Math.round(y+b)):c.moveTo(Math.round(x+a),Math.round(y+b)));c.closePath();c.fill()};
 const pillar=(a,h,w=5)=>{R(dark,a,-h,w,h);R(stone,a+1,-h+1,w-1,h-1);R(light,a+1,-h+1,2,h-2);R(accent,a,-h,w,2)};
 const shard=(a,h,w)=>{poly(dark,[[a-w/2,0],[a-3,-h+8],[a,-h],[a+w/2,-h+7],[a+w/2,0]]);poly(stone,[[a-w/2,0],[a,-h],[a+1,-h+4],[a+1,0]]);poly(light,[[a,-h],[a-3,-h+8],[a+1,-h+4]]);R(accent,a-1,-h+7,2,4)};
 R(dark,-9,0,19,2);
 switch(shape){
  case 'vine-arch':
   pillar(-9,18,5);pillar(5,15,5);R(stone,-8,-20,17,6);R(light,-6,-21,13,2);R(dark,-3,-17,6,2);
   for(let i=0;i<6;i++){R(accent,-8+i%2,-18+i*2,3,3);R(accent,6-i%2,-15+i*2,3,3)}break;
  case 'split-rock':
   poly(stone,[[-9,0],[-8,-13],[-5,-21],[-1,-19],[-2,0]]);poly(light,[[-8,-13],[-5,-21],[-1,-19],[-4,-11]]);poly(dark,[[1,0],[2,-16],[5,-18],[9,-4],[9,0]]);R(stone,4,-14,3,12);R(accent,-7,-19,3,1);break;
  case 'ring-fragment':
   pillar(-8,12,6);pillar(3,18,6);R(stone,-8,-14,8,3);R(light,2,-19,8,2);R(accent,-3,-4,6,2);R(dark,-2,-3,4,3);break;
  case 'fen-rune':
   poly(stone,[[-7,0],[-6,-20],[0,-25],[6,-20],[7,0]]);poly(light,[[-6,-20],[0,-25],[2,-22],[-2,-18]]);R(dark,-4,-17,9,12);R(accent,-2,-15,5,2);R(accent,0,-14,2,7);R(accent,-4,-10,9,1);break;
  case 'ice-spires':
   shard(-5,19,9);shard(4,26,10);shard(0,13,6);R(light,-7,-1,14,2);break;
  case 'winter-cairn':
  case 'stacked-slate':
  case 'rope-cairn':
   for(let i=0;i<4;i++){const w=17-i*4;R(stone,-w/2,-4-i*5,w,5);R(light,-w/2+1,-5-i*5,w-2,2);R(dark,-w/2,-i*5,w,1)}
   if(shape==='winter-cairn')R(accent,-4,-22,8,3);
   if(shape==='stacked-slate'){R(accent,-3,-12,6,1);R(light,-3,-21,6,1)}
   if(shape==='rope-cairn'){R(accent,-6,-8,12,2);R(accent,3,-12,2,6)}break;
  case 'snow-quartz':
   shard(-5,21,8);shard(4,24,9);R(light,-6,-1,13,3);R(accent,-1,-9,3,2);break;
  case 'jungle-face':
   R(dark,-9,-18,18,18);R(stone,-8,-20,16,19);R(light,-6,-22,12,4);R(dark,-5,-15,4,4);R(dark,2,-15,4,4);R(accent,-4,-14,2,2);R(accent,3,-14,2,2);R(light,-1,-11,3,6);R(dark,-4,-3,8,2);R(accent,-8,-7,2,5);break;
  case 'buried-sphinx':
   R(stone,-9,-5,17,6);R(light,-8,-6,13,2);R(stone,3,-15,6,11);R(light,3,-16,6,3);R(dark,6,-11,3,2);R(accent,2,-19,8,3);R(dark,4,-18,5,1);R(stone,-4,-9,8,4);break;
  case 'marble-pillars':
   pillar(-8,21,6);pillar(3,12,6);for(let i=0;i<4;i++)R(stone,-7+i%2*2,-20+i*4,1,3);R(light,-10,-23,10,3);R(light,2,-13,9,2);break;
  case 'crown-marker':
   pillar(-5,22,10);R(dark,-4,-16,8,7);R(accent,-3,-15,6,1);R(accent,-3,-14,1,3);R(accent,2,-14,1,3);R(accent,-3,-10,6,2);R(light,-7,-23,14,2);break;
  case 'amethyst-geode':
   poly(dark,[[-9,0],[-8,-15],[-3,-22],[3,-22],[8,-14],[9,0]]);poly(stone,[[-7,0],[-5,-15],[-1,-18],[4,-15],[6,0]]);shard(-2,17,6);shard(4,19,7);R(accent,-6,-2,11,2);break;
  case 'frost-arch':
   shard(-6,23,8);shard(6,21,8);poly(light,[[-8,-15],[-5,-24],[4,-24],[9,-15],[5,-17],[-5,-19]]);R(accent,-4,-23,8,1);break;
 }
 return true;
}
