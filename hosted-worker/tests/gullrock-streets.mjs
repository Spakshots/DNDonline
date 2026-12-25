import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
import {REGIONS,zoneSolid,interactions,teleportSpots,canStand,surfaceAt,TILE,COLS,ROWS} from '../shared/map.js';
import {populationFor} from '../shared/population.js';import {stableAnimals} from '../shared/companions.js';import {TIDE_POOLS} from '../shared/tidepools.js';
import {buildTownStreetLayout} from '../shared/settlement-streets.js';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {paintSettlementIdentity}=await import('../client/src/settlement-identity-art.js');
const id='gullrock',z=REGIONS[id];
const old={collision:'e10c3f513665a9941e2bc376c860a015abc57ffa467277be58d2f1069ace47a6',population:'23dbcc6a8b0d0d21b98c1859269b9dc2250fd59a74ae2e3ebff5aa91f9832687',animals:'4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945',gates:'964e3cec093d9f077818c8d87275597697c1477ec17be2d8122d926244a5c164',teleports:'aa51e8517444654f88acd42fddbb49257f634da793c641e5704c6b9430a30fec',buildings:'fb71b921ddde7e75f6f59ae8aac54b8ff241563337c18a66abe17bda255549ab',trees:'acaf1fa85118664a77649fd6cd6f4eabdaefa9ec8d9e3891b8771d0fae59c6e7',props:'2cf87193de590903fc91292f7b47a406a68819a3be0d4aacef44873de4f1c139'};
const now={collision:Array.from({length:ROWS},(_,y)=>Array.from({length:COLS},(_,x)=>zoneSolid(id,x,y))),population:populationFor(id),animals:stableAnimals(id),gates:interactions(id),teleports:teleportSpots(id,30),buildings:z.buildings,trees:z.trees,props:z.props};
for(const [key,val] of Object.entries(now))assert.equal(createHash('sha256').update(JSON.stringify(val)).digest('hex'),old[key],key);
assert.deepEqual(buildTownStreetLayout(z),{paths:z.paths,identity:z.streetIdentity});
const key=(x,y)=>y*COLS+x,xy=n=>[n%COLS,Math.floor(n/COLS)],set=paths=>new Set(paths.flatMap(([x,y,w,h])=>Array.from({length:h},(_,j)=>Array.from({length:w},(_,i)=>key(x+i,y+j))).flat()));
const road=set(z.paths),legacy=set(z.legacyPaths),overlap=[...road].filter(k=>legacy.has(k)).length;assert(overlap/(road.size+legacy.size-overlap)<.60);
let seaRoads=0;for(const n of road){const [x,y]=xy(n);assert(!zoneSolid(id,x,y)&&canStand(x*16+8,y*16+12,id));if(y>=24){assert(x>=18&&x<22);seaRoads++;assert.equal(surfaceAt(id,x*16+8,y*16+12),'bridge')}else assert(['sand','bridge'].includes(surfaceAt(id,x*16+8,y*16+12)))}
assert(seaRoads>0);
const first=[...road][0],seen=new Set([first]),queue=[first];for(let i=0;i<queue.length;i++){const [x,y]=xy(queue[i]);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=key(x+dx,y+dy);if(seen.has(n)||!road.has(n))continue;seen.add(n);queue.push(n);for(let a=0;a<=4;a++)assert(canStand((x+dx*a/4)*16+8,(y+dy*a/4)*16+12,id))}}assert.equal(seen.size,road.size);
for(const q of interactions(id)){assert(canStand(q.x,q.y,id)&&canStand(...q.arrival,q.destination));for(const [x,y] of [[q.x-5,q.y-6],[q.x+4.9,q.y-6],[q.x-5,q.y-.1],[q.x+4.9,q.y-.1]])assert(road.has(key(Math.floor(x/16),Math.floor(y/16))),q.id)}
for(const a of TIDE_POOLS){assert(canStand(a.x,a.y,id));assert(!road.has(key(Math.floor(a.x/16),Math.floor(a.y/16))),a.id);assert.equal(surfaceAt(id,a.x,a.y),'sand')}
let drawn=0;assert(paintSettlementIdentity({fillStyle:'',fillRect(...p){assert(p.every(Number.isFinite));drawn++}},z));assert(drawn>1000);
console.log('PASS: distinct coastal lanes and shell/anchor inlays, '+road.size+' connected tiles, actual ferry pier preserved, all 3 tidepools remain beaches, all five gates and exact legacy collision/population/teleports unchanged.');

const {paintSeaArch}=await import('../client/src/gullrock-arch-art.js');
const {vistaPoint,vistaNear}=await import('../shared/vista-journal.js');
const {fishingSpot}=await import('../shared/fishing.js');
const {x,y}=vistaPoint(id);assert.equal(surfaceAt(id,x,y),'sand');assert(vistaNear({zone:id,x,y}));assert(!fishingSpot(id,x,y));
assert(TIDE_POOLS.every(p=>Math.hypot(x-p.x,y-p.y)>52),'separate vista and tidepool interaction radii');
const ops=[],ctx={fillStyle:'',fillRect(x,y,w,h){assert(w>0&&h>0);ops.push([x,y,w,h]);for(const px of [x,x+w-1])for(const py of [y,y+h-1])assert(zoneSolid(id,Math.floor(px/TILE),Math.floor(py/TILE)),'all arch pixels stay in blocked sea')}};
paintSeaArch(ctx,448,459);assert(ops.length>120);
assert(!ops.some(([x,y,w,h])=>448>=x&&448<x+w&&440>=y&&440<y+h),'central aperture remains open to water');
assert(ops.some(([x,y,w,h])=>448>=x&&448<x+w&&409>=y&&409<y+h),'arch crown spans the aperture');
console.log('PASS: Hollow Crown arch lies in sea only, open silhouette, sandy lookout clean of fishing and tidepool triggers.');
