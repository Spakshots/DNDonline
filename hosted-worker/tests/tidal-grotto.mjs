import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
import {canStand,interactions,findInteraction,zoneInfo,teleportSpots,worldLocations,surfaceAt,gullrockBeachTile} from '../shared/map.js';
import {populationFor} from '../shared/population.js';
import {localClimate,DEFAULT_ENVIRONMENT} from '../shared/environment.js';
import {localeSamples} from '../client/src/locale-audio.js';
const id='cave:tidal-grotto',z=zoneInfo(id),entry=interactions('gullrock').find(q=>q.destination===id),exit=interactions(id)[0];
assert(z.cave&&z.caveStyle==='tidal');assert(canStand(entry.x,entry.y,'gullrock'));assert(canStand(...entry.arrival,id));assert(canStand(...exit.arrival,'gullrock'));assert(!findInteraction('gullrock',entry.id,320,430));assert(findInteraction('gullrock',entry.id,entry.x,entry.y));
assert(worldLocations().some(q=>q.id===id));assert.equal(teleportSpots(id,30).length,30);
for(const [x,y,w,h] of z.water)for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)assert(!canStand(xx*16+8,yy*16+12,id),'swimming exploit');
assert.equal(populationFor('gullrock').caches[0].id,'cache:gullrock:1'); assert.deepEqual([populationFor('gullrock').caches[0].x,populationFor('gullrock').caches[0].y],[216,172]);assert.equal(populationFor(id).npcs[0].role,'Tidekeeper');assert(populationFor(id).caches.every(c=>canStand(c.x,c.y,id)));
assert(gullrockBeachTile(2,22)&&gullrockBeachTile(37,22));for(const p of [[40,365],[160,365],[600,365]]){assert(canStand(...p,'gullrock'));assert.equal(surfaceAt('gullrock',...p),'sand')};assert.equal(surfaceAt('gullrock',320,420),'bridge');assert.equal(surfaceAt('gullrock',50,200),'grass');assert(!canStand(40,410,'gullrock'));
const climate=localClimate(DEFAULT_ENVIRONMENT,z);assert.equal(climate.weather,'clear');assert.equal(climate.ambient,'cave');assert.deepEqual(climate.localeLayers,['sea-grotto']);assert.deepEqual(localClimate({...DEFAULT_ENVIRONMENT,ambient:'off'},z).localeLayers,[]);
let n=429;const a=localeSamples('sea-grotto',8000,()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296);assert.equal(a.length,53*8000);assert(a.every(s=>Number.isFinite(s)&&Math.abs(s)<=1));assert(a.some(s=>Math.abs(s)>.01));
const {paintZone}=await import('../client/src/art.js');
for(const [tag,zone] of [['tidal-grotto',id],['gullrock-entry','gullrock']]){
 let commands=[],points=[],count=0;
 const ctx={fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));count++;commands.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+this.fillStyle+'"/>')},beginPath(){points=[]},moveTo(x,y){points.push([x,y])},lineTo(x,y){points.push([x,y])},closePath(){},fill(){assert(points.flat().every(Number.isFinite));commands.push('<polygon points="'+points.map(p=>p.join(',')).join(' ')+'" fill="'+this.fillStyle+'"/>');count++}};
 paintZone(ctx,zone);assert(count>1000);if(process.env.GROTTO_QA_DIR)writeFileSync(process.env.GROTTO_QA_DIR+'/'+tag+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="960" height="720">'+commands.join('')+'</svg>');
}
console.log('PASS: coastal grotto entrance, stable island cache, blocked sea basin, distinct art, tidekeeper and quiet sea-cave sound.');
