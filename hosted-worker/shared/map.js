import {LAND_RIDES,landRideInteractions,requiredRideBetween,requiredRideGate} from './land-transport.js';
import {PRESERVED_INTERIORS} from './interior-preserved.js';
import {buildTownStreetLayout} from './settlement-streets.js';
export const TILE = 16, COLS = 40, ROWS = 30;
export const SPAWN = { x: 320, y: 248, zone: 'emberhaven' };
const b = (x, y, w, h, roof, name = '') => ({ x, y, w, h, roof, name });
export const BUILDINGS = [
  b(3, 3, 7, 6, '#5d6673', 'Chapel'), b(12, 4, 6, 5, '#a4472f', 'The Salty Gull'),
  b(23, 3, 9, 6, '#3f5a8a', 'Town Hall'), b(33, 5, 5, 4, '#4a4440', 'Smithy'),
  b(3, 17, 5, 4, '#b58a3c', 'Harbor House'), b(10, 17, 6, 4, '#8a5a35', 'Fishmonger'),
  b(25, 17, 5, 4, '#a4472f', 'Apothecary'), b(33, 17, 5, 4, '#b58a3c', 'Seafarer Inn'),
];
export const PATHS = [[1, 13, 38, 3], [18, 1, 4, 22], [6, 9, 1, 4], [15, 9, 1, 4], [27, 9, 1, 4], [35, 9, 1, 4], [14, 10, 12, 6]];
export const PIERS = [[19, 23, 3, 5], [7, 23, 2, 4], [31, 23, 2, 4]];
// Trunks sit on non-road tiles. Their canopies are rendered independently for depth.
export const TREES = [
 [2,10,'palm'],[5,10,'olive'],[8,10,'palm'],[10,3,'palm'],[11,7,'olive'],
 [17,3,'palm'],[17,9,'olive'],[22,3,'palm'],[22,7,'olive'],[32,4,'palm'],[32,10,'olive'],
 [3,16,'olive'],[8,17,'palm'],[9,19,'olive'],[17,17,'palm'],[17,20,'olive'],
 [23,18,'palm'],[24,20,'olive'],[31,17,'palm'],[32,20,'olive']
];
export const PROPS = [[16, 11], [23, 11], [2, 11], [11, 11], [31, 11], [37, 11], [2, 2], [20, 2], [37, 2]];

const inside = (list, x, y) => list.some(([a, c, w, h]) => x >= a && x < a + w && y >= c && y < c + h);
function baseSolid(x, y) {
  if (y >= 23) return !inside(PIERS, x, y);
  return x === 0 || x === COLS - 1 || y === 0 ||
    PROPS.some(([a, c]) => a === x && c === y) ||
    TREES.some(([a,c])=>a===x&&c===y) ||
    BUILDINGS.some((h) => inside([[h.x, h.y, h.w, h.h]], x, y));
}
// (x, y) is the middle of a player's feet.
export function canStand(x, y, zone = 'emberhaven') {
  return [[x - 5, y - 6], [x + 4.9, y - 6], [x - 5, y - 0.1], [x + 4.9, y - 0.1]].every(([px, py]) =>
    px >= 0 && py >= 0 && px < COLS * TILE && py < ROWS * TILE && !zoneSolid(zone,Math.floor(px / TILE), Math.floor(py / TILE)));
}

const rd = (name,biome,subtitle,buildings,trees,props=[])=>({name,biome,subtitle,buildings,trees,props,paths:[[1,13,38,3],[18,1,4,28],[5,9,1,4],[14,9,1,4],[27,9,1,4],[35,9,1,4],[5,16,1,2],[14,16,1,2],[27,16,1,2],[35,16,1,2],[10,11,20,7]]});
const bb=(x,y,w,h,roof,name,kind)=>({...b(x,y,w,h,roof,name),kind});
const standardTrees=(type)=>[[2,3,type],[9,3,type],[10,7,type],[17,4,type],[22,3,type],[31,3,type],[38,5,type],[2,10,type],[9,11,type],[31,10,type],[38,11,type],[3,19,type],[9,20,type],[17,18,type],[22,19,type],[31,21,type],[38,19,type],[6,26,type],[13,25,type],[27,26,type],[34,25,type]];
export const REGIONS = {
 emberhaven:{name:'Emberhaven',biome:'coast',subtitle:'Mediterranean harbor',buildings:BUILDINGS,paths:PATHS,trees:TREES,props:PROPS},
 verdant:rd('Verdant Reach','jungle','Ancient jungle village',[
  bb(3,3,6,6,'#6b7550','Canopy Lodge','inn'),bb(11,4,6,5,'#8f6942','Herbalist','shop'),bb(23,3,8,6,'#be985c','Sunken Temple','temple'),bb(33,4,5,5,'#786047','Ranger Outpost','hall'),bb(3,18,6,5,'#8d7350','Woven Market','shop'),bb(11,18,6,4,'#786447','Jungle Rest','inn'),bb(24,18,6,5,'#827044','Explorer Guild','hall'),bb(33,18,5,4,'#97744c','Bamboo Hut','home')],standardTrees('jungle'),[[4,11],[35,11],[15,22]]),
 sunstone:rd('Sunstone','desert','Golden desert city',[
  bb(3,3,7,6,'#cda364','Sunstone Bazaar','shop'),bb(12,4,5,5,'#d4b173','Caravanserai','inn'),bb(23,3,8,6,'#bda36a','Palace of Dawn','hall'),bb(33,4,5,5,'#d7ad76','Glassworks','shop'),bb(3,18,6,5,'#b69457','Oasis Tavern','inn'),bb(11,18,6,4,'#c8a36d','Scribe House','study'),bb(24,18,6,5,'#b6956c','Sandstone Shrine','temple'),bb(33,18,5,4,'#d0aa73','Rug Merchant','shop')],standardTrees('desert').filter((_,i)=>i%2===0),[[4,11],[35,11]]),
 frostfall:rd('Frostfall','snow','Snowbound alpine village',[
  bb(3,3,6,6,'#687c91','Snowcap Inn','inn'),bb(11,4,6,5,'#63738b','Frostforge','shop'),bb(23,3,8,6,'#728ea4','Crystal Chapel','temple'),bb(33,4,5,5,'#596b84','Watchtower','hall'),bb(3,18,6,5,'#75839a','Winter Hearth','inn'),bb(11,18,6,4,'#8191a4','Trading Post','shop'),bb(24,18,6,5,'#5e798f','Ice Library','study'),bb(33,18,5,4,'#8593a2','Mountain House','home')],standardTrees('pine'),[[4,11],[35,11]]),
 moonfen:rd('Moonfen','swamp','Moonlit wetlands',[
  bb(3,3,6,6,'#645979','Lantern Inn','inn'),bb(11,4,6,5,'#675b6a','Potion House','shop'),bb(23,3,8,6,'#625578','Moon Shrine','temple'),bb(33,4,5,5,'#544d6f','Witch Tower','study'),bb(3,18,6,5,'#746175','Reed Market','shop'),bb(11,18,6,4,'#6c666d','Fen Cottage','home'),bb(24,18,6,5,'#575f6d','Marsh Guild','hall'),bb(33,18,5,4,'#686072','Willow House','home')],standardTrees('willow'),[[4,11],[35,11]])
};
// Expansion settlements have distinct footprints, population counts and street plans.
// Old region data and indices above remain byte-for-byte unchanged.
Object.assign(REGIONS,{
 highspire:{name:'Highspire',biome:'mediterranean',subtitle:'Bustling stone capital · twelve establishments',settlement:'city',population:13,
  buildings:[
   bb(3,3,7,5,'#7b695e','Silver Crown Chapel','temple'),bb(11,3,6,5,'#ab6f43','Gilded Griffin Inn','inn'),bb(23,3,7,5,'#627686','Citadel Hall','hall'),bb(32,3,6,5,'#5e6269','Highspire Smithy','shop'),
   bb(3,17,7,4,'#9e6751','Grand Bazaar','shop'),bb(11,17,6,4,'#747fa0','Cartographer Archive','study'),bb(23,17,7,4,'#7c5662','Iron Lantern Tavern','inn'),bb(32,17,6,4,'#b38456','Armorer Trading Post','shop'),
   bb(3,24,7,3,'#917453','Copper Butcher','shop'),bb(11,24,6,3,'#6e8e73','Highspire Apothecary','shop'),bb(23,24,7,3,'#9a775a','Guild Residence','home'),bb(32,24,6,3,'#8a7c99','Star Observatory','study')],
  trees:[[2,10,'olive'],[10,11,'olive'],[30,10,'olive'],[37,10,'olive'],[2,22,'olive'],[10,23,'olive'],[30,23,'olive'],[38,23,'olive']],
  props:[[4,11],[14,11],[25,11],[35,11],[4,22],[35,22]],
  paths:[[1,13,38,3],[18,1,4,28],[1,8,38,2],[1,21,38,2],[1,27,38,2],[9,8,2,20],[30,8,2,20],[12,10,16,7]]},
 juniper:{name:'Juniper Hollow',biome:'pine',subtitle:'Quiet woodland hamlet · three cottages',settlement:'hamlet',population:3,
  buildings:[bb(6,5,8,6,'#867254','Juniper Hearth','inn'),bb(26,6,8,6,'#688269','Juniper Trading Post','shop'),bb(10,19,8,5,'#987f65','Forester Cottage','home')],
  trees:standardTrees('pine').concat([[3,6,'pine'],[5,17,'pine'],[27,18,'pine'],[33,25,'pine'],[3,24,'pine'],[36,22,'pine'],[26,3,'pine'],[15,2,'pine'],[32,3,'pine'],[23,24,'pine']]),
  props:[[9,12],[30,13]],landmarks:[{x:12,y:14,kind:'camp',blocking:false}],paths:[[18,12,4,17],[6,13,28,3],[9,11,3,4],[29,12,2,3],[12,24,8,2],[18,1,3,12]]},
 lanternrest:{name:'Lantern Rest',biome:'mediterranean',subtitle:'Roadside waystation · archery field and caravan inn',settlement:'waystation',population:2,
  buildings:[bb(11,5,8,6,'#b3734b','Wayfarer Lantern Inn','inn'),bb(25,18,7,4,'#956b4e','Roadside Butcher','shop')],
  trees:standardTrees('olive').concat([[6,6,'palm'],[8,20,'olive'],[16,20,'olive'],[26,5,'olive'],[32,6,'olive'],[36,18,'palm'],[7,25,'olive'],[35,24,'olive']]),
  props:[[14,12],[22,12],[27,16],[5,11]],landmarks:[{x:11,y:16,kind:'camp',blocking:false}],paths:[[1,13,23,3],[18,1,4,28],[13,11,3,3],[20,15,9,2],[28,16,2,2],[20,22,9,2]]}
});

// A small island is accessible only by the physical ferry route.
REGIONS.gullrock={name:'Gullrock Isle',biome:'coast',subtitle:'Rocky island · accessible by ferry',settlement:'hamlet',population:3,
 buildings:[bb(5,5,8,6,'#b6774d','Gullrock Inn','inn'),bb(26,5,8,6,'#789d92','Island Fishmonger','shop'),bb(9,17,7,4,'#a48563','Lighthouse Keeper Cottage','home')],
 trees:[[3,3,'palm'],[16,4,'palm'],[24,4,'olive'],[37,6,'palm'],[4,14,'olive'],[35,16,'palm'],[26,20,'olive'],[4,22,'palm'],[35,22,'palm']],
 props:[[9,12],[30,12],[25,21]],paths:[[1,13,38,3],[18,1,4,28],[8,11,3,3],[28,11,3,3],[12,21,8,2]],
 water:[[0,24,40,6]],bridges:[[18,23,4,6]]};

Object.assign(REGIONS,{
 lanternterrace:{name:'Lantern Terrace',biome:'pine',subtitle:'Mountain rest stop · lower ascent',settlement:'waystation',population:2,elevation:1280,
 buildings:[bb(5,5,8,6,'#8a7762','Cliffside Lodge','inn'),bb(26,5,8,6,'#757f72','Mountain Trading Post','shop'),bb(10,18,7,5,'#9a795c','Terrace Butcher','shop')],
 trees:[[3,3,'pine'],[16,5,'pine'],[24,4,'pine'],[37,7,'pine'],[3,15,'pine'],[36,18,'pine'],[25,24,'pine'],[6,25,'pine']],
 props:[[9,12],[30,12],[16,24],[24,12]],paths:[[1,13,38,3],[18,1,4,28],[8,11,3,3],[29,11,3,3],[12,23,8,2]]},
 skywatch:{name:'Skywatch Summit',biome:'snow',subtitle:'Above the clouds · 2,450m',settlement:'hamlet',population:3,elevation:2450,
 buildings:[bb(5,5,9,6,'#657986','Skywatch Observatory','study'),bb(25,6,9,6,'#8b9fa2','Cloud Shrine','temple'),bb(10,18,8,5,'#897961','Summit Shelter','inn')],
 trees:[[4,15,'pine'],[36,16,'pine'],[26,25,'pine'],[5,25,'pine']],
 props:[[10,12],[30,13],[16,24],[24,17]],paths:[[1,13,38,3],[18,1,4,28],[8,11,3,3],[29,12,3,3],[12,23,8,2]]}
});

