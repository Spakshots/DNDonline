import assert from 'node:assert/strict';
import {gatheringNodes,gatheringAvailability,nearbyGathering,gather,GATHER_COOLDOWN} from '../shared/gathering.js';
import {newCharacter} from '../shared/rules.js';
import {paintGatheringMarker} from '../client/src/gathering-markers.js';
const zone='district:cinderfall-forge',at=nearbyGathering(zone,232,76),nodes=gatheringNodes(zone);
assert(at&&nodes.some(n=>n.id===at.id)&&at.kind==='emberglass');
assert(nodes.every(n=>Number.isFinite(n.x)&&Number.isFinite(n.y)));
const p={...newCharacter(),zone,x:232,y:76};p.inventory['mining-pick']=1;const other={...p,inventory:{...p.inventory}};
const start=123456;assert(gatheringAvailability(p,at,start).ready);
assert.equal(gather(p,at.id,start).item,'emberglass');
assert.equal(gatheringAvailability(p,at,start).label,'Replenishing · 3m 00s');
assert.equal(gatheringAvailability(p,at,start-450).remaining,180);
assert.equal(gatheringAvailability(p,at,start+90000).fraction,.5);
assert.equal(gatheringAvailability(p,at,start+179999).remaining,1);
assert.equal(gatheringAvailability(p,at,start+GATHER_COOLDOWN).label,at.label);
assert(gatheringAvailability(other,at,start).ready);
assert(gather(p,at.id,start+2000).error.includes('replenishes'));
assert.equal(gather(p,at.id,start+GATHER_COOLDOWN).item,'emberglass');
for(const kind of ['fern','reeds','oasis','emberglass','crystal']){
 const draw=(s,t=0,reduced=false)=>{const calls=[];paintGatheringMarker({fillStyle(c,a){calls.push([c,a])},fillRect(...v){assert(v.every(Number.isFinite));calls.push(v)}},kind,100,80,s,t,reduced);return calls};
 const ripe={ready:true,fraction:1},harvested={ready:false,fraction:.5};
 assert.notDeepEqual(draw(ripe),draw(harvested));assert.deepEqual(draw(ripe,0,true),draw(ripe,1234,true));assert.deepEqual(draw(harvested).at(-1),[91,87,9,2]);
}
console.log('PASS: shared node positions, personal cooldown, exact expiry, distinct markers and reduced motion');
