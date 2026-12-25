import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';import {writeFileSync} from 'node:fs';
import {RUINS,zoneInfo,worldLocations,canStand,zoneSolid,interactions,surfaceAt,teleportSpots} from '../shared/map.js';
import {populationFor} from '../shared/population.js';import {localClimate,DEFAULT_ENVIRONMENT} from '../shared/environment.js';import {localeSamples} from '../client/src/locale-audio.js';
import {ITEMS} from '../shared/rules.js';import {questDirections} from '../shared/quest-directions.js';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const outer='ruin:sun-labyrinth',inner='ruin:sun-chamber';
for(const id of Object.keys(RUINS)){
 const z=zoneInfo(id);assert(z.ruinStyle&&worldLocations().some(q=>q.id===id));assert.equal(teleportSpots(id,30).length,30);
 for(const gate of z.ends){assert(canStand(gate.x,gate.y,id));assert(canStand(...gate.arrival,gate.destination));assert(interactions(gate.destination).some(q=>q.destination===id));assert.equal(surfaceAt(id,gate.x,gate.y),'stone')}
 for(let y=0;y<30;y++)for(let x=0;x<40;x++)assert.equal(zoneSolid(id,x,y),!z.paths.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h));
}
const moves=([[x,y]])=>[[x+1,y],[x-1,y],[x,y+1],[x,y-1]];const seen=new Set(['20,28']),queue=[[[20,28],0]];let distance=0;
for(let i=0;i<queue.length;i++){const [p,d]=queue[i];if(p[0]===24&&p[1]===13){distance=d;break}for(const n of moves([p])){if(!seen.has(n.join(','))&&canStand(n[0]*16+8,n[1]*16+12,outer)){queue.push([n,d+1]);seen.add(n.join(','))}}}
assert(distance>55,'vault should require a substantial winding route: '+distance);
assert(!canStand(328,360,outer));assert.equal(populationFor(outer).caches.length,0);assert.equal(populationFor(inner).caches.length,1);assert.equal(populationFor(inner).caches[0].id,'cache:ruin:sun-chamber:0');
assert(questDirections('sunstone',inner).includes('Sunken Sun Labyrinth'));assert.equal(ITEMS['sun-elixir'].rarity,'rare');assert.equal(ITEMS['sun-elixir'].dice,4);
for(const [id,layer,seconds] of [[outer,'desert-ruin',49],[inner,'solar-vault',57]]){
 assert.deepEqual(localClimate(DEFAULT_ENVIRONMENT,zoneInfo(id)).localeLayers,[layer]);assert.deepEqual(localClimate({...DEFAULT_ENVIRONMENT,ambient:'off'},zoneInfo(id)).localeLayers,[]);
 const samples=localeSamples(layer,8000);assert.equal(samples.length,seconds*8000);assert(samples.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));
}
const {paintZone}=await import('../client/src/art.js');
for(const id of [outer,inner]){
 const commands=[];let points=[];const ctx={fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));commands.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+this.fillStyle+'"/>')},beginPath(){points=[]},moveTo(x,y){points.push([x,y])},lineTo(x,y){points.push([x,y])},closePath(){},fill(){commands.push('<polygon points="'+points.map(p=>p.join(',')).join(' ')+'" fill="'+this.fillStyle+'"/>')}};
 paintZone(ctx,id);assert(commands.length>1200);if(process.env.SUN_QA_DIR)writeFileSync(process.env.SUN_QA_DIR+'/'+id.split(':')[1]+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="960" height="720">'+commands.join('')+'</svg>');
}
console.log('PASS: real '+distance+'-tile labyrinth, two reciprocal gates, one secluded cache, unique healing elixir, separate open/roofed ambience, and two distinct pixel art maps.');

const {sunChamberLightPlan,sunChamberLightFrame}=await import('../client/src/sun-chamber-light.js');
const light=sunChamberLightPlan(zoneInfo(inner));assert(light);assert.equal(sunChamberLightPlan(zoneInfo(outer)),null);
const frames=['morning','day','evening','night'].map(phase=>sunChamberLightFrame(light,1900,phase));
assert.equal(new Set(frames.map(f=>JSON.stringify(f))).size,4);
for(const frame of frames){assert(frame.length>300&&frame.length<600);for(const q of frame){assert(q.alpha>0&&q.alpha<=.35);assert(q.y>=88&&q.y<=250);for(let x=q.x;x<q.x+q.w;x++)assert(!zoneSolid(inner,Math.floor(x/16),Math.floor(q.y/16)));}}
const [morning,day,evening,night]=frames;
const center=f=>{const last=f.filter(q=>q.y>=227&&q.y<=234);return last.reduce((n,q)=>n+q.x+q.w/2,0)/last.length};
assert(center(morning)<center(day)-20&&center(evening)>center(day)+20);
assert(Math.max(...night.map(q=>q.alpha))<Math.max(...day.map(q=>q.alpha)));
const dusty=sunChamberLightFrame(light,1900,'day','sandstorm');
assert(dusty.length===day.length&&dusty.every((q,i)=>q.alpha<day[i].alpha));
assert.notDeepEqual(day,sunChamberLightFrame(light,8300,'day'));
assert.deepEqual(sunChamberLightFrame(light,1900,'day','clear',true),sunChamberLightFrame(light,8300,'day','clear',true));
assert.deepEqual(sunChamberLightFrame(null,1000),[]);
console.log('PASS moving sunlight from the Chamber oculus, clipped tile-by-tile to the real floor, subtle dust and all four light phases with reduced motion.');
