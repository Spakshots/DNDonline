import {awardXP,addItem} from './rules.js';
import {armorClass,equipmentSpeed,equipmentFor,BASE_GEAR,gearKey,gearInfo} from './equipment.js';
// DM encounter authoring. Original generic creature presets are game adaptations,
// not a challenge-rating calculator or official stat blocks.
export const ENEMY_PRESETS=Object.freeze({
 scout:{name:'Forest scout',hp:12,ac:12,attack:3,damage:1,die:6,range:30,speed:30},
 brute:{name:'Wild brute',hp:24,ac:13,attack:4,damage:2,die:8,range:5,speed:25},
 guardian:{name:'Stone guardian',hp:36,ac:16,attack:5,damage:3,die:10,range:5,speed:20},
 mystic:{name:'Ruined-temple mystic',hp:18,ac:12,attack:4,damage:2,die:8,range:60,speed:30},
 beast:{name:'Forest beast',hp:16,ac:13,attack:4,damage:2,die:6,range:5,speed:40}
});
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const tidy=(s,len)=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,len):'';
export function difficultyStats(preset='scout',overall=5,hpDifficulty=5,defenseDifficulty=5,attackDifficulty=5){
 const b=Object.hasOwn(ENEMY_PRESETS,preset)?ENEMY_PRESETS[preset]:ENEMY_PRESETS.scout;
 const level=n=>integer(n,1,10)?n:5,g=level(overall)-5,h=level(hpDifficulty)-5,d=level(defenseDifficulty)-5,a=level(attackDifficulty)-5;
 return {hp:clamp(Math.round(b.hp*(1+.09*g+.10*h)),1,999),ac:clamp(b.ac+Math.round(.45*g+.6*d),1,40),attack:clamp(b.attack+Math.round(.45*g+.6*a),-10,30),damage:clamp(b.damage+Math.round(.35*g+.4*a),-10,30),die:b.die,range:b.range,speed:b.speed}
}
export function validateEncounter(value){
 if(!value||!Array.isArray(value.enemies)||value.enemies.length<1||value.enemies.length>20||!integer(value.difficulty,1,10))return {error:'Choose 1–20 enemies and difficulty 1–10.'};
 const name=tidy(value.name,80);if(!name)return {error:'Enter an encounter name.'};
 const enemies=[];
 for(const v of value.enemies){const label=tidy(v?.name,80);
  if(!label||!integer(v.hp,1,999)||!integer(v.ac,1,40)||!integer(v.attack,-10,30)||!integer(v.damage,-10,30)||![4,6,8,10,12].includes(v.die)||!integer(v.range,5,600)||v.range%5||!integer(v.speed,0,120)||v.speed%5)return {error:'Check enemy name, HP, AC, attack, damage, range and speed.'};
  enemies.push({name:label,preset:Object.hasOwn(ENEMY_PRESETS,v.preset)?v.preset:'scout',hp:v.hp,ac:v.ac,attack:v.attack,damage:v.damage,die:v.die,range:v.range,speed:v.speed})
 }
 return {name,difficulty:value.difficulty,hpDifficulty:integer(value.hpDifficulty,1,10)?value.hpDifficulty:5,defenseDifficulty:integer(value.defenseDifficulty,1,10)?value.defenseDifficulty:5,attackDifficulty:integer(value.attackDifficulty,1,10)?value.attackDifficulty:5,enemies}
}

