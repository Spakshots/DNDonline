import assert from 'node:assert/strict';
import {TRAILS,interactions,canStand,zoneInfo,worldLocations,recoverInteriorPosition,interiorServicePoint,nearInteriorService} from '../shared/map.js';
import {newCharacter,service} from '../shared/rules.js';
const off=Object.values(TRAILS).flatMap(z=>z.ends.filter(g=>g.auto&&TRAILS[g.destination]&&(g.direction==='north'||g.direction==='south'?g.x!==320:g.y!==232)));
assert(off.length>20);
for(const z of Object.values(TRAILS))for(const gate of z.ends.filter(g=>TRAILS[g.destination])){
 const reciprocal=TRAILS[gate.destination].ends.find(v=>v.destination===z.id);
 assert(canStand(gate.x,gate.y,z.id)&&canStand(...gate.arrival,gate.destination));
 assert.equal(gate.direction==='north'||gate.direction==='south'?gate.arrival[0]:gate.arrival[1],reciprocal.direction==='north'||reciprocal.direction==='south'?reciprocal.x:reciprocal.y);
}
const waysides=Object.values(TRAILS).flatMap(z=>z.buildings.map(b=>({z,b})));assert.equal(waysides.length,3);
for(const {z,b} of waysides){
 const door=interactions(z.id).find(g=>g.building?.id===b.id);assert(door&&canStand(door.x,door.y,z.id));
 const interior=zoneInfo(door.destination);assert.equal(interior.parent,z.id);assert(worldLocations().some(v=>v.id===interior.id));assert(canStand(...door.arrival,interior.id));assert.equal(interactions(interior.id)[0].destination,z.id);
 const serviceSite=interiorServicePoint(interior.id);assert(nearInteriorService(interior.id,serviceSite.x,serviceSite.y));
 const player={...newCharacter('Fighter'),zone:interior.id,gold:100,hunger:30};const before=player.inventory.ration||0;
 const result=service(player,b.kind,b.kind==='shop'?'buy-ration':'meal',interior.id,Date.now(),1,()=>.5);assert(!result.error,JSON.stringify(result));assert(b.kind==='shop'?(player.inventory.ration||0)===before+1:player.hunger>30);
 const recovered=recoverInteriorPosition(z.id,(b.x+2)*16+8,(b.y+2)*16+8);assert(recovered&&canStand(recovered.x,recovered.y,z.id));
}
console.log('PASS: '+off.length+' off-center trail gates, three enterable wayside shops/inns, buy/meal services, safe recovery for saved players.');
