import assert from 'node:assert/strict';
import {harborLifePlan,paintHarborLife} from '../client/src/harbor-life.js';
import {PIERS,zoneInfo} from '../shared/map.js';
const check=(zone,x,y)=>zone==='emberhaven'?PIERS.every(([a,b,w,h])=>!(x>=a*16&&x<(a+w)*16&&y>=b*16&&y<(b+h)*16)):zoneInfo(zone).bridges.every(([a,b,w,h])=>!(x>=a*16&&x<(a+w)*16&&y>=b*16&&y<(b+h)*16));
assert.equal(harborLifePlan('sunstone',0),null);
for(const zone of ['emberhaven','gullrock']){
 const phases=new Set(),counts=new Set(),positions=new Set();
 for(let t=0;t<100000;t+=250){
  const plan=harborLifePlan(zone,t);
  positions.add(JSON.stringify(plan.boats.map(b=>b.x)));
  counts.add(plan.gulls.length);
  for(const b of plan.boats){assert(check(zone,b.x,b.y));assert(b.x>=250&&b.x<=(zone==='gullrock'?590:480)&&b.y<440&&b.y>398);if(zone==='gullrock')assert(b.x-31>501,'entire fishing boat and wake stay clear of sea arch');}
  for(const q of plan.gulls)assert(q.alpha>0&&q.alpha<=1&&q.y>=370&&q.y<=430);
 }
 assert(positions.size>100&&counts.has(0)&&counts.has(zone==='emberhaven'?3:2));
 for(const phase of ['day','night']){
  const draws=[];paintHarborLife({fillStyle(c,a){assert(Number.isFinite(c)&&a>=0&&a<=1);this.col=c;this.alpha=a},fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));assert(w>=0&&h>=0);assert(x>=0&&x+w<=640);assert(y>=340&&y+h<480);draws.push([this.col,this.alpha,x,y,w,h])}},zone,6000,phase,'clear');
  phases.add(JSON.stringify(draws));
 }
 assert.equal(phases.size,2);
 assert.equal(harborLifePlan(zone,6000,'night').gulls.length,0);
 assert.equal(harborLifePlan(zone,6000,'day','storm').gulls.length,0);
 assert.deepEqual(harborLifePlan(zone,0,'day','clear',true),harborLifePlan(zone,124000,'day','clear',true));
}
assert.equal(harborLifePlan('emberhaven',0).boats.length,2);assert.equal(harborLifePlan('gullrock',0).boats[0].kind,'fishing');
console.log('PASS distinct two-port decorative traffic, irregular quiet gulls, bounded water art, night lanterns and reduced motion.');
