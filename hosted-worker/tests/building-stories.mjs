import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import {zoneInfo,worldLocations,interactions,canStand,interiorServicePoint,teleportSpots,roomFloorLabel,recoverInteriorPosition} from '../shared/map.js';
import {populationFor} from '../shared/population.js';
import {questDirections} from '../shared/quest-directions.js';
import {newCharacter,explore} from '../shared/rules.js';
import {freshRealm,realmEvent} from '../worker/realm.js';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {paintZone}=await import('../client/src/art.js');
const rooms=worldLocations().filter(z=>z.id.startsWith('story:'));assert.equal(rooms.filter(z=>!zoneInfo(z.id).storyExpansion).length,12);assert(rooms.filter(z=>zoneInfo(z.id).storyExpansion).length>=16);
const grid=(x,y)=>[Math.floor(x/16),Math.floor((y-.1)/16)],coord=([x,y])=>[x*16+8,y*16+12],key=p=>p.join(',');
function path(zone,start,end){
 const a=grid(...start),b=grid(...end),q=[a],prev=new Map([[key(a),null]]);
 for(const z of q){if(key(z)===key(b))break;for(const p of [[z[0]-1,z[1]],[z[0]+1,z[1]],[z[0],z[1]-1],[z[0],z[1]+1]])if(!prev.has(key(p))&&canStand(...coord(p),zone)){prev.set(key(p),z);q.push(p)}}
 assert(prev.has(key(b)),zone+' unreachable '+end);
 const out=[];for(let p=b;p;p=prev.get(key(p)))out.unshift(coord(p));return out;
}
let totalGates=0;
for(const z of rooms){
 const info=zoneInfo(z.id),gates=interactions(z.id),anchor=teleportSpots(z.id,1)[0];assert(gates.length&&info.story);totalGates+=gates.length;
 for(const g of gates){assert(canStand(g.x,g.y,z.id));assert(canStand(...g.arrival,g.destination));const r=interactions(g.destination).find(x=>x.destination===z.id);assert(r&&r.stair);assert(canStand(...r.arrival,z.id));path(z.id,r.arrival,[g.x,g.y]);path(g.destination,g.arrival,[r.x,r.y]);assert(questDirections(g.destination,z.id).startsWith('Next:'))}
 const pop=populationFor(z.id),service=interiorServicePoint(z.id);if(service){assert(canStand(service.x,service.y,z.id));path(z.id,[anchor.x,anchor.y],[service.x,service.y]);assert.equal(pop.npcs.length,1)}else assert.equal(pop.npcs.length,0);
 for(const c of pop.caches){assert(canStand(c.x,c.y,z.id));path(z.id,[anchor.x,anchor.y],[c.x,c.y]);assert(!Object.keys(c.reward).some(k=>k.endsWith(':mythic')))}
 let out=[],pts=[],count=0;
 const ctx={fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));count++;out.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+this.fillStyle+'"/>')},beginPath(){pts=[]},moveTo(x,y){pts.push([x,y])},lineTo(x,y){pts.push([x,y])},closePath(){},fill(){assert(pts.flat().every(Number.isFinite));out.push('<polygon points="'+pts.map(p=>p.join(',')).join(' ')+'" fill="'+this.fillStyle+'"/>');count++}};
 paintZone(ctx,z.id);assert(count>100);
 if(process.env.ART_QA)writeFileSync(process.env.ART_QA+'/'+z.id.replaceAll(':','-')+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">'+out.join('')+'</svg>');
}
const spiral='story:highspire:2:spiral',upper='story:highspire:2:upper',ground='interior:highspire:2',up=interactions(spiral).find(g=>g.destination===upper),distance=path(spiral,[320,380],[up.x,up.y]).length;
assert(distance>=55,'Spiral shortcut: '+distance);assert(!canStand(320,344,spiral));
const char=newCharacter('Fighter');assert.equal(explore(char,upper),'New room discovered');assert.equal(char.xp,0);assert.equal(explore(char,upper),null);assert.equal(explore(char,spiral),null);
for(const id of ['story:highspire:2:dungeon','story:sunstone:2:crypt'])assert(populationFor(id).caches.length);
const s=freshRealm(),session={client_id:'p',dm:false,campaign_id:'fixture',host_id:'dm'},live=new Set(['p']);let now=Date.now();
const e=(event,data)=>realmEvent(s,session,event,data,null,live,now+=180);
assert(e('join',{name:'Climber',race:0}).changed);
const p=s.players.p;Object.assign(p,{zone:ground,x:320,y:380});
function walk(goal){for(const [x,y] of path(p.zone,[p.x,p.y],goal)){const r=e('move',{x,y,zone:p.zone,facing:'up',moving:true});assert(!r.ack.error,r.ack.error)}}
function take(destination){const g=interactions(p.zone).find(g=>g.destination===destination);walk([g.x,g.y]);assert.equal(e('interact',{id:g.id}).ack.player.zone,destination)}
take(spiral);assert(e('interact',{id:up.id}).ack.error);take(upper);take(spiral);take(ground);take('story:highspire:2:dungeon');take(ground);

