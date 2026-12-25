import {zoneInfo,worldInteractions} from '/shared/map.js';
import {hikeProjectionFor,hikeDirection} from './hike-projection.js';
import {knownAtlasPlaces,exploredPath} from './known-atlas-routes.js';
import {knownServices} from './atlas-services.js';

const title=(id,names)=>names[id]||zoneInfo(id)?.name||id;
export function knownLocationRoute(profile,current,target,names={}){
 if(!profile||!zoneInfo(current)||!zoneInfo(target))return null;
 const known=knownAtlasPlaces(profile,current);
 if(!known.has(target))return null;
 const service=knownServices(profile,current,names).find(entry=>entry.id===target)||{id:target,name:title(target,names)};
 if(current===target)return {service,arrived:true,direction:'You are at '+service.name+'.',path:[current],remaining:0};
 const found=exploredPath(current,target,known),leg=found?.leg;
 if(!leg)return {service,arrived:false,available:false,direction:'No fully explored route yet. Explore the connecting trails.'};
 const z=zoneInfo(leg.destination),from=zoneInfo(current);
 const action=leg.disembark?'Disembark at '+title(leg.destination,names):leg.rideId?'Board '+leg.rideName+' to '+title(leg.destination,names)+' · '+leg.duration/1000+'s'+(leg.required?' · Required crossing':''):leg.stair?(names[leg.destination]?'Use stairs to '+title(leg.destination,names):leg.label):leg.ferry?(leg.destination.startsWith('ferry:')?'Board '+title(leg.destination,names):'Disembark at '+title(leg.destination,names)):z.biome==='interior'?'Enter '+title(leg.destination,names):from.biome==='interior'?'Leave '+title(current,names):'Take the path to '+title(leg.destination,names);
 // Directions on side-oblique hiking sequences should match the visible
 // controls rather than the underlying north/south coordinates.
 let side=leg.disembark?'when the ride arrives':leg.rideId?'marked station':leg.direction?leg.direction+' side':'';
 const projection=from.trail?hikeProjectionFor(from):null;
 if(projection&&leg.direction&&!leg.rideId){
  const facing={north:'up',south:'down',east:'right',west:'left'}[leg.direction],visual=hikeDirection(projection,facing);
  side=visual==='right'?'right along the ridge':visual==='left'?'left along the ridge':visual==='up'?'up across the ridge':'down across the ridge';
 }
 return {service,available:true,arrived:false,direction:action+(side?' · '+side:''),next:leg.destination,path:found.path,remaining:found.path.length-1,...(leg.rideId?{ride:leg.rideId,gate:{x:leg.x,y:leg.y}}:{})};
}
export function knownServiceRoute(profile,current,target,names={}){
 if(!knownServices(profile,current,names).some(entry=>entry.id===target))return null;
 return knownLocationRoute(profile,current,target,names);
}
export function routeStepSummary(route){
 if(!route?.available)return '';
 return route.remaining===1?'1 crossing remaining':route.remaining+' crossings remaining';
}
// This is a compass bearing to the next physical threshold, not a promise
// of a collision-free straight line. Restrict it to north-up town plans.
export function townBearing(from,to){
 if(!from||!to||![from.x,from.y,to.x,to.y].every(Number.isFinite))return null;
 const dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy);
 if(d<24)return 'near you';
 const dirs=['north','northeast','east','southeast','south','southwest','west','northwest'];
 return dirs[(Math.round(Math.atan2(dx,-dy)/(Math.PI/4))+8)%8]+' of you';
}
export function serviceRouteBearing(zone,route,pos){
 if(!zoneInfo(zone)?.streetIdentity||!route?.next||!pos)return null;
 const gate=route.gate||worldInteractions(zone).find(q=>q.destination===route.next);
 return townBearing(pos,gate);
}
export function setupServiceWaypoint({container,title:heading,details,close,profile,current,names,active,notify,onChange,position,scope=null,storage=null}){
 let target=null,owner=null,lastKey='',route=null,savedKey=null,loaded=false;
 const keyFor=p=>{const realm=scope?.();return p?.id&&typeof realm==='string'&&realm?'dnd-route:'+encodeURIComponent(realm)+':'+encodeURIComponent(p.id):null};
 function persist(id){
  if(!savedKey||!storage)return;try{if(id)storage.setItem(savedKey,id);else storage.removeItem(savedKey)}catch{}
 }
 function resetMemory(){target=null;owner=null;lastKey='';route=null;container.hidden=true}
 function clear(){persist(null);resetMemory();onChange?.()}
 function syncOwner(p){
  const key=keyFor(p);
  if(loaded&&key===savedKey)return;
  // A different campaign/character must never inherit another's waypoint.
  if(loaded&&savedKey!==key)resetMemory();
  loaded=true;savedKey=key;
  if(!key||!storage)return;
  try{const id=storage.getItem(key);if(typeof id==='string'&&zoneInfo(id)){target=id;owner=p.id;lastKey=''}}catch{}
 }
 function refresh(){
  const p=profile(),zone=current(),renamed=names();
  syncOwner(p);
  if(!target)return;
  if(!p||p.id!==owner){resetMemory();onChange?.();return}
  if(!active()){container.hidden=true;return}
  const key=JSON.stringify([target,zone,p.visited,p.seenLocations,renamed]);
  if(key!==lastKey){
   lastKey=key;route=knownLocationRoute(p,zone,target,renamed);
   if(!route){clear();return}
   if(route.arrived){const message='Arrived at '+route.service.name+'.';clear();notify?.(message);return}
   heading.textContent='Route · '+route.service.name;
  }
  if(!route){clear();return}
  const bearing=serviceRouteBearing(zone,route,position?.()),text=route.direction+(bearing?' · '+(route.ride?'Station ':route.next.startsWith('interior:')?'Door ':'Exit ')+bearing:'');
  const routeText=text+(route.remaining>1?' · '+routeStepSummary(route):'');if(details.textContent!==routeText)details.textContent=routeText;container.hidden=false;
 }
 close.onclick=clear;
 function pin(id){const p=profile(),route=knownLocationRoute(p,current(),id,names());if(!p?.id||!route?.available)return false;syncOwner(p);target=id;owner=p.id;lastKey='';persist(id);refresh();onChange?.();return true}
 return {pin,clear,refresh,getTarget:()=>target,getGate:()=>{const z=current();if(!target||!route?.available||route.path?.[0]!==z||container.hidden||!active())return null;const gate=route.gate||worldInteractions(z).find(q=>q.destination===route.next);return gate?{zone:z,x:gate.x,y:gate.y}:null}};
}
