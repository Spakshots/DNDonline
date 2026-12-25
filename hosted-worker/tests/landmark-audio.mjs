import assert from 'node:assert/strict';
import {landmarkMix,landmarkSamples} from '../client/src/landmark-audio.js';
import {zoneInfo,worldLocations,TILE} from '../shared/map.js';
import {DEFAULT_ENVIRONMENT,localClimate} from '../shared/environment.js';
const cfg={...DEFAULT_ENVIRONMENT,volume:100},z={biome:'jungle',water:[[10,8,3,6]],landmarks:[{kind:'camp',x:5,y:5}]};
const climate=localClimate(cfg,z,0),mix=(x,y,s=cfg,c=climate)=>landmarkMix(z,x,y,s,c,TILE);
assert(mix(158,160).river.gain>mix(90,160).river.gain);
assert(mix(150,160).river.pan>0);assert(mix(220,160).river.pan<0);
assert.equal(mix(0,400).river.gain,0);assert.equal(mix(88,90).fire.gain,.047);
assert.equal(mix(88,90,{...cfg,ambient:'off'}).fire.gain,0);
assert.equal(mix(88,90,{...cfg,ambient:'rain'}).fire.gain,0);
assert.equal(mix(88,90,{...cfg,volume:0}).fire.gain,0);
assert(mix(88,90,cfg,{weather:'storm'}).fire.gain<mix(88,90).fire.gain);
assert.equal(landmarkMix({...z,biome:'coast'},158,160,cfg,climate).river.gain,0);
assert.equal(landmarkMix({...z,biome:'interior'},88,90,cfg,climate).fire.gain,0);
assert.equal(landmarkMix({...z,ferry:true},158,160,cfg,climate).river.gain,0);
for(const kind of ['river','fire'])for(const rate of [22050,44100,48000]){
 const a=landmarkSamples(kind,rate);assert.equal(a.length,rate*7);assert.equal(a[0],0);assert.equal(a.at(-1),0);
 let energy=0;for(const v of a){assert(Number.isFinite(v)&&Math.abs(v)<=1);energy+=v*v}assert(energy>0);
}
let count=0;for(const loc of worldLocations()){const zone=zoneInfo(loc.id);if(!zone)continue;for(let y=8;y<480;y+=64)for(let x=8;x<640;x+=64){for(const a of Object.values(landmarkMix(zone,x,y,cfg,localClimate(cfg,zone,0),TILE))){assert(a.gain>=0&&a.gain<=.05&&Math.abs(a.pan)<=.8);count++}}}
console.log('PASS: spatial river/campfire attenuation, panning, mute-compatible levels, weather/DM overrides, '+count+' finite map geometry values.');
