import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {LAND_RIDES,LAND_RIDE_SEAT,landRideProgress,landRideExitReady,LAND_RIDE_DOCK_BUFFER} from '../shared/land-transport.js';
import {interactions,worldInteractions,closestInteraction,findInteraction,canStand,recoverInteriorPosition,worldLocations} from '../shared/map.js';
import {populationFor} from '../shared/population.js';
import {freshRealm,realmEvent} from '../worker/realm.js';
import {localClimate,DEFAULT_ENVIRONMENT} from '../shared/environment.js';
import {localeSamples} from '../client/src/locale-audio.js';
import {paintLandRideFrame,rideCameraZoom} from '../client/src/land-transport-art.js';
import {journeyLandmarkCaption} from '../client/src/land-journey-scenes.js';
assert(localClimate(DEFAULT_ENVIRONMENT,LAND_RIDES['ride:punt:0']).localeLayers.includes('marsh-punt'));
assert.deepEqual(localClimate({...DEFAULT_ENVIRONMENT,ambient:'off'},LAND_RIDES['ride:punt:0']).localeLayers,[]);
assert(localClimate(DEFAULT_ENVIRONMENT,LAND_RIDES['ride:gondola:0']).localeLayers.includes('cloudbreak-ropeway'));
assert.deepEqual(localClimate({...DEFAULT_ENVIRONMENT,ambient:'off'},LAND_RIDES['ride:gondola:0']).localeLayers,[]);
assert(localClimate(DEFAULT_ENVIRONMENT,LAND_RIDES['ride:minecart:0']).localeLayers.includes('crystal-minecart'));
assert.equal(localClimate(DEFAULT_ENVIRONMENT,LAND_RIDES['ride:minecart:0']).weather,'clear');
assert.deepEqual(localClimate({...DEFAULT_ENVIRONMENT,ambient:'off'},LAND_RIDES['ride:minecart:0']).localeLayers,[]);
assert.equal(localClimate(DEFAULT_ENVIRONMENT,LAND_RIDES['ride:sailcart:0']).ambient,'desert');assert(!localClimate(DEFAULT_ENVIRONMENT,LAND_RIDES['ride:sailcart:0']).localeLayers.includes('dunewind-sailcart'));assert.equal(LAND_RIDES['ride:sailcart:0'].presentation,'camel');
assert.deepEqual(localClimate({...DEFAULT_ENVIRONMENT,ambient:'off'},LAND_RIDES['ride:sailcart:0']).localeLayers,[]);
const sailSound=localeSamples('dunewind-sailcart',8000);assert.equal(sailSound.length,37*8000);assert(sailSound.every(n=>Number.isFinite(n)&&Math.abs(n)<=1));
const ropeSound=localeSamples('cloudbreak-ropeway',8000);assert.equal(ropeSound.length,41*8000);assert(ropeSound.every(n=>Number.isFinite(n)&&Math.abs(n)<=1));
const puntSound=localeSamples('marsh-punt',8000);assert.equal(puntSound.length,47*8000);assert(puntSound.every(n=>Number.isFinite(n)&&Math.abs(n)<=1));
const s=freshRealm(),session={client_id:'p',dm:false,campaign_id:'transport-fixture',host_id:'dm'},live=new Set(['p','friend']);let now=Date.now();
const event=(name,data,seconds=0)=>realmEvent(s,session,name,data,null,live,now+=seconds);
assert(event('join',{name:'Traveler',race:0}).changed);const p=s.players.p;
for(const ride of Object.values(LAND_RIDES)){
 const gate=worldInteractions(ride.origin.zone).find(q=>q.destination===ride.id);
 assert(gate&&!gate.auto&&gate.transport);
 assert(!interactions(ride.origin.zone).some(q=>q.destination===ride.id),'old anchor generation unchanged');
 assert.equal(closestInteraction(ride.origin.zone,gate.x,gate.y).id,gate.id);
 assert(canStand(gate.x,gate.y,ride.origin.zone));assert(canStand(...gate.arrival,ride.id));
 assert(canStand(ride.dest.x,ride.dest.y,ride.dest.zone));assert(!canStand(12,12,ride.id));
 // Check the signed station can actually be approached from the old road gate.
 const old=interactions(ride.origin.zone,{legacy:true}).filter(q=>q.auto&&q.direction).sort((a,b)=>Math.hypot(a.x-gate.x,a.y-gate.y)-Math.hypot(b.x-gate.x,b.y-gate.y))[0];
 if(['gondola','sailcart','minecart'].includes(ride.transport)){
  // A winding alpine path need not be a straight diagonal; confirm a real
  // continuous tile route from the existing entrance to the marked station.
  const queue=[[old.x,old.y]],seen=new Set([old.x+','+old.y]);let reached=false;
  for(let i=0;i<queue.length;i++){const [x,y]=queue[i];if(Math.hypot(x-gate.x,y-gate.y)<9){reached=true;break;}
   for(const [dx,dy] of [[8,0],[-8,0],[0,8],[0,-8]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(!seen.has(k)&&canStand(nx,ny,ride.origin.zone)&&canStand(x+dx/2,y+dy/2,ride.origin.zone)){seen.add(k);queue.push([nx,ny])}}
  }assert(reached,ride.id+' has a physically reachable station');
 }else for(let j=0;j<=20;j++){let f=j/20;assert(canStand(old.x*(1-f)+gate.x*f,old.y*(1-f)+gate.y*f,ride.origin.zone),ride.id+' station approach blocked')}
 assert(!worldLocations().some(z=>z.id===ride.id),'no DM teleport or objective shortcuts into temporary transit');
 assert.deepEqual(populationFor(ride.id),{npcs:[],caches:[]});
 Object.assign(p,{zone:ride.origin.zone,x:320,y:360,ghost:false,hp:10});delete p.ferryTransit;
 assert.match(event('interact',{id:gate.id}).ack.error,/Move closer/);
 Object.assign(p,{x:gate.x,y:gate.y,ghost:true});assert.match(event('interact',{id:gate.id}).ack.error,/living adventurer/);p.ghost=false;
 p.hp=0;assert(event('interact',{id:gate.id}).ack.error);p.hp=10;
 s.board.round=1;assert.match(event('interact',{id:gate.id}).ack.error,/Finish combat/);s.board.round=0;
 // Actual server handler starts a timed journey with no boarding XP or cache.
 const xp=p.xp,visitCount=p.visited.length,revision=p.travelRevision,boarding=event('interact',{id:gate.id,travelRevision:revision});
 assert.equal(boarding.ack.player.zone,ride.id);assert.deepEqual([p.x,p.y],LAND_RIDE_SEAT);assert.equal(p.xp,xp);assert.equal(p.visited.length,visitCount);assert.equal(p.travelRevision,revision+1);
 assert.equal(p.ferryTransit.arriveAt,now+ride.duration);
 assert(landRideProgress(p,now).remaining>0);
 assert(event('move',{zone:ride.id,x:330,y:244,facing:'right'}).ack.error);
 assert(event('interact',{id:'gate:east'}).ack.error);
 assert(event('board-enter',{}).ack.error);
 assert(event('custom-world',{action:'enter'}).ack.error);
 assert.match(event('interact',{id:'ride:disembark'}).ack.error,/Still travelling/);
 // Reload persisted transit state and verify client cannot supply a new clock.
 const saved=JSON.parse(JSON.stringify(p));Object.assign(p,saved);const arrive=p.ferryTransit.arriveAt;
 now=arrive-1;assert(event('interact',{id:'ride:disembark',now:arrive+123456}).ack.error);
 assert.equal(landRideProgress(p,now).remaining,1);
 now=arrive;assert.equal(landRideProgress(p,now).remaining,0);assert(!landRideExitReady(p,now));assert(!landRideExitReady(p,now+LAND_RIDE_DOCK_BUFFER-1));assert(landRideExitReady(p,now+LAND_RIDE_DOCK_BUFFER));
 assert(event('interact',{id:'ride:disembark',travelRevision:revision}).ack.error);
 const exit=event('interact',{id:'ride:disembark',travelRevision:p.travelRevision});assert.equal(exit.ack.player.zone,ride.dest.zone);
 assert.deepEqual([p.x,p.y],[ride.dest.x,ride.dest.y]);assert(!p.ferryTransit);
 assert(!p.visited.includes(ride.id));
 assert(event('interact',{id:'ride:disembark'}).ack.error);
 // An invalid saved ride cannot exit ahead; recovery leads only to origin.
 Object.assign(p,{zone:ride.id,x:320,y:244});delete p.ferryTransit;assert(landRideExitReady(p,now));
 assert.deepEqual(recoverInteriorPosition(ride.id,90,90),{x:320,y:244});
 assert.equal(event('interact',{id:'ride:disembark'}).ack.player.zone,ride.origin.zone);
}
for(const kind of ['sled','camel','punt','gondola','sailcart','minecart']){
 let frames=[];
 for(const fraction of [0,.35,.95,1]){let draws=[];const c={fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));assert(w>=0&&h>=0);draws.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+this.fillStyle+'"/>')}};
 paintLandRideFrame(c,kind,fraction,fraction*2000);assert(draws.length>250);frames.push(draws.join(''));
 if(process.env.ART_QA){mkdirSync(process.env.ART_QA,{recursive:true});writeFileSync(process.env.ART_QA+'/'+kind+'-'+fraction+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">'+frames.at(-1)+'</svg>')}
 }assert.equal(new Set(frames).size,4);
}
const phaseArts=new Set();for(const phase of ['morning','day','evening','night']){const a=[];paintLandRideFrame({fillStyle:'',fillRect(...q){a.push([this.fillStyle,...q])}},'gondola',.4,6000,false,phase,false);phaseArts.add(JSON.stringify(a))}
assert.equal(phaseArts.size,4);
const sailArts=new Set();for(const phase of ['morning','day','evening','night'])for(const reverse of [true,false]){const a=[];paintLandRideFrame({fillStyle:'',fillRect(...q){a.push([this.fillStyle,...q])}},'sailcart',.4,6000,false,phase,reverse);sailArts.add(JSON.stringify(a))}assert.equal(sailArts.size,8);
assert.equal(rideCameraZoom('camel',1200,780),Math.min(3,1200/440,780/280));
assert(rideCameraZoom('camel',390,844)*480>580,'portrait ride shows more scene height');
assert(390/rideCameraZoom('sled',390,844)>=390,'sled keeps wider team framing');
assert(rideCameraZoom('camel',360,640)*480<=640,'small phone scene does not overzoom');
const camelFrames=new Set();for(const route of ['ride:camel:0','ride:sailcart:0'])for(const reverse of [false,true]){const a=[];paintLandRideFrame({fillStyle:'',fillRect(...q){assert(q.every(Number.isFinite));assert(q[2]>=0&&q[3]>=0);a.push([this.fillStyle,...q])}},'camel',.51,6000,false,'day',reverse,route);camelFrames.add(JSON.stringify(a))}assert.equal(camelFrames.size,4,'camel and mandatory dune crossing render distinct reversible scenes');
assert.equal(journeyLandmarkCaption('camel',.5,'ride:sailcart:0'),'Copperwind Dunes');assert.equal(journeyLandmarkCaption('camel',.5,'ride:camel:0'),'The Buried Gate of Kings');
console.log('PASS twelve signed travel directions, safe old-road approaches, actual timed server boarding/disembark, no early/client-clock/replay/remote movement exploits or boarding XP, reload/recovery, animated sled/caravan/punt/gondola/sailcart/minecart art.');
