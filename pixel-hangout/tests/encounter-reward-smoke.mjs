import assert from 'node:assert/strict';
import {newCharacter,xpProgress} from '../shared/rules.js';
import {encounterTransition,encounterVictoryReady} from '../shared/encounter.js';
import {populationFor,ordinaryCacheReward} from '../shared/population.js';
import {worldLocations} from '../shared/map.js';
import {gearInfo} from '../shared/equipment.js';
const ready={...newCharacter('Fighter'),xp:300};assert(xpProgress(ready).ready);assert.equal(xpProgress({...ready,rules:{...ready.rules,progression:'milestone'}}).ready,false);assert.equal(xpProgress({...ready,xp:125}).remaining,175);
const a={...newCharacter('Fighter'),id:'a',name:'A'},b={...newCharacter('Ranger'),id:'b',name:'B'},p={a,b};
let n=0;const makeId=()=>String(++n),roll=()=>1;
function battle(difficulty,hp){
 const board={active:true,round:0,objects:[],turns:[]};
 assert(encounterTransition(board,p,'a',true,'save',{name:'Battle',difficulty,enemies:[{name:'Enemy',hp,ac:12,attack:3,damage:1,die:6,range:5,speed:30}]},makeId,roll).ok);
 assert(encounterTransition(board,p,'a',true,'queue',{draftId:board.encounterDraft.id},makeId,roll).ok);
 const id=board.encounter.id;assert(encounterTransition(board,p,'a',false,'join',{id},makeId,roll).ok);assert(encounterTransition(board,p,'b',false,'join',{id},makeId,roll).ok);assert(encounterTransition(board,p,'a',true,'begin',{id},makeId,roll).ok);
 assert(!encounterVictoryReady(board));assert(encounterTransition(board,p,'a',true,'victory',{id},makeId,roll).error);board.objects.find(o=>!o.ownerId).hp=0;assert(encounterVictoryReady(board));assert(encounterTransition(board,p,'b',false,'victory',{id},makeId,roll).error);
 const xp=a.xp,gold=a.gold,r=encounterTransition(board,p,'a',true,'victory',{id},makeId,roll);assert(r.ok);assert.equal(a.xp,xp+r.rewards[0].xp);assert.equal(a.gold,gold+r.rewards[0].gold);assert(encounterTransition(board,p,'a',true,'victory',{id},makeId,roll).error);return r;
}
const easy=battle(3,12);assert(!easy.rewards.some(r=>r.gear&&gearInfo(r.gear)?.rarity==='mythic'));
const serious=battle(9,50);assert(serious.serious);assert(serious.rewards.some(r=>gearInfo(r.gear)?.rarity==='mythic'));
for(const {id} of worldLocations())for(const c of populationFor(id).caches)assert(!Object.keys(c.reward).some(k=>gearInfo(k)?.rarity==='mythic'));
assert.deepEqual(ordinaryCacheReward({'Dagger:mythic':1,gold:3}),{'Dagger:epic':1,gold:3});
console.log('PASS: victory prerequisites, DM authorization, one-time XP/gold, serious-only Mythic roll, no ordinary Mythic cache, XP bar threshold.');
