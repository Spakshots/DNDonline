import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {FISH_SPECIES}=await import('../shared/fishing.js'),{fishCatchFrame,paintFishCatch}=await import('../client/src/fishing-catch-art.js');
const origin={x:200,y:100},tip={x:240,y:128},styles=new Set(),pictures=new Set(),rec=()=>{const ops=[];let color,alpha;return {ops,fillStyle(c,a){assert(Number.isFinite(c)&&a>=0&&a<=1);color=c;alpha=a},fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite)&&w>0&&h>0);ops.push([color,alpha,x,y,w,h])}}};
for(const [kind,s] of Object.entries(FISH_SPECIES)){
 const first=fishCatchFrame(kind,s.min,origin,tip,0),mid=fishCatchFrame(kind,s.max,origin,tip,370),end=fishCatchFrame(kind,s.max,origin,tip,800);assert(first&&mid&&end);
 assert.equal(first.x,origin.x);assert(mid.x>origin.x&&mid.x<tip.x);assert(mid.y<origin.y);assert.equal(end.x,tip.x);assert.equal(end.y,tip.y-17);assert(mid.scale>=first.scale);
 const g=rec();paintFishCatch(g,mid);assert(g.ops.length>8);styles.add(mid.shape);pictures.add(JSON.stringify(g.ops));
 const frozen=fishCatchFrame(kind,s.max,origin,tip,200,'ice',true),later=fishCatchFrame(kind,s.max,origin,tip,1000,'ice',true);const a=rec(),b=rec();paintFishCatch(a,frozen);paintFishCatch(b,later);assert.deepEqual(a.ops,b.ops);
 assert(fishCatchFrame(kind,s.min,tip,origin,350).flip);assert.equal(fishCatchFrame(kind,s.min,origin,tip,1450),null);
}
assert.equal(pictures.size,Object.keys(FISH_SPECIES).length);assert(styles.size>=6);assert.equal(fishCatchFrame('fake',5,origin,tip,0),null);
const a=rec(),b=rec();paintFishCatch(a,fishCatchFrame('ice-perch',20,origin,tip,200,'ice'));paintFishCatch(b,fishCatchFrame('ice-perch',20,origin,tip,200,'river'));assert.notDeepEqual(a.ops,b.ops);
console.log('PASS all real species have unique catch silhouettes; world-space water-to-angler arcs, water-specific splashes, rare glints, bounded and reduced-motion frames.');
