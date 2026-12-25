import assert from 'node:assert/strict';
import {LAND_RIDES,LAND_RIDE_DOCK_BUFFER,landRideProgress,journeyStamps} from '../shared/land-transport.js';
import {interactions,worldInteractions,itineraryInteractions,canStand} from '../shared/map.js';
import {freshRealm,realmEvent} from '../worker/realm.js';
const cases=[
 ['trail:11:1','trail:11:2','ride:gondola:0'],
 ['trail:11:2','trail:11:1','ride:gondola:1'],
 ['trail:8','trail:8:1','ride:sailcart:0'],
 ['trail:8:1','trail:8','ride:sailcart:1'],
 ['frostfall','trail:3:3','ride:sled:0'],
 ['trail:3:3','frostfall','ride:sled:1']
];
const state=freshRealm(),session={client_id:'p',dm:false,campaign_id:'required-ride',host_id:'dm'},live=new Set(['p']);
let now=Date.now();const event=(name,data)=>realmEvent(state,session,name,data,null,live,now);
event('join',{name:'Traveler',race:0});const p=state.players.p;
for(const [origin,oldDest,id] of cases){
 const ride=LAND_RIDES[id],old=interactions(origin,{legacy:true}).find(g=>g.destination===oldDest);
 assert(old&&old.auto);assert(!interactions(origin).some(g=>g.destination===oldDest));
 const gates=worldInteractions(origin),gate=gates.find(g=>g.id==='board:'+id+':trail-end');
 assert(gate?.auto&&gate.required&&gate.trailEnd);assert.deepEqual([gate.x,gate.y],[old.x,old.y]);assert(canStand(gate.x,gate.y,origin));
 assert(itineraryInteractions(origin).some(g=>g.rideId===id&&g.destination===ride.dest.zone));
 Object.assign(p,{zone:origin,x:gate.x,y:gate.y,hp:10,ghost:false});delete p.ferryTransit;
 assert(event('interact',{id:old.id}).ack.error);const xp=p.xp,stamps=journeyStamps(p);
 assert.equal(event('interact',{id:gate.id}).ack.player.zone,id);assert.equal(p.xp,xp);assert(landRideProgress(p,now).remaining>0);assert.equal(landRideProgress(p,now).ride.origin.zone,origin);assert.equal(p.ferryTransit.origin,origin);
 assert.match(event('interact',{id:'ride:disembark'}).ack.error,/Still travelling/);
 now+=ride.duration+LAND_RIDE_DOCK_BUFFER+1;
 assert.equal(event('interact',{id:'ride:disembark'}).ack.player.zone,ride.dest.zone);
 assert(canStand(p.x,p.y,p.zone));assert.equal(journeyStamps(p).length,stamps.length+(stamps.includes(ride.transport)?0:1));
}
assert(interactions('trail:3:2').some(g=>g.destination==='trail:3:3'));
assert(interactions('trail:3:3').some(g=>g.destination==='trail:3:2'));
assert.equal(journeyStamps(p).length,3);
assert.equal(LAND_RIDES['ride:sailcart:0'].presentation,'camel');
console.log('PASS six removed walking gates refuse stale IDs; signed former trail exits board all three required rides both ways and reject early disembark; safe canonical arrivals, Frostpine connection preserved, once-only stamp keys.');