for(const [id,z] of Object.entries(REGIONS)){
 z.id=id;
 // avoid art/collision artifacts from overlapping trees and buildings or roads
 z.trees=z.trees.filter(([x,y])=>!inside(z.paths,x,y)&&!z.buildings.some(h=>inside([[h.x,h.y,h.w,h.h]],x,y))&&!z.props.some(([a,b])=>a===x&&b===y));
 z.buildings=z.buildings.map((h,i)=>({...h,id:`${id}:${i}`,kind:h.kind||(['temple','inn','hall','shop','home','shop','shop','inn'][i])}));
 // New street geometry is authored only after filtering the historic tree
 // positions. Preserve the old generation road mask for stable NPC, cache,
 // animal and DM teleport anchors, not for player road visuals or surfaces.
 const streets=buildTownStreetLayout(z);if(streets){z.legacyPaths=z.paths.map(p=>p.slice());z.paths=streets.paths;z.streetIdentity=streets.identity;}
}
const coords={north:[320,26],south:[320,454],west:[26,232],east:[614,232]};
const arrival={north:[320,45],south:[320,435],west:[44,232],east:[596,232]};
const opposite={north:'south',south:'north',east:'west',west:'east'};
// Roads unfold into four genuinely separate walking areas each. The original entrance IDs
// (trail:0 .. trail:5) stay valid; suffixes denote the three further sections.
export const ROUTES=[
 ['emberhaven','north','verdant','south','Cypress Passage','jungle',[
  ['Cypress Passage','mediterranean','camp'],['Cypress Creek','jungle','fern'],['Fern Basin','jungle','ruins'],['Verdant Verge','jungle','flowers']]],
 ['emberhaven','east','sunstone','west','Olivewood Way','mediterranean',[
  ['Olivewood Way','mediterranean','flowers'],['Amber Ford','mediterranean','camp'],['Redrock Ravine','desert','stones'],['Caravan Cut','desert','oasis']]],
 ['emberhaven','west','moonfen','east','Duskmoss Trail','swamp',[
  ['Duskmoss Trail','mediterranean','ruins'],['Reedwater Brook','swamp','reeds'],['Lantern Fen','swamp','stones'],['Mistwood Gate','swamp','camp']]],
 ['verdant','east','frostfall','west','Highland Grove','pine',[
  ['Highland Grove','jungle','fern'],['Silver Run','pine','camp'],['Glacier Foot','snow','crystal'],['Frostpine Ridge','pine','stones']]],
 ['sunstone','north','frostfall','south','Cedar Foothills','mediterranean',[
  ['Cedar Foothills','desert','oasis'],['Copper Brook','mediterranean','flowers'],['Firwood Hollow','pine','camp'],['Snowcap Pass','snow','crystal']]],
 ['moonfen','north','verdant','west','Moonvine Crossing','jungle',[
  ['Moonvine Crossing','swamp','reeds'],['Moonvine Rapids','jungle','ruins'],['Rainleaf Glade','jungle','fern'],['Orchid Approach','jungle','flowers']]],
 ['verdant','north','juniper','south','Juniper Footpath','pine',[['Juniper Footpath','pine','fern']]],
 ['frostfall','east','highspire','west','Crown Road','pine',[['Frostpine Foothills','pine','stones'],['Crown River','mediterranean','camp'],['Highspire Approach','mediterranean','flowers']]],
 ['sunstone','east','lanternrest','west','Long Caravan Road','desert',[['Golden Dunes','desert','stones'],['Copper Oasis','desert','oasis'],['Dustwind Flats','desert','camp'],['Olive Ridge','mediterranean','ruins'],['Travellers Creek','mediterranean','flowers'],['Lantern Bend','mediterranean','camp']]],
 ['lanternrest','north','highspire','south','Lantern Ridge','mediterranean',[['Lantern Ridge','mediterranean','camp'],['Crown Terrace','pine','stones']]],
 ['frostfall','north','lanternterrace','south','Lower Lantern Ascent','pine',[['Pinefoot Steps','pine','lantern','ascent'],['Crystal Ledge','pine','crystal','ascent'],['Cliffside Switchbacks','pine','stones','ascent']]],
 ['lanternterrace','north','skywatch','south','High Lantern Ascent','snow',[['Windward Climb','pine','lantern','ascent'],['Silver Snowsteps','snow','crystal','ascent'],['Cloudbreak Ridge','snow','stones','ascent'],['Summit Stairway','snow','lantern','ascent']]]
];
export const TRAIL_SEGMENTS=4;
export const trailId=(route,section=0)=>'trail:'+route+(section?':'+section:'');
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const tileKey=(x,y)=>x+','+y;
// Merge identical consecutive bands to avoid excess draw calls without flattening the winding road.
function bands(values,vertical,widths){
 const out=[];let i=0;
 while(i<values.length){let end=i+1,w=widths[i],v=values[i];while(end<values.length&&values[end]===v&&widths[end]===w)end++;
  out.push(vertical?[v-Math.floor(w/2),i,w,end-i]:[i,v-Math.floor(w/2),end-i,w]);i=end}
 return out;
}
export const TRAILS={};
for(let n=0;n<ROUTES.length;n++){
 const [a,dir,b,back,routeName,theme,sections]=ROUTES[n],vertical=dir==='north'||dir==='south',far=dir,near=opposite[dir];
 for(let section=0;section<sections.length;section++){
  const [name,biome,feature,shape]=sections[section],mountain=shape==='ascent',id=trailId(n,section),length=vertical?ROWS:COLS,breadth=vertical?COLS:ROWS;
  const middle=vertical?20:14,cross=Math.floor(length/2)+(n%3-1);
  const lake=!mountain&&(section===1||(section===2&&[0,2,3,5].includes(n)));
  const phase=n*1.2+section*1.9,amplitude=mountain?8+(section%2):3+.7*((n+section)%4);
  const centers=Array.from({length},(_,i)=>middle+Math.round(Math.sin(i/(length-1)*Math.PI*(mountain?3:2)+phase)*amplitude*Math.sin(i/(length-1)*Math.PI)));
  if(mountain)for(let i=0;i<length;i++){const edge=Math.min(i,length-1-i);centers[i]=middle+Math.round((centers[i]-middle)*clamp((edge-3)/5,0,1))}
  // Bridge approach is broad and straight, while the rest of the route curves through little glades.
  if(lake){const c=centers[cross];for(let i=0;i<length;i++)if(Math.abs(i-cross)<7){const weight=clamp((7-Math.abs(i-cross))/3,0,1);centers[i]=Math.round(centers[i]*(1-weight)+c*weight)}}
  const widths=Array.from({length},(_,i)=>(Math.abs(i-7)<3||Math.abs(i-(length-8))<3)&&(!lake||Math.abs(i-cross)>5)?7:5);
  const paths=bands(centers,vertical,widths),water=[],bridges=[],cliffs=[];
  if(mountain)for(let y=2;y<ROWS-2;y++){const c=centers[y],edge=5+(y%6===0?1:0);if(c-edge>1)cliffs.push([1,y,c-edge-1,1]);if(c+edge+1<COLS-1)cliffs.push([c+edge+1,y,COLS-c-edge-2,1])}
  if(lake){
   const bc=centers[cross],depth=biome==='swamp'?4:3;
   const river=Array.from({length:breadth},(_,j)=>cross+Math.round(2.6*Math.sin(j*.22+n+section)*(clamp((Math.abs(j-bc)-4)/5,0,1))));
   water.push(...bands(river,!vertical,Array(breadth).fill(depth)));
   bridges.push(vertical?[bc-2,cross-Math.floor(depth/2)-1,5,depth+2]:[cross-Math.floor(depth/2)-1,bc-2,depth+2,5]);
  }
  const trees=[],props=[],landmarks=[],occupied=new Set();
  let seed=(n+1)*21971+(section+1)*8729;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const treeType=()=>biome==='jungle'?(random()<.74?'jungle':'palm'):biome==='swamp'?'willow':biome==='pine'||biome==='snow'?'pine':biome==='desert'?'desert':(random()<.72?'olive':'palm');
  // Landmark clearings give each section distinct discoveries. Low flora/campsite floor is walkable;
  // the standing feature itself lives outside the corridor and has a small collision footprint.
  for(const k of [7,length-8]){
   const side=(n+section+k)%2?1:-1,c=centers[k],offset=side*(5+Math.floor(random()*2));
   let tx=vertical?clamp(c+offset,3,COLS-4):k,ty=vertical?k:clamp(c+offset,3,ROWS-4);
   if(inside(water,tx,ty)){tx=vertical?clamp(c+offset,3,COLS-4):Math.max(3,k-4);ty=vertical?Math.max(3,k-4):clamp(c+offset,3,ROWS-4)}
   if(!inside(paths,tx,ty)&&!inside(water,tx,ty)&&!inside(cliffs,tx,ty)){
    landmarks.push({x:tx,y:ty,kind:feature,blocking:['ruins','stones','crystal'].includes(feature)});occupied.add(tileKey(tx,ty));
   }
  }
  if(mountain)for(let y=4;y<ROWS-3;y+=5){const x=centers[y]+(y%2?4:-4);if(!inside(cliffs,x,y)&&!occupied.has(tileKey(x,y))){landmarks.push({x,y,kind:'lantern',blocking:false});occupied.add(tileKey(x,y))}}
  // Irregular canopy rather than rows: the path remains reliably visible and waterbanks open.
  for(let y=2;y<28;y+=2)for(let x=2;x<38;x+=2){
   const tx=clamp(x+Math.floor(random()*2),2,COLS-3),ty=clamp(y+Math.floor(random()*2),2,ROWS-3);
   const density=biome==='desert'?.56:biome==='snow'?.4:biome==='swamp'?.24:.17;
   if(occupied.has(tileKey(tx,ty))||inside(paths,tx,ty)||inside(water,tx,ty)||inside(bridges,tx,ty)||inside(cliffs,tx,ty)||random()<density)continue;
   // Clear a one-tile halo at landmarks so the details and chest/NPC approach are not buried.
   if(landmarks.some(l=>Math.hypot(tx-l.x,ty-l.y)<2.1))continue;
   trees.push([tx,ty,treeType()]);occupied.add(tileKey(tx,ty));
  }
  const prev=section?trailId(n,section-1):a,next=section<sections.length-1?trailId(n,section+1):b;
  const prevArrival=section?arrival[far]:a==='emberhaven'&&dir==='north'?[304,51]:arrival[dir];
  const nextArrival=section<sections.length-1?arrival[near]:arrival[back];
  TRAILS[id]={id,name,biome,subtitle:routeName+' · '+(section+1)+' / '+sections.length+(mountain?' · '+(n===10?750+(section+1)*175:1280+(section+1)*292)+'m':''),...(mountain?{mountain:true,cliffs,elevation:n===10?750+(section+1)*175:Math.min(2450,1280+(section+1)*292)}:{}),route:n,section,buildings:[],paths,water,bridges,landmarks,trees,props,trail:true,
   ends:[
    {id:'gate:'+near,label:'Return to '+(section?sections[section-1][0]:REGIONS[a].name),x:coords[near][0],y:coords[near][1],destination:prev,arrival:prevArrival,direction:near,auto:true},
    {id:'gate:'+far,label:'Continue to '+(section<sections.length-1?sections[section+1][0]:REGIONS[b].name),x:coords[far][0],y:coords[far][1],destination:next,arrival:nextArrival,direction:far,auto:true}
   ]}
 }
}
// Lateral trail gates now vary at internal borders. Preserve the old
// corridor and all saved positions: extend a connected fork rather than
// moving obstacles into previously walkable paths. Town entrances and steep
// ascents deliberately retain their established access points.
for(const z of Object.values(TRAILS)){
 if(z.mountain)continue;
 for(const end of z.ends){
  if(!TRAILS[end.destination]||TRAILS[end.destination].mountain)continue;
  const d=end.direction,vertical=d==='north'||d==='south',sign=(z.route+z.section+(d==='north'||d==='east'?1:0))%2?1:-1;
  const delta=sign*[4,6,7,5][(z.route*3+z.section)%4];
  const center=vertical?20:14,target=center+delta,low=Math.min(center,target)-2,width=Math.abs(delta)+5;
  // A short side road branches from the existing trail into a new exit.
  const branch=vertical?(d==='north'?[[low,1,width,5],[target-2,0,5,3]]:[[low,ROWS-6,width,5],[target-2,ROWS-3,5,3]]):(d==='west'?[[1,low,5,width],[0,target-2,3,5]]:[[COLS-6,low,5,width],[COLS-3,target-2,3,5]]);
  z.paths.push(...branch);
  z.trees=z.trees.filter(([x,y])=>!inside(branch,x,y));
  z.landmarks=z.landmarks.filter(l=>!inside(branch,l.x,l.y));
  if(vertical)end.x=target*TILE+8;else end.y=target*TILE+8;
 }
}
// Each arrival must use the other end's actual new position, not a stale
// midpoint from the earlier route generation.
for(const z of Object.values(TRAILS))for(const end of z.ends){
 const other=TRAILS[end.destination]?.ends.find(g=>g.destination===z.id);
 if(!other)continue;
 end.arrival=other.direction==='north'?[other.x,45]:other.direction==='south'?[other.x,435]:other.direction==='west'?[44,other.y]:[596,other.y]
}
// Three genuine roadside businesses rather than decorative fake doors.
// Only add them where the footprint is clear of the through road, river,
// cliffs, and old landmarks; connect to the nearest path with a short spur.
function addWayside(zoneId,name,kind,roof){
 const z=TRAILS[zoneId];if(!z)return;
 const routeTiles=[];for(const [x,y,w,h] of z.paths)for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(xx>=3&&xx<=COLS-4&&yy>=3&&yy<=ROWS-4)routeTiles.push({x:xx,y:yy});
 let best=null;
 for(let y=4;y<ROWS-7;y++)for(let x=4;x<COLS-8;x++){
  const w=5,h=4,blocked=(a,b)=>inside(z.paths,a,b)||inside(z.water,a,b)||inside(z.cliffs||[],a,b)||z.landmarks.some(l=>Math.hypot(a-l.x,b-l.y)<1.5);
  if(Array.from({length:w*h},(_,i)=>[x+i%w,y+Math.floor(i/w)]).some(([a,b])=>blocked(a,b)))continue;
  const dx=x+2,dy=y+h,gate=z.ends||[];
  if(gate.some(g=>Math.hypot(dx*TILE+8-g.x,dy*TILE+8-g.y)<85))continue;
  const dest=routeTiles.slice().sort((a,b)=>Math.abs(a.x-dx)+Math.abs(a.y-dy)-Math.abs(b.x-dx)-Math.abs(b.y-dy))[0];
  if(!dest)continue;const score=Math.abs(dest.x-dx)+Math.abs(dest.y-dy);
  if(score<2||score>7)continue;const spur=[[Math.min(dx,dest.x)-1,dy-1,Math.abs(dx-dest.x)+3,3],[dest.x-1,Math.min(dy,dest.y)-1,3,Math.abs(dy-dest.y)+3]];
  if(spur.some(([a,b,c,d])=>Array.from({length:c*d},(_,i)=>[a+i%c,b+Math.floor(i/c)]).some(([u,v])=>inside(z.water,u,v)||inside(z.cliffs||[],u,v)||z.landmarks.some(l=>l.blocking&&l.x===u&&l.y===v))))continue;
  // The spur must not cross the new building except its front wall.
  if(spur[1][1]<dy-1&&dest.x>=x&&dest.x<x+w)continue;
  const priority=score+Math.abs(y-9)*.12+Math.abs(x-10)*.03;
  if(!best||priority<best.priority)best={x,y,w,h,spur,priority}
 }
 if(!best)return;
 const {x,y,w,h,spur}=best,building={x,y,w,h,roof,name,kind,id:zoneId+':'+z.buildings.length};
 z.buildings.push(building);z.paths.push(...spur);z.trees=z.trees.filter(([a,b])=>!inside([[x-1,y-1,w+2,h+3],...spur],a,b));
}
addWayside('trail:0:2','Fern Basin Provisioner','shop','#8c734b');
addWayside('trail:8:2','Dustwind Caravan Rest','inn','#b98e58');
addWayside('trail:7:1','Crown Road Trading Hut','shop','#927858');
// A cave entrance branches off a new mountain route. The tunnel has a real
// collision footprint and a bidirectional path back to the ledge.
const cavernParent=TRAILS[trailId(10,1)],cavernBand=cavernParent.paths.find(([x,y,w,h])=>14>=y&&14<y+h),cavernX=(cavernBand[0]+cavernBand[2]-1)*TILE+8;
export const CAVERNS={
 'cave:crystal-vein':{id:'cave:crystal-vein',name:'Crystal Vein Cavern',biome:'cave',subtitle:'An illuminated mineral chamber beneath Crystal Ledge',cave:true,population:1,buildings:[],trees:[],props:[],
  paths:[[18,18,5,11],[18,16,13,5],[27,8,5,10],[7,5,25,9],[8,12,6,10],[8,20,11,5]],
  landmarks:[{x:8,y:6,kind:'crystal',blocking:true},{x:14,y:6,kind:'crystal',blocking:true},{x:29,y:7,kind:'crystal',blocking:true},{x:28,y:13,kind:'crystal',blocking:true},{x:9,y:22,kind:'crystal',blocking:true},{x:22,y:28,kind:'lantern',blocking:false},{x:30,y:18,kind:'lantern',blocking:false},{x:13,y:12,kind:'lantern',blocking:false}],
  ends:[{id:'cave:exit',label:'Return to Crystal Ledge',x:320,y:454,destination:cavernParent.id,arrival:[(cavernBand[0]+2)*TILE+8,14*TILE+12],direction:'south',auto:false}]}
};
cavernParent.ends.push({id:'cave:enter',label:'Enter Crystal Vein Cavern',x:cavernX,y:14*TILE+12,destination:'cave:crystal-vein',arrival:[320,435],direction:'east',auto:false,cave:true});
// Gullrock's coast has a flooded, horseshoe-shaped cavern rather than a
// second copy of the mountain mine. The saltwater basin is never walkable.
// Keep the new island gate out of legacy population seeding to preserve
// the established residents and one-time cache locations and IDs.
CAVERNS['cave:tidal-grotto']={
 id:'cave:tidal-grotto',name:'Tidal Lantern Grotto',biome:'cave',subtitle:'Sea cave · an ancient smuggler’s hideaway',cave:true,caveStyle:'tidal',population:1,npcRole:'Tidekeeper',trees:[],buildings:[],props:[],
 paths:[[18,24,5,5],[16,23,9,1],[13,22,15,1],[10,20,20,2],[8,17,24,3],[8,14,26,3],[6,10,29,4],[8,8,26,2],[11,6,21,2],[14,5,13,1]],
 water:[[18,10,5,1],[16,11,9,1],[15,12,11,2],[14,14,12,1],[15,15,13,2],[16,17,11,1],[17,18,9,1],[18,19,6,1],[19,20,4,1]],
 landmarks:[{x:9,y:14,kind:'lantern',blocking:false},{x:14,y:22,kind:'lantern',blocking:false},{x:30,y:17,kind:'lantern',blocking:false},{x:23,y:8,kind:'lantern',blocking:false}],
 ends:[{id:'cave:exit',label:'Return to Gullrock Isle',x:320,y:454,destination:'gullrock',arrival:[552,44],direction:'south',auto:false}]
};
REGIONS.gullrock.caveEntrances=[{id:'cave:tidal-entry',label:'Enter Tidal Lantern Grotto',x:552,y:44,destination:'cave:tidal-grotto',arrival:[320,435],direction:'north',auto:false,cave:true,preservePopulation:true}];

