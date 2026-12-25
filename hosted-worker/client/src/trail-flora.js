// Small regional understory details. They are purely decorative and use
// deterministic, tile-local footprints, never occupying road/water/gate tiles.
const STYLES=Object.freeze({
 lavender:['#53694f','#8b9b70','#b4a0cf','#e6c9ee'],
 poppy:['#566448','#99a66a','#cf7857','#f3bf70'],
 thyme:['#66764d','#a2ac73','#dacb91','#f4e0aa'],
 fern:['#355e43','#56975f','#91b77a','#bdd39c'],
 orchid:['#416c50','#90ad6e','#c572a2','#edb9cf'],
 heliconia:['#426e4b','#75a96f','#cc7750','#f4b66c'],
 reeds:['#527c65','#8aa88a','#a88c68','#d7c899'],
 lotus:['#527f6d','#84ac89','#b8a8d4','#e8d5ef'],
 mushroom:['#435d4a','#78957a','#c49e77','#f3d7a1'],
 heather:['#496451','#83a385','#a78aa6','#cbb5cf'],
 berries:['#3c6751','#82a17a','#bc706a','#f2aba0'],
 agave:['#77845e','#a9ae76','#d8ce91','#ede1b0'],
 cactus:['#6d895d','#a9b77f','#c7896f','#e9b998'],
 desertBloom:['#9d8055','#b3a56e','#df9d63','#f4d3a5'],
 snowbell:['#728e81','#a5b8a7','#d6e3d3','#eff3e4'],
 lichen:['#889c9a','#b9c7bc','#abcba9','#e0e9d6']
});
const BY_ROUTE=Object.freeze({
 'trail:0':'lavender','trail:0:1':'fern','trail:0:2':'heliconia','trail:0:3':'orchid',
 'trail:1':'thyme','trail:1:1':'poppy','trail:1:2':'cactus','trail:1:3':'desertBloom',
 'trail:2':'mushroom','trail:2:1':'reeds','trail:2:2':'lotus','trail:2:3':'mushroom',
 'trail:3':'heliconia','trail:3:1':'berries','trail:3:2':'snowbell','trail:3:3':'heather',
 'trail:4':'agave','trail:4:1':'lavender','trail:4:2':'berries','trail:4:3':'lichen',
 'trail:5':'lotus','trail:5:1':'fern','trail:5:2':'heliconia','trail:5:3':'orchid',
 'trail:6':'heather','trail:7':'berries','trail:7:1':'poppy','trail:7:2':'thyme',
 'trail:8':'desertBloom','trail:8:1':'agave','trail:8:2':'cactus','trail:8:3':'lavender',
 'trail:8:4':'poppy','trail:8:5':'thyme','trail:9':'thyme','trail:9:1':'heather',
 'trail:10':'berries','trail:10:1':'heather','trail:10:2':'lichen','trail:11':'heather',
 'trail:11:1':'snowbell','trail:11:2':'lichen','trail:11:3':'snowbell'
});
const hit=(rects,x,y)=>(rects||[]).some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);
const hash=s=>{let h=2166136261;for(const ch of s)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;return h};
export function trailFloraPlan(z,cols=40,rows=30){
 const kind=BY_ROUTE[z?.id];if(!z?.trail||!kind)return [];
 const seed=hash(z.id),out=[],taken=new Set();
 const near=(x,y)=>[-2,-1,0,1,2].some(dx=>[-2,-1,0,1,2].some(dy=>Math.abs(dx)+Math.abs(dy)<=2&&hit(z.paths,x+dx,y+dy)));
 const occupied=(x,y)=>hit(z.paths,x,y)||hit(z.water,x,y)||hit(z.bridges,x,y)||hit(z.cliffs,x,y)
  ||(z.buildings||[]).some(b=>x>=b.x-1&&y>=b.y-1&&x<b.x+(b.w||1)+1&&y<b.y+(b.h||1)+1)
  ||(z.landmarks||[]).some(l=>Math.abs(l.x-x)<=1&&Math.abs(l.y-y)<=1)
  ||[...(z.trees||[]),...(z.props||[])].some(([a,b])=>a===x&&b===y);
 for(let i=0;i<2500&&out.length<34;i++){
  const a=Math.imul(seed^(i+1),1597334677)>>>0,b=Math.imul(a^0x91e10da5,2246822519)>>>0;
  const x=2+a%(cols-4),y=2+b%(rows-4),key=x+','+y;
  if(taken.has(key)||!near(x,y)||occupied(x,y))continue;
  taken.add(key);out.push({x,y,kind,variant:b%3});
 }
 return out;
}
export function paintTrailFlora(c,p,x,y,scale=1){
 const colors=STYLES[p.kind];if(!colors)return false;
 const [dark,leaf,petal,light]=colors,flip=p.variant===1?-1:1;
 const r=(col,a,b,w,h)=>{c.fillStyle=col;c.fillRect(Math.round(x+(flip<0?-a-w:a)*scale),Math.round(y+b*scale),Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)))};
 const stems=()=>{r(dark,-1,-5,2,6);r(leaf,-4,-3,4,2);r(leaf,1,-4,4,2)};
 switch(p.kind){
 case 'lavender':case 'heather':case 'snowbell':
  stems();r(dark,-4,-7,1,7);r(dark,3,-6,1,6);r(petal,-5,-8,3,3);r(petal,-2,-10,4,4);r(petal,2,-8,3,3);r(light,-1,-10,2,1);break;
 case 'poppy':case 'orchid':case 'desertBloom':
  stems();r(petal,-4,-8,8,3);r(petal,-2,-10,4,7);r(light,-1,-8,2,2);r(dark,3,-2,2,3);break;
 case 'fern':case 'heliconia':
  r(dark,-1,-7,2,8);for(let i=0;i<3;i++){r(leaf,-5+i,-2-i*2,5-i,1);r(leaf,1,-2-i*2,5-i,1)}r(petal,-1,-8,2,2);if(p.kind==='heliconia'){r(petal,0,-7,4,2);r(light,2,-7,2,1)}break;
 case 'reeds':
  for(let i=0;i<3;i++){const a=-4+i*4;r(dark,a,-7+i%2*2,1,8-i%2*2);r(leaf,a-2,-3,3,1);r(petal,a-1,-9+i%2*2,3,3);r(light,a,-9+i%2*2,1,1)}break;
 case 'lotus':
  r(dark,-5,-4,10,5);r(leaf,-4,-5,8,4);r(petal,-3,-7,6,3);r(petal,-1,-9,2,5);r(light,-1,-6,2,1);break;
 case 'mushroom':
  r(light,-1,-5,2,6);r(petal,-4,-7,8,3);r(dark,-3,-4,6,1);r(light,-2,-7,2,1);r(leaf,3,-2,3,2);break;
 case 'berries':
  r(dark,-5,-4,10,5);r(leaf,-4,-6,8,5);r(petal,-4,-4,2,2);r(petal,1,-5,2,2);r(light,2,-5,1,1);r(petal,-1,-2,2,2);break;
 case 'agave':
  for(let i=0;i<4;i++){r(dark,-5+i,-i*2,2,2+i*2);r(leaf,4-i,-i*2,2,2+i*2)}r(light,-1,-8,2,5);break;
 case 'cactus':
  r(dark,-2,-8,4,9);r(leaf,-1,-8,2,8);r(leaf,-5,-5,3,2);r(leaf,-5,-7,2,4);r(leaf,2,-4,3,2);r(leaf,4,-6,2,4);r(petal,-2,-9,4,2);r(light,-1,-9,2,1);break;
 case 'lichen':
  r(dark,-5,-3,10,4);r(leaf,-4,-4,8,3);r(petal,-3,-3,3,2);r(petal,1,-2,3,2);r(light,0,-4,2,1);break;
 default:stems();r(petal,-4,-5,3,2);r(petal,1,-6,4,2);r(light,1,-6,2,1);
 }
 return true;
}
