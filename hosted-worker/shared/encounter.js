import {wildlifeEncounterPreset} from './wildlife.js';
import {temporaryHp} from './temporary-hp.js';
import {expireConditions} from './conditions.js';
import {ATTACK_DAMAGE_TYPES,normalizeAffinities,presetDamageType,presetAffinities,affinityFactor,effectiveAffinities} from './damage-affinities.js';
import {initiativeEntry,normalizeTurns} from './initiative.js';
import {pendingConcentration} from './concentration.js';
import {validBattleTerrain,resolveBattleTerrain,encounterBossIndex} from './battle-terrain.js';
import {effectiveMaxHp,maimModifiers} from './maim.js';
import {abilityProfile,listAbilities} from './custom-abilities.js';
import {speciesTalents} from './species-talents.js';
import {clearDeathSaves,afterTokenHealing,afterTokenDamage} from './death-saves.js';
import {awardXP,addItem,ITEMS} from './rules.js';
import {attackProfile} from './tabletop-tokens.js';
import {monsterLootFor} from './monster-loot.js';
import {armorClass,equipmentSpeed,equipmentFor,gearKey} from './equipment.js';
// DM encounter authoring. Original generic creature presets are game adaptations,
// not a challenge-rating calculator or official stat blocks.
export const ENEMY_PRESETS=Object.freeze({
 scout:{name:'Forest scout',hp:12,ac:12,attack:3,damage:1,die:6,range:30,speed:30},
 brute:{name:'Wild brute',hp:24,ac:13,attack:4,damage:2,die:8,range:5,speed:25},
 guardian:{name:'Stone guardian',hp:36,ac:16,attack:5,damage:3,die:10,range:5,speed:20},
 mystic:{name:'Ruined-temple mystic',hp:18,ac:12,attack:4,damage:2,die:8,range:60,speed:30},
 beast:{name:'Forest beast',hp:16,ac:13,attack:4,damage:2,die:6,range:5,speed:40},
 wolf:{name:'Greywood wolf',hp:13,ac:13,attack:4,damage:2,die:6,range:5,speed:45},
 deer:{name:'Deer',hp:10,ac:12,attack:2,damage:0,die:4,range:5,speed:50},
 bear:{name:'Brown bear',hp:32,ac:12,attack:5,damage:3,die:8,range:5,speed:40},
 bird:{name:'Wild bird',hp:5,ac:13,attack:2,damage:0,die:4,range:5,speed:40},
 fox:{name:'Fox',hp:8,ac:13,attack:2,damage:0,die:4,range:5,speed:40},
 hare:{name:'Hare',hp:5,ac:12,attack:1,damage:0,die:4,range:5,speed:45},
 lizard:{name:'Wild lizard',hp:6,ac:12,attack:2,damage:0,die:4,range:5,speed:25},
 frog:{name:'Marsh frog',hp:6,ac:11,attack:1,damage:0,die:4,range:5,speed:20},
 boar:{name:'Bristleback boar',hp:19,ac:12,attack:4,damage:2,die:8,range:5,speed:35},
 serpent:{name:'Canopy serpent',hp:17,ac:14,attack:4,damage:2,die:6,range:10,speed:30},
 spider:{name:'Cavern weaver',hp:18,ac:14,attack:4,damage:2,die:8,range:5,speed:35},
 crocodile:{name:'Marsh jaw',hp:26,ac:14,attack:5,damage:3,die:10,range:5,speed:25},
 scorpion:{name:'Dune scorpion',hp:22,ac:15,attack:5,damage:2,die:8,range:10,speed:30},
 raider:{name:'Caravan raider',hp:18,ac:13,attack:4,damage:2,die:8,range:30,speed:30},
 sentinel:{name:'Sandstone sentinel',hp:38,ac:16,attack:5,damage:3,die:10,range:5,speed:20},
 spirit:{name:'Mistbound spirit',hp:20,ac:13,attack:4,damage:2,die:8,range:40,speed:35},
 slime:{name:'Fen ooze',hp:25,ac:10,attack:4,damage:3,die:8,range:5,speed:15},
 yeti:{name:'Snowpeak behemoth',hp:40,ac:14,attack:6,damage:4,die:10,range:5,speed:35},
 icewraith:{name:'Glacier wraith',hp:28,ac:15,attack:5,damage:3,die:8,range:50,speed:40},
 frostzombie:{name:'Frostbound zombie',hp:19,ac:10,attack:3,damage:2,die:6,range:5,speed:20},
 drake:{name:'Stormcliff drake',hp:58,ac:17,attack:7,damage:5,die:12,range:40,speed:40},
 crab:{name:'Breakwater crab',hp:21,ac:16,attack:4,damage:2,die:8,range:5,speed:25},
 pirate:{name:'Reef corsair',hp:21,ac:13,attack:5,damage:3,die:8,range:25,speed:30},
 crystal:{name:'Crystal construct',hp:42,ac:17,attack:6,damage:4,die:10,range:15,speed:20},
 bat:{name:'Echo bat',hp:8,ac:13,attack:3,damage:1,die:4,range:5,speed:45},
 knight:{name:'Fallen knight',hp:34,ac:18,attack:6,damage:4,die:10,range:5,speed:25},
 bandit:{name:'Roadside bandit',hp:14,ac:12,attack:4,damage:2,die:6,range:30,speed:30}
});
// Curated, editable regional party compositions. Difficulty remains entirely DM-controlled.
export const ENCOUNTER_TEMPLATES=Object.freeze({
 'woodland-pack':{name:'Greywood hunting pack',region:'Forest',description:'Fast predators surround a wandering party.',difficulty:3,enemies:['wolf','wolf','boar']},
 'canopy-ambush':{name:'Canopy ambush',region:'Jungle',description:'A serpent and hidden scouts guard the overgrown trail.',difficulty:4,enemies:['serpent','scout','scout']},
 'lost-temple':{name:'The sunken shrine',region:'Jungle',description:'An ancient mystic commands stone sentinels.',difficulty:6,enemies:['mystic','guardian','scout']},
 'caravan-raid':{name:'Caravan raid',region:'Desert',description:'Three raiders and a fast dune creature.',difficulty:4,enemies:['raider','raider','scorpion']},
 'sunstone-vault':{name:'Sunstone vault',region:'Desert',description:'Sandstone constructs defend a sealed chamber.',difficulty:7,enemies:['sentinel','sentinel','mystic']},
 'marsh-crossing':{name:'Moonfen crossing',region:'Wetlands',description:'Ambush predators emerge beside the reed banks.',difficulty:5,enemies:['crocodile','slime','spirit']},
 'lantern-haunt':{name:'Lantern haunt',region:'Wetlands',description:'Mistbound spirits close in around an abandoned lantern.',difficulty:6,enemies:['spirit','spirit','slime']},
 'frost-watch':{name:'Frostfall watch',region:'Snow',description:'A behemoth and glacier spirits patrol a frozen pass.',difficulty:7,enemies:['yeti','icewraith','wolf']},
 'frostbound-mob':{name:'Frostbound mob',region:'Snow',description:'Three ice-covered zombies shamble from a snow-buried road.',difficulty:4,enemies:['frostzombie','frostzombie','frostzombie']},
 'summit-drake':{name:'Stormcliff drake',region:'Mountain',description:'A high-altitude boss with two glacier guardians.',difficulty:9,enemies:['drake','icewraith','guardian']},
 'crystal-cavern':{name:'Crystal cavern',region:'Cave',description:'Echo bats, a giant weaver and a mineral guardian.',difficulty:6,enemies:['bat','bat','spider','crystal']},
 'reef-corsairs':{name:'Reef corsairs',region:'Coast',description:'A coastal boarding party with a breakwater crab.',difficulty:5,enemies:['pirate','pirate','crab']},
 'crown-guard':{name:'Fallen Crown guard',region:'City',description:'A heavily armored fallen knight commands a small gang.',difficulty:6,enemies:['knight','bandit','bandit']},
 'road-holdout':{name:'Roadside holdout',region:'Travel',description:'A simple low-level road encounter.',difficulty:2,enemies:['bandit','bandit']},
 'crystal-boss':{name:'Heart of the mountain',region:'Mountain',description:'A serious confrontation against the crystal construct and its guardians.',difficulty:8,enemies:['crystal','guardian','yeti']}
});
export function encounterTemplate(key){
 if(!Object.hasOwn(ENCOUNTER_TEMPLATES,key))return null;
 const v=ENCOUNTER_TEMPLATES[key],counts={};
 return {name:v.name,difficulty:v.difficulty,terrain:{Forest:'forest',Jungle:'jungle',Desert:'desert',Wetlands:'swamp',Snow:'snow',Mountain:'storm',Cave:'cave',Coast:'coast',City:'city',Travel:'forest'}[v.region],hpDifficulty:5,defenseDifficulty:5,attackDifficulty:5,enemies:v.enemies.map(preset=>{const count=(counts[preset]||0)+1;counts[preset]=count;return {preset,damageType:presetDamageType(preset),damageAffinities:presetAffinities(preset),name:ENEMY_PRESETS[preset].name+(v.enemies.filter(k=>k===preset).length>1?' '+count:''),...difficultyStats(preset,v.difficulty)}})};
}
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const tidy=(s,len)=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,len):'';
export function difficultyStats(preset='scout',overall=5,hpDifficulty=5,defenseDifficulty=5,attackDifficulty=5){
 const b=Object.hasOwn(ENEMY_PRESETS,preset)?ENEMY_PRESETS[preset]:ENEMY_PRESETS.scout;
 const level=n=>integer(n,1,10)?n:5,g=level(overall)-5,h=level(hpDifficulty)-5,d=level(defenseDifficulty)-5,a=level(attackDifficulty)-5;
 // Retain the knight's base armor and low-difficulty curve; temper only high slider bonuses.
 const armorBonus=preset==='knight'?Math.round((g>0?.35:.45)*g+(d>0?.45:.6)*d):Math.round(.45*g+.6*d);
 return {hp:clamp(Math.round(b.hp*(1+.09*g+.10*h)),1,999),ac:clamp(b.ac+armorBonus,1,40),attack:clamp(b.attack+Math.round(.45*g+.6*a),-10,30),damage:clamp(b.damage+Math.round(.35*g+.4*a),-10,30),die:b.die,range:b.range,speed:b.speed}
}
// Keep authored differences from the preset when the DM tunes a staged fight.
export function scaleEncounterEnemy(enemy,base,sliders){
 const started=difficultyStats(enemy.preset,base.difficulty,base.hpDifficulty,base.defenseDifficulty,base.attackDifficulty);
 const target=difficultyStats(enemy.preset,...sliders);
 const next={...enemy};
 for(const [key,min,max] of [['hp',1,999],['ac',1,40],['attack',-10,30],['damage',-10,30]])next[key]=clamp(enemy[key]+target[key]-started[key],min,max);
 return next
}
export function encounterPartyProfile(p,objects=[]){
 const existing=objects.find(o=>o.type==='token'&&o.ownerId===p.id&&!o.hidden),weapon=attackProfile({},p),base={hp:p.hp+temporaryHp(p),ac:existing?.ac??armorClass(p),damageAffinities:effectiveAffinities(existing),...weapon};
 const regular=listAbilities(p),species=speciesTalents(p).filter(t=>!t.spent&&['attack','heal'].includes(t.type));
 const options=[],burst=[],restores=[];
 for(const a of [...regular,...species]){
  const profile=abilityProfile({...p,customAbilities:[a]},a.id);if(!profile)continue;
  if(a.type==='heal'){restores.push(Math.max(0,profile.count*(profile.die+1)/2+profile.damage));continue}
  if(a.type!=='attack')continue;
  const normalized={bonus:profile.bonus-maimModifiers(p).attackPenalty,damage:profile.damage,die:profile.die,count:profile.count,damageType:profile.damageType,...(profile.damageMultiplier?{damageMultiplier:profile.damageMultiplier}:{}),mode:profile.rollMode||'normal'};
  (a.species?burst:options).push(normalized)
 }
 // A potion or heal costs an action; credit only a bounded fraction, not
 // an unrealistic assumption that the whole backpack can be used at once.
 const potion=Object.entries(p.inventory||{}).reduce((sum,[key,count])=>{const item=ITEMS[key];return sum+(item?.dice?Math.min(2,Math.max(0,Number(count)||0))*(item.dice*2.5+(item.healBonus||0)):0)},0);
 const healing=Math.min(Math.max(0,effectiveMaxHp(p))*.30,.35*(potion+Math.max(0,...restores)));
 return {...base,options,burst,healing}
}
export function encounterEstimateDetails(enemies,party){
 if(!enemies.length||!party.length)return null;
 const hit=(bonus,ac)=>clamp((21+bonus-ac)/20,.05,.95);
 const rate=(att,def)=>{
  const normal=hit(att.bonus,def.ac),mode=att.mode||'normal',prob=mode==='advantage'?1-(1-normal)**2:mode==='disadvantage'?normal**2:normal,crit=mode==='advantage'?.0975:mode==='disadvantage'?.0025:.05,dice=att.die?(att.count||1)*(att.die+1)/2:0;
  return (prob*Math.max(0,att.damage+dice)+crit*dice)*(att.damageMultiplier||1)*affinityFactor(def.damageAffinities,att.damageType)
 };
 const offense=(p,e)=>{
  const standard=Math.max(rate(p,e),...(p.options||[]).map(a=>rate(a,e)));
  // A one-use ancestry talent is a modest burst over a typical multi-round
  // fight, never rated as though it can be cast every turn.
  const bursts=(p.burst||[]).map(a=>Math.max(0,rate(a,e)-standard)).sort((a,b)=>b-a);
  return standard+bursts.slice(0,2).reduce((sum,v)=>sum+v,0)/4
 };
 const average=(list,fn)=>list.reduce((sum,v)=>sum+fn(v),0)/list.length;
 const rounds=enemies.reduce((sum,e)=>sum+e.hp/Math.max(.2,party.reduce((n,p)=>n+offense(p,e),0)),0);
 const incoming=enemies.reduce((sum,e)=>sum+average(party,p=>rate({...e,bonus:e.attack},p)),0);
 // Keep the exact difficulty math; the breakdown is also used by the DM
 // preview. Values are estimates, not probabilities or scripted outcomes.
 const partyHp=party.reduce((sum,p)=>sum+p.hp,0);
 const healing=party.reduce((sum,p)=>sum+(p.healing||0),0);
 const hpBudget=party.reduce((sum,p)=>sum+p.hp+(p.healing||0),0);
 const projectedDamage=rounds*incoming*(enemies.length===1?1:.72);
 const pressure=projectedDamage/Math.max(1,hpBudget);
 return {rating:clamp(Math.round(1+4*Math.log2(1+3*pressure)),1,10),rounds,incoming,partyHp,healing,hpBudget,enemyHp:enemies.reduce((sum,e)=>sum+e.hp,0),projectedDamage,pressure,partyCount:party.length,enemyCount:enemies.length}
}
export function estimateEncounter(enemies,party){return encounterEstimateDetails(enemies,party)?.rating??null}
export function encounterRallyView(rally,players,live,at){
 const arrived=rally.required.filter(id=>live.has(id)&&players[id]?.hp>0&&!players[id]?.ghost&&at(id));
 return {ready:arrived.length>0&&arrived.length===rally.required.length,arrived};
}
// A normal three-person party is the baseline. Larger parties gain actions,
// so default enemies get more staying power and modest combat bonuses.
// DM can opt out to preserve manually authored exact values.
export function scaleEnemiesForParty(enemies,partySize,enabled=true){
 const extra=enabled?clamp(Math.trunc(partySize||0)-3,0,9):0;
 if(!extra)return enemies.map(e=>({...e}));
 const hpFactor=1+.23*extra,bonus=Math.ceil(extra/3);
 return enemies.map(e=>({...e,hp:clamp(Math.round(e.hp*hpFactor),1,999),ac:clamp(e.ac+bonus,1,40),attack:clamp(e.attack+bonus,-10,30),damage:clamp(e.damage+Math.ceil(extra/2),-10,30)}))
}
// Once started, rewards use the actual rated encounter difficulty rather
// than the slider alone. Explicit DM XP/GP and no-loot settings stay authoritative.
// The designated boss is the same strongest foe used by the battle layout.
 // A serious non-boss pack also has a leader reward, so high difficulty is never punished.
