import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import {worldLocations,zoneInfo,interiorDesign,interiorContainsTile,interiorLighting,interactions,canStand,recoverInteriorPosition,TILE} from '../shared/map.js';
import {populationFor} from '../shared/population.js';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {paintZone}=await import('../client/src/art.js');
const zones=worldLocations(),shapes=new Set(),styles=new Set(),strengths=new Set();let varied=0,recovered=0;
const point=(x,y)=>({x:x*TILE+8,y:y*TILE+12});
const key=(x,y)=>x+','+y;
const segment=(id,a,b)=>{for(let i=0;i<=8;i++)if(!canStand(a.x+(b.x-a.x)*i/8,a.y+(b.y-a.y)*i/8,id))return false;return true}
for(const {id} of zones){
 const d=interiorDesign(id);if(!d)continue;
 const lighting=interiorLighting(d);styles.add(lighting.style);strengths.add(lighting.strength);
 if(!d.shape||d.shape==='rectangle')continue;
 varied++;shapes.add(d.shape);
 let cut=0,nodes=new Map();
 for(let x=5;x<=34;x++)for(let y=5;y<=25;y++){
  const p=point(x,y);
  if(!interiorContainsTile(d,x,y)){
   cut++;assert(!canStand(p.x,p.y,id),id+' cutoff is traversable');
   const q=recoverInteriorPosition(id,p.x,p.y);assert(q&&canStand(q.x,q.y,id),id+' saved cutoff cannot recover');recovered++;
   // Recovery stays within the same room, to the closest available tile centre.
   const distance=Math.hypot(q.x-p.x,q.y-p.y);
   for(let a=5;a<=34;a++)for(let b=5;b<=25;b++){
    const t=point(a,b);if(Math.hypot(t.x-p.x,t.y-p.y)+1e-7<distance)assert(!canStand(t.x,t.y,id),id+' skipped closer recovery tile')
   }
  }else if(canStand(p.x,p.y,id))nodes.set(key(x,y),p)
 }
 assert(cut>=50,id+' footprint is only cosmetic');assert(nodes.size>250);
 const seen=new Set(['20,23']),queue=['20,23'];assert(nodes.has(queue[0]));
 while(queue.length){
  const k=queue.shift(),[x,y]=k.split(',').map(Number),a=nodes.get(k);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const k2=key(x+dx,y+dy),b=nodes.get(k2);
   if(b&&!seen.has(k2)&&segment(id,a,b)){seen.add(k2);queue.push(k2)}
  }
 }
 assert.equal(seen.size,nodes.size,id+' disconnected footprint');
 for(const q of interactions(id)){assert(canStand(q.x,q.y,id),id+' blocked exit '+q.id);assert(canStand(...q.arrival,q.destination),id+' broken destination arrival')}
 for(const other of zones)for(const q of interactions(other.id).filter(q=>q.destination===id))assert(canStand(...q.arrival,id),id+' blocked incoming arrival');
 for(const p of [d.service,...populationFor(id).caches,...populationFor(id).npcs.map(n=>n.segments[0].a)].filter(Boolean)){
  assert(canStand(p.x,p.y,id),id+' blocked interaction');assert(seen.has(key(Math.floor(p.x/TILE),Math.floor((p.y-.1)/TILE))),id+' disconnected interaction');
  assert.equal(recoverInteriorPosition(id,p.x,p.y),null,id+' legal coordinate changed')
 }
 for(const [x,y,w,h] of [...d.fixtures,...d.partitions])for(let tx=x;tx<x+w;tx++)for(let ty=y;ty<y+h;ty++)assert(interiorContainsTile(d,tx,ty),id+' fixture outside footprint');
}
assert(varied>=32&&shapes.size>=8&&styles.size>=6&&strengths.size>=4);
assert.equal(interiorLighting(interiorDesign('interior:frostfall:7')).style,'crystal-lantern');
assert.equal(interiorLighting(interiorDesign('interior:sunstone:4')).style,'brass-brazier');
assert.notEqual(interiorLighting(interiorDesign('interior:frostfall:7')).color,interiorLighting(interiorDesign('interior:sunstone:4')).color);
assert(interiorLighting(interiorDesign('interior:frostfall:4')).strength>interiorLighting(interiorDesign('story:frostfall:7:cellar')).strength);
for(const id of ['interior:emberhaven:0','interior:frostfall:2']){assert.equal(interiorDesign(id).layout,'nave');assert.equal(interiorDesign(id).shape,'rectangle')}
for(const id of ['story:highspire:2:spiral','story:sunstone:2:crypt','story:frostfall:7:cellar'])assert(!interiorDesign(id).shape);
for(const [id,x,y] of [['interior:highspire:10',440,396],['interior:juniper:2',392,332],['interior:gullrock:2',184,300]])assert.deepEqual(populationFor(id).caches.map(c=>[c.x,c.y]),[[x,y]]);
// Exercise every room painter, not just the layout model. Write a few actual
// pixel-art SVG renderings when requested for local visual QA.
for(const {id} of zones.filter(z=>zoneInfo(z.id).biome==='interior')){
 let points=[],draws=0,out=[];
 const ctx={fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));draws++;if(process.env.ART_QA)out.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+this.fillStyle+'"/>')},beginPath(){points=[]},moveTo(x,y){points.push([x,y])},lineTo(x,y){points.push([x,y])},closePath(){},fill(){assert(points.flat().every(Number.isFinite));draws++;if(process.env.ART_QA)out.push('<polygon points="'+points.map(p=>p.join(',')).join(' ')+'" fill="'+this.fillStyle+'"/>')}};
 paintZone(ctx,id);assert(draws>200,id+' empty rendering');
 if(process.env.ART_QA&&['interior:emberhaven:4','interior:frostfall:7','interior:sunstone:4','interior:verdant:0','interior:moonfen:3','interior:frostfall:5','interior:juniper:2','interior:sunstone:0'].includes(id))writeFileSync(process.env.ART_QA+'/'+id.replaceAll(':','-')+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">'+out.join('')+'</svg>');
}
console.log('PASS '+varied+' nonrectangular rooms, '+shapes.size+' footprints, '+recovered+' clipped saved-position recovery points, '+styles.size+' lamp types, '+strengths.size+' luminance profiles; all interior painters finite.');