// A raised, walkable canopy route: only timber decks and bridges are solid
// at this elevation, not the forest floor hundreds of pixels below.
export const ELEVATED={
 'canopy:verdant-bridges':{id:'canopy:verdant-bridges',name:'Emerald Canopy Bridges',biome:'jungle',subtitle:'Suspended walkways above the rainforest · 45m above the river',elevated:true,population:1,npcRole:'Canopy Warden',storyCache:false,trees:[],buildings:[],props:[],water:[],bridges:[],
  paths:[[18,25,5,4],[18,20,5,5],[7,17,16,3],[5,13,8,4],[5,17,8,4],[8,9,3,4],[8,6,9,3],[15,5,10,5],[22,8,3,6],[22,12,12,3],[30,13,6,6],[32,19,3,7],[29,24,8,4]],
  landmarks:[{x:20,y:26,kind:'lantern',blocking:false},{x:8,y:14,kind:'lantern',blocking:false},{x:19,y:6,kind:'lantern',blocking:false},{x:32,y:14,kind:'lantern',blocking:false},{x:35,y:26,kind:'lantern',blocking:false}],
  ends:[{id:'canopy:verdant',label:'Descend to Verdant Reach',x:328,y:452,destination:'verdant',arrival:[328,268],direction:'south',auto:false},
        {id:'canopy:rainleaf',label:'Descend to Rainleaf Glade',x:536,y:428,destination:'trail:5:2',arrival:[328,140],direction:'south',auto:false,scenicShortcut:true}]}
};
REGIONS.verdant.caveEntrances=[{id:'canopy:climb',label:'Climb to Emerald Canopy Bridges',x:328,y:268,destination:'canopy:verdant-bridges',arrival:[328,428],direction:'north',auto:false,preservePopulation:true,canopy:true}];
TRAILS['trail:5:2'].ends.push({id:'canopy:climb',label:'Climb to Emerald Canopy Bridges',x:328,y:140,destination:'canopy:verdant-bridges',arrival:[536,404],direction:'north',auto:false,preservePopulation:true,canopy:true,scenicShortcut:true});

// Sunstone's necropolis is a real traversable maze, not a flat desert
// reskin. The old city collision and spawn points stay identical.
export const RUINS={
 'ruin:sun-labyrinth':{id:'ruin:sun-labyrinth',name:'Sunken Sun Labyrinth',biome:'desert',subtitle:'Open-air sandstone necropolis · follow the golden lanterns',ruinStyle:'labyrinth',population:1,npcRole:'Relic Surveyor',storyCache:false,trees:[],buildings:[],props:[],water:[],bridges:[],
  paths:[[18,25,5,4],[6,24,17,3],[6,17,3,8],[6,17,28,3],[31,8,3,12],[12,8,22,3],[12,8,3,6],[12,12,13,3],[8,21,7,2],[26,19,3,5],[20,4,3,5],[31,5,3,4]],
  landmarks:[{x:20,y:26,kind:'lantern',blocking:false},{x:7,y:19,kind:'lantern',blocking:false},{x:21,y:18,kind:'lantern',blocking:false},{x:32,y:12,kind:'lantern',blocking:false},{x:17,y:9,kind:'lantern',blocking:false},{x:14,y:13,kind:'lantern',blocking:false}],
  ends:[{id:'sun:exit',label:'Return to Sunstone',x:328,y:452,destination:'sunstone',arrival:[328,428],direction:'south',auto:false},
        {id:'sun:inner',label:'Enter the Chamber of the Sun',x:392,y:220,destination:'ruin:sun-chamber',arrival:[328,428],direction:'east',auto:false}]},
 'ruin:sun-chamber':{id:'ruin:sun-chamber',name:'Chamber of the Sun',biome:'desert',subtitle:'Hidden solar reliquary · beneath the sandstone',ruinStyle:'vault',population:1,npcRole:'Sunkeeper',trees:[],buildings:[],props:[],water:[],bridges:[],
  paths:[[18,23,5,6],[13,18,15,5],[10,12,21,7],[13,6,15,6],[16,4,9,2],[9,15,3,4],[29,15,3,4]],
  landmarks:[{x:18,y:26,kind:'lantern',blocking:false},{x:13,y:17,kind:'lantern',blocking:false},{x:27,y:17,kind:'lantern',blocking:false},{x:16,y:8,kind:'lantern',blocking:false},{x:24,y:8,kind:'lantern',blocking:false}],
  ends:[{id:'sun:outer',label:'Return to Sunken Sun Labyrinth',x:328,y:452,destination:'ruin:sun-labyrinth',arrival:[368,220],direction:'south',auto:false}]}
};
REGIONS.sunstone.caveEntrances=[{id:'sun:entrance',label:'Descend into Sunken Sun Labyrinth',x:328,y:428,destination:'ruin:sun-labyrinth',arrival:[328,428],direction:'south',auto:false,preservePopulation:true,ruin:true}];

// The capital has a separate walkable mercantile district, not merely a
// shop label. Its stalls and food hall are regular server-side interiors.
export const DISTRICTS={
 'district:crown-arcade':{id:'district:crown-arcade',name:'Crown Artisan Arcade',biome:'mediterranean',subtitle:'Highspire’s covered craft market and festival court',districtStyle:'crown-arcade',settlement:'market',population:6,storyCache:false,trees:[],props:[[4,10],[35,10],[4,23],[35,23]],water:[],bridges:[],
  paths:[[2,2,36,26],[18,27,5,2]],buildings:[
   bb(4,3,8,6,'#965b6d','Crown Silk Merchant','shop'),bb(16,3,8,6,'#597e91','Silverleaf Glassworks','shop'),bb(28,3,8,6,'#9e8151','Guild Provisioner','shop'),
   bb(8,20,9,5,'#956043','Bell Court Tavern','inn'),bb(23,20,9,5,'#695c87','Artisans Guildhall','hall')],
  ends:[{id:'arcade:return',label:'Return to Highspire',x:328,y:452,destination:'highspire',arrival:[328,188],direction:'south',auto:false}]}
};
// Frostglass Lake is walkable glacial ice with three actual fishing holes.
// You can cast only beside the cut openings; the frozen surface is not water.
DISTRICTS['district:frostglass-lake']={id:'district:frostglass-lake',name:'Frostglass Lake',biome:'snow',subtitle:'A frozen glacial lake · ice fishing and a cozy lakeside fishery',districtStyle:'frostglass-lake',population:2,npcRole:'Ice Angler',storyCache:false,trees:[[3,3,'pine'],[3,12,'pine'],[6,24,'pine'],[34,4,'pine'],[36,10,'pine'],[36,24,'pine'],[11,26,'pine'],[29,26,'pine']],props:[],water:[[12,14,2,1],[26,17,2,1],[21,9,2,1]],bridges:[],
 paths:[[18,25,5,4],[17,24,7,1],[7,10,3,13],[7,22,12,2]],
 buildings:[bb(4,3,7,6,'#526978','Frostglass Fishmonger','shop')],
 landmarks:[{x:8,y:10,kind:'lantern',blocking:false},{x:19,y:26,kind:'lantern',blocking:false},{x:12,y:15,kind:'lantern',blocking:false},{x:27,y:18,kind:'lantern',blocking:false},{x:22,y:10,kind:'lantern',blocking:false}],
 ends:[{id:'frostglass:return',label:'Return to Frostfall',x:328,y:452,destination:'frostfall',arrival:[328,100],direction:'south',auto:false}]};
export function frostglassIceTile(x,y){return ((x+.5-20.5)/15.3)**2+((y+.5-14.8)/10.2)**2<=1}
// A true volcanic gorge splits the trail-side smithy from its approach.
DISTRICTS['district:cinderfall-forge']={id:'district:cinderfall-forge',name:'Cinderfall Gorge',biome:'desert',subtitle:'Basalt ravine · glowing lava, stone crossings and a master forge',districtStyle:'cinderfall-forge',population:2,npcRole:'Forge hand',storyCache:false,trees:[],props:[],water:[],
 lava:[[1,13,8,5],[9,12,6,6],[15,11,7,7],[22,12,8,6],[30,14,9,5]],
 bridges:[[10,11,3,8],[28,11,3,9]],paths:[[18,24,5,5],[10,20,13,4],[10,18,3,3],[22,20,9,3],[28,18,3,3],[10,8,3,4],[10,8,22,3],[28,9,3,3]],
 cliffs:[[1,1,7,6],[1,22,4,7],[34,22,5,7],[34,1,5,2],[5,23,4,6]],
 buildings:[bb(26,3,9,6,'#543c39','Cinderfall Smithy','shop')],
 landmarks:[{x:22,y:5,kind:'emberglass',blocking:true},{x:15,y:4,kind:'emberglass',blocking:true},{x:12,y:10,kind:'lantern',blocking:false},{x:29,y:20,kind:'lantern',blocking:false},{x:19,y:26,kind:'lantern',blocking:false},{x:29,y:10,kind:'lantern',blocking:false}],
 ends:[{id:'cinderfall:return',label:'Return to Dustwind Flats',x:328,y:452,destination:'trail:8:2',arrival:[392,140],direction:'south',auto:false}]};
