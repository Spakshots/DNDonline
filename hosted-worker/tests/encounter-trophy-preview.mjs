import assert from 'node:assert/strict';
import {encounterTrophyPreview,createTrophyPreview} from '../client/src/encounter-trophy-preview.js';
import {ENEMY_PRESETS,encounterLootBossIndex} from '../shared/encounter.js';
import {monsterLootFor} from '../shared/monster-loot.js';
import {gearInfo} from '../shared/equipment.js';
const e=(preset,hp)=>({preset,hp});
for(const [preset,base] of Object.entries(ENEMY_PRESETS)){
 const draft={difficulty:5,enemies:[e(preset,base.hp)]},v=encounterTrophyPreview(draft,0);
 assert(v.boss);assert.deepEqual(v.items.map(x=>x.name),monsterLootFor(preset));assert.deepEqual(v.tiers.map(t=>[t.label,t.conditional,t.overall]),[['Epic',75,37.5],['Legendary',25,12.5]]);
 assert(v.items.every(x=>gearInfo(x.key).monsterPreset===preset&&x.type.includes('base')));
}
for(const diff of [1,5,8]){
 const draft={difficulty:diff,enemies:[e('deer',12),e('knight',70),e('wolf',13)]};const boss=encounterLootBossIndex(draft);
 for(let i=0;i<3;i++){
  const v=encounterTrophyPreview(draft,i);assert.equal(v.boss,boss===i);
  if(!v.boss){assert.equal(v.tiers[0].key,diff>=7?'epic':diff>=3?'rare':'common');assert.equal(v.tiers[0].overall,50)}
 }
}
const mixed={difficulty:8,enemies:[e('knight',100),e('wolf',15)]};assert(encounterTrophyPreview(mixed,0).boss&&!encounterTrophyPreview(mixed,1).boss);mixed.enemies[1].hp=120;assert(encounterTrophyPreview(mixed,1).boss&&!encounterTrophyPreview(mixed,0).boss);
const off=encounterTrophyPreview({...mixed,rewards:{loot:false}},0);assert(!off.tiers.length);assert.match(off.caption,/disabled/);assert.equal(off.items.length,3);
assert(!encounterTrophyPreview(mixed,0,false).tiers.length);assert.equal(encounterTrophyPreview(mixed,9),null);
class N{constructor(){this.children=[];this.attrs={};this.open=false}append(...n){this.children.push(...n)}replaceChildren(){this.children=[]}setAttribute(k,v){this.attrs[k]=v}getContext(){return{fillRect(){}}}}
globalThis.document={createElement:()=>new N()};
const ui=createTrophyPreview();const model=encounterTrophyPreview({difficulty:5,enemies:[e('knight',34)]},0);ui.update(model);assert.equal(ui.details.children[1].children.length,0);ui.details.open=true;ui.details.ontoggle();const child=ui.details.children[1].children[1];ui.update(model);assert.equal(ui.details.children[1].children[1],child);assert(ui.details.open);assert.match(ui.details.children[0].textContent,/3 possible/);ui.update(off);assert(ui.details.open);
console.log('PASS 32 creature-specific trophy pools, exact conditional/overall odds, designated leader changes with HP, disabled loot and invalid draft, themed item icons and stable open state.');
