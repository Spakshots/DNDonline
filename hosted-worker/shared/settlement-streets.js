// Hand-authored exterior street plans for towns with authored street networks.
// They use a tile network, not a decorative overlay on the shared cross grid.
// Collision stays exactly as it was; buildings, doors, trees and props keep
// their previous positions. A corridor can bend around those obstacles.
const WIDTH=40,HEIGHT=30;
const PLAN={
 emberhaven:{style:'harbor',surface:'stone',name:'Emberhaven harbor promenade',maxY:23,gates:[[19,1],[20,1],[1,14],[38,14],[19,22],[20,22],[7,22],[31,22]],routes:[
  {width:0,points:[[1,14],[5,13],[8,12],[12,14],[16,13],[20,13],[24,13],[29,14],[34,13],[38,14]]},
  {width:0,points:[[20,1],[20,6],[18,9],[20,13],[21,16],[21,19],[20,22]]},
  {width:0,points:[[6,9],[7,11],[10,12],[14,10],[15,9]]},
  {width:0,points:[[26,9],[27,11],[30,13],[34,11],[35,9]]},
  {width:0,points:[[2,21],[7,21],[13,21],[20,21],[27,21],[31,21],[37,21]]},
  {width:0,points:[[10,12],[12,15],[14,16],[16,16],[19,14]]},
  {width:0,points:[[29,14],[27,16],[23,16],[22,15]]}
 ],districts:[
  {name:'Chapel of the Sea court',kind:'harbor-chapel',center:[7,12],radius:[3,2],shape:'step'},
  {name:'Town Hall fountain court',kind:'harbor-fountain',center:[20,13],radius:[4,3],shape:'step'},
  {name:'Fishermen’s quay and market',kind:'harbor-quay',center:[20,21],radius:[8,1],shape:'step'}
 ]},
 verdant:{style:'canopy',surface:'wood',name:'Canopy boardwalks',routes:[
  {width:1,points:[[1,14],[5,14],[7,12],[12,12],[12,15],[19,13],[24,12],[29,12],[32,15],[38,14]]},
  {width:1,points:[[20,1],[20,7],[18,9],[19,13],[21,16],[20,24],[20,28]]},
  {width:0,points:[[7,12],[7,10],[14,10],[14,12]]},
  {width:1,points:[[24,12],[27,10],[32,10],[32,15]]},
  {width:0,points:[[7,24],[10,24],[13,25],[17,24],[20,24],[27,24],[30,25],[35,23]]}
 ],districts:[
  {name:'Sunken Temple court',kind:'temple-court',center:[26,11],radius:[5,2],shape:'oval'},
  {name:'Canopy lodge deck',kind:'canopy-deck',center:[7,12],radius:[3,2],shape:'oval'},
  {name:'Explorer trading bend',kind:'woven-market',center:[20,16],radius:[3,2],shape:'diamond'}
 ]},
 sunstone:{style:'radial',surface:'stone',name:'Sunstone radial courts',routes:[
  {width:1,points:[[1,14],[5,14],[9,11],[15,11],[20,14]]},
  {width:1,points:[[38,14],[34,14],[30,11],[26,11],[20,14]]},
  {width:1,points:[[20,1],[20,7],[20,14],[20,20],[20,28]]},
  {width:1,points:[[20,14],[15,17],[14,23],[10,25],[5,24]]},
  {width:1,points:[[20,14],[25,17],[27,23],[31,25],[35,23]]},
  {width:0,points:[[6,10],[10,12],[14,12],[20,14],[26,12],[30,12],[34,10]]},
  {width:0,points:[[14,23],[17,26],[20,27],[24,26],[27,23]]}
 ],districts:[
  {name:'Sun compass plaza',kind:'sun-court',center:[20,14],radius:[7,4],shape:'diamond'},
  {name:'Bazaar tile court',kind:'market-court',center:[8,12],radius:[3,2],shape:'diamond'},
  {name:'Oasis caravan court',kind:'oasis-court',center:[20,24],radius:[3,3],shape:'oval'}
 ]},
 frostfall:{style:'terraces',surface:'stone',name:'Snow terraces',routes:[
  {width:1,points:[[1,14],[5,14],[6,10],[15,10],[20,12],[25,10],[33,10],[34,14],[38,14]]},
  {width:1,points:[[20,1],[20,7],[20,12],[16,14],[19,17],[21,20],[19,24],[20,28]]},
  {width:0,points:[[6,14],[10,16],[14,16],[16,14]]},
  {width:0,points:[[25,10],[25,15],[29,16],[34,14]]},
  {width:1,points:[[5,24],[9,24],[13,26],[19,24],[25,24],[28,26],[35,24]]}
 ],districts:[
  {name:'Crystal Chapel landing',kind:'ice-landing',center:[27,11],radius:[4,2],shape:'step'},
  {name:'Snowcap terrace',kind:'snow-landing',center:[13,11],radius:[4,2],shape:'step'},
  {name:'Winter market shelf',kind:'market-landing',center:[20,24],radius:[5,2],shape:'step'}
 ]},
 moonfen:{style:'reedways',surface:'wood',name:'Lantern reedways',routes:[
  {width:0,points:[[1,14],[5,14],[7,12],[12,12],[12,15],[17,15],[19,12],[23,12],[23,16],[29,16],[29,13],[34,13],[38,14]]},
  {width:0,points:[[20,1],[20,7],[19,9],[19,12],[17,15],[19,17],[21,20],[19,24],[20,28]]},
  {width:0,points:[[7,12],[7,10],[14,10],[14,12]]},
  {width:0,points:[[23,12],[27,10],[32,11],[34,13]]},
  {width:0,points:[[7,24],[11,26],[15,24],[19,24],[25,25],[30,23],[35,23]]}
 ],districts:[
  {name:'Moon Shrine reed deck',kind:'moon-deck',center:[26,12],radius:[4,2],shape:'oval'},
  {name:'Lantern gathering ring',kind:'lantern-ring',center:[19,15],radius:[3,2],shape:'oval'},
  {name:'Willow market wharf',kind:'reed-wharf',center:[24,25],radius:[4,2],shape:'step'}
 ]},
 juniper:{style:'woodland',surface:'dirt',name:'Juniper forest footways',gates:[[20,28],[19,28],[20,6],[20,5]],routes:[
  {width:0,points:[[20,28],[18,26],[21,23],[23,20],[22,17],[17,15],[12,12],[10,11]]},
  {width:0,points:[[22,17],[25,15],[30,12]]},
  {width:0,points:[[17,15],[18,11],[20,8],[20,6]]},
  {width:0,points:[[21,23],[18,25],[14,24]]},
  {width:0,points:[[12,12],[7,14],[5,16],[8,19],[12,24]]}
 ],districts:[
  {name:'Hearth clearing',kind:'forest-ring',center:[12,14],radius:[3,2],shape:'oval'},
  {name:'Forester stepping stones',kind:'forester-track',center:[18,25],radius:[2,2],shape:'oval'},
  {name:'Moonroot approach',kind:'grove-rune',center:[20,8],radius:[2,2],shape:'diamond'}
 ]},
 lanternrest:{style:'caravan',surface:'dirt',name:'Lantern caravan tracks',gates:[[1,14],[20,1],[19,1],[30,13]],routes:[
  {width:1,points:[[1,14],[7,15],[11,16],[17,14],[20,9],[20,1]]},
  {width:0,points:[[14,16],[15,11]]},
  {width:1,points:[[17,14],[20,16],[24,17],[28,21],[29,22]]},
  {width:0,points:[[20,16],[25,13],[30,13],[34,12]]},
  {width:0,points:[[11,16],[10,19],[15,22],[20,23],[24,22],[28,22]]}
 ],districts:[
  {name:'Wagon circle',kind:'caravan-ring',center:[11,16],radius:[5,3],shape:'oval'},
  {name:'Archery approach',kind:'archery-ground',center:[30,13],radius:[4,2],shape:'step'},
  {name:'Butcher loading yard',kind:'loading-yard',center:[28,24],radius:[3,2],shape:'step'}
 ]},
 highspire:{style:'capital',surface:'stone',name:'Highspire civic avenues',gates:[[1,14],[20,28],[19,28],[20,11]],routes:[
  {width:0,points:[[1,14],[5,14],[7,12],[11,12],[15,15],[20,12],[25,12],[30,15],[35,13],[37,12]]},
  {width:0,points:[[20,12],[21,16],[18,19],[18,23],[20,28]]},
  {width:0,points:[[6,8],[7,10],[12,10],[14,8],[17,10],[20,9],[26,9],[26,8],[31,11],[35,8]]},
  {width:0,points:[[6,21],[7,23],[14,21],[17,23],[20,22],[26,23],[28,21],[35,21]]},
  {width:0,points:[[6,27],[9,28],[14,27],[18,28],[20,28],[26,27],[30,28],[35,27]]},
  {width:0,points:[[9,8],[10,13],[10,22],[10,27]]},
  {width:0,points:[[30,8],[31,13],[30,22],[30,27]]}
 ],districts:[
  {name:'Crown civic court',kind:'crown-court',center:[20,12],radius:[6,4],shape:'step'},
  {name:'Artisan market avenue',kind:'guild-inlay',center:[11,14],radius:[4,2],shape:'step'},
  {name:'Citadel approach',kind:'citadel-inlay',center:[28,12],radius:[4,2],shape:'diamond'}
 ]},
 lanternterrace:{style:'switchback',surface:'stone',name:'Lantern Terrace switchback lanes',gates:[[19,28],[20,28],[19,1],[20,1]],routes:[
  {width:0,points:[[20,28],[19,25],[23,22],[26,19],[26,16],[22,15],[17,14],[15,12],[20,8],[22,5],[20,1]]},
  {width:0,points:[[9,11],[11,12],[15,12]]},{width:0,points:[[22,15],[27,14],[30,11]]},
  {width:0,points:[[19,25],[16,26],[13,24]]},{width:0,points:[[15,14],[11,15],[8,16],[6,19]]}
 ],districts:[
  {name:'Muleteer unloading shelf',kind:'loading-yard',center:[23,22],radius:[3,2],shape:'step'},
  {name:'Lantern shelter terrace',kind:'slope-rest',center:[16,14],radius:[3,2],shape:'oval'}
 ]},
 skywatch:{style:'starwalk',surface:'stone',name:'Skywatch stellar promenade',gates:[[19,28],[20,28]],routes:[
  {width:0,points:[[20,28],[22,25],[23,22],[22,18],[20,16],[18,14],[15,12],[10,11]]},
  {width:0,points:[[20,16],[24,15],[26,13],[29,12]]},
  {width:0,points:[[10,11],[16,9],[20,8],[24,9],[29,12]]},
  {width:0,points:[[18,14],[15,15],[12,17],[9,20],[9,24],[14,24]]},
  {width:0,points:[[22,18],[26,20],[30,19],[32,16],[29,12]]}
 ],districts:[
  {name:'Stargazer compass',kind:'star-inlay',center:[20,15],radius:[5,3],shape:'oval'},
  {name:'Cloud Shrine overlook',kind:'cloud-inlay',center:[29,15],radius:[3,2],shape:'step'}
 ]},
 gullrock:{style:'coastal',surface:'sand',name:'Gullrock coastal footways',gates:[[19,26],[20,26],[34,2]],avoid:[[6,22],[15,23],[32,22]],routes:[
  {width:0,points:[[9,11],[10,13],[13,15],[16,17],[18,20],[20,23],[20,26]]},
  {width:0,points:[[30,11],[29,13],[26,15],[22,17],[18,20]]},
  {width:0,points:[[12,21],[13,22],[16,22],[18,22],[20,23]]},
  {width:0,points:[[30,11],[35,11],[36,8],[35,5],[34,2]]},
  {width:0,points:[[13,15],[17,13],[22,12],[26,13],[29,13]]}
 ],districts:[
  {name:'Fishmarket shell court',kind:'shell-court',center:[28,13],radius:[4,2],shape:'oval'},
  {name:'Harbor mooring approach',kind:'anchor-court',center:[20,21],radius:[3,2],shape:'diamond'},
  {name:'Lighthouse pebble walk',kind:'lighthouse-walk',center:[13,22],radius:[3,1],shape:'oval'}
 ]}
};
const key=(x,y)=>y*WIDTH+x,xy=k=>[k%WIDTH,Math.floor(k/WIDTH)];
const inside=(rects,x,y)=>rects.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);
const neighbors=([x,y])=>[[x+1,y],[x,y+1],[x-1,y],[x,y-1]];
const manhattan=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
const districtContains=(d,x,y)=>{
 const dx=(x-d.center[0])/d.radius[0],dy=(y-d.center[1])/d.radius[1];
 return d.shape==='diamond'?Math.abs(dx)+Math.abs(dy)<=1.10:d.shape==='step'?Math.max(Math.abs(dx),Math.abs(dy))<=1&&Math.abs(dx)+Math.abs(dy)<=1.55:dx*dx+dy*dy<=1.04;
};
export function buildTownStreetLayout(z){
 const plan=PLAN[z.id];if(!plan)return null;
 const blocked=new Set([...z.trees,...z.props,...(plan.avoid||[])].map(([x,y])=>key(x,y)));
 const buildingRects=z.buildings.map(h=>[h.x,h.y,h.w,h.h]);
 const open=(x,y)=>x>=1&&x<WIDTH-1&&y>=1&&y<(plan.maxY||HEIGHT-1)&&!blocked.has(key(x,y))&&!inside(buildingRects,x,y)&&(!inside(z.water||[],x,y)||inside(z.bridges||[],x,y));
 const all=[];for(let y=1;y<HEIGHT-1;y++)for(let x=1;x<WIDTH-1;x++)if(open(x,y))all.push([x,y]);
 const nearest=(at,choices=all)=>{let best=null,d=Infinity;for(const p of choices){const a=manhattan(at,p);if(a<d){best=p;d=a}}return best};
 const roads=new Set();
 function trace(a,b){
  a=nearest(a);b=nearest(b);if(!a||!b)return [];
  const target=key(...b),start=key(...a),previous=new Map([[start,null]]),queue=[start];
  for(let i=0;i<queue.length;i++){
   const cur=queue[i];if(cur===target)break;
   // Goal-directed tie-breaks preserve an authored diagonal's stepped shape,
   // while the breadth-first search still detours around an established tree.
   const at=xy(cur),next=neighbors(at).filter(p=>open(...p)).sort((p,q)=>manhattan(p,b)-manhattan(q,b)||Math.abs((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))-Math.abs((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0])));
   for(const p of next){const k=key(...p);if(!previous.has(k)){previous.set(k,cur);queue.push(k)}}
  }
  if(!previous.has(target))return [];
  const out=[];for(let k=target;k!==null;k=previous.get(k))out.unshift(xy(k));
  return out;
 }
 function spread(at,width){
  // A width expansion remains connected even in concave corners.
  let queue=[at],seen=new Set([key(...at)]);if(!open(...at))return;
  for(let i=0;i<queue.length;i++){
   const p=queue[i];roads.add(key(...p));
   if(manhattan(p,at)>=width)continue;
   for(const q of neighbors(p))if(open(...q)&&!seen.has(key(...q))){seen.add(key(...q));queue.push(q)}
  }
 }
 for(const route of plan.routes)for(let i=1;i<route.points.length;i++)for(const p of trace(route.points[i-1],route.points[i]))spread(p,route.width);
 // Join a district to the road system before filling. Only clear ground can
 // be paved, never through previously solid buildings, props or trees.
 for(const district of plan.districts){
  const center=nearest(district.center),existing=[...roads].map(xy);
  for(const p of trace(center,nearest(center,existing)))spread(p,0);
  for(const [x,y] of all)if(districtContains(district,x,y))roads.add(key(x,y));
 }
 // Every building door gets a continuous visible approach, respecting
 // differing odd/even-width building centers and real feet coordinates.
 const gatePoints=(plan.gates||[[20,1],[20,28],[1,14],[38,14]]).map(p=>[...p]);
 for(const b of z.buildings){
  const y=b.y+b.h,cx=b.x+b.w/2;
  gatePoints.push([Math.floor(cx),y]);if(Number.isInteger(cx))gatePoints.push([cx-1,y]);
 }
 for(const p of gatePoints){
  const anchor=nearest(p),existing=[...roads].map(xy),nearestRoad=nearest(anchor,existing);
  for(const q of trace(anchor,nearestRoad))spread(q,0);spread(anchor,1);
 }
 // Road tiles spawned by an oversized district might lie behind a building:
 // discard any isolated island, preserving a single connected public network.
 const root=nearest([20,14],[...roads].map(xy)),seen=new Set([key(...root)]),walk=[root];
 for(let i=0;i<walk.length;i++)for(const p of neighbors(walk[i])){const k=key(...p);if(roads.has(k)&&!seen.has(k)){seen.add(k);walk.push(p)}}
 const paths=[];
 for(let y=1;y<HEIGHT-1;y++)for(let x=1;x<WIDTH-1;){
  if(!seen.has(key(x,y))){x++;continue}
  const start=x;while(x<WIDTH-1&&seen.has(key(x,y)))x++;paths.push([start,y,x-start,1])
 }
 return {paths,identity:{style:plan.style,surface:plan.surface,name:plan.name,districts:plan.districts.map(d=>({...d,center:[...d.center],radius:[...d.radius]}))}};
}