// The Moonroot rite is performed around a physical ring of carved stones;
 // the sanctuary behind it is opened by the player's server-validated puzzle.
DISTRICTS['district:moonroot-grove']={id:'district:moonroot-grove',name:'Moonroot Grove',biome:'pine',subtitle:'An old-growth clearing · the four stones of spring',districtStyle:'moonroot-grove',population:1,storyCache:false,trees:[[3,4,'pine'],[5,9,'pine'],[3,15,'pine'],[5,22,'pine'],[7,25,'pine'],[12,3,'pine'],[15,4,'pine'],[28,3,'pine'],[34,4,'pine'],[36,11,'pine'],[36,18,'pine'],[34,25,'pine'],[29,26,'pine'],[3,27,'pine']],props:[],water:[],bridges:[],buildings:[],
 paths:[[18,25,5,4],[13,21,15,6],[9,16,23,7],[8,10,25,7],[12,6,17,4],[18,3,5,4]],cliffs:[[1,1,2,28],[37,1,2,28],[3,1,14,2],[23,1,14,2]],
 runeStones:[{id:'seed',label:'Seed',x:328,y:108,color:0xbacb87},{id:'rain',label:'Rain',x:504,y:236,color:0x8cd3de},{id:'sun',label:'Sun',x:152,y:220,color:0xf3c674},{id:'bloom',label:'Bloom',x:424,y:348,color:0xe6a8d8}],
 runeClue:{id:'inscription',label:'Read the ancient inscription',x:328,y:396},
 landmarks:[{x:18,y:27,kind:'lantern',blocking:false},{x:22,y:27,kind:'lantern',blocking:false}],
 ends:[{id:'moonroot:return',label:'Return to Juniper Hollow',x:328,y:452,destination:'juniper',arrival:[328,100],direction:'south',auto:false},
 {id:'moonroot:inner',label:'Enter the Rootheart Sanctum',x:328,y:60,destination:'district:rootheart-sanctum',arrival:[328,428],direction:'north',auto:false,runeGate:true}]};
DISTRICTS['district:rootheart-sanctum']={id:'district:rootheart-sanctum',name:'Rootheart Sanctum',biome:'pine',subtitle:'A secret sanctuary inside the ancient tree · living amber and moss',districtStyle:'rootheart-sanctum',rootheartAltar:{id:'rootheart',label:'Touch the living amber',x:328,y:186},storyCache:false,noNpcs:true,trees:[],props:[],water:[],bridges:[],buildings:[],
 paths:[[18,24,5,5],[14,20,13,5],[10,14,21,7],[12,8,17,6],[15,5,11,4]],
 cliffs:[[1,1,9,28],[30,1,9,28],[10,1,20,4],[10,5,5,3],[26,5,4,3],[10,8,2,6],[29,8,1,6],[10,21,4,7],[27,21,3,7],[14,25,4,4],[23,25,4,4]],
 landmarks:[{x:17,y:24,kind:'lantern',blocking:false},{x:23,y:24,kind:'lantern',blocking:false}],
 ends:[{id:'rootheart:return',label:'Return to Moonroot Grove',x:328,y:452,destination:'district:moonroot-grove',arrival:[328,84],direction:'south',auto:false}]};
// Sheltered outdoor mineral baths, physically reached from Frostfall. Deep
// pools are solid except the three intentional, walkable stone bathing ledges.
DISTRICTS['district:steamveil-baths']={id:'district:steamveil-baths',name:'Steamveil Baths',biome:'snow',subtitle:'Sheltered geothermal terraces · warm mineral pools and snow',districtStyle:'steamveil-baths',storyCache:false,noNpcs:true,trees:[[3,4,'pine'],[5,7,'pine'],[3,15,'pine'],[4,22,'pine'],[8,25,'pine'],[13,27,'pine'],[28,26,'pine'],[35,23,'pine'],[37,13,'pine'],[34,4,'pine'],[29,3,'pine'],[10,3,'pine']],props:[],buildings:[],
 water:[[6,10,10,7],[8,8,6,2],[8,17,6,1],[24,10,10,7],[26,8,6,2],[26,17,6,1],[17,4,6,4],[18,3,4,1]],bridges:[[14,13,3,3],[23,13,3,3],[19,7,2,3]],paths:[[18,9,5,20],[16,13,8,3],[14,20,12,4],[7,20,7,3],[26,20,8,3],[3,11,3,10],[34,11,3,10],[17,9,6,3],[19,7,2,3]],
 landmarks:[{x:19,y:26,kind:'lantern',blocking:false},{x:22,y:26,kind:'lantern',blocking:false},{x:17,y:13,kind:'lantern',blocking:false},{x:22,y:13,kind:'lantern',blocking:false},{x:18,y:9,kind:'lantern',blocking:false},{x:22,y:9,kind:'lantern',blocking:false}],
 ends:[{id:'steamveil:return',label:'Return to Frostfall',x:328,y:452,destination:'frostfall',arrival:[408,252],direction:'south',auto:false}]};
for(const z of Object.values(DISTRICTS))z.buildings=z.buildings.map((b,i)=>({...b,id:z.id+':'+i}));
TRAILS['trail:8:2'].ends.push({id:'cinderfall:entry',label:'Enter Cinderfall Gorge',x:392,y:140,destination:'district:cinderfall-forge',arrival:[328,428],auto:false,direction:'north',preservePopulation:true,volcanic:true});
REGIONS.juniper.caveEntrances=[{id:'moonroot:entry',label:'Follow the hidden forest path to Moonroot Grove',x:328,y:100,destination:'district:moonroot-grove',arrival:[328,428],direction:'north',auto:false,preservePopulation:true,woodland:true}];
REGIONS.frostfall.caveEntrances=[{id:'frostglass:entry',label:'Walk to Frostglass Lake',x:328,y:100,destination:'district:frostglass-lake',arrival:[328,428],direction:'north',auto:false,preservePopulation:true,iceLake:true},{id:'steamveil:entry',label:'Walk to Steamveil Baths',x:408,y:252,destination:'district:steamveil-baths',arrival:[328,428],direction:'east',auto:false,preservePopulation:true,thermalSpring:true}];
REGIONS.highspire.caveEntrances=[{id:'arcade:entrance',label:'Enter Crown Artisan Arcade',x:328,y:188,destination:'district:crown-arcade',arrival:[328,428],direction:'north',auto:false,preservePopulation:true,district:true}];

