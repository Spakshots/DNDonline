import assert from 'node:assert/strict';
import {localClimate,climateParticles,DEFAULT_ENVIRONMENT,validateEnvironment} from '../shared/environment.js';
import {zoneInfo,REGIONS} from '../shared/map.js';
const t=Date.UTC(2026,11,21,21);
const automatic=DEFAULT_ENVIRONMENT;
assert.equal(localClimate(automatic,zoneInfo('skywatch'),t).weather,'blizzard');
assert.equal(localClimate(automatic,zoneInfo('skywatch'),t).ambient,'blizzard');
assert.equal(localClimate(automatic,zoneInfo('emberhaven'),t).ambient,'ocean');
assert.equal(localClimate(automatic,zoneInfo('sunstone'),t).ambient,'desert');
assert.equal(localClimate(automatic,zoneInfo('highspire'),t).ambient,'forest');
assert.deepEqual(localClimate(automatic,zoneInfo('highspire'),t).localeLayers,['town-highspire']);
assert.deepEqual(localClimate(automatic,zoneInfo('emberhaven'),t).localeLayers,['town-harbor','gulls']);
assert.deepEqual(localClimate(automatic,zoneInfo('ferry:gullrock'),t).localeLayers,['ship']);
assert.deepEqual(localClimate(automatic,zoneInfo('skywatch'),t).localeLayers,['town-skywatch']);
assert.deepEqual(localClimate({...automatic,ambient:'off'},zoneInfo('emberhaven'),t).localeLayers,[]);
assert.deepEqual(localClimate(automatic,zoneInfo('highspire'),t,true).localeLayers,[]);
assert.deepEqual(localClimate(automatic,{biome:'desert',settlement:'city'},t).localeLayers,['city']);
assert.equal(localClimate(automatic,{biome:'desert',settlement:'city'},t).ambient,'desert');
assert.equal(localClimate(automatic,zoneInfo('skywatch'),t,true).weather,'clear');
assert.equal(localClimate(automatic,{biome:'interior'},t).ambient,'off');
assert.equal(localClimate(automatic,{cave:true,biome:'pine'},t).ambient,'cave');
assert.equal(localClimate({...automatic,weather:'clear',ambient:'off'},zoneInfo('skywatch'),t).ambient,'off');
assert.equal(localClimate({...automatic,weather:'clear'},zoneInfo('skywatch'),t).weather,'clear');
assert.equal(localClimate({...automatic,weather:'rain'},zoneInfo('skywatch'),t).weather,'rain');
assert.equal(validateEnvironment({...automatic,weather:'invalid'}),null);
assert.equal(climateParticles(localClimate({...automatic,intensity:0},zoneInfo('skywatch'),t),123).length,0);
let checked=0,counts={};
for(const z of Object.values(REGIONS))for(let h=0;h<240;h++){
 const c=localClimate(automatic,z,t+h*3600000);counts[z.id]??=new Set();counts[z.id].add(c.weather);
 for(const p of climateParticles(c,h*15321,640,480)){assert(p.x>=0&&p.x<640&&p.y>=0&&p.y<480&&p.alpha>=0&&p.alpha<=1&&Number.isFinite(p.w));checked++}
}
assert(counts.sunstone.has('dust'));assert(counts.verdant.has('rain'));assert(counts.frostfall.has('snow'));assert(counts.frostfall.has('blizzard'));
console.log('climate override, zone and shelter tests passed; '+checked+' finite particles');
