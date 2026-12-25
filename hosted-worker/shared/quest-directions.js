import {itineraryInteractions,zoneInfo} from './map.js';

export function firstLeg(from,to,exits){
 if(!from||!to||from===to)return null;
 const queue=[[from,null]],seen=new Set([from]);
 for(let index=0;index<queue.length;index++){
  const [id,first]=queue[index];
  for(const option of exits(id)){
   if(!option?.destination||seen.has(option.destination))continue;
   const leg=first||option;
   if(option.destination===to)return leg;
   seen.add(option.destination);
   queue.push([option.destination,leg]);
  }
 }
 return null;
}
export function questDirections(from,to){
 if(!zoneInfo(from)||!zoneInfo(to))return 'No route is available from here.';
 if(from===to)return 'You are at this destination.';
 const leg=firstLeg(from,to,itineraryInteractions);
 return leg?'Next: '+leg.label.split(' → ')[0]+(leg.direction?' ('+leg.direction+' side)':'')+'.':'No route is available from here.';
}
export function customQuestDirections(world,from,room,to,targetRoom){
 const zones=new Map(world.zones.map(z=>[z.id,z])),z=zones.get(to);
 if(!z||targetRoom&&!z.buildings.some(b=>b.id===targetRoom))return 'This destination is no longer on the campaign map.';
 if(from===to&&room===targetRoom)return 'You are at this destination.';
 if(room)return 'Next: leave the current building.';
 if(from===to)return targetRoom?'Next: enter '+z.buildings.find(b=>b.id===targetRoom).name+'.':'You are at this destination.';
 const leg=firstLeg(from,to,id=>(zones.get(id)?.portals||[]).map(p=>({destination:p.destination,label:p.name})));
 return leg?'Next: follow '+leg.label+'.':'No route is available from here.';
}