export function encounterLootBossIndex(e,rated=e.actualDifficulty??e.difficulty){
 const foes=e.enemies||[];
 if(!foes.length)return -1;
 const special=encounterBossIndex(foes,e.difficulty,e.rally?.authoredBoss)>=0;
 const serious=rated>=8&&foes.reduce((n,v)=>n+(Number(v.hp)||0),0)>=30;
 return special||serious?foes.reduce((best,v,i,list)=>v.hp>(list[best]?.hp||0)?i:best,0):-1;
}
export function encounterRewards(e){
 const count=e.enemies.length,rated=integer(e.actualDifficulty,1,10)?e.actualDifficulty:e.difficulty,hp=e.enemies.reduce((n,v)=>n+(Number(v.hp)||0),0),serious=rated>=8&&hp>=30;
 // Each participant earns a meaningful base reward. Actual rating already
 // accounts for party size/stats; scaled enemy HP adds a budget for larger
 // parties and harder/multi-enemy fights without punishing group play.
 const xp=Math.min(20000,Math.round(count*(45+15*rated)+hp*(.8+.12*rated)));
 const gold=Math.min(9999,Math.round(count*(12+3*rated)+hp*.16));
 const loot=e.rewards?.loot!==false;
 return {xp:e.rewards?.xp??xp,gold:e.rewards?.gold??gold,rated,serious,loot,legendaryChance:loot&&encounterLootBossIndex(e,rated)>=0?12.5:0,dropChance:loot?50:0,lootRolls:loot?count:0}
}
export function rollEncounterGear(e,p,roll){
 const r=encounterRewards(e);if(!r.loot)return [];
 const items=[];
 // One independent 50% drop roll for each defeated monster per participant.
 // The boss's successful drop is 75% Epic or 25% Legendary, always from
 // that creature's own pool. Ordinary enemies still use rated rarity.
 const boss=encounterLootBossIndex(e,r.rated);
 for(const [i,enemy] of e.enemies.entries()){
  if(roll(100)>50)continue;
  const tier=i===boss?(roll(4)===1?'mythic':'epic'):r.rated>=7?'epic':r.rated>=3?'rare':'common';
  const eligible=monsterLootFor(enemy.preset).map(name=>gearKey(name,tier)).filter(key=>(p.inventory?.[key]||0)<999);
  if(!eligible.length)continue;
  const key=eligible[roll(eligible.length)-1];if(key){addItem(p,key);items.push(key)}
 }
 return items
}
export function validateEncounter(value){
 if(!value||!Array.isArray(value.enemies)||value.enemies.length<1||value.enemies.length>20||!integer(value.difficulty,1,10))return {error:'Choose 1–20 enemies and difficulty 1–10.'};
 if(value.soloSize!==undefined&&!integer(value.soloSize,1,5))return {error:'Choose a solo enemy size from 1× to 5×.'};
 if(value.soloAnchor!==undefined&&!['auto','center','top','left','right'].includes(value.soloAnchor))return {error:'Choose a valid solo enemy position.'};
 if(value.partyScale!==undefined&&typeof value.partyScale!=='boolean')return {error:'Choose whether to scale enemies for the party.'};
 if(value.strictRange!==undefined&&typeof value.strictRange!=='boolean')return {error:'Choose whether to enforce attack range.'};
 if(value.terrain!==undefined&&!validBattleTerrain(value.terrain))return {error:'Choose a valid battleground.'};
 if(value.siteId!==undefined&&value.siteId!==null&&(typeof value.siteId!=='string'||value.siteId.length>160||!/^[-A-Za-z0-9_:]+$/.test(value.siteId)))return {error:'Choose a valid encounter location.'};
 const reward=value.rewards;
 if(reward!==undefined&&(!reward||typeof reward!=='object'||Array.isArray(reward)||reward.xp!==null&&!integer(reward.xp,0,20000)||reward.gold!==null&&!integer(reward.gold,0,9999)||typeof reward.loot!=='boolean'))return {error:'Choose automatic rewards or valid XP (0–20,000) and GP (0–9,999) per character.'};
 let name=tidy(value.name,80);if(!name)return {error:'Enter an encounter name.'};
 const enemies=[];
 for(const v of value.enemies){const label=tidy(v?.name,80);
  if(!label||!integer(v.hp,1,999)||!integer(v.ac,1,40)||!integer(v.attack,-10,30)||!integer(v.damage,-10,30)||![4,6,8,10,12].includes(v.die)||!integer(v.range,5,600)||v.range%5||!integer(v.speed,0,120)||v.speed%5)return {error:'Check enemy name, HP, AC, attack, damage, range and speed.'};
  const preset=Object.hasOwn(ENEMY_PRESETS,v.preset)?v.preset:'scout',damageAffinities=normalizeAffinities(v.damageAffinities);
  if(!damageAffinities||v.damageType!==undefined&&!ATTACK_DAMAGE_TYPES.includes(v.damageType))return {error:'Choose valid damage types and creature affinities.'};
  enemies.push({name:label,preset,damageType:v.damageType||presetDamageType(preset),damageAffinities,hp:v.hp,ac:v.ac,attack:v.attack,damage:v.damage,die:v.die,range:v.range,speed:v.speed})
 }
 // Wildlife queues store an automatically generated title in the reusable
 // editor. If that draft is later reused for a different solo creature,
 // don't let the old wildlife heading misname the new battle and its report.
 if(enemies.length===1){
  const previousPreset=wildlifeEncounterPreset(name);
  if(previousPreset&&previousPreset!==enemies[0].preset)name=enemies[0].name;
 }
 return {name,partyScale:value.partyScale!==false,strictRange:value.strictRange===true,soloSize:value.soloSize??5,soloAnchor:value.soloAnchor??'auto',...(reward?{rewards:{xp:reward.xp,gold:reward.gold,loot:reward.loot}}:{}),...(value.siteId?{siteId:value.siteId}:{}),terrain:value.terrain||'auto',notes:typeof value.notes==='string'?value.notes.trim().slice(0,1500):'',difficulty:value.difficulty,hpDifficulty:integer(value.hpDifficulty,1,10)?value.hpDifficulty:5,defenseDifficulty:integer(value.defenseDifficulty,1,10)?value.defenseDifficulty:5,attackDifficulty:integer(value.attackDifficulty,1,10)?value.attackDifficulty:5,enemies}
}