// State transitions mutate only the supplied campaign board; caller commits atomically.
// A prepared draft never reaches non-DM clients. Queueing does not modify the map.
export function encounterVictoryReady(board){const e=board.encounter;if(!e||e.phase!=='active'||e.rewarded||!e.enemies?.length)return false;const ids=e.tokenIds.slice(e.members.length);return ids.length===e.enemies.length&&ids.every(id=>board.objects.some(o=>o.id===id&&o.type==='token'&&!o.ownerId&&o.hp===0))}
export function encounterView(board,dm,id){
 const e=board.encounter, draft=dm?board.encounterDraft||null:undefined;
 if(!e)return { ...(dm?{draft}:{}),phase:'idle' };
 return {phase:e.phase,id:e.id,name:e.name,difficulty:e.difficulty,count:e.members.length,joined:e.members.includes(id),participants:e.phase==='active'?e.tokenIds:[],victoryReady:encounterVictoryReady(board),rewarded:!!e.rewarded,...(dm?{draft,memberIds:e.members,enemyCount:e.enemies.length}:{})};
}
function spot(objects,front){
 // Grid-independent free-space search, respecting walls and existing objects.
 const candidates=[];
 for(let row=0;row<9;row++)for(let col=0;col<10;col++)candidates.push({x:.08+col*.092,y:front ? .15+row*.08 : .86-row*.08});
 return candidates.find(p=>!objects.some(o=>{
  if(['building','wall','fog'].includes(o.type))return p.x>=Math.min(o.x,o.x2)&&p.x<=Math.max(o.x,o.x2)&&p.y>=Math.min(o.y,o.y2)&&p.y<=Math.max(o.y,o.y2);
  return ['token','npc'].includes(o.type)&&Math.hypot(p.x-o.x,p.y-o.y)<.068
 }))||null;
}
export function encounterTransition(board,players,actor,dm,action,data,makeId,roll){
 if(action==='save'){
  if(!dm)return {error:'Dungeon Master permission required'};
  if(board.encounter||board.round)return {error:'Finish the current combat or queue first.'};
  const draft=validateEncounter(data);if(draft.error)return draft;board.encounterDraft={...draft,id:makeId()};return {ok:true};
 }
 const e=board.encounter;
 if(action==='queue'){
  if(!dm)return {error:'Dungeon Master permission required'};
  const draft=board.encounterDraft;if(!draft||draft.id!==data?.draftId)return {error:'Save the latest draft before opening the queue.'};
  if(e||board.round)return {error:'Finish the current combat or queue first.'};
  board.encounter={...draft,id:makeId(),phase:'joining',members:[],tokenIds:[]};return {ok:true};
 }
 if(!e||data?.id!==e.id)return {error:'Encounter is no longer available.'};
 if(action==='join'||action==='leave'){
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
  const members=e.members.map(id=>players[id]).filter(p=>p&&p.hp>0);
  if(!members.length)return {error:'At least one living character must join the queue.'};
  // Stage everything before changing the board. Existing tokens, terrain and map remain intact.
  const added=[],ids=[],priorTurns=(board.turns||[]).map(t=>({...t}));
  const objects=board.objects.slice();
  for(const p of members){
   const existing=objects.find(o=>o.type==='token'&&o.ownerId===p.id);
   if(existing){if(existing.hidden||existing.hp===0)return {error:'Reveal or heal '+p.name+'’s existing battle token first.'};ids.push(existing.id);continue}
   const location=spot(objects,false);if(!location)return {error:'Not enough room on the map for all party tokens.'};
   const o={id:makeId(),type:'token',ownerId:p.id,race:p.race,label:p.name,...location,color:'green',size:.05,hidden:false,hp:p.hp,maxHp:p.maxHp,ac:armorClass(p),speed:equipmentSpeed(p),equipment:equipmentFor(p),autoGear:true,condition:'None'};
   objects.push(o);added.push(o);ids.push(o.id)
  }
  for(const v of e.enemies){
   const location=spot(objects,true);if(!location)return {error:'Not enough room on the map for all enemies.'};
   const o={id:makeId(),type:'token',label:v.name,...location,color:'red',size:.05,hidden:false,hp:v.hp,maxHp:v.hp,ac:v.ac,speed:v.speed,condition:'None',attackDie:v.die,attackRange:v.range,attackBonus:v.attack,attackDamage:v.damage};objects.push(o);added.push(o);ids.push(o.id)
  }
  if(objects.length>300)return {error:'Map capacity exceeded; remove unused objects first.'};
  const order=ids.map(id=>({id,initiative:roll(20),hidden:false})).sort((a,b)=>b.initiative-a.initiative||a.id.localeCompare(b.id));
  board.objects.push(...added);board.turns=order;board.activeTurn=null;board.round=0;board.active=true;
  // Existing participant tokens may have spent actions in earlier combats. Clear turn-local state only.
  for(const o of board.objects.filter(o=>ids.includes(o.id)))for(const key of ['moveRound','moveSpent','attackRound','dashRound','dodgeRound','lastAction'])delete o[key];
  Object.assign(e,{phase:'active',members:members.map(p=>p.id),tokenIds:ids,priorTurns});return {ok:true};
 }
 if(action==='victory'){
  if(e.rewarded)return {error:'Victory rewards were already distributed.'};
  if(!encounterVictoryReady(board))return {error:'Defeat all encounter enemies before awarding victory.'};
  const party=e.members.map(id=>players[id]).filter(Boolean);if(!party.length)return {error:'No participants.'};
  const serious=e.difficulty>=8&&e.enemies.reduce((n,v)=>n+v.hp,0)>=30,xp=Math.min(1000,e.enemies.length*(15+8*e.difficulty)),gold=Math.min(100,e.enemies.length+e.difficulty+1),rewards=party.map(p=>({id:p.id,name:p.name,xp,gold}));
  // No Mythic gear in ordinary shops or chests; only a real cleared high-difficulty
  // encounter may roll it. One party drop, not a guaranteed legendary every fight.
  const chance=roll(100),tier=serious&&chance<=18?'mythic':chance<=30&&e.difficulty>=5?'epic':chance<=55?'rare':null;
  if(tier){const recipient=party[roll(party.length)-1],bases=Object.keys(BASE_GEAR),key=gearKey(bases[roll(bases.length)-1],tier);if((recipient.inventory?.[key]||0)<999){addItem(recipient,key);rewards.find(r=>r.id===recipient.id).gear=key}}
  for(const p of party){awardXP(p,xp);p.gold+=gold}e.rewarded=true;return {ok:true,rewards,serious}
 }
 if(action==='end'){
  if(e.phase==='active'){board.turns=(e.priorTurns||[]).filter(t=>board.objects.some(o=>o.id===t.id));board.activeTurn=null;board.round=0;
   for(const o of board.objects.filter(o=>e.tokenIds.includes(o.id)))for(const key of ['moveRound','moveSpent','attackRound','dashRound','dodgeRound','lastAction'])delete o[key]
  }
  delete board.encounter;return {ok:true};
 }
 return {error:'Unknown encounter action.'};
}
