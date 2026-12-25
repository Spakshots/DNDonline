import assert from 'node:assert/strict';
import {newCharacter,xpProgress} from '../shared/rules.js';
import {encounterTransition,encounterVictoryReady,encounterView,validateEncounter,encounterRewards,scaleEnemiesForParty,rollEncounterGear} from '../shared/encounter.js';
import {populationFor,ordinaryCacheReward} from '../shared/population.js';
import {worldLocations} from '../shared/map.js';
import {gearInfo} from '../shared/equipment.js';
const ready={...newCharacter('Fighter'),xp:300};assert(xpProgress(ready).ready);assert.equal(xpProgress({...ready,rules:{...ready.rules,progression:'milestone'}}).ready,false);assert.equal(xpProgress({...ready,xp:125}).remaining,175);
const a={...newCharacter('Fighter'),id:'a',name:'A'},b={...newCharacter('Ranger'),id:'b',name:'B'},p={a,b};
let n=0;const makeId=()=>String(++n),roll=()=>1;
function battle(difficulty,hp,custom){
 const board={active:true,round:0,objects:[],turns:[]};
 assert(encounterTransition(board,p,'a',true,'save',{name:'Battle',difficulty,...(custom?{rewards:custom}:{}),enemies:[{name:'Enemy',hp,ac:12,attack:3,damage:1,die:6,range:5,speed:30}]},makeId,roll).ok);
 assert(encounterTransition(board,p,'a',true,'queue',{draftId:board.encounterDraft.id},makeId,roll).ok);
 const id=board.encounter.id;assert(encounterTransition(board,p,'a',false,'join',{id},makeId,roll).ok);assert(encounterTransition(board,p,'b',false,'join',{id},makeId,roll).ok);assert(encounterTransition(board,p,'a',true,'begin',{id},makeId,roll).ok);
 assert(!encounterVictoryReady(board));assert.equal(encounterView(board,false,'b').rewardPreview,undefined);assert.deepEqual(encounterView(board,true,'a').rewardPreview,encounterRewards(board.encounter));assert(encounterTransition(board,p,'a',true,'victory',{id},makeId,roll).error);board.objects.find(o=>!o.ownerId).hp=0;assert(encounterVictoryReady(board));assert(encounterTransition(board,p,'b',false,'victory',{id},makeId,roll).error);
 const xp=a.xp,gold=a.gold,r=encounterTransition(board,p,'a',true,'victory',{id},makeId,roll);assert(r.ok);assert.equal(a.xp,xp+r.rewards[0].xp);assert.equal(a.gold,gold+r.rewards[0].gold);assert(encounterTransition(board,p,'a',true,'victory',{id},makeId,roll).error);return r;
}
const easy=battle(3,12);assert(easy.rewards.every(r=>r.gear&&gearInfo(r.gear)?.rarity==='mythic')); // deterministic roll=1 selects Legendary even for a small boss
const serious=battle(9,150);assert(serious.serious);assert(serious.rewards.every(r=>r.gearItems.some(k=>gearInfo(k)?.rarity==='mythic')));
const custom=battle(9,50,{xp:125,gold:13,loot:false});assert(custom.rewards.every(r=>r.xp===125&&r.gold===13&&!r.gear));
const zero=battle(9,50,{xp:0,gold:0,loot:false});assert(zero.rewards.every(r=>r.xp===0&&r.gold===0&&!r.gear));
const draft={name:'Test',difficulty:5,enemies:[{name:'Enemy',hp:12,ac:12,attack:3,damage:1,die:6,range:5,speed:30}]};
for(const rewards of [{xp:-1,gold:1,loot:true},{xp:1,gold:10000,loot:true},{xp:1,gold:1,loot:'false'},null])assert(validateEncounter({...draft,rewards}).error);
assert.deepEqual(encounterRewards(validateEncounter({...draft,rewards:{xp:null,gold:null,loot:true}})),encounterRewards(validateEncounter(draft)));
for(const {id} of worldLocations())for(const c of populationFor(id).caches)assert(!Object.keys(c.reward).some(k=>gearInfo(k)?.rarity==='mythic'));
assert.deepEqual(ordinaryCacheReward({'Dagger:mythic':1,gold:3}),{'Dagger:epic':1,gold:3});
console.log('PASS: victory prerequisites, DM authorization, one-time XP/gold, Epic/Legendary boss roll, no ordinary Mythic cache, XP bar threshold.');

const base=[{hp:100,ac:15,attack:5,damage:3}];assert.deepEqual(scaleEnemiesForParty(base,3),base);assert.deepEqual(scaleEnemiesForParty(base,6,false),base);const scaled=scaleEnemiesForParty(base,6)[0];assert.equal(scaled.hp,169);assert.equal(scaled.ac,16);assert.equal(scaled.attack,6);assert.equal(scaled.damage,5);
const high={difficulty:10,actualDifficulty:10,enemies:[{hp:100}]},low={...high,actualDifficulty:3};
assert.equal(encounterRewards(high).legendaryChance,12.5);assert.equal(encounterRewards(low).legendaryChance,12.5);
function lootAt(face,e=high,rarityRoll=1){let calls=0;return rollEncounterGear(new Proxy(e,{}),{inventory:{}},sides=>++calls===1?face:sides===4?rarityRoll:1)}
assert(lootAt(50).some(k=>gearInfo(k).rarity==='mythic'));assert(!lootAt(51).some(k=>gearInfo(k).rarity==='mythic'));
assert(lootAt(1,low,2).every(k=>gearInfo(k).rarity==='epic'));assert.equal(lootAt(1).length,lootAt(1,low).length);assert.equal(lootAt(1,{...high,enemies:[{hp:100},{hp:50}]}).length,2);assert.deepEqual(lootAt(1,{...high,rewards:{loot:false}}),[]);
console.log('PASS: large party scaling, opt-out, rated difficulty independent of slider, 50% per-adventurer drop threshold with 25% conditional Legendary and increasing quantities.');