// Exercise the new authored vertical links with the real realm movement and
// interaction handler; no administrative teleport is used between floors.
const expansion=rooms.filter(z=>zoneInfo(z.id).storyExpansion);
assert.equal(expansion.length,20);
const groundBuildings=new Set(),floorStyles=new Set(),positive=[],negative=[];
for(const {id} of expansion){
 const info=zoneInfo(id),gates=interactions(id),back=gates.find(g=>g.destination===info.floorParent);
 assert(back,id+' lacks its actual parent staircase');
 assert.equal(back.levelDelta,(zoneInfo(back.destination).floorLevel||0)-info.floorLevel);
 assert.notEqual(back.levelDelta,0);assert.equal(Math.abs(back.levelDelta),1);
 const arrive=interactions(back.destination).find(g=>g.destination===id);assert(arrive);assert.equal(arrive.levelDelta,-back.levelDelta);
 assert(roomFloorLabel(info).includes(info.floorLevel>0?'Upper floor':'Lower floor'));
 assert.equal(recoverInteriorPosition(id,...arrive.arrival),null);
 floorStyles.add(info.storyStyle);(info.floorLevel>0?positive:negative).push(id);
 if(info.floorParent.startsWith('interior:'))groundBuildings.add(info.floorParent);
 // On an actual floor the guardian movement validator accepts every
 // route between reciprocal stairs, including nonrectangular cutaways.
 const parent=back.destination;Object.assign(p,{zone:parent,x:arrive.x,y:arrive.y+16});
 if(!canStand(p.x,p.y,p.zone))Object.assign(p,{x:arrive.x,y:arrive.y});
 take(id);assert.equal(p.zone,id);assert.equal(recoverInteriorPosition(id,p.x,p.y),null);take(parent);assert.equal(p.zone,parent);
}
assert(groundBuildings.size>=14&&floorStyles.size===expansion.length&&positive.length>=8&&negative.length>=7);
const tower='interior:moonfen:3',herbarium='story:moonfen:3:loft',spire='story:moonfen:3:spire',root='story:moonfen:3:rootcellar';
Object.assign(p,{zone:tower,x:320,y:380});assert(e('interact',{id:'stairs:'+spire}).ack.error);
take(herbarium);take(spire);take(herbarium);take(tower);take(root);take(tower);
assert.equal(p.zone,tower);assert.equal(zoneInfo(spire).floorLevel,2);assert.equal(zoneInfo(root).floorLevel,-1);
assert(questDirections(tower,spire).includes('Climb to Herbarium'));
assert(expansion.filter(x=>populationFor(x.id).caches.length).every(x=>zoneInfo(x.id).storyLoot));
const prism='story:sunstone:3:upper';assert.equal(zoneInfo(prism).storyStyle,'prism-gallery');
assert.equal(zoneInfo(prism).floorParent,'interior:sunstone:3');assert.equal(interiorServicePoint(prism),null);assert.equal(populationFor(prism).caches.length,0);
assert.equal(zoneInfo('story:moonfen:3:spire').storyIndex,28);assert.equal(zoneInfo(prism).storyIndex,29);
const underroot='story:moonfen:7:underroot';assert.equal(zoneInfo(underroot).floorParent,'interior:moonfen:7');assert.equal(zoneInfo(underroot).floorLevel,-1);assert.equal(populationFor(underroot).caches.length,0);
const belfry='story:emberhaven:0:belfry';assert.equal(zoneInfo(belfry).storyIndex,31);assert.equal(zoneInfo(belfry).floorParent,'interior:emberhaven:0');assert.equal(zoneInfo(belfry).floorLevel,1);assert.equal(populationFor(belfry).caches.length,0);assert.equal(interiorServicePoint(belfry),null);
console.log('PASS: '+expansion.length+' authored floors, '+groundBuildings.size+' expanded buildings, '+positive.length+' upper and '+negative.length+' lower rooms; real movement through every reciprocal staircase and nested Moonwatch Spire with no shortcut.');
console.log('PASS: '+rooms.length+' story rooms, '+totalGates+' safe reciprocal gates, actual winding stair path '+distance+' tiles, distinct art/services/rare caches, complete real movement through all four castle levels without a teleport shortcut.');
