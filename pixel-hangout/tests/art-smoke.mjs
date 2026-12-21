import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {paintZone,ensureZoneArt}=await import('../client/src/art.js');
const {REGIONS,TRAILS,interactions}=await import('../shared/map.js');
const ctx={fillRect(...args){assert(args.every(Number.isFinite));},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},arc(){},ellipse(){},save(){},restore(){},translate(){},scale(){},clearRect(){},strokeRect(){},createLinearGradient(){return {addColorStop(){}}}};
const zones=[...Object.keys(REGIONS),...Array.from({length:6},(_,i)=>"trail:"+i),...Object.keys(REGIONS).flatMap(z=>interactions(z).filter(q=>q.building).map(q=>q.destination))];
for(const z of zones){paintZone(ctx,z);console.log('Painted',z)}
console.log('PASS: all '+zones.length+' maps render');
