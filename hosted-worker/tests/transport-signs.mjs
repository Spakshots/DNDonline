import assert from 'node:assert/strict';
import {worldInteractions,itineraryInteractions} from '../shared/map.js';
import {transportSignLabel,ferryDockCaption,stairGateCaption} from '../client/src/transport-signs.js';
const project=(x,y)=>({x,y});
for(const id of ['frostfall','trail:11:1','trail:11:2','trail:3:3','trail:8','trail:8:1']){
 const gates=worldInteractions(id),rides=gates.filter(g=>g.transport);
 const legs=itineraryInteractions(id).filter(g=>g.rideId);
 assert.equal(new Set(legs.map(g=>g.rideId)).size,legs.length);
 for(const g of rides){
  assert(legs.some(q=>q.rideId===g.destination));
  const label=transportSignLabel(g,gates,project);
  if(g.trailEnd&&id==='frostfall')assert.equal(label,'');
  else assert(label);
 }
}
const f=worldInteractions('frostfall');
assert.equal(transportSignLabel(f.find(g=>g.id==='board:ride:sled:0'),f,project),'Dog sled station · required');
assert(f.find(g=>g.trailEnd)?.auto);
console.log('PASS adjacent duplicate station labels removed; physical gates remain active; itinerary contains one leg per ride.');

const deck=worldInteractions('ferry:gullrock');
assert.equal(ferryDockCaption(deck[0]),'Emberhaven');
assert.equal(ferryDockCaption(deck[1]),'Gullrock Isle');
assert.equal(ferryDockCaption(deck[0],{emberhaven:'Silver Harbor'}),'Silver Harbor');
assert.equal(ferryDockCaption(worldInteractions('emberhaven').find(g=>g.ferry)),null);
assert(deck.every(g=>g.label.startsWith('Disembark at ')));

const prismUp=worldInteractions('interior:sunstone:3').find(g=>g.stair);
const prismDown=worldInteractions('story:sunstone:3:upper').find(g=>g.stair);
assert.equal(stairGateCaption(prismUp,'Sunstone Prism Gallery'),'UP · Sunstone Prism Gallery');
assert.equal(stairGateCaption(prismDown,'Glassworks'),'DOWN · Glassworks');
assert.equal(stairGateCaption(prismUp,'Renamed gallery'),'UP · Renamed gallery');
assert.equal(stairGateCaption(deck[0],'Emberhaven'),null);
assert.equal(prismDown.label,'Descend to Glassworks');
