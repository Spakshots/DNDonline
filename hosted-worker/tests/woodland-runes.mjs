import assert from 'node:assert/strict';import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';import {writeFileSync} from 'node:fs';
import {zoneInfo,canStand,interactions,worldLocations} from '../shared/map.js';
import {WOODLAND_GROVE as grove,WOODLAND_SANCTUM as sanctum,WOODLAND_SEQUENCE,woodlandProgress,nearbyWoodlandRune,activateWoodlandRune,woodlandGateError} from '../shared/woodland-runes.js';
import {awardXP,newCharacter,useItem} from '../shared/rules.js';
import {populationFor} from '../shared/population.js';import {localClimate,DEFAULT_ENVIRONMENT} from '../shared/environment.js';
import {localeSamples} from '../client/src/locale-audio.js';import {selectWorldInteraction} from '../client/src/world-interaction.js';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
let p={...newCharacter(),zone:grove, x:328,y:428},other={...newCharacter(),zone:grove,x:328,y:60};
const z=zoneInfo(grove),gate=interactions(grove).find(q=>q.runeGate),seed=interactions('juniper').find(q=>q.woodland);
assert(seed.preservePopulation&&canStand(seed.x,seed.y,'juniper')&&canStand(...seed.arrival,grove));assert(worldLocations().some(q=>q.id===sanctum));
for(const q of z.runeStones){assert(canStand(q.x,q.y,grove));assert.equal(nearbyWoodlandRune(grove,q.x,q.y).id,q.id)}
assert.equal(populationFor(grove).npcs.length,1);assert.equal(populationFor(sanctum).npcs.length,0);assert.equal(populationFor(sanctum).caches.length,0);assert(!nearbyWoodlandRune('juniper',328,100));
assert.equal(woodlandProgress(p).step,0);assert(woodlandGateError(p,gate));assert(activateWoodlandRune(p,'seed',1000,awardXP).error);
p.x=z.runeClue.x;p.y=z.runeClue.y;const clue=activateWoodlandRune(p,'inscription',2000,awardXP);assert(clue.clue&&clue.unchanged&&clue.message.includes('Rain wakes it'));assert.equal(woodlandProgress(p).step,0);
assert.equal(selectWorldInteraction({rune:nearbyWoodlandRune(grove,p.x,p.y),population:{id:'npc'}}).kind,'rune');
let now=3000;const touch=(id)=>{const q=z.runeStones.find(q=>q.id===id);p.x=q.x;p.y=q.y;now+=1000;return activateWoodlandRune(p,id,now,awardXP)};
assert.equal(touch('sun').progress.step,0);assert.equal(touch('seed').progress.step,1);assert(activateWoodlandRune(p,'seed',now+50,awardXP).error);assert.equal(touch('bloom').progress.step,0);
p.ghost=true;assert(touch('seed').error);p.ghost=false;p.hp=0;assert(touch('seed').error);p.hp=5;
assert.equal(touch('seed').progress.step,1);assert.equal(touch('rain').progress.step,2);
// Saved player progress persists when serializing a realm across requests.
p=JSON.parse(JSON.stringify(p));assert.equal(woodlandProgress(p).step,2);
assert.equal(touch('sun').progress.step,3);const xp=p.xp,gold=p.gold;const result=touch('bloom');assert.equal(result.reward.xp,175);assert.equal(p.xp,xp+175);assert.equal(p.gold,gold+10);assert(woodlandProgress(p).solved);assert(!woodlandGateError(p,gate));assert(woodlandGateError(other,gate));
assert(touch('bloom').unchanged);assert.equal(p.xp,xp+175);assert.equal(p.gold,gold+10);
assert(canStand(gate.x,gate.y,grove)&&canStand(...gate.arrival,sanctum));assert.equal(activateWoodlandRune(p,'rootheart',now+1000,awardXP).error,'Walk closer to that runestone.');
other.zone=sanctum;other.x=328;other.y=186;assert(activateWoodlandRune(other,'rootheart',now+1000,awardXP).error.includes('rite first'));
p.zone=sanctum;p.x=328;p.y=186;p.inventory['rootheart-nectar']=999;assert(activateWoodlandRune(p,'rootheart',now+1000,awardXP).error.includes('Make room'));p.inventory['rootheart-nectar']=0;
assert(activateWoodlandRune(p,'rootheart',now+1000,awardXP).nectar);assert.equal(p.inventory['rootheart-nectar'],1);assert(activateWoodlandRune(p,'rootheart',now+2000,awardXP).unchanged);assert.equal(p.inventory['rootheart-nectar'],1);p.hp=1;assert(useItem(p,'rootheart-nectar',()=>0).message);assert.equal(p.hp,Math.min(8,p.maxHp));assert(interactions(sanctum).some(q=>q.destination===grove));assert(!canStand(120,140,sanctum));
assert.deepEqual(localClimate(DEFAULT_ENVIRONMENT,z).localeLayers,['moonroot-grove']);assert.deepEqual(localClimate(DEFAULT_ENVIRONMENT,zoneInfo(sanctum)).localeLayers,['rootheart-sanctum']);assert(localClimate(DEFAULT_ENVIRONMENT,zoneInfo(sanctum)).indoor);assert.deepEqual(localClimate({...DEFAULT_ENVIRONMENT,ambient:'off'},z).localeLayers,[]);
for(const key of ['moonroot-grove','rootheart-sanctum']){const samples=localeSamples(key,8000,()=>.7);assert(samples.length>440000&&samples.every(v=>Number.isFinite(v)&&Math.abs(v)<=1))}
const {paintZone}=await import('../client/src/art.js');for(const id of [grove,sanctum]){let ops=[],pts=[];const c={fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));ops.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+this.fillStyle+'"/>')},beginPath(){pts=[]},moveTo(x,y){pts.push([x,y])},lineTo(x,y){pts.push([x,y])},closePath(){},fill(){ops.push('<polygon points="'+pts.map(p=>p.join(',')).join(' ')+'" fill="'+this.fillStyle+'"/>')}};
 paintZone(c,id,false);assert(ops.length>2500);if(process.env.RUNE_QA_DIR)writeFileSync(process.env.RUNE_QA_DIR+'/'+id.split(':')[1]+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="960" height="720">'+ops.join('')+'</svg>')}
console.log('PASS: four physical rune stations, wrong-order resets, clue, cooldown, ghost/death/remote denial, persisted private progression, single reward, gated sanctuary, two distinct art/audio scenes.');
