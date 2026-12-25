import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {REGIONS,interactions,zoneSolid,canStand,teleportSpots,surfaceAt,TILE,COLS,ROWS} from '../shared/map.js';
import {populationFor} from '../shared/population.js';
import {stableAnimals} from '../shared/companions.js';
import {buildTownStreetLayout} from '../shared/settlement-streets.js';
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const snapshots={
 lanternterrace:['c332bf820b0cb950cb17b104c43b48c1adb32b7866672abc34937f8732374cc2','a78d86ee70faa206bdc362c1803c9cbda584579e1322ed9a4d41bac21e06c219','7c75c9751ac54b291dc0d7467a7cb2771b902466e91fd2867282352d50f499ce','87f3b317179bec1061465319584fbcebe377692d8b470c444b0d209d85b56c31','aa51e8517444654f88acd42fddbb49257f634da793c641e5704c6b9430a30fec','fd6a99be9941ad1e74d4fe18ef9aaf688f9b47e29769b2c964d67fdde5e46e97','6d9a5c40705315dc81808a3234fa0effa6be60cb544ea83bbf6e1d961734a9c7','4c78d725de235e9f87af05998dda35064c7b6f584c45dc524fe5570774afa15d'],
 skywatch:['2729c2e28394896fb6308a6130b71e27676317649cad2b6f1d8a2b7cce53739c','1972f46b8240ca544a4aee677f58fa4b1f26bc03ca4b1071243f344acadb7c2a','4e842980e6176ad036e82e7a4ffc65ad1e16f859c12ff5f99a936c8fc47cb8d7','4ef68de8ffec8c9b4e4adec9223c717285201e627770bc7c105a077df1e65bba','aa51e8517444654f88acd42fddbb49257f634da793c641e5704c6b9430a30fec','66fc5514604c5c30a8d93996c5110313fdd8b4889e0c21845739ebd16cd6e2f6','e4f70d652a6332ee8fd176f724603eaa42e1a46c95fddde58affe02e0c10cc59','93a56f9557d38481176d39532846784ae6405d9d47e9d7787ee37036412da00f']
};
const key=(x,y)=>y*COLS+x,xy=k=>[k%COLS,Math.floor(k/COLS)];
const tiles=paths=>new Set(paths.flatMap(([x,y,w,h])=>Array.from({length:h},(_,j)=>Array.from({length:w},(_,i)=>key(x+i,y+j)))).flat());
for(const [id,expected] of Object.entries(snapshots)){
 const z=REGIONS[id],road=tiles(z.paths),legacy=tiles(z.legacyPaths);
 assert.deepEqual(buildTownStreetLayout(z),{paths:z.paths,identity:z.streetIdentity});
 const actual=[Array.from({length:ROWS},(_,y)=>Array.from({length:COLS},(_,x)=>zoneSolid(id,x,y))),populationFor(id),stableAnimals(id),interactions(id),teleportSpots(id,30),z.buildings,z.trees,z.props].map(digest);
 assert.deepEqual(actual,expected,id+' unchanged physical world and prior records');
 const overlap=[...road].filter(k=>legacy.has(k)).length;assert(overlap/(road.size+legacy.size-overlap)<.5);
 const first=[...road][0],seen=new Set([first]),queue=[first];
 for(let i=0;i<queue.length;i++){
  const [x,y]=xy(queue[i]);assert(canStand(x*TILE+8,y*TILE+12,id));assert.equal(surfaceAt(id,x*TILE+8,y*TILE+12),'stone');
  for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]){const k=key(x+dx,y+dy);if(!road.has(k)||seen.has(k))continue;for(let j=0;j<=4;j++)assert(canStand((x+dx*j/4)*TILE+8,(y+dy*j/4)*TILE+12,id));seen.add(k);queue.push(k)}
 }
 assert.equal(seen.size,road.size);
 for(const q of interactions(id))for(const [x,y] of [[q.x-5,q.y-6],[q.x+4.9,q.y-6],[q.x-5,q.y-.1],[q.x+4.9,q.y-.1]])assert(road.has(key(Math.floor(x/TILE),Math.floor(y/TILE))),id+' paved '+q.id);
 console.log(id,road.size+' connected tiles, '+Math.round((1-overlap/(road.size+legacy.size-overlap))*100)+'% layout difference');
}
assert.notDeepEqual(REGIONS.skywatch.paths,REGIONS.lanternterrace.paths);assert.notEqual(REGIONS.skywatch.streetIdentity.style,REGIONS.lanternterrace.streetIdentity.style);
console.log('PASS distinct mountain streets, safe connected route sweep and all historical collision/gate/animal/NPC/cache records preserved.');
