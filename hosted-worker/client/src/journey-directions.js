// Explain alternate scenic travel without revealing unvisited destinations or
// treating a temporary ride as a DM teleport location.
import {LAND_RIDES} from '/shared/land-transport.js';
import {itineraryInteractions,zoneInfo,worldInteractions} from '/shared/map.js';
const label=(id,renamed)=>renamed[id]||zoneInfo(id)?.name||id;
function route(from,to,known){
 if(!from||!to)return null;if(from===to)return [];
 const queue=[[from,[]]],seen=new Set([from]);
 for(let i=0;i<queue.length;i++){const [id,path]=queue[i];for(const e of itineraryInteractions(id)){
  if(!known.has(e.destination)||seen.has(e.destination))continue;
  const next=[...path,e];if(e.destination===to)return next;seen.add(e.destination);queue.push([e.destination,next]);
 }}
 return null;
}
export function journeyGuide(kind,current,visible,renamed={}){
 const known=new Set(visible||[]);if(zoneInfo(current))known.add(current);
 const options=[];
 for(const origin of known)for(const gate of worldInteractions(origin)){
  const r=LAND_RIDES[gate.destination];if(!r||r.transport!==kind)continue;
  if(gate.trailEnd&&origin===r.origin.zone)continue; // use established stations first
  options.push({ride:origin===r.origin.zone?r:{...r,origin:{zone:origin,name:zoneInfo(origin).name,x:gate.x,y:gate.y}},path:route(current,origin,known)});
 }
 if(!options.length)return null;
 options.sort((a,b)=>(a.path?.length??Infinity)-(b.path?.length??Infinity));
 const {ride:r,path}=options[0],origin=r.origin;
 const x=origin.x<213?'western':origin.x>426?'eastern':'central',y=origin.y<160?'northern':origin.y>320?'southern':'middle';
 const area=x==='central'?y==='middle'?'central area':y+' side':y==='middle'?x+' side':(y==='northern'?'north':'south')+(x==='western'?'west':'east')+' corner';
 const name=r.name,station=label(origin.zone,renamed),dest=known.has(r.dest.zone)?label(r.dest.zone,renamed):null;
 const exact='Look for the marked station on the '+area+' of '+station+'.';
 const next=path===null?'Explore the connecting trails to reach this station. '+exact:path.length===0?'You are at the boarding location. '+exact:path.length?'Next: '+path[0].label.split(' → ')[0]+(path[0].direction?' ('+path[0].direction+' side)':'')+'. '+exact:'';
 return {name,station,stationZone:origin.zone,description:(dest?station+' → '+dest:station+' → unexplored destination')+' · '+r.duration/1000+'s '+(r.required?'required crossing. ':'ride. ')+next,here:current===origin.zone};
}
