import assert from 'node:assert/strict';
import {ENEMY_PRESETS,encounterRewards,rollEncounterGear,encounterTransition} from '../shared/encounter.js';
import {MONSTER_LOOT,MONSTER_GEAR,monsterLootFor} from '../shared/monster-loot.js';
import {BASE_GEAR,RARITIES,gearInfo,gearKey,shopGear,equipGear,equipmentFor} from '../shared/equipment.js';
import {newCharacter} from '../shared/rules.js';
import {attackProfile} from '../shared/tabletop-tokens.js';
import {forgeOptions} from '../shared/forge.js';
for(const preset of Object.keys(ENEMY_PRESETS)){
 const table=MONSTER_LOOT[preset];assert.ok(table.length>=3&&table.length<=4,preset);
 for(const name of table)for(const rarity of ['common','rare','epic','mythic']){
  const key=gearKey(name,rarity),info=gearInfo(key);
  assert.equal(info.monsterPreset,preset);assert.equal(info.rarity,rarity);assert.equal(info.variant,name);assert.ok(BASE_GEAR[info.base]);assert.ok(['weapon','armor','shield'].includes(info.slot));assert.ok(info.description.includes(name));assert.match(info.monsterAccent,/^#[0-9a-f]{6}$/);assert.match(info.monsterDark,/^#[0-9a-f]{6}$/);assert.match(info.monsterLight,/^#[0-9a-f]{6}$/);assert(!shopGear().some(row=>row.gear===key));
 }
}
assert.equal(new Set(Object.values(MONSTER_LOOT).flat()).size,Object.keys(MONSTER_GEAR).length);assert.equal(new Set(Object.values(MONSTER_LOOT).map(pool=>gearInfo(pool[0]).monsterAccent)).size,Object.keys(ENEMY_PRESETS).length);
assert.deepEqual(monsterLootFor('toString'),MONSTER_LOOT.scout);
const easy={difficulty:1,actualDifficulty:1,enemies:[{preset:'wolf',hp:13}]};
const hard={difficulty:8,actualDifficulty:8,enemies:[{preset:'wolf',hp:13},{preset:'crystal',hp:100},{preset:'wolf',hp:13}]};
assert(encounterRewards(easy).xp>=70);assert(encounterRewards(easy).gold>=15);
assert(encounterRewards(hard).xp>encounterRewards(easy).xp);assert(encounterRewards(hard).gold>encounterRewards(easy).gold);
assert.equal(RARITIES.mythic.label,'Legendary');assert.equal(encounterRewards(hard).dropChance,50);assert.equal(encounterRewards(hard).legendaryChance,12.5);assert.equal(encounterRewards(hard).lootRolls,3);
function dice(values){let n=0;return sides=>{assert(n<values.length,'missing deterministic roll');const v=values[n++];assert(v>=1&&v<=sides);return v}}
const a={...newCharacter('Fighter'),id:'a',name:'A'},b={...newCharacter('Fighter'),id:'b',name:'B'};
const lootA=rollEncounterGear(hard,a,dice([50,1,50,1,4,51]));
assert.deepEqual(lootA,[gearKey(MONSTER_LOOT.wolf[0],'epic'),gearKey(MONSTER_LOOT.crystal[3],'mythic')]);
const lootB=rollEncounterGear(hard,b,dice([51,51,50,3]));
assert.deepEqual(lootB,[gearKey(MONSTER_LOOT.wolf[2],'epic')]);
assert.equal(a.inventory[lootB[0]],undefined);assert.equal(b.inventory[lootA[0]],undefined);
assert(equipGear(a,lootA[0]).message);assert.equal(equipmentFor(a).weapon,lootA[0]);assert.equal(attackProfile({},a).die,4);
const twin=newCharacter('Fighter'),dupes=rollEncounterGear({...easy,enemies:[easy.enemies[0],easy.enemies[0]]},twin,dice([1,1,1,1]));
assert.equal(dupes[0],dupes[1]);assert.equal(twin.inventory[dupes[0]],2);
const upgraded=forgeOptions('interior:frostfall:1',twin).find(x=>x.input===dupes[0]);assert.equal(gearInfo(upgraded.output).variant,MONSTER_LOOT.wolf[0]);
const capped={inventory:Object.fromEntries(MONSTER_LOOT.wolf.map(n=>[gearKey(n,'epic'),999]))};
assert.deepEqual(rollEncounterGear(easy,capped,dice([1,2])),[]);
assert.deepEqual(rollEncounterGear({...easy,rewards:{loot:false}},{inventory:{}},()=>{throw Error('disabled loot rolled')}),[]);
const custom=encounterRewards({...hard,rewards:{xp:0,gold:17,loot:false}});assert.equal(custom.xp,0);assert.equal(custom.gold,17);assert.equal(custom.dropChance,0);assert.equal(custom.legendaryChance,0);
// Exhaustively enumerate 100 × 4 possible drop and rarity outcomes.
for(const preset of Object.keys(ENEMY_PRESETS)){
 const tally={none:0,epic:0,mythic:0};
 for(let face=1;face<=100;face++)for(let tier=1;tier<=4;tier++){
  const keys=rollEncounterGear({difficulty:5,enemies:[{preset,hp:40}]},{inventory:{}},dice(face<=50?[face,tier,1]:[face]));
  if(!keys.length){tally.none++;continue}
  assert.equal(keys.length,1);const item=gearInfo(keys[0]);assert.equal(item.monsterPreset,preset);tally[item.rarity]++;
 }
 assert.deepEqual(tally,{none:200,epic:150,mythic:50},preset);
}
// Authoritative completion: no award twice through a retry or serialized state.
const players={a,b},board={round:3,active:true,turns:[],objects:[{id:'a-token',type:'token',ownerId:'a',hp:a.hp},{id:'b-token',type:'token',ownerId:'b',hp:b.hp},...hard.enemies.map((v,i)=>({id:'foe'+i,type:'token',hp:0}))],encounter:{...hard,phase:'active',name:'Crystal pack',id:'encounter',members:['a','b'],tokenIds:['a-token','b-token','foe0','foe1','foe2'],priorTurns:[]}};
const award=encounterTransition(board,players,'host',true,'victory',{id:'encounter'},()=>'',dice([50,1,50,1,1,51,51,51,50,1]));
assert(award.ok);assert.equal(award.rewards[0].gearItems.length,2);assert.equal(award.rewards[1].gearItems.length,1);
const saved=JSON.parse(JSON.stringify(board)),state=JSON.stringify(players);assert(encounterTransition(saved,players,'host',true,'victory',{id:'encounter'},()=>'',()=>{throw Error('duplicate rolled')}).error);assert.equal(JSON.stringify(players),state);
console.log('PASS all monster pools are distinct real equipment, exact 50% independent rolls per foe/player, 75% Epic / 25% Legendary on successful boss drops, repeated stacks, forge identity, caps, XP/GP, override, persisted once-only claim.');
