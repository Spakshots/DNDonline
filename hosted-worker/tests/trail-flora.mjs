import assert from 'node:assert/strict';
import {TRAILS,COLS,ROWS,TILE} from '../shared/map.js';
import {trailFloraPlan,paintTrailFlora} from '../client/src/trail-flora.js';
const hit=(rects,x,y)=>(rects||[]).some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);
let count=0;const kinds=new Set(),art=new Set();
for(const z of Object.values(TRAILS)){
 const plan=trailFloraPlan(z,COLS,ROWS);assert(plan.length>=20&&plan.length<=34,z.id);
 assert.deepEqual(plan,trailFloraPlan(z,COLS,ROWS));assert.equal(new Set(plan.map(p=>p.x+','+p.y)).size,plan.length);
 for(const p of plan){
  assert(p.x>=2&&p.x<COLS-2&&p.y>=2&&p.y<ROWS-2);
  assert(!hit(z.paths,p.x,p.y)&&!hit(z.water,p.x,p.y)&&!hit(z.bridges,p.x,p.y));
  assert(![...z.trees,...z.props].some(([x,y])=>x===p.x&&y===p.y));
  const ops=[];const c={fillStyle:'',fillRect(x,y,w,h){assert(x>=0&&y>=0&&x+w<=TILE&&y+h<=TILE);ops.push([this.fillStyle,x,y,w,h])}};
  assert(paintTrailFlora(c,p,8,12));assert(ops.length>=5);kinds.add(p.kind);art.add(JSON.stringify(ops));count++;
 }
}
assert.equal(kinds.size,16);assert(art.size>=16);assert.deepEqual(trailFloraPlan({id:'emberhaven'}),[]);
console.log('PASS '+count+' deterministic tile-contained flora details; '+kinds.size+' regional varieties across '+Object.keys(TRAILS).length+' trails; no road, bridge, water or prop overlap.');