// Ferry deck uses a real walkable wooden footprint; sea and rail obstructions are solid.
// Both directions share the scene; each passenger owns their own crossing timer.
export const FERRIES={
 'ferry:gullrock':{id:'ferry:gullrock',name:'The Silver Tern',biome:'coast',subtitle:'Channel ferry · Emberhaven ↔ Gullrock Isle',ferry:true,population:1,
  from:'emberhaven',to:'gullrock',crossingMs:8000,buildings:[],trees:[],props:[[20,10],[14,11],[25,17]],
  paths:[[7,11,26,8],[5,13,30,4]],water:[],bridges:[],
  docks:[{zone:'emberhaven',x:320,y:430,arrival:[320,408],deck:[138,244],gate:[106,244],direction:'west'},{zone:'gullrock',x:320,y:430,arrival:[320,408],deck:[502,244],gate:[534,244],direction:'east'}]}
};
export function ferryTransition(p,q,now=Date.now()){
 const entering=FERRIES[q.destination],leaving=FERRIES[p.zone];
 if(entering){p.ferryTransit={zone:entering.id,origin:p.zone,arriveAt:now+entering.crossingMs};return {ok:true}}
 if(leaving){const trip=p.ferryTransit;if(trip?.zone===p.zone&&q.destination!==trip.origin&&now<trip.arriveAt)return {error:'The ferry is still crossing. Docking in '+Math.ceil((trip.arriveAt-now)/1000)+'s.'};delete p.ferryTransit;return {ok:true}}
 // Old state from DM teleport/recovery never blocks an unrelated route.
 if(p.ferryTransit)delete p.ferryTransit;return {ok:true}
}
// Stable additional rooms, connected to existing doorway IDs without moving old furniture,
// caches, or player positions. The Citadel's stairwell is a traversable square spiral.
const STORY_ROOMS=new Map(),STORY_LINKS=new Map();
const storyId=(region,index,part)=>'story:'+region+':'+index+':'+part;
const story=(region,index,part,name,kind,style,options={})=>{
 const parent=REGIONS[region],base=parent.buildings[index],id=storyId(region,index,part);
 const z={id,name,biome:'interior',subtitle:base.name+' · '+(options.caption||'Additional floor'),story:true,storyStyle:style,building:{...base,id,name,kind},parent:region,floorParent:'interior:'+base.id,floorLevel:part==='spiral'||part==='upper'?1:-1,storyIndex:STORY_ROOMS.size,trees:[],buildings:[],paths:[],props:[],...options};
 STORY_ROOMS.set(id,z);return z;
};
const linkStories=(a,b,{gateA=[488,380],arrivalA=[488,396],dirA='north',gateB=[320,394],arrivalB=[320,360],dirB='south',labelA='Climb stairs',labelB='Return downstairs'}={})=>{
 const add=(from,to,gate,arr,dir,label)=>{
  const gates=STORY_LINKS.get(from)||[];gates.push({id:'stairs:'+to,label,x:gate[0],y:gate[1],destination:to,arrival:arr,direction:dir,auto:true,stair:true,levelDelta:(STORY_ROOMS.get(to)?.floorLevel||0)-(STORY_ROOMS.get(from)?.floorLevel||0)});STORY_LINKS.set(from,gates)
 };
 add(a,b,gateA,arrivalB,dirA,labelA);add(b,a,gateB,arrivalA,dirB,labelB)
};
const spiral=story('highspire',2,'spiral','Citadel Spiral Stair','hall','spiral',{caption:'Winding stone ascent',service:false,paths:[[19,22,3,4],[19,23,12,3],[28,7,3,19],[9,7,22,3],[9,7,3,14],[9,18,15,3],[21,12,3,9]]});
const upper=story('highspire',2,'upper','Citadel War Room','study','war-room',{caption:'Upper keep',floorLevel:2});
const cells=story('highspire',2,'dungeon','Citadel Dungeons','home','dungeon',{caption:'Beneath the keep',service:false,storyLoot:true});
linkStories('interior:highspire:2',spiral.id,{labelA:'Climb spiral stair',labelB:'Return to Citadel Hall'});
linkStories(spiral.id,upper.id,{gateA:[360,204],arrivalA:[360,236],dirA:'north',labelA:'Ascend to War Room',labelB:'Descend spiral stair'});
linkStories('interior:highspire:2',cells.id,{gateA:[152,380],arrivalA:[152,396],labelA:'Descend to Dungeons',labelB:'Return to Citadel Hall'});
const moreStories=[
 ['emberhaven',1,'cellar','Salty Gull Cellar','shop','cellar','Descend to cellar','Return to tavern',{caption:'Barrels and provisions'}],
 ['emberhaven',7,'upper','Seafarer Guest Loft','inn','guest','Climb to Guest Loft','Return to inn',{caption:'Quiet private rooms'}],
 ['sunstone',2,'crypt','Palace of Dawn Crypt','home','crypt','Descend to Crypt','Return to Palace',{caption:'Ancient vault beneath the pyramid',service:false,storyLoot:true}],
 ['frostfall',3,'upper','Watchtower Lookout','study','lookout','Climb to Lookout','Descend to Watchtower',{caption:'Snowbound lookout'}],
 ['frostfall',7,'cellar','Mountain Root Cellar','shop','cellar','Descend to Root Cellar','Return to house',{caption:'Preserved mountain supplies'}],
 ['gullrock',2,'upper','Lighthouse Lantern Room','study','lookout','Climb to Lantern Room','Return to cottage',{caption:'Above the harbor'}],
 ['skywatch',0,'upper','Skywatch Star Chamber','study','observatory','Climb to Star Chamber','Descend to observatory',{caption:'High above the clouds'}],
 ['verdant',2,'vault','Sunken Temple Vault','temple','crypt','Descend to Temple Vault','Return to temple',{caption:'Overgrown ancient sanctuary',storyLoot:true}],
 ['lanternterrace',0,'upper','Cliffside Lodge Guest Rooms','inn','guest','Climb to Guest Rooms','Return to lodge',{caption:'Sheltered mountain rooms'}]
];
for(let i=0;i<moreStories.length;i++){
 const [region,index,part,name,kind,style,labelA,labelB,options]=moreStories[i],z=story(region,index,part,name,kind,style,options),x=i%2?152:488;
 linkStories('interior:'+region+':'+index,z.id,{gateA:[x,380],arrivalA:[x,396],labelA,labelB});
}
// A second wave of architectural floors. Most add meaningful resident services
// or quiet exploration rather than increasing the game's chest density. The
// three secluded vaults have their own stable caches. All original IDs and
// their indices remain unchanged; the new stairs are on previously clear tiles.
const expandedStories=[
 ['moonfen',3,'loft','Witch Tower Herbarium','study','herbarium',1,216,'Indoor herb garden and potion lore','Climb to Herbarium','Descend to Witch Tower'],
 ['moonfen',3,'rootcellar','Witch Tower Moon Root Cellar','shop','witch-cellar',-1,416,'Cool shelves of ingredients','Descend to Moon Root Cellar','Climb to Witch Tower'],
 ['juniper',2,'cellar','Forester Root Cellar','shop','forester-cellar',-1,224,'Root vegetables and trail supplies','Descend to Root Cellar','Climb to Forester Cottage'],
 ['juniper',0,'upper','Juniper Guest Loft','inn','timber-loft',1,488,'Bunk beds beside the forest','Climb to Juniper Guest Loft','Descend to Juniper Hearth'],
 ['lanternrest',0,'upper','Lantern Rest Guest Gallery','inn','lantern-gallery',1,488,'Quiet guest rooms over the road','Climb to Guest Gallery','Descend to Wayfarer Inn'],
 ['lanternrest',0,'cellar','Wayfarer Lantern Cellar','shop','road-pantry',-1,152,'Preserved food and roadside provisions','Descend to Lantern Cellar','Climb to Wayfarer Inn'],
 ['sunstone',5,'upper','Scribe Manuscript Balcony','study','manuscript-balcony',1,224,'Ancient scrolls and desert histories','Climb to Manuscript Balcony','Descend to Scribe House'],
 ['sunstone',4,'cistern','Oasis Cistern','home','cistern',-1,416,'Hidden reservoir beneath the oasis','Descend to Oasis Cistern','Climb to Oasis Tavern',{service:false,storyLoot:true}],
 ['verdant',7,'upper','Bamboo Canopy Loft','home','canopy-loft',1,488,'A little refuge overlooking the canopy','Climb to Canopy Loft','Descend to Bamboo Hut'],
 ['verdant',0,'kitchen','Canopy Lodge Root Kitchen','inn','root-kitchen',-1,224,'Warm kitchen under the jungle roots','Descend to Root Kitchen','Climb to Canopy Lodge'],
 ['highspire',11,'upper','Star Observatory Planetarium','study','planetarium',1,224,'Bronze instruments and constellations','Climb to Planetarium','Descend to Star Observatory'],
 ['highspire',4,'vault','Grand Bazaar Mosaic Vault','home','mosaic-vault',-1,488,'Secluded treasure gallery below the capital','Descend to Mosaic Vault','Climb to Grand Bazaar',{service:false,storyLoot:true}],
 ['emberhaven',3,'foundry','Smithy Ember Foundry','shop','foundry',-1,488,'Underground anvils and glowing furnace','Descend to Ember Foundry','Climb to Smithy'],
 ['frostfall',6,'upper','Ice Library Scriptorium','study','ice-scriptorium',1,488,'Crystal-lit books above the snow','Climb to Scriptorium','Descend to Ice Library'],
 ['skywatch',2,'refuge','Summit Snow Refuge','inn','snow-refuge',-1,152,'Protected shelter beneath the snowfall','Descend to Snow Refuge','Climb to Summit Shelter'],
 ['gullrock',0,'upper','Gullrock Crow’s Nest','inn','crow-nest',1,488,'Nautical comfort above the waves','Climb to Crow’s Nest','Descend to Gullrock Inn']
];
for(const [region,index,part,name,kind,style,floorLevel,x,caption,labelA,labelB,extras] of expandedStories){
 const z=story(region,index,part,name,kind,style,{floorLevel,caption,storyExpansion:true,storyCache:false,...extras});
 linkStories('interior:'+region+':'+index,z.id,{gateA:[x,380],arrivalA:[x,396],labelA,labelB});
}
// A third-level spire connects only through the herbarium balcony. Travelers
// actually climb downstairs to return; there is no shortcut to the town.
const moonSpire=story('moonfen',3,'spire','Moonwatch Spire','home','moon-spire',{floorParent:'story:moonfen:3:loft',floorLevel:2,caption:'Quiet chamber under the moon',storyExpansion:true,storyLoot:true,service:false});
linkStories('story:moonfen:3:loft',moonSpire.id,{gateA:[416,380],arrivalA:[416,396],labelA:'Climb to Moonwatch Spire',labelB:'Descend to Herbarium'});
// Above Sunstone's glassworks, a faceted gallery houses cut glass and an
// iridescent floor. Appended after all previous rooms to preserve their IDs.
const prismGallery=story('sunstone',3,'upper','Sunstone Prism Gallery','study','prism-gallery',{floorLevel:1,caption:'The glassmakers’ colored light gallery',storyExpansion:true,storyCache:false,service:false});
linkStories('interior:sunstone:3',prismGallery.id,{gateA:[488,380],arrivalA:[488,396],labelA:'Climb to Prism Gallery',labelB:'Descend to Glassworks'});
const willowUnderroot=story('moonfen',7,'underroot','Willow Underroot','home','underroot',{floorLevel:-1,caption:'Hidden beneath the willow roots',storyExpansion:true,storyCache:false,service:false});
linkStories('interior:moonfen:7',willowUnderroot.id,{gateA:[152,380],arrivalA:[152,396],labelA:'Descend beneath Willow House',labelB:'Climb to Willow House'});
// An ocean-facing belfry above Emberhaven's chapel, reached by real stairs.
const harborBelfry=story('emberhaven',0,'belfry','Harbor Bell Loft','home','harbor-belfry',{floorLevel:1,caption:'Bronze bells and sea-facing windows',storyExpansion:true,storyCache:false,service:false});
linkStories('interior:emberhaven:0',harborBelfry.id,{gateA:[152,380],arrivalA:[152,396],labelA:'Climb to Harbor Bell Loft',labelB:'Descend to Chapel'});
export function roomFloorLabel(zone){
 const z=typeof zone==='string'?zoneInfo(zone):zone;
 if(z?.biome!=='interior')return null;
 const level=z.floorLevel||0;
 return level>0?'Upper floor '+level:level<0?'Lower floor '+Math.abs(level):'Ground floor';
}
export function zoneInfo(zone='emberhaven'){
 if(STORY_ROOMS.has(zone))return STORY_ROOMS.get(zone);
 if(REGIONS[zone])return REGIONS[zone];
 if(TRAILS[zone])return TRAILS[zone];
 if(FERRIES[zone])return FERRIES[zone];
 if(LAND_RIDES[zone])return LAND_RIDES[zone];
 if(CAVERNS[zone])return CAVERNS[zone];
 if(ELEVATED[zone])return ELEVATED[zone];
 if(RUINS[zone])return RUINS[zone];
 if(DISTRICTS[zone])return DISTRICTS[zone];
 const m=/^interior:(.+):(\d+)$/.exec(zone);
 if(!m)return null;
 const parent=REGIONS[m[1]]||TRAILS[m[1]]||DISTRICTS[m[1]],building=parent?.buildings[Number(m[2])];
 if(!building)return null;
 return {id:zone,name:building.name,biome:'interior',subtitle:parent.name,building,parent:parent.id,floorLevel:0,...(parent.districtStyle?{storyCache:false}:{}),trees:[],buildings:[],paths:[],props:[]};
}
export function interactions(zone='emberhaven',{legacy=false}={}){
 const z=zoneInfo(zone);if(!z)return [];
 if(z.biome==='interior')return [...(z.story?[]:[{id:'exit',label:'Leave '+z.name,x:320,y:394,destination:z.parent,arrival:door(z.building)}]),...(STORY_LINKS.get(zone)||[])];
 if(z.transport)return landRideInteractions(zone);
 if(z.cave||z.elevated||z.ruinStyle)return z.ends;
 if(z.trail||z.districtStyle)return [...z.ends.filter(g=>legacy||!requiredRideBetween(zone,g.destination)),...z.buildings.map(h=>{const [x,y]=door(h);return {id:'door:'+h.id,label:'Enter '+h.name,x,y,destination:'interior:'+h.id,arrival:[320,380],building:h}})];
 if(z.ferry)return z.docks.map(d=>({id:'dock:'+d.zone,label:'Disembark at '+REGIONS[d.zone].name,x:d.gate[0],y:d.gate[1],destination:d.zone,arrival:d.arrival,direction:d.direction,auto:false,ferry:true}));
 const r=[];
 ROUTES.forEach(([a,dir,b,back,name,theme,sections],i)=>{
  if(zone!==a&&zone!==b)return;
  const start=zone===a,gate=start?dir:back,entry=start?opposite[dir]:dir;
  r.push({id:'gate:'+gate,label:'Take '+name+' → '+REGIONS[start?b:a].name,x:coords[gate][0],y:coords[gate][1],destination:trailId(i,start?0:sections.length-1),arrival:arrival[entry],direction:gate,auto:true,...(i>=6?{expansion:true}:{})});
 });
 for(const ferry of Object.values(FERRIES))for(const d of ferry.docks)if(d.zone===zone)r.push({id:'board:'+ferry.id,label:'Board ferry → '+REGIONS[ferry.docks.find(x=>x.zone!==zone).zone].name,x:d.x,y:d.y,destination:ferry.id,arrival:d.deck,direction:'south',auto:true,ferry:true,expansion:true});
 return [...r.filter(g=>legacy||!requiredRideBetween(zone,g.destination)),...(z.caveEntrances||[]),...z.buildings.map(h=>{const [x,y]=door(h);return {id:'door:'+h.id,label:'Enter '+h.name,x,y,destination:'interior:'+h.id,arrival:[320,380],building:h};})];
}
export function worldInteractions(zone){
 const z=zoneInfo(zone),base=interactions(zone);if(z?.transport)return base;
 const ends=interactions(zone,{legacy:true}).flatMap(g=>{const ride=requiredRideBetween(zone,g.destination);return ride?[requiredRideGate(ride,g,zone)]:[]});
 return [...base,...landRideInteractions(zone),...ends];
}
// Route planning may collapse the required timed ride into one atlas leg,
// while actual interactions can only board its server-owned transit scene.
export function itineraryInteractions(zone){
 const base=interactions(zone),seen=new Set(),rides=[];
 for(const g of worldInteractions(zone)){
  if(!g.transport||g.disembark)continue;
  const ride=LAND_RIDES[g.destination];if(!ride?.required||seen.has(ride.id))continue;
  // A station and its automatic trail-end gate are the same timed leg.
  // Keep both playable entrances, but list a single destination in the atlas.
  seen.add(ride.id);rides.push({...g,destination:ride.dest.zone,rideId:ride.id,rideName:ride.name,duration:ride.duration});
 }
 return [...base,...rides];
}
function door(h){return [(h.x+h.w/2)*TILE,(h.y+h.h)*TILE+9]}
export function closestInteraction(zone,x,y,radius=29){
 return worldInteractions(zone).map(v=>({...v,distance:Math.hypot(x-v.x,y-v.y)})).filter(v=>v.distance<=radius).sort((a,b)=>a.distance-b.distance)[0]||null;
}
export function findInteraction(zone,id,x,y,radius=32){
 return worldInteractions(zone).find(v=>v.id===id&&Math.hypot(x-v.x,y-v.y)<=radius)||null;
}
export function zoneSolid(zone,x,y){
 if(zone==='emberhaven')return baseSolid(x,y);
 const z=zoneInfo(zone);if(!z)return true;
 if(z.transport)return !inside(z.paths,x,y);
 if(z.ferry)return !inside(z.paths,x,y)||z.props.some(([a,b])=>x===a&&y===b);
 if(z.elevated||z.ruinStyle||['moonroot-grove','rootheart-sanctum'].includes(z.districtStyle))return !inside(z.paths,x,y);
 if(z.cave)return !inside(z.paths,x,y)||inside(z.water||[],x,y)||z.landmarks.some(l=>l.blocking&&l.x===x&&l.y===y);
 if(z.biome==='interior'){
   if(z.storyStyle==='spiral')return !inside(z.paths,x,y);
   if(x<5||x>34||y<5||y>25)return true;
   // The room silhouette is authoritative for collision as well as the art.
   const d=interiorDesign(z);return !interiorContainsTile(d,x,y)||inside(d.fixtures,x,y)||inside(d.partitions,x,y);
 }
 return x===0||x===COLS-1||y===0||y===ROWS-1||((z.water?.length||0)>0&&inside(z.water,x,y)&&!inside(z.bridges,x,y))||inside(z.lava||[],x,y)&&!inside(z.bridges||[],x,y)||inside(z.cliffs||[],x,y)||z.landmarks?.some(l=>l.blocking&&l.x===x&&l.y===y)||z.trees.some(([a,c])=>a===x&&c===y)||z.props.some(([a,c])=>a===x&&c===y)||z.buildings.some(h=>inside([[h.x,h.y,h.w,h.h]],x,y));
}
export function interiorFixtures(kind){
 const common=[[7,7,5,2],[28,7,5,2],[8,20,4,2],[28,20,4,2],[6,10,2,3],[32,10,2,3]];
 if(kind==='inn')return [...common,[7,15,5,3],[28,15,5,3],[17,7,6,3]];
 if(kind==='temple')return [...common,[17,7,6,3],[8,13,5,2],[27,13,5,2]];
 if(kind==='hall')return [...common,[16,7,8,3],[8,13,5,3],[27,13,5,3]];
 if(kind==='shop')return [...common,[8,12,5,3],[27,12,5,3],[16,7,8,2]];
 if(kind==='study')return [...common,[7,12,4,5],[29,12,4,5],[17,7,6,3]];
 return [...common,[8,14,5,3],[27,14,5,3],[16,7,8,3]];
}

