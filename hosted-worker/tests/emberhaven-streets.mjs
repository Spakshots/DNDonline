import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
import {REGIONS,interactions,zoneSolid,canStand,teleportSpots,surfaceAt,TILE,COLS,ROWS} from '../shared/map.js';
import {populationFor} from '../shared/population.js';
import {stableAnimals} from '../shared/companions.js';
import {buildTownStreetLayout} from '../shared/settlement-streets.js';
const {paintSettlementIdentity}=await import('../client/src/settlement-identity-art.js');const {paintMap}=await import('../client/src/art.js');
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex'),z=REGIONS.emberhaven;
const previous=['e7a80cf451e94c3bc796ac8583555ae856bea72564d66319224fc554d8b075e3','917b92dcf8f65198e425027659450818f12d0402bf7eee59488ab0c94efffb6b','ca91e1bc43c81c3dc0d8d15f64237e8f72d56823b5ed407b72cf01ae52550185','7e520c5977b639d42b88a66310dbbfe58a8af7f770d02d4266ace55633a51104','aa51e8517444654f88acd42fddbb49257f634da793c641e5704c6b9430a30fec','74c8b62009241551d693bd84acc4a4aa780f64c3f945a5e9311c539c4afc91e4','97d1310f483bfcbe353e6895911e18c86756477f96eb6f2ca7c098d0690aa86b','8434dd6745484d9dcffc97949cf622f4f5d6b3f6d6324726d0002472d6d342a3'];
assert.deepEqual([Array.from({length:ROWS},(_,y)=>Array.from({length:COLS},(_,x)=>zoneSolid(z.id,x,y))),populationFor(z.id),stableAnimals(z.id),interactions(z.id),teleportSpots(z.id,30),z.buildings,z.trees,z.props].map(digest),previous);
assert.deepEqual(buildTownStreetLayout(z),{paths:z.paths,identity:z.streetIdentity});
const key=(x,y)=>y*COLS+x,xy=k=>[k%COLS,Math.floor(k/COLS)];
const tiles=paths=>new Set(paths.flatMap(([x,y,w,h])=>Array.from({length:h},(_,j)=>Array.from({length:w},(_,i)=>key(x+i,y+j)))).flat());
const road=tiles(z.paths),legacy=tiles(z.legacyPaths),overlap=[...road].filter(k=>legacy.has(k)).length;assert(overlap/(road.size+legacy.size-overlap)<.6);
const first=[...road][0],seen=new Set([first]),queue=[first];
for(let i=0;i<queue.length;i++){const [x,y]=xy(queue[i]);assert(y<=22&&canStand(x*16+8,y*16+12,z.id));assert.equal(surfaceAt(z.id,x*16+8,y*16+12),'stone');for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]){const k=key(x+dx,y+dy);if(!road.has(k)||seen.has(k))continue;for(let j=0;j<=4;j++)assert(canStand((x+dx*j/4)*16+8,(y+dy*j/4)*16+12,z.id));seen.add(k);queue.push(k)}}
assert.equal(seen.size,road.size);
let sand=0;for(let x=1;x<39;x++)if(surfaceAt(z.id,x*16+8,22*16+12)==='sand')sand++;assert(sand>=12,'sandy beach margin remains');
for(const q of interactions(z.id)){assert(canStand(q.x,q.y,z.id));if(q.ferry)assert.equal(surfaceAt(z.id,q.x,q.y),'wood');else for(const [x,y] of [[q.x-5,q.y-6],[q.x+4.9,q.y-6],[q.x-5,q.y-.1],[q.x+4.9,q.y-.1]])assert(road.has(key(Math.floor(x/TILE),Math.floor(y/TILE))),q.id)}
const ops=[];let pts=[];const ctx={fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));ops.push([this.fillStyle,x,y,w,h])},beginPath(){pts=[]},moveTo(x,y){pts.push([x,y])},lineTo(x,y){pts.push([x,y])},closePath(){},fill(){ops.push([this.fillStyle,...pts])}};
assert(paintSettlementIdentity(ctx,z));assert(ops.some(v=>v[0]==='#568a87'));paintMap(ctx,false);assert(ops.length>10000);
console.log('PASS Emberhaven new harbor promenade, fish mosaic, chapel court, existing fountain, '+road.size+' connected paved tiles and '+sand+' sandy beach tiles; all legacy collision/NPC/cache/animal/door/gate records identical.');
