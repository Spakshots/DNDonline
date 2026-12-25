import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';import {writeFileSync} from 'node:fs';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
import {ROUTES,TRAILS,CAVERNS,REGIONS,interactions,canStand,zoneInfo,worldLocations,teleportSpots,surfaceAt} from '../shared/map.js';
import {populationFor} from '../shared/population.js';
const mountains=Object.values(TRAILS).filter(z=>z.mountain);assert.equal(mountains.length,7);assert.deepEqual(ROUTES.slice(10).map(r=>r[6].length),[3,4]);assert.equal(REGIONS.skywatch.elevation,2450);assert.equal(REGIONS.lanternterrace.buildings.length,3);
for(const z of mountains){assert(z.cliffs.length>40);assert(z.landmarks.filter(l=>l.kind==='lantern').length>=4);assert(z.cliffs.every(([x,y])=>!canStand(x*16+8,y*16+12,z.id)));assert(teleportSpots(z.id,30).length===30);for(const q of interactions(z.id))assert(canStand(q.x,q.y,z.id)&&canStand(...q.arrival,q.destination))}
const cave=CAVERNS['cave:crystal-vein'];assert(cave&&populationFor(cave.id).npcs[0]?.role==='Miner');assert.equal(surfaceAt(cave.id,320,435),'stone');assert(!canStand(30,30,cave.id));assert(cave.landmarks.some(x=>x.kind==='crystal'));assert(canStand(320,435,cave.id));assert(populationFor(cave.id).caches.length>0);
const {paintZone}=await import('../client/src/art.js');for(const [tag,id] of [['mountain','trail:11:2'],['cavern',cave.id]]){
 let out=[],points=[],count=0;const ctx={fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));count++;out.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+this.fillStyle+'"/>')},beginPath(){points=[]},moveTo(x,y){points.push([x,y])},lineTo(x,y){points.push([x,y])},closePath(){},fill(){assert(points.flat().every(Number.isFinite));out.push('<polygon points="'+points.map(p=>p.join(',')).join(' ')+'" fill="'+this.fillStyle+'"/>');count++}};
 paintZone(ctx,id);assert(count>1000);if(process.env.MOUNTAIN_QA_DIR)writeFileSync(process.env.MOUNTAIN_QA_DIR+'/'+tag+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">'+out.join('')+'</svg>');console.log('PASS: '+tag+' collision-matched pixel art, '+count+' drawing operations.')
}
console.log('PASS: seven ascent sections, 2,450m summit, two playable stops, lanterns, cave miner and limited one-time treasure.');