// Stable unique furnishings plus distinct open, side-wing and divided-room plans.
// Old cache coordinates remain walkable; saved character positions are recovered
// to their nearest safe point if a new partition occupies the old position.
const INTERIOR_PALETTES={
 'district:cinderfall-forge':{floor:'#564c4d',wall:'#80645a',trim:'#332c30',accent:'#b75d3f',metal:'#df9e60',material:'stone'},
 'district:frostglass-lake':{floor:'#828e8e',wall:'#aebfbd',trim:'#445b61',accent:'#577d90',metal:'#d9dcc3',material:'plank'},
 emberhaven:{floor:'#a17c55',wall:'#e2c18c',trim:'#614a36',accent:'#ad584a',metal:'#cfaf72',material:'plank'},
 verdant:{floor:'#62754d',wall:'#a8a76b',trim:'#4e5a37',accent:'#4b7758',metal:'#e0c880',material:'bamboo'},
 sunstone:{floor:'#c59d64',wall:'#efd2a0',trim:'#8b6343',accent:'#a85b3b',metal:'#d5a64d',material:'mosaic'},
 frostfall:{floor:'#8a897c',wall:'#c4c9b6',trim:'#505f58',accent:'#637b89',metal:'#c9e3cb',material:'stone'},
 moonfen:{floor:'#666a56',wall:'#a8ad87',trim:'#3e5146',accent:'#795c83',metal:'#dbbf7d',material:'plank'},
 highspire:{floor:'#aaa28b',wall:'#d3ccae',trim:'#575d57',accent:'#825568',metal:'#e0c581',material:'stone'},
 juniper:{floor:'#987b59',wall:'#bbae86',trim:'#5b583c',accent:'#597d59',metal:'#d5c28b',material:'plank'},
 lanternrest:{floor:'#aa8459',wall:'#d1b684',trim:'#654934',accent:'#a36742',metal:'#e7c36c',material:'plank'},
 gullrock:{floor:'#9c8a66',wall:'#d3bc91',trim:'#5b5440',accent:'#638c87',metal:'#e2be7b',material:'plank'},
 lanternterrace:{floor:'#887c66',wall:'#bab69e',trim:'#535e52',accent:'#a17d52',metal:'#dbbd79',material:'stone'},
 skywatch:{floor:'#acb3b0',wall:'#dce2d7',trim:'#5f7173',accent:'#7392a0',metal:'#e1cfaa',material:'stone'}
};
const INTERIOR_PROFILES={
 'Cinderfall Smithy':['forge','forge','ore','anvil','weapons'],'Frostglass Fishmonger':['fishmarket','fish-counter','icebox','net','crate'],
 'Crown Silk Merchant':['silk-colonnade','loom','fabric','display','shelf'],'Silverleaf Glassworks':['silver-foundry','glass','forge','display','shelf'],'Guild Provisioner':['guild-stores','supply','crate','barrel','display'],'Bell Court Tavern':['bell-tavern','bar','table','hearth','bed'],'Artisans Guildhall':['artisan-hall','council','display','archive','desk'],
 'Chapel':['chapel','altar','pew','candle','reliquary'], 'The Salty Gull':['tavern','bar','table','barrel','hearth'], 'Town Hall':['council','desk','council','banner','archive'], 'Smithy':['forge','forge','anvil','ore','weapons'], 'Harbor House':['seafarer','bed','chest','map-table','net'], 'Fishmonger':['fishmarket','fish-counter','icebox','crate','barrel'], 'Apothecary':['apothecary','potions','herbs','shelf','table'], 'Seafarer Inn':['inn','bar','bed','table','hearth'],
 'Canopy Lodge':['lodge','bar','bed','plants','table'], 'Herbalist':['herbalist','herbs','potions','plants','shelf'], 'Sunken Temple':['ruin','altar','reliquary','pew','plants'], 'Ranger Outpost':['ranger','map-table','weapons','supply','desk'], 'Woven Market':['weaver','loom','fabric','crate','shelf'], 'Jungle Rest':['rest','bed','hearth','table','plants'], 'Explorer Guild':['guild','map-table','archive','desk','weapons'], 'Bamboo Hut':['hut','bed','basket','table','plants'],
 'Sunstone Bazaar':['bazaar','fabric','crate','potions','display'], 'Caravanserai':['caravan','bar','bed','supply','table'], 'Palace of Dawn':['palace','throne','banner','council','reliquary'], 'Glassworks':['glassworks','display','forge','glass','shelf'], 'Oasis Tavern':['oasis','bar','table','plants','barrel'], 'Scribe House':['scribe','desk','books','archive','shelf'], 'Sandstone Shrine':['shrine','altar','candle','reliquary','pew'], 'Rug Merchant':['rug-shop','loom','fabric','display','crate'],
 'Snowcap Inn':['snowcap','hearth','bar','bed','table'], 'Frostforge':['frostforge','forge','anvil','weapons','ore'], 'Crystal Chapel':['crystal','altar','reliquary','candle','pew'], 'Watchtower':['watch','map-table','weapons','supply','desk'], 'Winter Hearth':['winter','hearth','table','bed','barrel'], 'Trading Post':['trade','crate','supply','display','shelf'], 'Ice Library':['library','books','archive','desk','shelf'], 'Mountain House':['mountain','hearth','bed','chest','table'],
 'Lantern Inn':['lantern','bar','hearth','table','bed'], 'Potion House':['potions','potions','herbs','shelf','glass'], 'Moon Shrine':['moon','altar','candle','reliquary','pew'], 'Witch Tower':['witch','potions','books','herbs','desk'], 'Reed Market':['reed','basket','fabric','crate','display'], 'Fen Cottage':['fen','bed','hearth','plants','basket'], 'Marsh Guild':['marsh-guild','map-table','archive','council','supply'], 'Willow House':['willow','bed','plants','chest','table'],
 'Silver Crown Chapel':['silver-sanctuary','altar','pew','candle','reliquary'],'Gilded Griffin Inn':['golden-inn','bar','bed','hearth','table'],'Citadel Hall':['citadel','throne','banner','council','archive'],'Highspire Smithy':['capital-forge','forge','ore','anvil','weapons'],'Grand Bazaar':['grand-market','display','fabric','crate','shelf'],'Cartographer Archive':['cartography','map-table','books','archive','desk'],'Iron Lantern Tavern':['iron-tavern','bar','barrel','table','hearth'],'Armorer Trading Post':['armorer','weapons','supply','display','crate'],'Copper Butcher':['copper-butcher','fish-counter','icebox','barrel','crate'],'Highspire Apothecary':['capital-apothecary','potions','herbs','shelf','table'],'Guild Residence':['guild-home','bed','chest','desk','table'],'Star Observatory':['observatory','books','map-table','desk','archive'],
 'Juniper Hearth':['juniper-hearth','hearth','bed','table','plants'],'Juniper Trading Post':['juniper-shop','supply','crate','shelf','display'],'Forester Cottage':['forester','bed','chest','map-table','plants'],'Wayfarer Lantern Inn':['road-inn','bar','hearth','bed','barrel'],'Roadside Butcher':['road-butcher','fish-counter','icebox','crate','barrel'], 'Gullrock Inn':['isle-lodge','table','bed','net','hearth'], 'Island Fishmonger':['island-fish','fish-counter','icebox','net','crate'], 'Lighthouse Keeper Cottage':['keeper','map-table','bed','chest','shelf'],'Cliffside Lodge':['cliffside','hearth','bar','bed','table'],'Mountain Trading Post':['mountain-trade','supply','weapons','display','shelf'],'Terrace Butcher':['terrace-butcher','fish-counter','icebox','crate','barrel'],'Skywatch Observatory':['skywatch','map-table','books','desk','archive'],'Cloud Shrine':['cloud-shrine','altar','candle','reliquary','pew'],'Summit Shelter':['summit-shelter','hearth','bed','table','chest']
};

// Tile-union room silhouettes. The rear wings, tapered corners and narrow
// galleries are real solid geometry, not black paint over an accessible room.
// All use the same south doorway and keep the middle approach unobstructed.
const RECT_ROOM=[[5,5,30,21]];
const ROOM_FOOTPRINTS={
 rectangle:RECT_ROOM,
 'west-L':[[5,5,20,21],[25,14,10,12]],
 'east-L':[[15,5,20,21],[5,14,10,12]],
 'cross':[[13,5,14,21],[5,12,30,9]],
 'T-hall':[[5,5,30,13],[12,18,16,8]],
 'octagonal':[[12,5,16,3],[8,8,24,3],[5,11,30,9],[8,20,24,3],[12,23,16,3]],
 'staggered':[[5,5,22,9],[10,14,25,12]],
 'stepped-gallery':[[12,5,23,8],[5,13,30,9],[14,22,15,4]],
 'narrow-cottage':[[8,5,24,5],[6,10,28,12],[11,22,18,4]],
 'prism':[[17,5,6,3],[12,8,16,3],[8,11,24,4],[5,15,30,5],[10,20,20,3],[15,23,10,3]],
 'root-fork':[[7,5,9,10],[24,5,9,10],[7,12,26,9],[14,21,12,5]],
 'bell-taper':[[15,5,10,3],[11,8,18,4],[7,12,26,8],[11,20,18,3],[15,23,10,3]]
};
// Named plans keep each silhouette stable between sessions. Storefronts get
// wider work areas; cottages have wings; towers and shrines taper toward the
// outer walls. Established chapel naves and story stairwells remain unchanged.
const ROOM_SHAPES={
 'interior:emberhaven:1':'east-L','interior:emberhaven:4':'east-L','interior:emberhaven:5':'staggered','interior:emberhaven:6':'east-L','interior:emberhaven:7':'east-L',
 'interior:verdant:0':'cross','interior:verdant:1':'cross','interior:verdant:2':'east-L','interior:verdant:4':'west-L','interior:verdant:5':'west-L','interior:verdant:7':'west-L',
 'interior:sunstone:0':'T-hall','interior:sunstone:2':'east-L','interior:sunstone:3':'east-L','interior:sunstone:4':'octagonal','interior:sunstone:5':'octagonal','interior:sunstone:6':'cross',
 'interior:frostfall:3':'east-L','interior:frostfall:4':'octagonal','interior:frostfall:5':'stepped-gallery','interior:frostfall:6':'staggered','interior:frostfall:7':'west-L',
 'interior:moonfen:0':'octagonal','interior:moonfen:1':'west-L','interior:moonfen:2':'octagonal','interior:moonfen:3':'octagonal','interior:moonfen:4':'narrow-cottage','interior:moonfen:5':'staggered','interior:moonfen:7':'west-L',
 'interior:highspire:0':'octagonal','interior:highspire:10':'east-L','interior:highspire:11':'octagonal','interior:juniper:2':'narrow-cottage','interior:gullrock:2':'west-L','interior:skywatch:0':'east-L'
};
// Existing expansion-home chests retain their original coordinates too.
const SHAPED_CACHE_ANCHORS={
 'interior:highspire:10':{x:440,y:396},
 'interior:juniper:2':{x:392,y:332},
 'interior:gullrock:2':{x:184,y:300}
};
export function shapedRoomCacheAnchor(zone,index){return index===0?SHAPED_CACHE_ANCHORS[zone]||null:null}
export function interiorContainsTile(design,x,y){return inside(design?.footprint||RECT_ROOM,x,y)}
function footprintFitsPoint(footprint,x,y){
 return [[x-5,y-6],[x+4.9,y-6],[x-5,y-.1],[x+4.9,y-.1]].every(([a,b])=>inside(footprint,Math.floor(a/TILE),Math.floor(b/TILE)));
}
function fixtureFitsFootprint(footprint,[x,y,w,h]){
 for(let tx=x;tx<x+w;tx++)for(let ty=y;ty<y+h;ty++)if(!inside(footprint,tx,ty))return false;
 return true;
}
function selectRoomShape(z,caches){
 const shape=ROOM_SHAPES[z.id]||'rectangle',footprint=ROOM_FOOTPRINTS[shape];
 // Never cut off a preserved chest or any door/stair approach. Incoming
 // stair arrivals are also protected (the gate itself can be a few px away).
 const protectedPoints=[[320,380],[320,394],...caches.map(c=>[c.x,c.y]),...interactions(z.id).flatMap(q=>[[q.x,q.y],[q.x,q.y+16]])];
 if(!protectedPoints.every(([x,y])=>footprintFitsPoint(footprint,x,y)))return {shape:'rectangle',footprint:RECT_ROOM};
 return {shape,footprint};
}
// Regional fixtures have their own silhouettes, flame colours, luminosity
// and spacing. Rooms with candles/hearths are brighter than crypts/cellars.
export function interiorLighting(design){
 const cold=['frostfall','skywatch','district:frostglass-lake'].includes(design.region),desert=['sunstone','district:cinderfall-forge'].includes(design.region),wet=design.region==='moonfen',jungle=design.region==='verdant',coast=['emberhaven','gullrock'].includes(design.region);
 const style=cold?'crystal-lantern':desert?'brass-brazier':wet?'reed-lamp':jungle?'bamboo-lamp':coast?'harbor-lantern':'iron-sconce';
 const color=cold?'#c8f1ff':desert?'#ffc063':wet?'#c9aeff':jungle?'#dceba1':coast?'#ffdd9c':'#ffd68a';
 const dark=['crypt','dungeon','cellar','witch-cellar','forester-cellar','cistern','mosaic-vault','moon-spire','underroot'].includes(design.theme),open=['nave','open-sanctuary','grand-hall','council-wings','library','observatory'].includes(design.layout)||['observatory','library','crystal','chapel','silver-sanctuary','planetarium','manuscript-balcony','ice-scriptorium','prism-gallery'].includes(design.theme);
 const cozy=['tavern','inn','lodge','rest','winter','snowcap','road-inn','isle-lodge','cliffside','golden-inn','guest','mountain','hearth','timber-loft','lantern-gallery','road-pantry','root-kitchen','snow-refuge','crow-nest','canopy-loft'].includes(design.theme);
 const strength=dark?.30:open?.63:cozy?.78:.49,spacing=dark?10:open?6:cozy?5:7,radius=dark?30:open?50:cozy?60:43;
 return {style,color,strength,spacing,radius};
}

