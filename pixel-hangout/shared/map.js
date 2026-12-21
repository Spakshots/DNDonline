import {PRESERVED_INTERIORS} from './interior-preserved.js';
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
for(const [id,z] of Object.entries(REGIONS)){
 z.id=id;
 // avoid art/collision artifacts from overlapping trees and buildings or roads
 z.trees=z.trees.filter(([x,y])=>!inside(z.paths,x,y)&&!z.buildings.some(h=>inside([[h.x,h.y,h.w,h.h]],x,y))&&!z.props.some(([a,b])=>a===x&&b===y));
 z.buildings=z.buildings.map((h,i)=>({...h,id:`${id}:${i}`,kind:h.kind||(['temple','inn','hall','shop','home','shop','shop','inn'][i])}));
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
  ['Moonvine Crossing','swamp','reeds'],['Moonvine Rapids','jungle','ruins'],['Rainleaf Glade','jungle','fern'],['Orchid Approach','jungle','flowers']]]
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
  const [name,biome,feature]=sections[section],id=trailId(n,section),length=vertical?ROWS:COLS,breadth=vertical?COLS:ROWS;
  const middle=vertical?20:14,cross=Math.floor(length/2)+(n%3-1);
  const lake=section===1||(section===2&&[0,2,3,5].includes(n));
  const phase=n*1.2+section*1.9,amplitude=3+.7*((n+section)%4);
  const centers=Array.from({length},(_,i)=>middle+Math.round(Math.sin(i/(length-1)*Math.PI*2+phase)*amplitude*Math.sin(i/(length-1)*Math.PI)));
  // Bridge approach is broad and straight, while the rest of the route curves through little glades.
  if(lake){const c=centers[cross];for(let i=0;i<length;i++)if(Math.abs(i-cross)<7){const weight=clamp((7-Math.abs(i-cross))/3,0,1);centers[i]=Math.round(centers[i]*(1-weight)+c*weight)}}
  const widths=Array.from({length},(_,i)=>(Math.abs(i-7)<3||Math.abs(i-(length-8))<3)&&(!lake||Math.abs(i-cross)>5)?7:5);
  const paths=bands(centers,vertical,widths),water=[],bridges=[];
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
   if(!inside(paths,tx,ty)&&!inside(water,tx,ty)){
    landmarks.push({x:tx,y:ty,kind:feature,blocking:['ruins','stones','crystal'].includes(feature)});occupied.add(tileKey(tx,ty));
   }
  }
  // Irregular canopy rather than rows: the path remains reliably visible and waterbanks open.
  for(let y=2;y<28;y+=2)for(let x=2;x<38;x+=2){
   const tx=clamp(x+Math.floor(random()*2),2,COLS-3),ty=clamp(y+Math.floor(random()*2),2,ROWS-3);
   const density=biome==='desert'?.56:biome==='snow'?.4:biome==='swamp'?.24:.17;
   if(occupied.has(tileKey(tx,ty))||inside(paths,tx,ty)||inside(water,tx,ty)||inside(bridges,tx,ty)||random()<density)continue;
   // Clear a one-tile halo at landmarks so the details and chest/NPC approach are not buried.
   if(landmarks.some(l=>Math.hypot(tx-l.x,ty-l.y)<2.1))continue;
   trees.push([tx,ty,treeType()]);occupied.add(tileKey(tx,ty));
  }
  const prev=section?trailId(n,section-1):a,next=section<sections.length-1?trailId(n,section+1):b;
  const prevArrival=section?arrival[far]:a==='emberhaven'&&dir==='north'?[304,51]:arrival[dir];
  const nextArrival=section<sections.length-1?arrival[near]:arrival[back];
  TRAILS[id]={id,name,biome,subtitle:routeName+' · '+(section+1)+' / '+sections.length,route:n,section,buildings:[],paths,water,bridges,landmarks,trees,props,trail:true,
   ends:[
    {id:'gate:'+near,label:'Return to '+(section?sections[section-1][0]:REGIONS[a].name),x:coords[near][0],y:coords[near][1],destination:prev,arrival:prevArrival,direction:near,auto:true},
    {id:'gate:'+far,label:'Continue to '+(section<sections.length-1?sections[section+1][0]:REGIONS[b].name),x:coords[far][0],y:coords[far][1],destination:next,arrival:nextArrival,direction:far,auto:true}
   ]}
 }
}
export function zoneInfo(zone='emberhaven'){
 if(REGIONS[zone])return REGIONS[zone];
 if(TRAILS[zone])return TRAILS[zone];
 const m=/^interior:(.+):(\d+)$/.exec(zone);
 if(!m)return null;
 const parent=REGIONS[m[1]],building=parent?.buildings[Number(m[2])];
 if(!building)return null;
 return {id:zone,name:building.name,biome:'interior',subtitle:parent.name,building,parent:parent.id,trees:[],buildings:[],paths:[],props:[]};
}
export function interactions(zone='emberhaven'){
 const z=zoneInfo(zone);if(!z)return [];
 if(z.biome==='interior')return [{id:'exit',label:'Leave '+z.name,x:320,y:394,destination:z.parent,arrival:door(z.building)}];
 if(z.trail)return z.ends;
 const r=[];
 ROUTES.forEach(([a,dir,b,back,name,theme,sections],i)=>{
  if(zone!==a&&zone!==b)return;
  const start=zone===a,gate=start?dir:back,entry=start?opposite[dir]:dir;
  r.push({id:'gate:'+gate,label:'Take '+name+' → '+REGIONS[start?b:a].name,x:coords[gate][0],y:coords[gate][1],destination:trailId(i,start?0:sections.length-1),arrival:arrival[entry],direction:gate,auto:true});
 });
 return [...r,...z.buildings.map(h=>{const [x,y]=door(h);return {id:'door:'+h.id,label:'Enter '+h.name,x,y,destination:'interior:'+h.id,arrival:[320,380],building:h};})];
}
function door(h){return [(h.x+h.w/2)*TILE,(h.y+h.h)*TILE+9]}
export function closestInteraction(zone,x,y,radius=29){
 return interactions(zone).map(v=>({...v,distance:Math.hypot(x-v.x,y-v.y)})).filter(v=>v.distance<=radius).sort((a,b)=>a.distance-b.distance)[0]||null;
}
export function findInteraction(zone,id,x,y,radius=32){
 return interactions(zone).find(v=>v.id===id&&Math.hypot(x-v.x,y-v.y)<=radius)||null;
}
export function zoneSolid(zone,x,y){
 if(zone==='emberhaven')return baseSolid(x,y);
 const z=zoneInfo(zone);if(!z)return true;
 if(z.biome==='interior'){
   if(x<5||x>34||y<5||y>25)return true;
   // Furniture and fixtures occupy the upper/side part of room; central aisles always open.
   const d=interiorDesign(z);return inside(d.fixtures,x,y)||inside(d.partitions,x,y);
 }
 return x===0||x===COLS-1||y===0||y===ROWS-1||((z.water?.length||0)>0&&inside(z.water,x,y)&&!inside(z.bridges,x,y))||z.landmarks?.some(l=>l.blocking&&l.x===x&&l.y===y)||z.trees.some(([a,c])=>a===x&&c===y)||z.props.some(([a,c])=>a===x&&c===y)||z.buildings.some(h=>inside([[h.x,h.y,h.w,h.h]],x,y));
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
 emberhaven:{floor:'#a17c55',wall:'#e2c18c',trim:'#614a36',accent:'#ad584a',metal:'#cfaf72',material:'plank'},
 verdant:{floor:'#62754d',wall:'#a8a76b',trim:'#4e5a37',accent:'#4b7758',metal:'#e0c880',material:'bamboo'},
 sunstone:{floor:'#c59d64',wall:'#efd2a0',trim:'#8b6343',accent:'#a85b3b',metal:'#d5a64d',material:'mosaic'},
 frostfall:{floor:'#8a897c',wall:'#c4c9b6',trim:'#505f58',accent:'#637b89',metal:'#c9e3cb',material:'stone'},
 moonfen:{floor:'#666a56',wall:'#a8ad87',trim:'#3e5146',accent:'#795c83',metal:'#dbbf7d',material:'plank'}
};
const INTERIOR_PROFILES={
 'Chapel':['chapel','altar','pew','candle','reliquary'], 'The Salty Gull':['tavern','bar','table','barrel','hearth'], 'Town Hall':['council','desk','council','banner','archive'], 'Smithy':['forge','forge','anvil','ore','weapons'], 'Harbor House':['seafarer','bed','chest','map-table','net'], 'Fishmonger':['fishmarket','fish-counter','icebox','crate','barrel'], 'Apothecary':['apothecary','potions','herbs','shelf','table'], 'Seafarer Inn':['inn','bar','bed','table','hearth'],
 'Canopy Lodge':['lodge','bar','bed','plants','table'], 'Herbalist':['herbalist','herbs','potions','plants','shelf'], 'Sunken Temple':['ruin','altar','reliquary','pew','plants'], 'Ranger Outpost':['ranger','map-table','weapons','supply','desk'], 'Woven Market':['weaver','loom','fabric','crate','shelf'], 'Jungle Rest':['rest','bed','hearth','table','plants'], 'Explorer Guild':['guild','map-table','archive','desk','weapons'], 'Bamboo Hut':['hut','bed','basket','table','plants'],
 'Sunstone Bazaar':['bazaar','fabric','crate','potions','display'], 'Caravanserai':['caravan','bar','bed','supply','table'], 'Palace of Dawn':['palace','throne','banner','council','reliquary'], 'Glassworks':['glassworks','display','forge','glass','shelf'], 'Oasis Tavern':['oasis','bar','table','plants','barrel'], 'Scribe House':['scribe','desk','books','archive','shelf'], 'Sandstone Shrine':['shrine','altar','candle','reliquary','pew'], 'Rug Merchant':['rug-shop','loom','fabric','display','crate'],
 'Snowcap Inn':['snowcap','hearth','bar','bed','table'], 'Frostforge':['frostforge','forge','anvil','weapons','ore'], 'Crystal Chapel':['crystal','altar','reliquary','candle','pew'], 'Watchtower':['watch','map-table','weapons','supply','desk'], 'Winter Hearth':['winter','hearth','table','bed','barrel'], 'Trading Post':['trade','crate','supply','display','shelf'], 'Ice Library':['library','books','archive','desk','shelf'], 'Mountain House':['mountain','hearth','bed','chest','table'],
 'Lantern Inn':['lantern','bar','hearth','table','bed'], 'Potion House':['potions','potions','herbs','shelf','glass'], 'Moon Shrine':['moon','altar','candle','reliquary','pew'], 'Witch Tower':['witch','potions','books','herbs','desk'], 'Reed Market':['reed','basket','fabric','crate','display'], 'Fen Cottage':['fen','bed','hearth','plants','basket'], 'Marsh Guild':['marsh-guild','map-table','archive','council','supply'], 'Willow House':['willow','bed','plants','chest','table']
};
const DESIGN_CACHE=new Map();
export function interiorDesign(zone){
 const z=typeof zone==='string'?zoneInfo(zone):zone;if(!z||z.biome!=='interior')return null;
 if(DESIGN_CACHE.has(z.id))return DESIGN_CACHE.get(z.id);
 const h=z.building,index=Number(h.id.split(':').at(-1)),region=z.parent,regionIndex=Object.keys(REGIONS).indexOf(region),number=regionIndex*8+index;
 const palette=INTERIOR_PALETTES[region],profile=INTERIOR_PROFILES[h.name]||['home','table','bed','chest','shelf'],[theme,...types]=profile;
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
 const oldCache=PRESERVED_INTERIORS[z.id]?.caches||[];
 if(chapel){
  fixtures=[[17,7,6,2,'altar']];
  for(const y of theme==='crystal'?[12,16,20,24]:[11,14,17,20,23])for(const x of [10,24])fixtures.push([x,y,6,1,'pew']);
  for(const x of [7,32])fixtures.push([x,7,1,2,'candle']);
  // A cache never moves or loses access; omit any obstructing fixture.
  fixtures=fixtures.filter(([x,y,w,h])=>!oldCache.some(c=>c.x+5>=x*TILE&&c.x-5<(x+w)*TILE&&c.y>=y*TILE&&c.y-6<(y+h)*TILE));
 }
 const partitions=raw.filter(([x,y])=>!inside(fixtures,x,y)&&!oldCache.some(c=>Math.abs(c.x-(x*TILE+8))<24&&Math.abs(c.y-(y*TILE+8))<26));
 const out={...palette,...(chapel?{floor:theme==='crystal'?'#8d9c9f':'#a29b85',wall:theme==='crystal'?'#c8d8d5':'#dfcfaf',trim:theme==='crystal'?'#485e67':'#584d3e',material:'stone'}:{}),theme,region,index,number,fixtures,partitions,layout,accent2:h.roof,name:h.name,rugPattern:index%4,wallStyle:(regionIndex+index)%4};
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
 if(zoneInfo(zone)?.biome!=='interior'||canStand(x,y,zone))return null;
 let best=null,distance=Infinity;for(let ty=5;ty<=25;ty++)for(let tx=5;tx<=34;tx++){const q={x:tx*TILE+8,y:ty*TILE+12};if(!canStand(q.x,q.y,zone))continue;const d=Math.hypot(q.x-x,q.y-y);if(d<distance){distance=d;best=q}}
 return best||{x:320,y:380}
}

