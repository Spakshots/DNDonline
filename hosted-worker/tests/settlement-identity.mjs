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
// The exact pre-identity map (9c4d6fd) snapshots. The full tile collision mask
// means every old arbitrary saved foot coordinate has the same validity, not
// merely the 30 sampled teleport anchors. Also retain historic residents,
// cache rewards/IDs, stock coordinates and all directional/building exits.
const baseline={
 verdant:{collision:'2674e95d8b45630cde7347f26ac5d26a72701f8216d0f8bf04337387b4f58346',population:'33709d7ee619fe4489999ab24993f9ab561b32ca621ab042d94eb00a08762e29',animals:'c8b318f0b1cd883a1c792bd2de9550c27bc5b2c6f9d6574fbc54c45a26e3c152',gates:'3720a849e7cf6153cb16072fe13ad138bf2e4cb76cdf3b9d30e86232f7c1edc6',teleports:'5f54465bc4cb65679ce9cc25818b0a879fa7029ab7c59dd3d2e417a69b9a64d5',buildings:'a2f91814b2fc3bb84fcbdcf9fc9c8e4d76f076e4eeeb81bf31ff0d814bd493d4',trees:'21edec6293d031e7060447cdd96d3039cc39cc10268406a98bc4acca8640d3a0',props:'73b8bc2b17628d745ec1674b23e22baa54cc16b4b573e5cdfe4e967f4eb0b1e3'},
 sunstone:{collision:'877dad06536ee6463f8c480dfba6084c9598e00f637657424af5fc5a5bed2c36',population:'5c4dd336b999b4e0764d7784867841fd05c19bbe1ad3b3a50463a262ddfb5a39',animals:'511f9480fbea489751c41d57623ccb6e6156fa2e71fcbf00204f477759ff5ea9',gates:'4a72c7e5bd9dcc323aea331a78f3efacf287ac2f174d0ea3f20fb9804661a1ec',teleports:'5f54465bc4cb65679ce9cc25818b0a879fa7029ab7c59dd3d2e417a69b9a64d5',buildings:'81ca3e8b1106494196c991069052002e690c71f78e8f3ac5c170988359b17d5e',trees:'30e05798b0ce555dfde335162c2953bd31f3102c4d025fe43c661dfe2da80d45',props:'66e1e7eecd143f809d93f0ac312899e677c8e07f1e1d0e40fef4eacb51ad0ffc'},
 frostfall:{collision:'dbbbfa6aafa27949ea1c2c52e84b862d907ea36de41a09b91105bdd2184c3b5f',population:'f374944f28db92ca5288d18520cad47e5d02c733a2077373b43f18544d8c84ec',animals:'0a39cd5e2fc96bbb9d363daec5f567ed4d9720481222c7b812183741c6e1b9f1',gates:'79284b2457947a795beea3dd02e7caefecf9290981047011a74eb7869b84939e',teleports:'5f54465bc4cb65679ce9cc25818b0a879fa7029ab7c59dd3d2e417a69b9a64d5',buildings:'c000bd8d1733e4c7bc2a9634a96d1f20438be09d35cb61e0837971fa483f2dd2',trees:'c0ab7ec595b187af5d4cba2ee551ee35c078d1cd85ea47d97aa0958542cdd1ed',props:'66e1e7eecd143f809d93f0ac312899e677c8e07f1e1d0e40fef4eacb51ad0ffc'},
 moonfen:{collision:'dbbbfa6aafa27949ea1c2c52e84b862d907ea36de41a09b91105bdd2184c3b5f',population:'b664d3427f62ecf7680e1e742efa98083090302c4e571c382bc696f7cff158b5',animals:'767b6869b861a80706dd571b0189a856c21e078fc2bb4a978014e923af299a10',gates:'82bade4a793d318ea783a3ec3f56257c29fd4c9b1533b48372f3197c4261e89b',teleports:'5f54465bc4cb65679ce9cc25818b0a879fa7029ab7c59dd3d2e417a69b9a64d5',buildings:'5d9fc4049e3c28da9806bd60793599a5113134a7e404654436165e0e877f1b60',trees:'03704d38b8f704d5f3c434c2576a9b9cff004362fadda016040fc5ac3dc32397',props:'66e1e7eecd143f809d93f0ac312899e677c8e07f1e1d0e40fef4eacb51ad0ffc'}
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
 const current={collision:Array.from({length:ROWS},(_,y)=>Array.from({length:COLS},(_,x)=>zoneSolid(id,x,y))),population:populationFor(id),animals:stableAnimals(id),gates:interactions(id,{legacy:true}).filter(q=>!q.canopy&&!q.ruin&&!q.iceLake&&q.id!=='steamveil:entry'),teleports:teleportSpots(id,30),buildings:z.buildings,trees:z.trees,props:z.props};
 for(const [k,v] of Object.entries(current))assert.equal(digest(v),snapshot[k],id+' changed previous '+k);
 const overlap=[...road].filter(k=>legacy.has(k)).length,jaccard=overlap/(road.size+legacy.size-overlap);
 assert(jaccard<.60,id+' still uses nearly the same road pattern');
 assert(road.size-overlap>90&&legacy.size-overlap>65,id+' cosmetic-only street edits');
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
 assert(paintSettlementIdentity(ctx,z));assert(draws>3000);
 let repeat=[];assert(paintSettlementIdentity({fillStyle:'',fillRect(...args){repeat.push([this.fillStyle,...args])}},z));assert.deepEqual(repeat,operations);
 assert(!paintSettlementIdentity(ctx,{id:'unplanned'}));
 console.log(id,z.streetIdentity.name,road.size+' connected road tiles;',Math.round((1-jaccard)*100)+'% geometry change; exact legacy records/collision and every gate preserved');
}
assert.equal(styles.size,4);assert.equal(identities.size,4);assert.equal(districtNames.size,12);
console.log('PASS four distinct authored street systems, twelve regional districts, '+doors+' safe paved doors/routes, exact 4,800 legacy collision tiles and existing NPC/cache/animal/teleport records, deterministic art and correct surfaces.');
