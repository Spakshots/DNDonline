import {interactions,zoneInfo,worldInteractions} from '/shared/map.js';
import {LAND_RIDES} from '/shared/land-transport.js';

export function knownAtlasPlaces(profile,current){
 const known=new Set([...(profile?.visited||[]),...(profile?.seenLocations||[]),profile?.zone,current].filter(id=>typeof id==='string'&&zoneInfo(id)));
 // Interior floors imply their own building and town but no unrelated place.
 const queue=[...known];
 for(let i=0;i<queue.length;i++){const z=zoneInfo(queue[i]);for(const id of [z?.parent,z?.floorParent])if(id&&zoneInfo(id)&&!known.has(id)){known.add(id);queue.push(id)}}
 return known;
}
function exploredRoutes(current,known,target=null){
 const map=new Map();if(!known.has(current))return map;
 const queue=[{id:current,path:[current],leg:null}];map.set(current,queue[0]);
 for(let i=0;i<queue.length;i++){
  const from=queue[i];
  const fast=worldInteractions(from.id).filter(g=>g.transport&&!g.disembark).flatMap(g=>{
   const ride=LAND_RIDES[g.destination];
   return ride&&known.has(ride.dest.zone)?[{...g,destination:ride.dest.zone,rideId:ride.id,rideName:ride.name,duration:ride.duration}]:[];
  });
  // The scenic ride is a real boarding interaction. Offer it only when both
  // endpoints are already known, and prefer it over a multi-zone walk.
  for(const exit of [...fast,...interactions(from.id)]){
   if(!known.has(exit.destination)||map.has(exit.destination))continue;
   const next={id:exit.destination,path:[...from.path,exit.destination],leg:from.leg||exit};
   map.set(next.id,next);if(next.id===target)return map;
   queue.push(next);
  }
 }
 return map;
}

export function exploredPath(current,target,known){
 return exploredRoutes(current,known,target).get(target)||null;
}
export function knownRouteDistances(profile,current){
 const known=knownAtlasPlaces(profile,current);
 return new Map([...exploredRoutes(current,known)].map(([id,path])=>[id,path.path.length-1]));
}