const DESIGN_CACHE=new Map();
const STORY_DESIGNS={
 'spiral':{floor:'#717b78',wall:'#9a9d89',trim:'#3d4b48',accent:'#a09166',accent2:'#776b53',material:'stone',fixtures:[],partitions:[]},
 'war-room':{floor:'#777366',wall:'#bdb89f',trim:'#514b42',accent:'#7a4540',accent2:'#4e6970',material:'stone',fixtures:[[8,7,7,2,'weapons'],[26,7,7,2,'archive'],[14,12,12,4,'map-table'],[8,18,5,3,'desk'],[27,18,5,3,'banner']],partitions:[],service:{x:320,y:284}},
 'dungeon':{floor:'#424b46',wall:'#74746a',trim:'#333e39',accent:'#775c3b',accent2:'#614a3c',material:'stone',fixtures:[[7,7,5,2,'chest'],[28,7,5,2,'barrel'],[9,21,3,2,'crate'],[28,21,4,2,'crate']],partitions:[[5,11,10,1],[25,11,10,1],[14,5,1,5],[25,5,1,5],[5,18,10,1],[25,18,10,1]],service:null},
 'crypt':{floor:'#81725a',wall:'#b09b74',trim:'#554d40',accent:'#53695b',accent2:'#8b5b42',material:'stone',fixtures:[[7,7,5,3,'reliquary'],[28,7,5,3,'reliquary'],[17,8,6,3,'altar'],[8,16,4,3,'candle'],[28,16,4,3,'candle']],partitions:[[5,13,9,1],[26,13,9,1]],service:{x:320,y:220}},
 'cellar':{floor:'#806343',wall:'#a28b6e',trim:'#493b2f',accent:'#8f6b4b',accent2:'#8b5844',material:'plank',fixtures:[[6,6,7,4,'barrel'],[27,6,7,4,'barrel'],[8,14,5,4,'crate'],[27,14,5,4,'barrel'],[17,7,6,2,'supply'],[7,21,5,3,'crate'],[28,21,5,3,'shelf']],partitions:[],service:{x:320,y:188}},
 'guest':{floor:'#a68c72',wall:'#d3c2a3',trim:'#6e5141',accent:'#577774',accent2:'#9b6346',material:'plank',fixtures:[[7,7,6,3,'bed'],[28,7,5,3,'bed'],[8,18,5,3,'bed'],[27,18,5,3,'bed'],[18,7,5,2,'shelf'],[7,12,4,2,'table'],[29,12,4,2,'table']],partitions:[[14,5,1,6],[25,5,1,6],[5,15,8,1],[27,15,8,1],[14,18,1,4],[25,18,1,4]],service:{x:320,y:244}},
 'lookout':{floor:'#8b9692',wall:'#c3d3c9',trim:'#495b60',accent:'#548289',accent2:'#777d8a',material:'stone',fixtures:[[7,7,5,2,'map-table'],[27,7,6,2,'weapons'],[8,14,4,3,'supply'],[28,14,4,3,'desk'],[18,8,4,2,'candle']],partitions:[],service:{x:320,y:204}},
 'observatory':{floor:'#607779',wall:'#b2c6c2',trim:'#344d58',accent:'#726c9a',accent2:'#456f7c',material:'mosaic',fixtures:[[7,7,6,2,'books'],[27,7,6,2,'archive'],[17,10,6,4,'map-table'],[7,18,5,3,'desk'],[28,18,5,3,'books']],partitions:[],service:{x:320,y:264}}
};
const STORY_VARIANTS={
 'story:frostfall:7:cellar':{floor:'#777d78',wall:'#b7c3b3',trim:'#485650',accent:'#7b8b77',accent2:'#6e7772',material:'stone',fixtures:[[7,7,6,3,'crate'],[28,7,5,3,'supply'],[7,14,4,4,'barrel'],[27,15,6,3,'crate'],[18,8,5,2,'shelf'],[8,22,4,2,'crate'],[28,22,4,2,'barrel']]},
 'story:gullrock:2:upper':{floor:'#a78e70',wall:'#ddd0a8',trim:'#67533d',accent:'#386d74',accent2:'#ab784b',material:'plank',fixtures:[[7,7,6,2,'map-table'],[27,7,6,2,'shelf'],[15,11,10,3,'map-table'],[8,17,4,2,'net'],[27,17,5,3,'desk']],service:{x:320,y:260}},
 'story:lanternterrace:0:upper':{floor:'#929a8a',wall:'#c8c7b1',trim:'#566050',accent:'#6f8e8c',accent2:'#856a4e',material:'stone',fixtures:[[7,7,6,3,'bed'],[27,7,6,3,'bed'],[7,18,6,3,'hearth'],[27,18,6,3,'table'],[17,9,6,2,'shelf'],[7,12,4,2,'chest'],[29,12,4,2,'table']]},
 'story:verdant:2:vault':{floor:'#627455',wall:'#a8ab79',trim:'#455744',accent:'#5c8062',accent2:'#728048',material:'mosaic',fixtures:[[7,7,5,3,'plants'],[28,7,5,3,'reliquary'],[17,8,6,3,'altar'],[8,16,4,3,'plants'],[28,17,4,3,'candle'],[8,22,4,2,'reliquary']],partitions:[[5,13,8,1],[27,13,8,1]]}
};

// Distinct authored furnishings for the new floors. Each footprint has an
// unobstructed stair aisle at its south edge and themed service locations.
const EXPANDED_STORY_DESIGNS={
 'herbarium':{floor:'#657052',wall:'#b7b391',trim:'#465847',accent:'#706a90',accent2:'#8b8f5f',material:'plank',shape:'octagonal',fixtures:[[13,7,6,2,'herbs'],[22,7,5,2,'potions'],[6,13,6,3,'plants'],[27,13,6,3,'plants'],[16,11,7,3,'planter'],[9,19,4,2,'desk'],[27,19,4,2,'basket']],partitions:[],service:{x:320,y:267}},
 'witch-cellar':{floor:'#535547',wall:'#8b8d77',trim:'#3a4b40',accent:'#795982',accent2:'#657d68',material:'stone',shape:'west-L',fixtures:[[7,7,5,3,'barrel'],[16,7,6,3,'potions'],[7,13,5,3,'herbs'],[17,14,4,2,'crate'],[28,16,5,3,'potions'],[8,21,4,2,'basket']],partitions:[],service:{x:320,y:284}},
 'forester-cellar':{floor:'#816b4c',wall:'#baab80',trim:'#4d4630',accent:'#70805a',accent2:'#a08254',material:'plank',shape:'east-L',fixtures:[[17,7,6,3,'basket'],[28,7,5,3,'barrel'],[7,16,5,3,'crate'],[27,16,6,3,'supply'],[18,13,5,2,'shelf']],partitions:[],service:{x:328,y:259}},
 'timber-loft':{floor:'#a28b6c',wall:'#d3c0a4',trim:'#625139',accent:'#567c65',accent2:'#ac8052',material:'plank',shape:'narrow-cottage',fixtures:[[9,7,5,3,'bunk'],[26,7,5,3,'bunk'],[7,13,5,3,'hearth'],[28,13,5,3,'bunk'],[16,11,5,3,'table']],partitions:[[14,5,1,5],[25,5,1,5]],service:{x:320,y:260}},
 'lantern-gallery':{floor:'#a78e65',wall:'#dec297',trim:'#6b4b34',accent:'#9a6152',accent2:'#807341',material:'plank',shape:'cross',fixtures:[[14,7,5,3,'bed'],[21,7,5,3,'bed'],[6,14,5,3,'bed'],[28,14,5,3,'bed'],[16,13,6,3,'table']],partitions:[],service:{x:320,y:285}},
 'road-pantry':{floor:'#89714d',wall:'#b29a70',trim:'#57472e',accent:'#a76c45',accent2:'#7e8a52',material:'stone',shape:'T-hall',fixtures:[[7,8,6,3,'barrel'],[27,7,6,3,'barrel'],[7,13,5,3,'basket'],[28,13,5,3,'crate'],[17,8,6,3,'pantry'],[13,20,3,2,'supply']],partitions:[],service:{x:320,y:252}},
 'manuscript-balcony':{floor:'#c4a777',wall:'#eed6a2',trim:'#856244',accent:'#a2574c',accent2:'#47717b',material:'mosaic',shape:'octagonal',fixtures:[[13,7,5,2,'scrolls'],[22,7,5,2,'books'],[6,13,5,3,'archive'],[28,13,5,3,'scrolls'],[17,11,6,3,'reading-desk'],[8,19,5,2,'scrolls']],partitions:[],service:{x:312,y:267}},
 'cistern':{floor:'#a08f64',wall:'#c3a77b',trim:'#63563b',accent:'#477e81',accent2:'#c99d58',material:'stone',shape:'cross',fixtures:[[14,6,12,5,'basin'],[6,13,6,5,'basin'],[28,13,6,5,'basin'],[16,15,8,3,'cistern-platform']],partitions:[],service:null},
 'canopy-loft':{floor:'#77915c',wall:'#c0ba80',trim:'#435c3a',accent:'#79914a',accent2:'#b28d52',material:'bamboo',shape:'east-L',fixtures:[[16,7,6,3,'hammock'],[27,7,5,3,'basket'],[8,16,5,2,'plants'],[28,15,5,3,'hammock'],[16,12,5,3,'table']],partitions:[],service:{x:312,y:289}},
 'root-kitchen':{floor:'#777647',wall:'#a8a66e',trim:'#4d5835',accent:'#a75c3b',accent2:'#819950',material:'bamboo',shape:'cross',fixtures:[[14,6,11,4,'hearth'],[6,13,6,4,'pantry'],[28,13,6,4,'plants'],[16,13,7,3,'table']],partitions:[],service:{x:320,y:286}},
 'planetarium':{floor:'#5f707c',wall:'#b4c4bf',trim:'#3c5059',accent:'#7f73a2',accent2:'#b8a668',material:'mosaic',shape:'octagonal',fixtures:[[13,7,5,2,'telescope'],[22,7,5,2,'telescope'],[15,12,10,5,'orrery'],[6,13,4,3,'books'],[30,13,4,3,'desk']],partitions:[],service:{x:320,y:308}},
 'mosaic-vault':{floor:'#9f9270',wall:'#c8bea0',trim:'#615b4b',accent:'#665676',accent2:'#ba995d',material:'mosaic',shape:'T-hall',fixtures:[[7,7,6,3,'reliquary'],[27,7,6,3,'reliquary'],[16,7,8,3,'display'],[7,13,6,3,'crate'],[27,13,6,3,'crate']],partitions:[],service:null},
 'foundry':{floor:'#6e6252',wall:'#a39374',trim:'#403c33',accent:'#ad5137',accent2:'#8d7963',material:'stone',shape:'west-L',fixtures:[[7,6,12,5,'forge'],[16,13,6,3,'anvil'],[7,14,5,3,'ore'],[27,16,6,3,'weapons'],[8,20,6,2,'ore']],partitions:[],service:{x:328,y:305}},
 'ice-scriptorium':{floor:'#8e9b9e',wall:'#cbdad5',trim:'#506671',accent:'#668098',accent2:'#a8c1bf',material:'stone',shape:'stepped-gallery',fixtures:[[13,7,7,3,'books'],[26,7,7,3,'scrolls'],[6,14,5,3,'books'],[28,14,5,3,'reading-desk'],[16,13,7,3,'reading-desk']],partitions:[],service:{x:320,y:285}},
 'snow-refuge':{floor:'#837f70',wall:'#b8c4b3',trim:'#4c5956',accent:'#a96c48',accent2:'#859a9e',material:'stone',shape:'west-L',fixtures:[[7,6,11,4,'hearth'],[16,12,6,3,'table'],[7,13,5,3,'bunk'],[28,16,5,3,'bunk'],[7,20,5,2,'supply']],partitions:[],service:{x:320,y:284}},
 'crow-nest':{floor:'#a88d66',wall:'#d2c098',trim:'#66533d',accent:'#527b85',accent2:'#b4864f',material:'plank',shape:'octagonal',fixtures:[[13,7,6,2,'map-table'],[22,7,4,3,'hammock'],[6,13,6,3,'net'],[28,13,6,3,'bunk'],[15,12,8,3,'table'],[9,20,5,2,'basket']],partitions:[],service:{x:320,y:285}},
 'harbor-belfry':{floor:'#8f8e7d',wall:'#bec5b7',trim:'#4d5e5c',accent:'#6d8989',accent2:'#b29b6e',material:'stone',shape:'bell-taper',fixtures:[[16,11,8,5,'belfry-bell'],[8,13,5,3,'rope-spool'],[27,13,5,3,'crate'],[12,20,4,2,'candle'],[24,20,4,2,'candle']],partitions:[],service:null},
 'underroot':{floor:'#596f62',wall:'#788b69',trim:'#3d5049',accent:'#8da7a1',accent2:'#927da3',material:'stone',shape:'root-fork',fixtures:[[8,6,7,4,'basin'],[25,6,7,4,'basin'],[8,16,5,3,'plants'],[27,16,5,3,'plants'],[15,12,4,2,'candle'],[21,12,4,2,'candle']],partitions:[],service:null},
 'prism-gallery':{floor:'#a99071',wall:'#dec99f',trim:'#69564e',accent:'#7e8ea5',accent2:'#a66579',material:'mosaic',shape:'prism',fixtures:[[18,6,4,2,'glass'],[9,15,5,3,'glass'],[26,15,5,3,'glass'],[17,18,6,2,'prism'],[12,20,3,2,'display'],[25,20,3,2,'display']],partitions:[],service:null},
 'moon-spire':{floor:'#55566f',wall:'#8985a0',trim:'#414259',accent:'#9875a5',accent2:'#a9ada3',material:'mosaic',shape:'octagonal',fixtures:[[13,7,5,3,'candle'],[22,7,5,3,'telescope'],[16,12,8,4,'orrery'],[7,14,5,3,'reliquary'],[28,14,5,3,'reliquary']],partitions:[],service:null}
};

