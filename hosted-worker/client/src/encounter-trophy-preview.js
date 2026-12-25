import {encounterLootBossIndex,encounterRewards} from '../../shared/encounter.js';
import {monsterLootFor} from '../../shared/monster-loot.js';
import {gearInfo,gearKey,RARITIES} from '../../shared/equipment.js';
import {itemIcon} from './item-icons.js';

// The draft's current reward rules, not a promise about a player's final
// inventory. Final encounter rating, authored boss settings and capped stacks
// may affect the actual award. No loot is ever rolled in the editor.
export function encounterTrophyPreview(draft,index,valid=true){
 const enemy=draft?.enemies?.[index];if(!enemy)return null;
 const names=monsterLootFor(enemy.preset),dropEnabled=draft?.rewards?.loot!==false;
 const canEstimate=valid&&Number.isInteger(draft.difficulty)&&draft.difficulty>=1&&draft.difficulty<=10;
 let boss=false,tiers=[],caption='';
 if(!dropEnabled)caption='Item drops disabled for this encounter.';
 else if(!canEstimate)caption='Complete a valid draft to estimate drop rarity.';
 else{
  const reward=encounterRewards(draft);boss=encounterLootBossIndex(draft,reward.rated)===index;
  if(boss){tiers=[{key:'epic',conditional:75,overall:37.5},{key:'mythic',conditional:25,overall:12.5}];caption='Boss / leader · 50% chance of one trophy per player.'}
  else{const key=reward.rated>=7?'epic':reward.rated>=3?'rare':'common';tiers=[{key,conditional:100,overall:50}];caption='50% chance of one trophy per player.'}
 }
 const items=names.map(name=>{
  const g=gearInfo(gearKey(name,tiers[0]?.key||'common'));
  const type=g.slot==='weapon'?'Weapon · 1d'+g.die+' base damage':g.slot==='shield'?'Shield · +'+g.ac+' base AC':g.category[0].toUpperCase()+g.category.slice(1)+' armor · base AC '+g.ac;
  return {name,key:g.key,type};
 });
 return {boss,dropEnabled,canEstimate,tiers:tiers.map(t=>({...t,label:RARITIES[t.key].label,bonus:RARITIES[t.key].bonus})),caption,items};
}
export function createTrophyPreview(){
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
 const details=make('details','encounter-trophies'),summary=make('summary',null,'Creature trophy pool'),body=make('div','encounter-trophy-content');details.append(summary,body);
 let previous='',rendered='',current=null;
 function render(){
  const model=current;if(!model||rendered===previous)return;rendered=previous;body.replaceChildren();
  body.append(make('p','dm-help',model.caption));
  if(model.tiers.length){
   const odds=make('div','encounter-trophy-odds');
   for(const t of model.tiers){
    const chip=make('span','encounter-trophy-chip rarity-'+t.key,t.label+(t.bonus?' +'+t.bonus:'')+' · '+t.conditional+'% of drops');
    chip.title=t.overall+'% overall per defeated creature per player, before capped inventory.';odds.append(chip);
   }
   body.append(odds);
  }
  const list=make('ul','encounter-trophy-list');
  for(const q of model.items){const li=make('li','encounter-trophy-row'),words=make('div','encounter-trophy-name');words.append(make('strong',null,q.name),make('small',null,q.type));li.append(itemIcon(q.key),words);list.append(li)}
  body.append(list,make('small','dm-help','Draft estimate. Final rating and party scaling can change rarity; capped inventory can limit awards.'));
 }
 function update(model){if(!model)return;const key=JSON.stringify(model);if(key===previous)return;current=model;previous=key;summary.textContent='Creature trophy pool · '+model.items.length+' possible';if(details.open)render()}
 details.ontoggle=()=>{if(details.open)render()};
 return {details,update};
}
