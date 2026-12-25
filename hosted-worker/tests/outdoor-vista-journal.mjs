import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {OUTDOOR_VISTAS,WINDOW_VISTAS,VISTA_REWARD,vistaPoint,vistaNear,vistaEntries,vistaInteraction,observeVista}=await import('../shared/vista-journal.js');
const {canStand,interactions,worldInteractions,zoneInfo,COLS,ROWS,TILE}=await import('../shared/map.js');
const {newCharacter,awardXP}=await import('../shared/rules.js');
const {paintOutdoorVista}=await import('../client/src/outdoor-vista-art.js');
const {hikeProjectionFor,hikePoint}=await import('../client/src/hike-projection.js');
const {knownActivityEntries}=await import('../client/src/atlas-activities.js');
const p={...newCharacter('Fighter'),hp:10},other={...newCharacter('Fighter')},xp=p.xp;
const colors=new Set(),names=new Set();
for(const [id,v] of Object.entries(OUTDOOR_VISTAS)){
 const mark=vistaPoint(id);assert.deepEqual(mark,{x:v.x,y:v.y});assert(canStand(mark.x,mark.y,id));assert.notEqual(zoneInfo(id).biome,'interior');names.add(v.name);
 const gates=interactions(id).filter(q=>q.auto||q.direction),start=gates[0];assert(start);
 assert(worldInteractions(id).every(g=>Math.hypot(g.x-v.x,g.y-v.y)>42),'lookout away from competing travel interactions');
 const queue=[[start.x,start.y]],seen=new Set([start.x+','+start.y]);let reached=false;
 for(let i=0;i<queue.length;i++){const [x,y]=queue[i];if(Math.hypot(x-v.x,y-v.y)<18&&vistaNear({zone:id,x,y})){reached=true;break}
  for(const [dx,dy] of [[4,0],[-4,0],[0,4],[0,-4]]){const a=x+dx,b=y+dy,k=a+','+b;if(!seen.has(k)&&canStand(a,b,id)&&canStand(x+dx/2,y+dy/2,id)){seen.add(k);queue.push([a,b])}}
 }
 assert(reached,'outdoor lookout reachable from real gate: '+id);
 Object.assign(p,{zone:id,x:start.x,y:start.y,hp:10});assert(observeVista(p,awardXP).error);
 Object.assign(p,mark);assert(vistaNear(p)&&vistaInteraction(p));p.ghost=true;assert(observeVista(p,awardXP).error);p.ghost=false;p.hp=0;assert(observeVista(p,awardXP).error);p.hp=10;
 const first=observeVista(p,awardXP);assert.equal(first.reward,VISTA_REWARD);const x=p.xp;assert(observeVista(p,awardXP).replay);assert.equal(p.xp,x);assert(vistaInteraction(p).recorded);
 assert(knownActivityEntries(p,id,[id]).some(a=>a.name.includes(v.name)&&a.status==='Recorded'));
 assert(!knownActivityEntries(other,'emberhaven',['emberhaven']).some(a=>a.name.includes(v.name)));
 const pos=hikePoint(hikeProjectionFor(id),mark.x,mark.y),ops=[],g={fillStyle(c,a){ops.push(['color',c,a]);assert(Number.isFinite(c)&&a>=0&&a<=1)},fillRect(x,y,w,h){ops.push([x,y,w,h]);assert([x,y,w,h].every(Number.isFinite)&&w>0&&h>0)}};
 paintOutdoorVista(g,pos,v.kind,'night',1200,false,false);const old=JSON.stringify(ops);colors.add(JSON.stringify(ops.filter(o=>o[0]==='color').map(o=>o[1])));ops.length=0;paintOutdoorVista(g,pos,v.kind,'night',1200,false,true);assert.notEqual(JSON.stringify(ops),old);
}
assert.equal(names.size,13);assert.equal(colors.size,13);assert.equal(vistaEntries(p).length,13);assert.equal(p.xp,xp+13*VISTA_REWARD);assert.deepEqual(vistaEntries(other),[]);
console.log('PASS thirteen distinct safe outdoor lookouts reachable from gates, private one-time XP, ghost/dead/remote denial, accessible art and discovered atlas guidance.');
const {paintVistaPostcard}=await import('../client/src/outdoor-vista-art.js');
const panoramas=new Set();
const canvas=()=>{const commands=[];return {commands,fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));commands.push([this.fillStyle,x,y,w,h])},beginPath(){commands.push('begin')},moveTo(x,y){assert([x,y].every(Number.isFinite));commands.push([x,y])},lineTo(x,y){assert([x,y].every(Number.isFinite));commands.push([x,y])},closePath(){commands.push('close')},fill(){commands.push(this.fillStyle)}}};
for(const v of Object.values(OUTDOOR_VISTAS)){const day=canvas(),night=canvas();paintVistaPostcard(day,v.kind,'day');paintVistaPostcard(night,v.kind,'night');panoramas.add(JSON.stringify(day.commands));assert.notDeepEqual(day.commands,night.commands);assert(day.commands.length>50)}
assert.equal(panoramas.size,13);
for(const v of Object.values(WINDOW_VISTAS)){const day=canvas(),night=canvas();paintVistaPostcard(day,v.kind,'day');paintVistaPostcard(night,v.kind,'night');panoramas.add(JSON.stringify(day.commands));assert.notDeepEqual(day.commands,night.commands);assert(day.commands.length>50);
 for(const [col,x,y,w,h] of day.commands){assert(x>=0&&y>=0&&x+w<=240&&y+h<=96,'uniformly scaled window card stays inside its frame')}}
assert.equal(panoramas.size,23);
console.log('PASS: twenty-three distinct outdoor and window panorama illustrations with day/night and contained aspect-preserving window art.');
