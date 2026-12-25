// Chartered land transport uses direction-specific temporary scenes rather than
// granting clients a teleport. Two signed boarding terminals per route remain
// ordinary reachable world points; designated mandatory crossings also board
// at the former walking gate. Historic ride IDs and passport keys survive.
const landRouteSpecs=[
 {kind:'minecart',name:'Crystal Vein Minecart',biome:'cave',duration:18000,ends:[{zone:'trail:10:1',name:'Crystal Ledge',x:232,y:152},{zone:'lanternterrace',name:'Lantern Terrace',x:312,y:328}]},
 {kind:'sled',name:'Frostwind Dog Sled',required:true,biome:'snow',duration:16000,ends:[{zone:'frostfall',name:'Frostfall',x:88,y:232},{zone:'trail:3:2',name:'Glacier Foot',x:552,y:152}]},
 {kind:'camel',name:'Dustwind Camel Caravan',biome:'desert',duration:22000,ends:[{zone:'sunstone',name:'Sunstone',x:552,y:232},{zone:'trail:8:2',name:'Dustwind Flats',x:88,y:120}]},
 {kind:'punt',name:'Moonfen Lantern Punt',biome:'swamp',duration:19000,ends:[{zone:'moonfen',name:'Moonfen',x:392,y:252},{zone:'trail:2:1',name:'Reedwater Brook',x:440,y:252}]},
 {kind:'sailcart',name:'Dunewind Camel Crossing',presentation:'camel',required:true,biome:'desert',duration:17000,ends:[{zone:'trail:8',name:'Golden Dunes',x:392,y:260},{zone:'trail:8:1',name:'Copper Oasis',x:216,y:292}]},
 {kind:'gondola',name:'Cloudbreak Ropeway',required:true,biome:'snow',duration:23000,ends:[{zone:'trail:11:1',name:'Silver Snowsteps',x:400,y:288},{zone:'trail:11:2',name:'Cloudbreak Ridge',x:368,y:144}]}
];
export const LAND_RIDES=Object.fromEntries(landRouteSpecs.flatMap(route=>route.ends.map((origin,i)=>{
 const dest=route.ends[1-i],id='ride:'+route.kind+':'+i;
 return [id,{id,name:route.name,subtitle:origin.name+' → '+dest.name,biome:route.biome,transport:route.kind,presentation:route.presentation||route.kind,required:!!route.required,origin,dest,duration:route.duration,trees:[],buildings:[],props:[],landmarks:[],paths:[[19,14,2,3]],water:[],bridges:[]}];
})));
export const LAND_RIDE_SEAT=[320,244];
// The two required crossings use the same existing timed transport records.
// A route-end boarding marker provides an intuitive continuation even if an
// adventurer walks past the original station; it never grants an instant jump.
export function requiredRideBetween(from,to){
 // The sled spans the two walking sections between Glacier Foot and
 // Frostfall. Keep Frostpine Ridge reachable from Glacier Foot as a spur,
 // and board at its far end too. Every crossing into Frostfall on this
 // route takes the sled, and no legacy trail or rider ID is removed.
 if(from==='frostfall'&&to==='trail:3:3')return LAND_RIDES['ride:sled:0'];
 if(from==='trail:3:3'&&to==='frostfall')return LAND_RIDES['ride:sled:1'];
 return Object.values(LAND_RIDES).find(r=>r.required&&r.origin.zone===from&&r.dest.zone===to)||null;
}
export function requiredRideGate(ride,gate,zone=ride.origin.zone){
 const normal=landRideInteractions(ride.origin.zone).find(q=>q.destination===ride.id);
 return {...normal,id:normal.id+':trail-end',x:gate.x,y:gate.y,direction:gate.direction,auto:true,trailEnd:true,approachZone:zone};
}
export function landRideInteractions(zone){
 const ride=LAND_RIDES[zone];
 if(ride)return [{id:'ride:disembark',label:'Disembark at '+ride.dest.name,x:LAND_RIDE_SEAT[0],y:LAND_RIDE_SEAT[1],destination:ride.dest.zone,arrival:[ride.dest.x,ride.dest.y],direction:'east',auto:false,transport:ride.transport,presentation:ride.presentation,required:ride.required,disembark:true}];
 return Object.values(LAND_RIDES).filter(r=>r.origin.zone===zone).map(r=>({id:'board:'+r.id,label:(r.transport==='sled'?'Board dog sled':r.transport==='punt'?'Board lantern punt':r.transport==='gondola'?'Board Cloudbreak gondola':r.transport==='sailcart'?'Join Dunewind camel crossing':r.transport==='minecart'?'Board crystal minecart':'Join camel caravan')+' → '+r.dest.name,x:r.origin.x,y:r.origin.y,destination:r.id,arrival:LAND_RIDE_SEAT,direction:'east',auto:false,transport:r.transport,presentation:r.presentation,required:r.required,expansion:true}));
}
export function landRideProgress(p,now){
 const ride=LAND_RIDES[p?.zone];if(!ride)return null;
 const trip=p.ferryTransit,ridge=ride.id==='ride:sled:1'&&trip?.origin==='trail:3:3',activeRide=ridge?{...ride,origin:{zone:'trail:3:3',name:'Frostpine Ridge',x:614,y:232},subtitle:'Frostpine Ridge → '+ride.dest.name}:ride,valid=trip?.zone===ride.id&&trip.origin===activeRide.origin.zone&&Number.isFinite(trip.departAt)&&Number.isFinite(trip.arriveAt)&&trip.arriveAt-trip.departAt===ride.duration;
 const fraction=valid?Math.min(1,Math.max(0,(now-trip.departAt)/ride.duration)):1;
 return {ride:activeRide,fraction,remaining:valid?Math.max(0,Math.ceil((trip.arriveAt-now)/1000)):0,valid};
}
// A short presentation-only buffer lets the server clock cross the actual
// arrival threshold before the visible disembark button lights up. Recovery
// from incomplete transit records remains immediate. Server permission still
// depends on its authoritative arrival time, never this display helper.
export const LAND_RIDE_DOCK_BUFFER=250;
export function landRideExitReady(p,now){const r=landRideProgress(p,now);return !!r&&(!r.valid||now>=p.ferryTransit.arriveAt+LAND_RIDE_DOCK_BUFFER)}
// Reuse the existing in-transit state flag so encounters, companion purchases
// and world placement already refuse riders. Only server time controls arrival.
export function landRideTransition(p,q,now){
 const entering=LAND_RIDES[q.destination],leaving=LAND_RIDES[p.zone];
 if(entering){
  const validOrigin=p.zone===entering.origin.zone||(entering.id==='ride:sled:1'&&q.trailEnd&&q.approachZone==='trail:3:3'&&p.zone==='trail:3:3');
  if(!validOrigin||(q.id!=='board:'+entering.id&&!(entering.required&&q.trailEnd&&q.id==='board:'+entering.id+':trail-end'))||p.ghost||!(p.hp>0)||p.ferryTransit)return {error:'Only a living adventurer at the boarding post may travel.'};
  p.ferryTransit={zone:entering.id,origin:p.zone,departAt:now,arriveAt:now+entering.duration};return {ok:true,boarding:true};
 }
 if(!leaving)return null;
 if(q.id!=='ride:disembark'||q.destination!==leaving.dest.zone)return {error:'Choose the disembark point.'};
 const progress=landRideProgress(p,now);
 if(progress.remaining>0)return {error:'Still travelling. Arrival in '+progress.remaining+'s.'};
 delete p.ferryTransit;
 // Missing or inconsistent saved metadata can never grant a shortcut: return
 // the traveler to the original safe post, not the route destination.
 return {ok:true,disembark:true,completedTransport:progress.valid?leaving.transport:null,recovery:!progress.valid?{zone:progress.ride.origin.zone,arrival:[progress.ride.origin.x,progress.ride.origin.y]}:null};
}

