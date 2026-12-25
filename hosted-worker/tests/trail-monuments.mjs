import assert from 'node:assert/strict';import {TRAILS,zoneSolid} from '../shared/map.js';import {trailMonumentPlan,paintTrailMonument} from '../client/src/trail-monuments.js';
const artworks=new Set(),styles=new Set();let total=0;
for(const z of Object.values(TRAILS))for(const l of z.landmarks||[]){
 const plan=trailMonumentPlan(z,l);if(!plan)continue;assert(l.blocking&&zoneSolid(z.id,l.x,l.y));const ops=[];let pp=[];const c={fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite)&&w>=0&&h>=0);assert(x>=-12&&x+w<=12&&y>=-27&&y+h<=4);ops.push([this.fillStyle,x,y,w,h])},beginPath(){pp=[]},moveTo(x,y){pp.push([x,y])},lineTo(x,y){pp.push([x,y])},closePath(){},fill(){assert(pp.flat().every(Number.isFinite));ops.push([this.fillStyle,...pp])}};
 assert(paintTrailMonument(c,z,l,0,0));assert(ops.length>5);artworks.add(JSON.stringify(ops));styles.add(plan[0]);total++;
}
assert.equal(styles.size,15);assert.equal(artworks.size,15);assert(total>=23);assert.equal(trailMonumentPlan({id:'trail:1:2',trail:true},{kind:'oasis'}),null);
console.log('PASS 15 distinct regional trail monuments across '+total+' original blocking landmarks, no new collision or gameplay state.');
