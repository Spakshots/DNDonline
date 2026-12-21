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
const routes=[
 ['emberhaven','north','verdant','south','Cypress Passage','jungle'],
 ['emberhaven','east','sunstone','west','Olivewood Way','mediterranean'],
 ['emberhaven','west','moonfen','east','Duskmoss Trail','swamp'],
 ['verdant','east','frostfall','west','Highland Grove','pine'],
 ['sunstone','north','frostfall','south','Cedar Foothills','mediterranean'],
 ['moonfen','north','verdant','west','Moonvine Crossing','jungle']
];
const TRAILS={};
for(let n=0;n<routes.length;n++){
 const [a,dir,b,back,name,theme]=routes[n],id='trail:'+n,vertical=dir==='north'||dir==='south',far=dir,near=opposite[dir];
 const paths=vertical?[[18,0,4,30],[15,8,7,5],[18,19,7,5]]:[[0,13,40,3],[9,10,6,6],[25,13,6,6]];
 const trees=[],props=[];
 let seed=(n+1)*21971;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let y=2;y<28;y+=2)for(let x=2;x<38;x+=2){
  if(inside(paths,x,y)||inside(paths,x+1,y)||inside(paths,x,y+1)||random()<.12)continue;
  let type=theme==='jungle'?(random()<.5?'jungle':'palm'):theme==='swamp'?'willow':theme==='pine'?'pine':(random()<.5?'olive':'palm');
  trees.push([x,y,type]);
 }
 TRAILS[id]={id,name,biome:theme,subtitle:'Forest trail',buildings:[],paths,trees,props,
  trail:true,ends:[{id:'gate:'+near,label:'Return to '+REGIONS[a].name,x:coords[near][0],y:coords[near][1],destination:a,arrival:a==='emberhaven'&&dir==='north'?[304,51]:arrival[dir],direction:near},
  {id:'gate:'+far,label:'Continue to '+REGIONS[b].name,x:coords[far][0],y:coords[far][1],destination:b,arrival:arrival[back],direction:far}]};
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
 routes.forEach(([a,dir,b,back,name],i)=>{
  if(zone!==a&&zone!==b)return;
  const start=zone===a,gate=start?dir:back,entry=start?opposite[dir]:dir;
  r.push({id:'gate:'+gate,label:'Take '+name+' → '+REGIONS[start?b:a].name,x:coords[gate][0],y:coords[gate][1],destination:'trail:'+i,arrival:arrival[entry],direction:gate});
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
   return inside(interiorFixtures(z.building.kind),x,y);
 }
 return x===0||x===COLS-1||y===0||y===ROWS-1||z.trees.some(([a,c])=>a===x&&c===y)||z.props.some(([a,c])=>a===x&&c===y)||z.buildings.some(h=>inside([[h.x,h.y,h.w,h.h]],x,y));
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

export function surfaceAt(zone,x,y){
 const z=zoneInfo(zone);if(!z)return 'grass';
 const tx=Math.floor(x/TILE),ty=Math.floor((y-1)/TILE);
 if(z.biome==='interior')return z.building.kind==='temple'||z.building.kind==='hall'?'stone':'wood';
 if(zone==='emberhaven'&&inside(PIERS,tx,ty))return 'wood';
 if(zone==='emberhaven'&&ty>=21)return 'sand';
 if(inside(z.paths,tx,ty))return z.trail?'dirt':'stone';
 return z.biome==='snow'?'snow':z.biome==='desert'?'sand':z.biome==='swamp'?'mud':'grass';
}
