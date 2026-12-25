import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
import {zoneInfo,canStand,REGIONS,TRAILS} from '../shared/map.js';
import {regionalTreeStyle,paintRegionalTree} from '../client/src/regional-tree-art.js';
const {drawTree,ensureZoneArt}=await import('../client/src/art.js');
const towns=['emberhaven','verdant','sunstone','frostfall','moonfen','highspire','juniper','lanternrest','gullrock','lanternterrace','skywatch'];
const styles=new Set(),draws=new Set();let count=0;
const capture=()=>({fillStyle:'',ops:[],fillRect(x,y,w,h){assert(w>=0&&h>=0);assert(x>=0&&y>=0&&x+w<=52&&y+h<=58,JSON.stringify([x,y,w,h]));this.ops.push([this.fillStyle,x,y,w,h])}});
for(const id of towns){
 const z=zoneInfo(id);const townStyles=new Set();
 z.trees.forEach(([x,y,t],i)=>{
  const style=regionalTreeStyle(z,t);if(!style)return;
  const a=capture(),b=capture();assert(paintRegionalTree(a,26,50,style,i*17+4));drawTree(b,26,50,t,i*17+4,z);
  assert.deepEqual(a.ops,b.ops);assert(a.ops.length>10);assert(a.ops.some(([_,x,y,w,h])=>x<=26&&x+w>=26&&y+h>=50),'trunk ground anchor');
  styles.add(style);townStyles.add(style);draws.add(JSON.stringify(a.ops));count++;
  // No map collision changes: tree trunk remains solid, authoritative position intact.
  assert.equal(canStand(x*16+8,y*16+12,z.id),false);
 });
 assert(townStyles.size,id+' missing local vegetation');
}
assert.equal(styles.size,13);assert(draws.size>=100);
for(const z of Object.values(TRAILS))for(const [i,entry] of z.trees.entries()){
 const style=regionalTreeStyle(z,entry[2]);if(!style)continue;
 const a=capture();paintRegionalTree(a,26,50,style,i*17+4);count++;
}
assert.equal(regionalTreeStyle({id:'trail',biome:'pine'},'pine'),'larch');
assert.equal(regionalTreeStyle({id:'trail',biome:'snow'},'pine'),'snowFir');
assert.equal(regionalTreeStyle(null,'pine'),null);
console.log('PASS '+count+' bounded deterministic regional tree sprites; '+styles.size+' silhouettes in 11 settlements; warm and snow trail conifers separated.');