export function interiorDesign(zone){
 const z=typeof zone==='string'?zoneInfo(zone):zone;if(!z||z.biome!=='interior')return null;
 if(DESIGN_CACHE.has(z.id))return DESIGN_CACHE.get(z.id);
 if(z.story){
  const d=STORY_DESIGNS[z.storyStyle]||EXPANDED_STORY_DESIGNS[z.storyStyle],variant=STORY_VARIANTS[z.id]||{},out={...d,...variant,metal:'#d1ba91',theme:z.storyStyle,layout:z.storyStyle,index:z.storyIndex,number:300+z.storyIndex,region:z.parent,name:z.name,rugPattern:z.storyIndex%3,wallStyle:z.storyIndex%4,service:z.service===false?null:variant.service||d.service||null};
  if(out.shape){out.footprint=ROOM_FOOTPRINTS[out.shape];out.fixtures=out.fixtures.filter(f=>fixtureFitsFootprint(out.footprint,f));out.partitions=out.partitions.filter(f=>fixtureFitsFootprint(out.footprint,f))}
  DESIGN_CACHE.set(z.id,out);return out
 }
 const h=z.building,index=Number(h.id.split(':').at(-1)),region=z.parent,regionIndex=Object.keys(REGIONS).indexOf(region),number=DISTRICTS[region]?220+Object.keys(DISTRICTS).indexOf(region)*10+index:regionIndex<0?100+Object.keys(TRAILS).indexOf(region):regionIndex<5?regionIndex*8+index:40+Object.values(REGIONS).slice(5,regionIndex).reduce((n,r)=>n+r.buildings.length,0)+index;
 const palette=INTERIOR_PALETTES[region]||(DISTRICTS[region]?INTERIOR_PALETTES[({ 'frostglass-lake':'frostfall','cinderfall-forge':'sunstone' })[DISTRICTS[region].districtStyle]||'highspire']:null)||INTERIOR_PALETTES[({jungle:'verdant',desert:'sunstone',snow:'frostfall',swamp:'moonfen',pine:'juniper'})[TRAILS[region]?.biome]||'lanternrest'],profile=INTERIOR_PROFILES[h.name]||(h.kind==='shop'?['way-shop','crate','supply','shelf','display']:h.kind==='inn'?['way-inn','hearth','bar','bed','table']:['home','table','bed','chest','shelf']),[theme,...types]=profile;
 const old=interiorFixtures(h.kind);
 let fixtures=old.map(([x,y,w,ht],i)=>{
  // Six common slots encode building number as a unique plan: alternate between a
  // compact fixture and the full footprint, or remove one side shelf on a subset.
  if(i===4&&(number%5===1))return null;
  if(i===5&&(number%7===3))return null;
  const shrink=!!(number&(1<<i%6)),ww=shrink?Math.max(1,w-1):w,hh=i>5&&number%3===0?Math.max(1,ht-1):ht;
  const offset=shrink&&(index+i)%2===1?w-ww:0;
  return [x+offset,y,ww,hh,types[(i+Math.floor(index/2))%types.length]];
 }).filter(Boolean);
 // Rooms connect through two-tile-wide doorways, and the center aisle stays open.
 const type=h.kind==='temple'?'chapel':h.kind==='hall'?'hall':h.kind==='home'?'home':h.kind==='study'?'study':h.kind==='inn'?'inn':'shop';
 const chapel=theme==='chapel'||theme==='crystal';
 const layout=chapel?'nave':type==='chapel'?'open-sanctuary':type==='hall'?(number%2?'council-wings':'grand-hall'):type==='home'?(number%2?'left-suite':'right-suite'):type==='inn'?(number%2?'guest-rooms':'tavern-wing'):type==='study'?'archive-wing':number%2?'counter-right':'counter-left';
 const raw=[];
 function horizontal(x1,x2,y,door){for(let x=x1;x<=x2;x++)if(x!==door&&x!==door+1)raw.push([x,y,1,1])}
 function vertical(y1,y2,x,door){for(let y=y1;y<=y2;y++)if(y!==door&&y!==door+1)raw.push([x,y,1,1])}
 if(layout==='left-suite'||layout==='archive-wing'||layout==='counter-left'||layout==='tavern-wing'){horizontal(5,14,16,11);vertical(5,15,14,10)}
 if(layout==='right-suite'||layout==='counter-right'){horizontal(25,34,16,28);vertical(5,15,25,10)}
 if(layout==='guest-rooms'||layout==='council-wings'){horizontal(5,14,17,10);horizontal(25,34,17,29)}
 if(layout==='open-sanctuary'){horizontal(5,10,11,7);horizontal(29,34,11,31)}
 const oldCache=PRESERVED_INTERIORS[z.id]?.caches||(shapedRoomCacheAnchor(z.id,0)?[shapedRoomCacheAnchor(z.id,0)]:[]);
 const {shape,footprint}=selectRoomShape(z,oldCache);
 fixtures=fixtures.filter(f=>fixtureFitsFootprint(footprint,f));
 if(chapel){
  fixtures=[[17,7,6,2,'altar']];
  for(const y of theme==='crystal'?[12,16,20,24]:[11,14,17,20,23])for(const x of [10,24])fixtures.push([x,y,6,1,'pew']);
  for(const x of [7,32])fixtures.push([x,7,1,2,'candle']);
  // A cache never moves or loses access; omit any obstructing fixture.
  fixtures=fixtures.filter(([x,y,w,h])=>!oldCache.some(c=>c.x+5>=x*TILE&&c.x-5<(x+w)*TILE&&c.y>=y*TILE&&c.y-6<(y+h)*TILE));
 }
 const partitions=raw.filter(([x,y])=>inside(footprint,x,y)&&!inside(fixtures,x,y)&&!oldCache.some(c=>Math.abs(c.x-(x*TILE+8))<24&&Math.abs(c.y-(y*TILE+8))<26));
 const out={...palette,...(chapel?{floor:theme==='crystal'?'#8d9c9f':'#a29b85',wall:theme==='crystal'?'#c8d8d5':'#dfcfaf',trim:theme==='crystal'?'#485e67':'#584d3e',material:'stone'}:{}),theme,region,index,number,fixtures,partitions,layout,shape,footprint,accent2:h.roof,name:h.name,rugPattern:index%4,wallStyle:(regionIndex+index)%4};
 DESIGN_CACHE.set(z.id,out);
 const side=layout.includes('left')||layout==='archive-wing'?-1:layout.includes('right')?1:number%3-1;
 const target=chapel?{x:320,y:158}:{x:320+side*132,y:layout==='guest-rooms'?240:layout==='tavern-wing'?255:175+(number%4)*13};
 const choices=[];for(let yy=7;yy<23;yy++)for(let xx=6;xx<34;xx++){const p={x:xx*TILE+8,y:yy*TILE+12};if(canStand(p.x,p.y,z.id)&&!oldCache.some(c=>Math.hypot(c.x-p.x,c.y-p.y)<42))choices.push(p)}
 choices.sort((a,b)=>Math.hypot(a.x-target.x,a.y-target.y)-Math.hypot(b.x-target.x,b.y-target.y));
 out.service=choices[0]||{x:320,y:185};return out
}

export function interiorServicePoint(zone){return interiorDesign(zone)?.service||null}
export function nearInteriorService(zone,x,y){const p=interiorServicePoint(zone);return !!p&&canStand(x,y,zone)&&Math.hypot(x-p.x,y-p.y)<=56}
// No character reset: a player standing on a new wall moves only to the closest
// legal tile within the same room. Outside positions are never touched.
export function recoverInteriorPosition(zone,x,y){
 const info=zoneInfo(zone);if(info?.transport)return x===320&&y===244?null:{x:320,y:244};
 const indoor=info?.biome==='interior',newRoadBuilding=info?.trail&&info.buildings.some(h=>x/TILE>=h.x-.4&&x/TILE<=h.x+h.w+.4&&y/TILE>=h.y-.4&&y/TILE<=h.y+h.h+.4);
 if((!indoor&&!newRoadBuilding)||canStand(x,y,zone))return null;
 let best=null,distance=Infinity;for(let ty=indoor?5:1;ty<=(indoor?25:ROWS-2);ty++)for(let tx=indoor?5:1;tx<=(indoor?34:COLS-2);tx++){const q={x:tx*TILE+8,y:ty*TILE+12};if(!canStand(q.x,q.y,zone))continue;const d=Math.hypot(q.x-x,q.y-y);if(d<distance){distance=d;best=q}}
 return best||{x:320,y:380}
}

// The island's beaches have two broad sandy coves separated by the
// original ferry pier. Both surfaces share the same map geometry as art.
export function gullrockBeachTile(tx,ty){
 return tx>=1&&tx<COLS-1&&ty<=23&&ty>=(tx<14?20+Math.round(1.4*Math.cos(tx*.36)):tx>26?20+Math.round(1.3*Math.sin(tx*.44)):22);
}
export function surfaceAt(zone,x,y){

 const z=zoneInfo(zone);if(!z)return 'grass';
 const tx=Math.floor(x/TILE),ty=Math.floor((y-1)/TILE);
 if(z.ferry||z.transport||z.elevated)return 'wood';
 if(z.districtStyle==='rootheart-sanctum')return 'wood';
 if(z.districtStyle==='moonroot-grove')return 'grass';
 if(z.districtStyle==='cinderfall-forge')return inside(z.bridges,tx,ty)?'bridge':'stone';
 if(z.districtStyle==='steamveil-baths')return inside(z.bridges,tx,ty)?'stone':inside(z.paths,tx,ty)?'wood':'snow';
 if(z.districtStyle==='frostglass-lake')return inside(z.paths,tx,ty)?'wood':frostglassIceTile(tx,ty)?'ice':'snow';
 if(z.cave||z.ruinStyle)return 'stone';
 if(z.biome==='interior')return z.building.kind==='temple'||z.building.kind==='hall'?'stone':'wood';
 if(zone==='emberhaven'&&inside(PIERS,tx,ty))return 'wood';
 if(zone==='emberhaven'&&ty>=21&&!inside(z.paths,tx,ty))return 'sand';
 if(z.bridges?.length&&inside(z.bridges,tx,ty))return 'bridge';
 if(inside(z.paths,tx,ty))return z.streetIdentity?.surface||(z.trail?(z.biome==='snow'?'snow':'dirt'):'stone');
 return zone==='gullrock'&&gullrockBeachTile(tx,ty)?'sand':z.biome==='snow'?'snow':z.biome==='desert'?'sand':z.biome==='swamp'?'mud':'grass';
}

// Stable identifiers for campaign-scoped DM world customization.
export function worldLocations(){
 const towns=Object.keys(REGIONS).map(id=>({id,name:REGIONS[id].name,kind:'Town'}));
 const trails=Object.keys(TRAILS).map(id=>({id,name:TRAILS[id].name,kind:'Trail'}));
 const interiors=[...Object.values(REGIONS),...Object.values(TRAILS),...Object.values(DISTRICTS)].flatMap(z=>z.buildings.map(b=>({id:'interior:'+b.id,name:b.name,kind:z.name})));
 return [...towns,...trails,...Object.values(FERRIES).map(z=>({id:z.id,name:z.name,kind:'Ferry'})),...Object.values(CAVERNS).map(z=>({id:z.id,name:z.name,kind:'Cave'})),...Object.values(ELEVATED).map(z=>({id:z.id,name:z.name,kind:'Landmark'})),...Object.values(RUINS).map(z=>({id:z.id,name:z.name,kind:'Landmark'})),...Object.values(DISTRICTS).map(z=>({id:z.id,name:z.name,kind:'Landmark'})),...interiors,...[...STORY_ROOMS.values()].map(z=>({id:z.id,name:z.name,kind:zoneInfo(z.parent).name}))]
}
// New accounts arrive separately near the original harbor square. Existing
// saved characters never move; offline characters also retain their space.
// Movement/collision remains unchanged after joining.
export function newCharacterSpawn(players=[]){
 const occupied=Array.from(players).filter(p=>p?.zone===SPAWN.zone&&!p.ghost&&Number.isFinite(p.x)&&Number.isFinite(p.y));
 const clear=p=>canStand(p.x,p.y,SPAWN.zone)&&occupied.every(o=>Math.hypot(p.x-o.x,p.y-o.y)>=22);
 if(clear(SPAWN))return {...SPAWN};
 const z=zoneInfo(SPAWN.zone),roads=z.legacyPaths||z.paths||[],candidates=[];
 for(let row=1;row<ROWS-1;row++)for(let col=1;col<COLS-1;col++){
  if(!inside(roads,col,row))continue;
  const p={x:col*TILE+8,y:row*TILE+12,zone:SPAWN.zone};
  if(clear(p))candidates.push(p);
 }
 candidates.sort((a,b)=>Math.hypot(a.x-SPAWN.x,a.y-SPAWN.y)-Math.hypot(b.x-SPAWN.x,b.y-SPAWN.y)||Math.abs(a.y-SPAWN.y)-Math.abs(b.y-SPAWN.y)||a.x-b.x||a.y-b.y);
 return candidates[0]||{...SPAWN};
}

export function teleportSpots(zone,count){
 if(!Number.isInteger(count)||count<1||count>30||!worldLocations().some(z=>z.id===zone))return null;
 const info=zoneInfo(zone),anchor=info.biome==='interior'?{x:320,y:380}:{x:320,y:248},spots=[];
 for(let y=2;y<ROWS-2;y++)for(let x=2;x<COLS-2;x++){
  const p={x:x*TILE+8,y:y*TILE+12};
  if(canStand(p.x,p.y,zone)&&(info.biome==='interior'||inside(info.legacyPaths||info.paths||[],x,y)))spots.push(p)
 }
 spots.sort((a,b)=>Math.hypot(a.x-anchor.x,a.y-anchor.y)-Math.hypot(b.x-anchor.x,b.y-anchor.y));
 if(spots.length<count)return null;return spots.slice(0,count)
}