// The passport is a personal, permanent record of legitimately completed rides.
// Returning on the same route never grants a second stamp or XP.
export const PASSPORT_STAMP_XP=30, PASSPORT_COMPLETE_XP=120;
const stampKinds=new Set(landRouteSpecs.map(r=>r.kind));
export function journeyStamps(p){
 return [...new Set((Array.isArray(p?.journeyStamps)?p.journeyStamps:[]).filter(k=>stampKinds.has(k)))];
}
export function recordJourneyStamp(p,kind,awardXP){
 if(!p||p.ghost||!(p.hp>0)||!stampKinds.has(kind))return null;
 const stamps=journeyStamps(p);if(stamps.includes(kind))return null;
 p.journeyStamps=[...stamps,kind];
 const complete=p.journeyStamps.length===stampKinds.size,reward=PASSPORT_STAMP_XP+(complete?PASSPORT_COMPLETE_XP:0);
 awardXP(p,reward);
 const route=landRouteSpecs.find(r=>r.kind===kind);
 return {kind,name:route.name,count:p.journeyStamps.length,total:stampKinds.size,reward,complete,
  message:complete?'Wayfarer passport complete! All six journeys recorded · +'+reward+' XP':route.name+' passport stamp · '+p.journeyStamps.length+'/'+stampKinds.size+' · +'+reward+' XP'};
}
