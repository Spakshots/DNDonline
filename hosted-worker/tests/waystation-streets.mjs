import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import {REGIONS,interactions,zoneSolid,canStand,teleportSpots,surfaceAt,TILE,COLS,ROWS} from '../shared/map.js';
import {populationFor} from '../shared/population.js';
import {stableAnimals} from '../shared/companions.js';
import {buildTownStreetLayout} from '../shared/settlement-streets.js';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {paintSettlementIdentity}=await import('../client/src/settlement-identity-art.js');
// Exact V311 snapshots, before the three additional town plans.
const baseline={
  "juniper": {
    "collision": "8c60ea66d0a6e5d655690c8ef18d454c9ce44d0af6b1b7c7d8e797b04c926783",
    "population": "b95b270761e17db9542a9a815babfe426cfd92e76cc8b3743e33bbfd9216ba08",
    "animals": "12bae27fd09357609ce468995faa7823de89ddeadbf73cc2a84451c43186ee42",
    "gates": "a383b85169f38ac8e9d331a42ea9c69e2183cdf0dc6ea33d68078c40b1b0b1a8",
    "teleports": "aa51e8517444654f88acd42fddbb49257f634da793c641e5704c6b9430a30fec",
    "buildings": "9294471e5b1bc2bf7d4c6b8f9c1ed7f298d9188aeaeb999bdc69cfff74ae3ed7",
    "trees": "015de94f5d44921e33388ea9acfa9d268c498f2dd3ce90afda2ed5dd38493766",
    "props": "7353643e2614535502fac5742a5fc7472571ea8b3f2564d4314110ad033ac21c"
  },
  "lanternrest": {
    "collision": "8748f049fd5a7ce4cf4a96a2629bf2565749bab6e80c79b86af234eb437acb58",
    "population": "c43db65ddd16ec9b0b23a8a65e31b4171f0dc922e8cd3d344d3f785edd66d691",
    "animals": "d9b2c6f08e85062f8e32ce8f913aca98b14a758759a57458af47cedb218bddbc",
    "gates": "69ba701f454e89d99586c438640506cc388301937ea0029fd649da237fa025fa",
    "teleports": "016d0a8cdf2fcb131951df9eafc6ed87cf8dd88307606c7734fc359eff3edf8d",
    "buildings": "1d06d42c46321bdd6cc07530f7f29b3a65a32903c51f270aa0122fab5416998e",
    "trees": "2f1b1a51fcc3e7ad429a9c4256208b726692f8d299759f64341ae109b35fd4bb",
    "props": "3ab785c3928a8596cbaa079435e5776ee2e4de981519eec41ee57abfb2e3f43b"
  },
  "highspire": {
    "collision": "da75d8a9f901f4bb6a889c7dfbc1db160235eb4c7334670564c6b80f81deeb92",
    "population": "454e0c974fe3a310842f22a6af71a6163deca03b8dc52adc6855e250ab60870e",
    "animals": "cab6ab0e6b05cfc83788b8d3fdcf55ccc0d0710e82cd8637f981a14d0df1c65a",
    "gates": "6c66e06b10ccc413bf5911321ea64bfedbd3b92ee4b0e3f037a6f19bd274d279",
    "teleports": "5f54465bc4cb65679ce9cc25818b0a879fa7029ab7c59dd3d2e417a69b9a64d5",
    "buildings": "246233b39513a6c24df6ecd63a4d90f569c9b14d4b22696e34ba17b482fdc7b7",
    "trees": "dd223bbe56392c8f920ab23218bf0f4475499e2947d1b76dbde1e6c272caca2b",
    "props": "6e0baafebcd1ef1778258a63ca2578bd038026048b0de7240aafd1a98d51eb08"
  }
};
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const key=(x,y)=>y*COLS+x,xy=k=>[k%COLS,Math.floor(k/COLS)];
const tileSet=paths=>new Set(paths.flatMap(([x,y,w,h])=>Array.from({length:h},(_,j)=>Array.from({length:w},(_,i)=>key(x+i,y+j)))).flat());
const styles=new Set(),identities=new Set(),districtNames=new Set();
let doors=0;
for(const [id,snapshot] of Object.entries(baseline)){
 const z=REGIONS[id],road=tileSet(z.paths),legacy=tileSet(z.legacyPaths);
 assert.deepEqual(buildTownStreetLayout(z),{paths:z.paths,identity:z.streetIdentity});
 assert(z.streetIdentity&&z.streetIdentity.districts.length===3);
 styles.add(z.streetIdentity.style);identities.add(digest(z.paths));
 for(const d of z.streetIdentity.districts)districtNames.add(d.name);
 const current={collision:Array.from({length:ROWS},(_,y)=>Array.from({length:COLS},(_,x)=>zoneSolid(id,x,y))),population:populationFor(id),animals:stableAnimals(id),gates:interactions(id),teleports:teleportSpots(id,30),buildings:z.buildings,trees:z.trees,props:z.props};
 for(const [k,v] of Object.entries(current))assert.equal(digest(v),snapshot[k],id+' changed previous '+k);
 const overlap=[...road].filter(k=>legacy.has(k)).length,jaccard=overlap/(road.size+legacy.size-overlap);
 assert(jaccard<.60,id+' still uses nearly the same road pattern');
 assert((road.size-overlap>30||legacy.size-overlap>150)&&legacy.size-overlap>30,id+' cosmetic-only street edits');
 const first=[...road][0],seen=new Set([first]),queue=[first];
 while(queue.length){
  const at=queue.shift(),[x,y]=xy(at);
  assert(!zoneSolid(id,x,y)&&canStand(x*TILE+8,y*TILE+12,id),id+' road tile blocked');
  assert.equal(surfaceAt(id,x*TILE+8,y*TILE+12),z.streetIdentity.surface);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const k=key(x+dx,y+dy);if(seen.has(k)||!road.has(k))continue;
   // Assure the complete sweep, not just disconnected walkable centers.
   for(let i=0;i<=4;i++)assert(canStand((x+dx*i/4)*TILE+8,(y+dy*i/4)*TILE+12,id),id+' blocked road transition');
   seen.add(k);queue.push(k);
  }
 }
 assert.equal(seen.size,road.size,id+' disconnected street tiles');
 for(const q of interactions(id)){
  doors++;assert(canStand(q.x,q.y,id));assert(canStand(...q.arrival,q.destination));
  for(const [x,y] of [[q.x-5,q.y-6],[q.x+4.9,q.y-6],[q.x-5,q.y-.1],[q.x+4.9,q.y-.1]])assert(road.has(key(Math.floor(x/TILE),Math.floor(y/TILE))),id+' unpaved door '+q.id);
 }
 let draws=0,operations=[];
 const ctx={fillStyle:'',fillRect(...args){assert(args.every(Number.isFinite));assert(args[2]>=0&&args[3]>=0);draws++;operations.push([this.fillStyle,...args])}};
 assert(paintSettlementIdentity(ctx,z));assert(draws>1000);
 let repeat=[];assert(paintSettlementIdentity({fillStyle:'',fillRect(...args){repeat.push([this.fillStyle,...args])}},z));assert.deepEqual(repeat,operations);
 assert(!paintSettlementIdentity(ctx,{id:'unplanned'}));
 console.log(id,z.streetIdentity.name,road.size+' connected road tiles;',Math.round((1-jaccard)*100)+'% geometry change; exact legacy records/collision and every gate preserved');
}
assert.equal(styles.size,3);assert.equal(identities.size,3);assert.equal(districtNames.size,9);
console.log('PASS three distinct expansion street plans, nine districts, '+doors+' safe paved doors/routes, exact 3,600 legacy collision tiles and existing NPC/cache/animal/teleport records, deterministic art and correct surfaces.');