// State transitions mutate only the supplied campaign board; caller commits atomically.
// A prepared draft never reaches non-DM clients. Queueing does not modify the map.
// An authored encounter uses the actual character's hit points. A free-form
// tabletop not tied to an encounter remains independent.
export function encounterHealthBefore(board,players){
 const e=board.encounter;
 if(e?.phase!=='active')return [];
 return e.members.flatMap(id=>{const p=players[id],token=board.objects.find(o=>o.type==='token'&&o.ownerId===id&&e.tokenIds.includes(o.id));
  return p&&token?[{id,tokenId:token.id,hp:p.hp,tokenHp:token.hp,tempHp:temporaryHp(p),tokenTempHp:temporaryHp(token)}]:[]});
}
export function reconcileEncounterHealth(board,players,before,now){
 const changed=[];
 if(board.encounter?.phase!=='active')return changed;
 for(const old of before){
  const p=players[old.id],o=board.objects.find(o=>o.id===old.tokenId&&o.ownerId===old.id);
  if(!p||!o)continue;
  const tokenChanged=o.hp!==old.tokenHp,profileChanged=p.hp!==old.hp,tokenTempChanged=temporaryHp(o)!==old.tokenTempHp,profileTempChanged=temporaryHp(p)!==old.tempHp;
  if(profileTempChanged&&!tokenTempChanged){o.tempHp=temporaryHp(p);board.revision=(board.revision||0)+1}
  if(temporaryHp(p)!==temporaryHp(o)){p.tempHp=temporaryHp(o);p._updatedAt=now;changed.push(p.id)}
  if(!tokenChanged&&!profileChanged)continue;
  if(profileChanged&&!tokenChanged){
   const previous=o.hp;
   // Profile heals/DM adjustments reach the current encounter token, too.
   o.hp=Math.max(0,Math.min(o.maxHp,p.hp));
   if(o.hp>previous)afterTokenHealing(o,previous);
   else if(o.hp<previous)afterTokenDamage(o,previous,previous-o.hp);
   board.revision=(board.revision||0)+1;
  }
  const next=Math.max(0,Math.min(effectiveMaxHp(p),o.hp));
  if(p.hp!==next){p.hp=next;p._updatedAt=now;if(!changed.includes(p.id))changed.push(p.id);}
 }
 return changed;
}
const emptyContribution=()=>({damage:0,hits:0,misses:0,healing:0,support:0,defeats:0,taken:0});
function encounterDefeated(board){const e=board.encounter;if(!e||e.phase!=='active'||!e.enemies?.length)return false;const ids=e.tokenIds.slice(e.members.length);return ids.length===e.enemies.length&&ids.every(id=>board.objects.some(o=>o.id===id&&o.type==='token'&&!o.ownerId&&o.hp===0))}
export function encounterVictoryReady(board){return !board.encounter?.rewarded&&encounterDefeated(board)}
// Called only after a successful authoritative action under the same atomic
// realm transaction. Track effective HP loss, never overkill or friendly fire.
export function recordEncounterContribution(board,event,r,previousHp){
 const e=board.encounter;if(e?.phase!=='active'||e.rewarded||!r||r.error)return;
 const a=board.objects.find(o=>o.id===(r.attackerId||r.id)&&e.tokenIds.includes(o.id)),t=board.objects.find(o=>o.id===r.targetId&&e.tokenIds.includes(o.id));
 if((event!=='hazard'&&(!a||a.hidden))||t?.hidden)return;
 if(!e.contributions){e.contributions={};e.contributionsPartial=true}
 const row=token=>token?.ownerId&&e.members.includes(token.ownerId)?(e.contributions[token.ownerId]??=emptyContribution()):null;
 const actor=row(a),target=row(t);
 if(event==='hazard'){if(target&&Number.isFinite(previousHp))target.taken+=Math.max(0,previousHp-(Number(r.remaining)||0));return}
 if(event==='action'){if(actor&&['help','species','shove'].includes(r.action))actor.support++;return}
 if(event==='aid'){if(actor&&target&&r.passed)actor.support++;return}
 if(event!=='attack'||!t||r.awaitingDamage)return;
 if(r.kind==='heal'){if(actor&&target)actor.healing+=Math.max(0,Math.min(999,Number(r.healing)||0));return}
 if(typeof r.hit!=='boolean')return;
 const actual=Number.isFinite(previousHp)?Math.max(0,Math.min(999,previousHp-(Number(r.remaining)||0))):0;
 if(actor&&!t.ownerId){if(r.hit){actor.hits++;actor.damage+=actual;if(previousHp>0&&r.remaining===0)actor.defeats++}else actor.misses++}
 if(target&&!a.ownerId&&r.hit)target.taken+=actual
}
export function encounterReport(board,players){
 const e=board.encounter;if(!encounterDefeated(board))return null;
 const rewards=encounterRewards(e);
 return {id:e.id,name:e.name,terrain:e.battleTerrain||resolveBattleTerrain({choice:e.terrain,hasMap:!!board.mapId,biome:e.rally?.biome,enemies:e.enemies,boss:encounterBossIndex(e.enemies,e.difficulty,e.rally?.authoredBoss)}),rating:rewards.rated,rounds:board.round||1,claimed:!!e.rewarded,partial:!!e.contributionsPartial||!e.contributions,
  rewardPreview:{xp:rewards.xp,gold:rewards.gold,legendaryChance:rewards.legendaryChance,dropChance:rewards.dropChance,lootRolls:rewards.lootRolls},
  party:e.members.map(id=>{const p=players[id],token=board.objects.find(o=>o.type==='token'&&o.ownerId===id&&e.tokenIds.includes(o.id)),granted=e.victoryRewards?.find(r=>r.id===id);
   return {id,name:p?.name||token?.label||'Adventurer',race:p?.race??token?.race??0,className:p?.className||'',level:p?.level||1,...emptyContribution(),...(e.contributions?.[id]||{}),...(granted?{xp:granted.xp,gold:granted.gold,gear:granted.gearItems|| (granted.gear?[granted.gear]:[])}:{})}
  })
 }
}
export function encounterView(board,dm,id,rally=null,players={}){
 const e=board.encounter, draft=dm?board.encounterDraft||null:undefined;
 if(!e)return { ...(dm?{draft,library:(board.encounterLibrary||[]).map(v=>({id:v.id,name:v.name,difficulty:v.difficulty,enemyCount:v.enemies.length}))}:{}),phase:'idle' };
 const terrain=e.battleTerrain||resolveBattleTerrain({choice:e.terrain,hasMap:!!board.mapId,biome:e.rally?.biome,enemies:e.enemies,boss:encounterBossIndex(e.enemies,e.difficulty,e.rally?.authoredBoss)});
 const gathering=e.phase==='joining'&&e.rally&&rally;
 if(gathering){
  const {arrived,ready}=rally;
  return {phase:'joining',id:e.id,name:e.name,terrain,rally:true,location:e.rally.label,count:arrived.length,total:e.rally.required.length,ready,joined:arrived.includes(id),expected:e.rally.required.includes(id),...(dm?{draft,queued:e,mapAvailable:!!board.mapId,layoutParty:arrived.filter(pid=>players[pid]?.hp>0&&!players[pid]?.ghost).map(pid=>({id:pid,race:players[pid]?.race??0})),party:arrived.map(pid=>encounterPartyProfile(players[pid])),...(board.mapId?{mapParty:arrived.map(pid=>encounterPartyProfile(players[pid],board.objects))}:{}),waiting:e.rally.required.filter(pid=>!arrived.includes(pid)).map(pid=>players[pid]?.name||'Disconnected character')}:{})}
 }
 return {phase:e.phase,id:e.id,name:e.name,terrain,settingBiome:e.rally?.biome||null,strictRange:e.strictRange===true,difficulty:e.difficulty,count:e.members.length,joined:e.members.includes(id),participants:e.phase==='active'?e.tokenIds:[],won:encounterDefeated(board),victoryReady:encounterVictoryReady(board),rewarded:!!e.rewarded,...((dm||e.members.includes(id))&&encounterDefeated(board)?{report:encounterReport(board,players)}:{}),...(dm?{draft,memberIds:e.members,enemyCount:e.enemies.length,reinforcementConfig:{partyScale:e.partyScale!==false,hpDifficulty:e.hpDifficulty,defenseDifficulty:e.defenseDifficulty,attackDifficulty:e.attackDifficulty},rewardPreview:encounterRewards(e)}:{})};
}
function spaceFree(p,objects,reserved=null,minReserved=.15){
 return (!reserved||Math.hypot(p.x-reserved.x,p.y-reserved.y)>=minReserved)&&!objects.some(o=>{
  if(['building','wall','fog'].includes(o.type))return p.x>=Math.min(o.x,o.x2)&&p.x<=Math.max(o.x,o.x2)&&p.y>=Math.min(o.y,o.y2)&&p.y<=Math.max(o.y,o.y2);
  return ['token','npc'].includes(o.type)&&Math.hypot(p.x-o.x,p.y-o.y)<.068
 });
}
// Place the strongest enemy centrally, then the next strongest alternately
// on either flank. Additional ranks extend toward the back of the arena.
// Keep draft array order intact for initiative/rewards and avoid authored walls.
export function enemyFormation(enemies,objects=[],anchor={x:.5,y:.5}){
 if(!Array.isArray(enemies)||!enemies.length||enemies.length>20)return null;
 const order=enemies.map((e,i)=>({i,hp:e.hp})).sort((a,b)=>b.hp-a.hp||a.i-b.i);
 const occupied=objects.slice(),points=Array(enemies.length);
 const grid=[];for(let y=0;y<13;y++)for(let x=0;x<13;x++)grid.push({x:.08+x*.07,y:.08+y*.07});
 const valid=p=>p.x>=.08&&p.x<=.92&&p.y>=.08&&p.y<=.92;
 const choose=(preferred,leader=null)=>{
  const candidates=[preferred,...grid.slice().sort((a,b)=>Math.hypot(a.x-preferred.x,a.y-preferred.y)-Math.hypot(b.x-preferred.x,b.y-preferred.y))];
  return candidates.find(p=>valid(p)&&spaceFree(p,occupied,leader,.14))||null
 };
 const lead=choose(anchor);if(!lead)return null;points[order[0].i]=lead;occupied.push({...lead,type:'token'});
 const slots=[];
 for(const offset of [.22,.37])for(const side of [-1,1])slots.push({x:lead.x+side*offset,y:lead.y});
 for(const depth of [.17,.33,.44])for(const offset of [0,-.18,.18,-.35,.35])slots.push({x:lead.x+offset,y:Math.max(.08,lead.y-depth)});
 for(let rank=1;rank<order.length;rank++){
  const chosen=choose(slots[rank-1]||{x:lead.x,y:.12},lead);if(!chosen)return null;
  points[order[rank].i]=chosen;occupied.push({...chosen,type:'token'});
 }
 return {points,leaderIndex:order[0].i,leader:lead}
}
// Spread the party in centered, balanced rows on the opposite side of the
// arena. Reserve a boss before laying out players; check authored obstacles.
export function partyFormation(count,objects=[],boss=null){
 if(!Number.isInteger(count)||count<0||count>300)return null;
 if(count===0)return [];
 const anchor=boss||{x:.5,y:.15},side=Math.abs(anchor.x-.5)>Math.abs(anchor.y-.5)+.08,reverse=side?anchor.x>.5:anchor.y>.5;
 const orient=(along,depth)=>side?{x:reverse?1-depth:depth,y:along}:{x:along,y:reverse?1-depth:depth};
 const rows=Math.ceil(count/6),ideal=[];
 for(let row=0,left=count;row<rows;row++){
  const n=Math.ceil(left/(rows-row));left-=n;
  const gap=n<=1?0:Math.min(.22,.72/(n-1)),depth=.83-Math.min(.36,row*.11);
  for(let i=0;i<n;i++)ideal.push(orient(.5+(i-(n-1)/2)*gap,depth));
 }
 // Alternate symmetric depths/widths before trying nearest free points.
 for(const shift of [0,-.07,.07,-.14,.14])for(const stretch of [1,.86,.72]){
  const candidate=ideal.map(p=>side?{x:p.x+shift,y:.5+(p.y-.5)*stretch}:{x:.5+(p.x-.5)*stretch,y:p.y+shift});
  const occupied=objects.slice();
  if(candidate.every(p=>{if(p.x<.08||p.x>.92||p.y<.08||p.y>.92||!spaceFree(p,occupied,boss,.26))return false;occupied.push({...p,type:'token'});return true}))return candidate;
 }
 const occupied=objects.slice(),result=[];
 for(const preferred of ideal){
  const candidates=[];for(let y=0;y<13;y++)for(let x=0;x<13;x++)candidates.push({x:.08+x*.07,y:.08+y*.07});
  candidates.sort((a,b)=>Math.hypot(a.x-preferred.x,a.y-preferred.y)-Math.hypot(b.x-preferred.x,b.y-preferred.y));
  const p=candidates.find(p=>spaceFree(p,occupied,boss,.20));if(!p)return null;result.push(p);occupied.push({...p,type:'token'});
 }
 return result;
}
// Optional DM-controlled reinforcements enter from a clear perimeter, at
// the end of the existing initiative order. No rolls, changes to active turn
// or action resets. The exact preview is recomputed server-side on confirmation.
const reinforcementSides=['north','east','west','south'];
const edgePositions=(board,count,side)=>{
 const n=board.grid||24,points=[],occupied=(board.objects||[]).slice(),inset=Math.max(2,Math.ceil(n*.07)),cap=n-inset;
 const valid=p=>p.x>=inset/n&&p.x<=cap/n&&p.y>=inset/n&&p.y<=cap/n;
 const edge=p=>side==='north'?p.y:side==='south'?1-p.y:side==='west'?p.x:1-p.x;
 const horizontal=side==='north'||side==='south';
 for(let i=0;i<count;i++){
  const gap=count<=1?0:Math.min(.30,.73/(count-1)),along=.5+(i-(count-1)/2)*gap,depth=.22;
  const ideal=horizontal?{x:along,y:side==='north'?depth:1-depth}:{x:side==='west'?depth:1-depth,y:along};
  const candidates=[];for(let y=inset;y<=cap;y++)for(let x=inset;x<=cap;x++){const p={x:x/n,y:y/n};if(edge(p)<=.29)candidates.push(p)}
  candidates.sort((a,b)=>Math.hypot(a.x-ideal.x,a.y-ideal.y)-Math.hypot(b.x-ideal.x,b.y-ideal.y)||a.x-b.x||a.y-b.y);
  const p=candidates.find(p=>valid(p)&&spaceFree(p,occupied)&&!occupied.some(o=>o.type==='token'&&(Math.hypot(p.x-o.x,p.y-o.y)<(o.boss ? .22 : .105)||o.boss&&Math.abs(p.x-o.x)<.18*(o.bossScale||5)/5&&p.y>o.y-.37*(o.bossScale||5)/5&&p.y<o.y+.08)));
  if(!p)return null;points.push(p);occupied.push({...p,type:'token'})
 }
 return points
};
export function reinforcementPreview(board,input){
 const e=board?.encounter,ids=e?.tokenIds||e?.participants||[],objects=board?.objects||[],enemies=objects.filter(o=>ids.includes(o.id)&&o.type==='token'&&!o.ownerId);
 if(!board?.active||e?.phase!=='active'||!board.round||e.id!==input?.encounterId||e.rewarded||e.victoryReady||!enemies.some(o=>o.hp>0))return {error:'Reinforcements are available only before the encounter is won.'};
 if(board.pendingDamage||board.pendingShove||pendingConcentration(board).length)return {error:'Resolve the pending attack, contest or concentration save first.'};
 const count=input.count,enemyCount=e.enemyCount??e.enemies?.length??enemies.length,config=e.reinforcementConfig||e;
 if(!integer(count,1,4)||enemyCount+count>20||objects.length+count>300)return {error:'Add 1–4 reinforcements, up to 20 enemies per encounter.'};
 if(!Object.hasOwn(ENEMY_PRESETS,input.preset)||!integer(input.difficulty,1,10)||!['auto',...reinforcementSides].includes(input.side)||typeof input.name!=='string'||input.name.length>60)return {error:'Choose a valid creature, difficulty, entry edge and name.'};
 const party=objects.filter(o=>ids.includes(o.id)&&o.type==='token'&&o.ownerId),partyCount=e.members?.length??e.count??party.length,cx=party.reduce((sum,o)=>sum+o.x,0)/Math.max(1,party.length),cy=party.reduce((sum,o)=>sum+o.y,0)/Math.max(1,party.length);
 const anchors={north:{x:.5,y:.08},east:{x:.92,y:.5},west:{x:.08,y:.5},south:{x:.5,y:.92}};
 const order=input.side==='auto'?reinforcementSides.slice().sort((a,b)=>Math.hypot(cx-anchors[b].x,cy-anchors[b].y)-Math.hypot(cx-anchors[a].x,cy-anchors[a].y)):[input.side];
 let side,positions;for(const k of order){const p=edgePositions(board,count,k);if(p){side=k;positions=p;break}}
 if(!positions)return {error:'No clear space on that edge. Choose another entry edge.'};
 const base={preset:input.preset,damageType:presetDamageType(input.preset),damageAffinities:presetAffinities(input.preset),...difficultyStats(input.preset,input.difficulty,config.hpDifficulty,config.defenseDifficulty,config.attackDifficulty)},scaled=scaleEnemiesForParty([base],partyCount,config.partyScale!==false)[0];
 const name=tidy(input.name,60)||ENEMY_PRESETS[input.preset].name;
 const additions=positions.map((p,i)=>({...scaled,name:name+' · R'+(enemyCount+i+1),...p}));
 const stamp=JSON.stringify([e.id,board.turnSequence||0,enemyCount,side,additions]);
 return {additions,side,stamp}
}
export function forecastReinforcements(board,players,input){
 const plan=reinforcementPreview(board,input);if(plan.error)return plan;
 const e=board.encounter,profiles=e.ratingParty||e.members.map(id=>players[id]).filter(Boolean).map(p=>encounterPartyProfile({...p,hp:effectiveMaxHp(p),tempHp:0},board.objects));
 const enemies=[...e.enemies,...plan.additions.map(({x,y,...enemy})=>enemy)];
 const rating=Math.max(e.actualDifficulty??e.difficulty,estimateEncounter(enemies,profiles)??e.difficulty);
 const rewards=encounterRewards({...e,enemies,actualDifficulty:rating});
 return {...plan,rating,rewards:{xp:rewards.xp,gold:rewards.gold,loot:rewards.loot,legendaryChance:rewards.legendaryChance,dropChance:rewards.dropChance,lootRolls:rewards.lootRolls}}
}
export function applyReinforcements(board,players,input,makeId){
 if(input?.confirm!==true||typeof input.stamp!=='string'||input.stamp.length>12000)return {error:'Preview and confirm the reinforcements first.'};
 const plan=forecastReinforcements(board,players,input);if(plan.error)return plan;
 if(input.expectedRating!==undefined&&input.expectedRating!==plan.rating)return {error:'The estimated difficulty changed. Review the new preview.'};
 if(input.stamp!==plan.stamp)return {error:'The battle or arrival space changed. Review the current preview.'};
 const e=board.encounter,prior=normalizeTurns(board.turns,board.objects),minimum=Math.min(...prior.map(t=>t.initiative));
 if(!Number.isFinite(minimum)||prior.length+plan.additions.length>100)return {error:'The initiative order is unavailable or full.'};
 const initiative=Math.max(-99,minimum-1),arrivals=[],entries=[];let tieRank=0;
 const orderedPrior=prior.map(t=>t.initiative===initiative?{...t,tieRank:tieRank++}:t);
 for(const {x,y,...enemy} of plan.additions){
  const o={id:makeId(),type:'token',label:enemy.name,x,y,color:'red',size:.05,hidden:false,hp:enemy.hp,maxHp:enemy.hp,ac:enemy.ac,speed:enemy.speed,condition:'None',attackDie:enemy.die,attackRange:enemy.range,attackBonus:enemy.attack,attackDamage:enemy.damage,attackDamageType:enemy.damageType,damageAffinities:enemy.damageAffinities||{},enemyPreset:enemy.preset,reinforcement:true};
  arrivals.push(o);entries.push({id:o.id,initiative,tieRank:tieRank++});e.enemies.push(enemy);e.tokenIds.push(o.id)
 }
 board.objects.push(...arrivals);board.turns=normalizeTurns([...orderedPrior,...entries],board.objects);
 e.actualDifficulty=plan.rating;
 return {side:plan.side,tokens:arrivals.map(({id,label,x,y})=>({id,label,x,y})),initiative,rating:e.actualDifficulty}
}
export function encounterTransition(board,players,actor,dm,action,data,makeId,roll,rally=null,now=Date.now()){
 if(['library-add','library-read','library-remove'].includes(action)){
  if(!dm)return {error:'Dungeon Master permission required'};
  if(board.encounter||board.round)return {error:'Finish the current combat or queue first.'};
  const entries=board.encounterLibrary||[];
  if(action==='library-add'){
   const draft=validateEncounter(data);if(draft.error)return draft;
   if(entries.length>=20)return {error:'Your library holds 20 encounters. Remove a saved copy first.'};
   if(entries.some(({id,...v})=>JSON.stringify(v)===JSON.stringify(draft)))return {error:'This exact encounter is already in your library.'};
   board.encounterLibrary=[{...draft,id:makeId()},...entries];return {ok:true};
  }
  const selected=entries.find(v=>v.id===data?.id);if(!selected)return {error:'Saved encounter not found.'};
  if(action==='library-read'){const {id,...draft}=selected;return {ok:true,libraryDraft:JSON.parse(JSON.stringify(draft))}}
  if(data.confirm!=='REMOVE')return {error:'Confirm removal of this saved copy.'};
  board.encounterLibrary=entries.filter(v=>v.id!==selected.id);return {ok:true};
 }
 if(action==='save'){
  if(!dm)return {error:'Dungeon Master permission required'};
  if(board.encounter||board.round)return {error:'Finish the current combat or queue first.'};
  const draft=validateEncounter(data);if(draft.error)return draft;board.encounterDraft={...draft,id:makeId()};return {ok:true};
 }
 const e=board.encounter;
 if(action==='save-queue'){
  if(!dm)return {error:'Dungeon Master permission required'};
  if(e||board.round)return {error:'Finish the current combat or queue first.'};
  const draft=validateEncounter(data?.draft);if(draft.error)return draft;
  if(!rally)return {error:'Choose an available encounter location and at least one living online character.'};
  const saved={...draft,id:makeId()};
  board.encounterDraft=saved;
  delete board.lastVictory;
  board.encounter={...saved,id:makeId(),phase:'joining',members:[],tokenIds:[],rally};
  return {ok:true};
 }
 if(action==='queue'){
  if(!dm)return {error:'Dungeon Master permission required'};
  const draft=board.encounterDraft;if(!draft||draft.id!==data?.draftId)return {error:'Save the latest draft before opening the queue.'};
  if(e||board.round)return {error:'Finish the current combat or queue first.'};
  delete board.lastVictory;
  board.encounter={...draft,id:makeId(),phase:'joining',members:[],tokenIds:[],...(rally?{rally}:{})};return {ok:true};
 }
 if(!e||data?.id!==e.id)return {error:'Encounter is no longer available.'};
 if(action==='join'||action==='leave'){
  if(e.rally)return {error:'Walk to '+e.rally.label+' to join this encounter.'};
  if(e.phase!=='joining')return {error:'The encounter has already started.'};
  if(!Object.hasOwn(players,actor))return {error:'Create your character first.'};
  if(action==='join'&&players[actor].ghost)return {error:'Exit ghost mode before joining combat.'};
  if(action==='join'&&players[actor].hp===0)return {error:'Your character has no HP.'};
  if(action==='join'&&!e.members.includes(actor))e.members.push(actor);
  if(action==='leave')e.members=e.members.filter(id=>id!==actor);
  return {ok:true};
 }
 if(!dm)return {error:'Dungeon Master permission required'};
 if(action==='begin'){
  if(e.phase!=='joining'||board.round)return {error:'Encounter already started or another combat is active.'};
  if(e.rally&&!rally?.ready)return {error:'All required players must still be at the encounter location.'};
  let tuning=e.rally?validateEncounter({...data?.tuning,rewards:data?.tuning?.rewards??e.rewards}):e;
  if(tuning.error)return tuning;
  if(e.rally&&(tuning.enemies.length!==e.enemies.length||tuning.enemies.some((v,i)=>v.preset!==e.enemies[i].preset)))return {error:'The encounter party can tune existing enemies only.'};
  const members=(e.rally?rally.arrived:e.members).map(id=>players[id]).filter(p=>p&&p.hp>0&&!p.ghost);
  if(!members.length)return {error:'At least one living character must join the queue.'};
  tuning={...tuning,enemies:scaleEnemiesForParty(tuning.enemies,members.length,tuning.partyScale!==false)};
  // Stage everything before changing the board. On generated arenas arrange
  // every participating token; on an authored map honor explicitly placed ones.
  const ids=[],moved=[];
  const specialBoss=encounterBossIndex(tuning.enemies,tuning.difficulty,e.rally?.authoredBoss);
  const strongest=tuning.enemies.reduce((best,v,i,list)=>v.hp>list[best].hp?i:best,0),bossIndex=specialBoss>=0?strongest:-1;
  const battleTerrain=resolveBattleTerrain({choice:e.rally&&data?.tuning?.terrain===undefined?e.terrain:tuning.terrain,hasMap:!!board.mapId,biome:e.rally?.biome,enemies:tuning.enemies,boss:bossIndex});
  // An encounter borrows a fresh arena. The manually authored tabletop
  // is a separate persistent layout and is restored on End encounter.
  // Legacy generated enemy tokens are identified by their preset.
  const priorObjects=board.objects.filter(o=>!(o.type==='token'&&!o.ownerId&&o.enemyPreset));
  const priorTurns=(board.turns||[]).filter(t=>priorObjects.some(o=>o.id===t.id)).map(t=>({...t}));
  const priorBoard={objects:JSON.parse(JSON.stringify(priorObjects)),turns:priorTurns,active:board.active,grid:board.grid,notes:board.notes,attackCover:board.attackCover,attackModes:board.attackModes};
  const baseObjects=battleTerrain==='map'?JSON.parse(JSON.stringify(priorObjects)):[];
  const ratingParty=members.map(p=>encounterPartyProfile(p,baseObjects)),actualDifficulty=estimateEncounter(tuning.enemies,ratingParty)??tuning.difficulty;
  const existingByMember=new Map();
  for(const p of members){const existing=baseObjects.find(o=>o.type==='token'&&o.ownerId===p.id);if(existing){if(existing.hidden)return {error:'Reveal '+p.name+'’s existing battle token first.'};existingByMember.set(p.id,existing)}}
  const arranged=members.filter(p=>battleTerrain!=='map'||!existingByMember.has(p.id)),arrangedIds=new Set(arranged.map(p=>existingByMember.get(p.id)?.id).filter(Boolean));
  const objects=baseObjects.filter(o=>!arrangedIds.has(o.id));
  const solo=tuning.enemies.length===1,anchors={auto:{x:.5,y:.5},center:{x:.5,y:.5},top:{x:.5,y:.4},left:{x:.24,y:.5},right:{x:.76,y:.5}};
  const preferred=solo?anchors[tuning.soloAnchor||'auto']:{x:.5,y:.5};
  const enemyLayout=enemyFormation(tuning.enemies,objects,preferred);if(!enemyLayout)return {error:'Not enough room for all enemies.'};
  const occupied=[...objects,...enemyLayout.points.map(p=>({...p,type:'token'}))];
  const formation=partyFormation(arranged.length,occupied,enemyLayout.leader);
  if(!formation)return {error:'Not enough room on the map for all party tokens.'};
  const positions=new Map(arranged.map((p,i)=>[p.id,formation[i]]));
  for(const p of members){
   const existing=existingByMember.get(p.id),location=positions.get(p.id);
   if(existing){if(location){objects.push({...existing,...location});moved.push([existing,location])}ids.push(existing.id);continue}
   const o={id:makeId(),type:'token',ownerId:p.id,race:p.race,label:p.name,...location,color:'green',size:.05,hidden:false,hp:p.hp,tempHp:temporaryHp(p),maxHp:effectiveMaxHp(p),maimBaseMaxHp:p.maxHp,ac:armorClass(p),speed:equipmentSpeed(p),equipment:equipmentFor(p),autoGear:true,condition:'None'};
   objects.push(o);ids.push(o.id)
  }
  for(const [i,v] of tuning.enemies.entries()){
   const boss=i===bossIndex,location=enemyLayout.points[i];if(!location)return {error:'Not enough room on the map for all enemies.'};
   const o={id:makeId(),type:'token',label:v.name,...location,color:'red',size:.05,hidden:false,hp:v.hp,maxHp:v.hp,ac:v.ac,speed:v.speed,condition:'None',attackDie:v.die,attackRange:v.range,attackBonus:v.attack,attackDamage:v.damage,attackDamageType:v.damageType,damageAffinities:v.damageAffinities||{},enemyPreset:v.preset,...(boss?{boss:true,...(solo?{bossScale:tuning.soloSize??5}:{})}:{})};objects.push(o);ids.push(o.id)
  }
  if(objects.length>300)return {error:'Map capacity exceeded; remove unused objects first.'};
  const order=ids.map(id=>({...initiativeEntry(objects.find(o=>o.id===id),players,roll),hidden:false})).sort((a,b)=>b.initiative-a.initiative||a.id.localeCompare(b.id));
  for(const [token,location] of moved)Object.assign(token,location);
  for(const p of members){const token=existingByMember.get(p.id);if(token){
    token.hp=p.hp;token.tempHp=temporaryHp(p);token.maxHp=effectiveMaxHp(p);token.maimBaseMaxHp=p.maxHp;
    clearDeathSaves(token,true);
   }}
  board.objects=objects;if(battleTerrain!=='map'){board.grid=24;board.notes=''}delete board.attackCover;delete board.attackModes;board.turns=order;board.activeTurn=null;board.round=0;board.active=true;delete board.pendingDamage;delete board.pendingShove;
  // Existing participant tokens may have spent actions in earlier combats. Clear turn-local state only.
  for(const o of board.objects.filter(o=>ids.includes(o.id)))for(const key of ['moveRound','moveSpent','moveSpentFeet','attackRound','dashRound','dodgeRound','helpRound','helpTargetId','lastAction','deathSaveRound','speciesVeilUntil','speciesMarkUntil','speciesFocusUntil','speciesWardUntil'])delete o[key];
  Object.assign(e,{...tuning,actualDifficulty,ratingParty,battleTerrain,id:e.id,phase:'active',members:members.map(p=>p.id),tokenIds:ids,priorTurns,priorBoard,contributions:Object.fromEntries(members.map(p=>[p.id,emptyContribution()]))});return {ok:true};
 }
 if(action==='victory'){
  if(e.rewarded)return {error:'Victory rewards were already distributed.'};
  if(!encounterVictoryReady(board))return {error:'Defeat all encounter enemies before awarding victory.'};
  const party=e.members.map(id=>players[id]).filter(Boolean);if(!party.length)return {error:'No participants.'};
  const {serious,xp,gold,loot}=encounterRewards(e),rewards=party.map(p=>({id:p.id,name:p.name,xp:Math.min(xp,Math.max(0,355000-p.xp)),gold:Math.min(gold,Math.max(0,999999-p.gold))}));
  for(const p of party){const r=rewards.find(r=>r.id===p.id),gear=loot?rollEncounterGear(e,p,roll):[];if(gear.length){r.gear=gear[0];r.gearItems=gear}awardXP(p,r.xp);p.gold+=r.gold}e.victoryRewards=rewards;e.rewarded=true;return {ok:true,rewards,serious}
 }
 if(action==='end'){
  // Finishing a won encounter and issuing rewards is a single transaction.
  // Preserve legacy clients' explicit unclaimed-end behavior when no choice
  // is sent, but modern clients must review a newly won fight before ending.
  const finish=data?.finish;
  if(finish!==undefined&&!['award','skip','plain'].includes(finish))return {error:'Choose how to finish the encounter.'};
  if(finish==='plain'&&encounterVictoryReady(board))return {error:'Victory rewards are ready. Review how to finish the encounter.'};
  if((finish==='award'||finish==='skip')&&!encounterDefeated(board))return {error:'The encounter is no longer won. Review combat before ending.'};
  if(finish==='skip'&&e.rewarded)return {error:'Rewards have already been distributed. End the encounter normally.'};
  let finalRewards=null;
  if(finish==='award'&&!e.rewarded){
   const granted=encounterTransition(board,players,actor,dm,'victory',{id:e.id},makeId,roll);
   if(granted.error)return granted;
   finalRewards=granted.rewards;
  }
  const report=encounterReport(board,players);
  // Retain only the latest completion so each participating client can finish
  // its victory presentation even if the arena disappears in the same poll.
  if(report)board.lastVictory={report,at:now};else delete board.lastVictory;
  // A completed victory starts the celebratory realm aura only when the
  // encounter actually ends and participants return, not when loot is previewed
  // or claimed. Clearing the encounter makes this transition once-only.
  if(report)for(const id of e.members){const p=players[id];if(p&&!p.ghost){p.victoryAuraUntil=now+60000;p._updatedAt=now}}
  if(e.phase==='active'){
   // Persist final character HP/THP before replacing temporary tokens. All
   // normal realm events also synchronize health on each change.
   for(const id of e.members||[]){const p=players[id],o=board.objects.find(o=>o.type==='token'&&o.ownerId===id&&e.tokenIds.includes(o.id));if(p&&o){p.hp=Math.max(0,Math.min(effectiveMaxHp(p),o.hp));p.tempHp=temporaryHp(o)}}
   board.activeTurn=null;board.round=0;
   for(const o of board.objects.filter(o=>e.tokenIds.includes(o.id)))expireConditions(o,board.round,true);
   for(const o of board.objects.filter(o=>e.tokenIds.includes(o.id)))for(const key of ['moveRound','moveSpent','moveSpentFeet','attackRound','dashRound','dodgeRound','helpRound','helpTargetId','lastAction','deathSaveRound','speciesVeilUntil','speciesMarkUntil','speciesFocusUntil','speciesWardUntil'])delete o[key]
   if(e.priorBoard){
    const prior=e.priorBoard;board.objects=prior.objects;board.turns=prior.turns;
    for(const key of ['active','grid','notes','attackCover','attackModes']){if(prior[key]===undefined)delete board[key];else board[key]=prior[key]}
   }else{
    // Existing campaigns may be ending a fight created before isolation.
    // Remove only known encounter foes; never delete unknown authored scenery.
    board.objects=board.objects.filter(o=>!(o.type==='token'&&!o.ownerId&&e.tokenIds.includes(o.id)));
    board.turns=(e.priorTurns||[]).filter(t=>board.objects.some(o=>o.id===t.id));delete board.attackCover;delete board.attackModes;
   }
  }
  delete board.pendingDamage;delete board.pendingShove;delete board.encounter;return {ok:true,...(report?{report}:{}),...(finalRewards?{rewards:finalRewards}:{})};
 }
 return {error:'Unknown encounter action.'};
}