export function surfaceAt(zone,x,y){
 const z=zoneInfo(zone);if(!z)return 'grass';
 const tx=Math.floor(x/TILE),ty=Math.floor((y-1)/TILE);
 if(z.biome==='interior')return z.building.kind==='temple'||z.building.kind==='hall'?'stone':'wood';
 if(zone==='emberhaven'&&inside(PIERS,tx,ty))return 'wood';
 if(zone==='emberhaven'&&ty>=21)return 'sand';
 if(z.bridges?.length&&inside(z.bridges,tx,ty))return 'bridge';
 if(inside(z.paths,tx,ty))return z.trail?(z.biome==='snow'?'snow':'dirt'):'stone';
 return z.biome==='snow'?'snow':z.biome==='desert'?'sand':z.biome==='swamp'?'mud':'grass';
}

// Stable identifiers for campaign-scoped DM world customization.
export function worldLocations(){
 const towns=Object.keys(REGIONS).map(id=>({id,name:REGIONS[id].name,kind:'Town'}));
 const trails=Object.keys(TRAILS).map(id=>({id,name:TRAILS[id].name,kind:'Trail'}));
 const interiors=Object.values(REGIONS).flatMap(z=>z.buildings.map(b=>({id:'interior:'+b.id,name:b.name,kind:z.name})));
 return [...towns,...trails,...interiors]
}
export function teleportSpots(zone,count){
 if(!Number.isInteger(count)||count<1||count>30||!worldLocations().some(z=>z.id===zone))return null;
 const info=zoneInfo(zone),anchor=info.biome==='interior'?{x:320,y:380}:{x:320,y:248},spots=[];
 for(let y=2;y<ROWS-2;y++)for(let x=2;x<COLS-2;x++){
  const p={x:x*TILE+8,y:y*TILE+12};
  if(canStand(p.x,p.y,zone)&&(info.biome==='interior'||inside(info.paths||[],x,y)))spots.push(p)
 }
 spots.sort((a,b)=>Math.hypot(a.x-anchor.x,a.y-anchor.y)-Math.hypot(b.x-anchor.x,b.y-anchor.y));
 if(spots.length<count)return null;return spots.slice(0,count)
}
