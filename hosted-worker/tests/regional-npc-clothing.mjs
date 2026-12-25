import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {regionalOutfit,paintRegionalOutfit,createRegionalNpcTexture}=await import('../client/src/regional-npc-art.js');
import {RACES} from '../shared/races.js';
import {populationFor} from '../shared/population.js';
const towns=['emberhaven','gullrock','verdant','sunstone','frostfall','moonfen','highspire','juniper','lanternrest','lanternterrace','skywatch'];
const profile=towns.map(zone=>regionalOutfit(zone,{id:'npc:'+zone+':0',role:'Resident'}));
assert.equal(new Set(profile.map(p=>p.style)).size,towns.length);
for(const zone of towns){
 const a=populationFor(zone);for(const npc of a.npcs){const outfit=regionalOutfit(zone,npc);assert(outfit);assert.deepEqual(outfit,regionalOutfit(zone,npc));}
}
assert.equal(regionalOutfit('interior:skywatch:0',{id:'npc:resident',role:'Resident'}).style,'star');
assert.equal(regionalOutfit('interior:emberhaven:3',{id:'npc:smith',role:'Blacksmith'}).style,'apron');
assert.equal(regionalOutfit('ferry:gullrock',{id:'npc:deckhand',role:'Deckhand'}).style,'sailor');
assert.equal(regionalOutfit('nonexistent',{id:'npc:test'}),null);
for(const outfit of profile)for(const race of RACES)for(const dir of ['down','up','side'])for(let step=0;step<4;step++){
 const c={fillRect(x,y,w,h){assert(x>=0&&x+w<=32&&y>=0&&y+h<=36);assert(w>0&&h>0)}};
 paintRegionalOutfit(c,outfit,race,dir,step,0,false);paintRegionalOutfit(c,outfit,race,dir,step,0,true);
}
const adds=[],rects=[];const c={fillRect(...r){rects.push(r)}};const textures={exists:()=>false,createCanvas(_k,w,h){assert.equal(w,768);assert.equal(h,36);return{getContext:()=>c,add(...a){adds.push(a)},refresh(){}}}};
assert.equal(createRegionalNpcTexture(textures,'resident:test',RACES[4],profile[4]),'resident:test');assert.equal(adds.length,24);assert.equal(new Set(adds.map(v=>v[0])).size,24);assert(rects.length>100);
console.log('PASS: all eleven town outfit identities, regional/role consistency, 49 ancestries and all 24 animation frames');
