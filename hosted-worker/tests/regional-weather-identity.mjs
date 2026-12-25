import assert from 'node:assert/strict';
import {localClimate,climateParticles,DEFAULT_ENVIRONMENT} from '../shared/environment.js';
import {zoneInfo} from '../shared/map.js';
const now=Date.UTC(2026,11,23,20),samples={skywatch:'summit',frostfall:'powder',moonfen:'reed-mist',sunstone:'dune',emberhaven:'salt-air',verdant:'rainforest',juniper:'woodland',lanternterrace:'ridge'};
for(const [id,key] of Object.entries(samples)){
 const c=localClimate(DEFAULT_ENVIRONMENT,zoneInfo(id),now);assert.equal(c.weatherStyle,key);
 assert.equal(localClimate({...DEFAULT_ENVIRONMENT,weather:'clear'},zoneInfo(id),now).weather,'clear');
 assert.deepEqual(climateParticles({...c,intensity:0},1000),[]);
}
const c=(zone,weather)=>localClimate({...DEFAULT_ENVIRONMENT,weather,intensity:65},zoneInfo(zone),now);
const mist=climateParticles(c('moonfen','mist'),12345);assert(mist.length>10&&mist.every(p=>p.shape==='ellipse'&&p.alpha<.07));assert.notDeepEqual(mist,climateParticles(c('lanternterrace','mist'),12345));
for(const [zone,w] of [['skywatch','blizzard'],['frostfall','snow'],['sunstone','dust'],['verdant','rain'],['emberhaven','storm']]){
 const climate=c(zone,w),frame=climateParticles(climate,1200,1000,600),other=climateParticles(climate,3000,1000,600);
 assert(frame.length&&other.length);assert.notDeepEqual(frame,other);assert.equal(new Set(frame.map(p=>p.w+','+p.h)).size,3);assert(frame.every(p=>p.x>=0&&p.x<1000&&p.y>=0&&p.y<600&&p.alpha>0&&p.alpha<.8));
 assert.deepEqual(climateParticles(climate,1200,1000,600),frame);
}
assert.notDeepEqual(climateParticles(c('skywatch','blizzard'),12000),climateParticles(c('frostfall','blizzard'),12000));
assert.deepEqual(climateParticles({...c('moonfen','mist'),indoor:true},1000),[]);
console.log('PASS eight regional weather palettes, smooth feathered mist, three sizes per precipitation type, distinct deterministic mountain winds, DM intensity and shelter preserved.');
