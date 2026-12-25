import assert from 'node:assert/strict';
import {companionScoutTarget,paintCompanionScout} from '../client/src/companion-scout.js';
import {SPECIES} from '../shared/companions.js';
const p={id:'one',zone:'trail:0:2',x:100,y:100,hp:10},animal=(species,ownerId='one')=>({data:{species,ownerId},g:{visible:true},x:110,y:90}),opts={trail:true};
const caches=[{open:true,item:{id:'claimed',x:154,y:100}},{open:false,item:{id:'near',x:115,y:100}},{open:false,item:{id:'unclaimed',x:170,y:100}},{open:false,item:{id:'far',x:400,y:100}}];
const animals=[{id:'off',x:180,y:100,alpha:.8,zone:'different'},{id:'invisible',x:180,y:100,alpha:.1},{id:'near',x:110,y:100,alpha:1},{id:'wild',x:180,y:100,alpha:1,zone:p.zone}];
assert.equal(companionScoutTarget(p,animal('fox'),caches,animals,opts).id,'unclaimed');
assert.equal(companionScoutTarget(p,animal('wolf'),caches,animals,opts).id,'wild');
assert(!companionScoutTarget(p,animal('fox','two'),caches,animals,opts));
assert(!companionScoutTarget(p,animal('wolf'),caches,animals,{trail:false}));
assert(!companionScoutTarget(p,animal('wolf'),caches,animals,{trail:true,blocked:true}));
assert(!companionScoutTarget({...p,ghost:true},animal('fox'),caches,animals,opts));
assert(!companionScoutTarget({...p,hp:0},animal('wolf'),caches,animals,opts));
caches[2].open=true;assert(!companionScoutTarget(p,animal('fox'),caches,animals,opts),'disappears on globally opened chest');
assert(SPECIES.fox.description.includes('unclaimed'));assert(SPECIES.wolf.description.includes('wildlife'));
for(const kind of ['cache','wildlife'])for(const angle of [0,1,2,3,4,5,6]){
 const a={x:300,y:300},b={x:300+Math.cos(angle)*70,y:300+Math.sin(angle)*70,kind},calls=[];
 const g={fillStyle(c,o){assert(Number.isFinite(c)&&o>=0&&o<=1)},fillEllipse(...v){assert(v.every(Number.isFinite));calls.push(v)},lineStyle(w,c,o){assert(w>0&&Number.isFinite(c)&&o>=0&&o<=1)},lineBetween(...v){assert(v.every(Number.isFinite));calls.push(v)}};
 paintCompanionScout(g,a,b,1000,false);assert.equal(calls.length,4);
}
console.log('PASS private fox stash sensing and wolf wildlife cue; ignores opened, near, distant and inaccessible state without changing interaction or rewards.');
