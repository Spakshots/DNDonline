import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {TRAILS,canStand,interactions}=await import('../shared/map.js');
const {hikeProjectionFor,hikePoint,hikeLogical}=await import('../client/src/hike-projection.js');
const {hikeTreeLayout}=await import('../client/src/hike-tree-clearance.js');
let adjusted=0,full=0,traverses=0;
for(const z of Object.values(TRAILS)){
 const p=hikeProjectionFor(z);if(!p)continue;
 if(p.traverse)traverses++;
 if(!p.traverse){
  const next=TRAILS[z.ends[1].destination],n=next&&hikeProjectionFor(next);
  assert(!n||n.traverse,'no consecutive dramatic hill views: '+z.id+' → '+next?.id);
 }
 const trees=hikeTreeLayout(z,p);assert.equal(trees.length,z.trees.length);
 for(let i=0;i<trees.length;i++){const t=trees[i];const [x,y]=z.trees[i];assert(!z.paths.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h));if(t.obstructs){adjusted++;assert(t.scale<=.42&&t.depth<0&&t.depth>-100,'short tree behind hikers but above terrain')}else{full++;assert(t.scale===.85)}}
 for(const g of interactions(z.id))assert(canStand(g.x,g.y,z.id)&&canStand(...g.arrival,g.destination));
}
assert(traverses>=6&&adjusted>100&&full>100);
assert.equal(hikeTreeLayout({trees:[]},null),null);
console.log('PASS '+traverses+' calm traverses between distinct steep climbs; '+adjusted+' visually obstructive crowns lowered, '+full+' full-size trees retained, every original gate and tree collision unchanged.');
