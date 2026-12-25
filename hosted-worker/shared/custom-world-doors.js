import {clearWorldPath} from './campaign-world.js';
const dist=(a,b)=>Math.hypot((a.x-b.x)*640,(a.y-b.y)*440);
// Automatic entry only while walking toward the threshold. Arrivals spawn
// beside that same threshold and do not retrigger when walking away.
export function customAutoTransit(zone,room,previous,me){
 if(!zone||!previous||!me?.moving)return null;
 if(room){if(me.y>=.88&&Math.abs(me.x-.5)<.08&&me.y>previous.y)return {action:'door',label:'Exit '+room.name};return null}
 const candidates=[...zone.buildings.map(b=>({action:'door',id:b.id,label:'Enter '+b.name,point:b.door})),...zone.portals.map(p=>({action:'portal',id:p.id,label:'Travel to '+p.name,point:p}))];
 const match=candidates.filter(c=>dist(me,c.point)<14&&dist(previous,c.point)>dist(me,c.point)&&clearWorldPath(zone,me,c.point)).sort((a,b)=>dist(me,a.point)-dist(me,b.point))[0];return match?{action:match.action,id:match.id,label:match.label}:null
}
