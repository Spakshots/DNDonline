// Campaign scene cues. The caller supplies server-authoritative characters, online
// identities, and board state; nothing here trusts a client-provided recipient list.
import {absorbDamage} from './temporary-hp.js';
import {objectiveLocations} from './campaign-objectives.js';
import {WEATHER,environmentFor} from './environment.js';
import {ENEMY_PRESETS,difficultyStats,encounterTransition} from './encounter.js';
const kinds=['dialogue','trap','weather','ambush'],scopes=['party','location','player'];
const tidy=(s,n)=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):'';
const int=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
export const SCENE_TONES=['auto','mystery','danger','victory','silent'];
export const SCENE_DURATIONS=[4,6,10,14];
export function scenePresentation(v){return {tone:SCENE_TONES.includes(v?.tone)?v.tone:'auto',duration:SCENE_DURATIONS.includes(v?.duration)?v.duration:6}}
export function sceneLocation(store,board,p){
 // Imported world interiors are real separate locations. Never use the
 // retained overworld position while an adventurer is exploring another map.
 if(board.explorers?.[p.id]||board.encounter?.phase==='active'&&board.encounter.members?.includes(p.id)||board.round&&board.objects?.some(o=>o.ownerId===p.id))return null;
 const explorer=store.customWorld?.explorers?.[p.id];
 if(explorer?.active)return 'custom:'+explorer.zone+(explorer.room?':'+explorer.room:'');
 return p.zone;
}
export function validateTrigger(v,world=null){
 if(!v||!kinds.includes(v.kind))return {error:'Select a scene type.'};
 const name=tidy(v.name,60),message=tidy(v.message,320);if(!name||!message)return {error:'Enter an event name and narration.'};
 if(v.tone!==undefined&&!SCENE_TONES.includes(v.tone)||v.duration!==undefined&&!SCENE_DURATIONS.includes(v.duration))return {error:'Choose a valid scene tone and duration.'};
 const out={kind:v.kind,name,message,once:v.once===true,...scenePresentation(v)};
 if(['dialogue','trap'].includes(v.kind)){
  if(!scopes.includes(v.scope))return {error:'Choose an audience.'};out.scope=v.scope;
  if(v.scope==='location'){if(!objectiveLocations(world).some(z=>z.id===v.zone))return {error:'Choose a valid location.'};out.zone=v.zone}
  if(v.kind==='trap'){if(!int(v.damage,1,50))return {error:'Trap damage must be 1–50 HP.'};out.damage=v.damage}
 }else if(v.kind==='weather'){
  if(!WEATHER.includes(v.weather)||!int(v.intensity,0,100))return {error:'Choose valid weather and intensity.'};out.weather=v.weather;out.intensity=v.intensity
 }else if(v.kind==='ambush'){
  if(!Object.hasOwn(ENEMY_PRESETS,v.preset)||!int(v.count,1,6)||!int(v.difficulty,1,10))return {error:'Choose an enemy, 1–6 enemies, and difficulty 1–10.'};
  Object.assign(out,{preset:v.preset,count:v.count,difficulty:v.difficulty});
 }
 return out
}
// A scene only mutates the campaign after validation. All cues are explicit manual
// activations, never an automatic damage trap. The DM preview can be edited first.
export function triggerTransition(store,board,players,actor,dm,online,action,data,makeId,roll,now=Date.now()){
 if(!dm)return {error:'Dungeon Master permission required.'};
 store.triggers??=[];
 if(action==='list')return {triggers:store.triggers,changed:false};
 if(action==='save'){
  const value=validateTrigger(data?.trigger,store.customWorld);if(value.error)return value;
  const previous=data.id?store.triggers.find(t=>t.id===data.id):null;
  if(data.id&&!previous)return {error:'Scene not found.'};if(!previous&&store.triggers.length>=30)return {error:'30 scene limit reached.'};
  const saved={...value,id:previous?.id||makeId(),fired:previous?.fired||0,updatedAt:now};
  store.triggers=previous?store.triggers.map(t=>t.id===saved.id?saved:t):[...store.triggers,saved];
  return {message:'Scene saved.',triggers:store.triggers,changed:true}
 }
 const t=store.triggers.find(t=>t.id===data?.id);if(!t)return {error:'Scene not found.'};
 if(action==='delete'){store.triggers=store.triggers.filter(e=>e.id!==t.id);return {message:'Scene removed.',triggers:store.triggers,changed:true}}
 if(action!=='fire'||data.confirm!==true)return {error:'Confirm the scene before firing.'};
 if(t.once&&t.fired>0)return {error:'This one-time scene was already fired.'};
 const candidates=Object.values(players).filter(p=>online.has(p.id)&&!p.ghost&&p.id!==actor);
 let recipients=candidates;
 if(t.scope==='location'){if(!objectiveLocations(store.customWorld).some(z=>z.id===t.zone))return {error:'The scene location is no longer available.'};recipients=candidates.filter(p=>sceneLocation(store,board,p)===t.zone)}
 if(t.scope==='player')recipients=candidates.filter(p=>p.id===data.playerId);
 if(['dialogue','trap','ambush'].includes(t.kind)&&!recipients.length)return {error:'No eligible online players in this audience.'};
 if(t.kind==='trap'&&(board.round||board.encounter))return {error:'Finish the active battle or queue before using a character-health trap.'};
 if(t.kind==='ambush'){
  if(board.encounter||board.round)return {error:'Finish the active encounter first.'};
  const name=ENEMY_PRESETS[t.preset].name,enemy=difficultyStats(t.preset,t.difficulty),draft={name:t.name,difficulty:t.difficulty,enemies:Array.from({length:t.count},(_,i)=>({name:name+(t.count>1?' '+(i+1):''),preset:t.preset,...enemy}))};
  const before=board.encounterDraft;const prep=encounterTransition(board,players,actor,true,'save',draft,makeId,roll);
  if(prep.error)return prep;const open=encounterTransition(board,players,actor,true,'queue',{draftId:board.encounterDraft.id},makeId,roll);
  if(before===undefined)delete board.encounterDraft;else board.encounterDraft=before;
  if(open.error)return open
 }
 if(t.kind==='weather')board.environment={...environmentFor(board.environment),weather:t.weather,intensity:t.intensity};
 const effects=recipients.map(p=>{let damage=0,absorbed=0;if(t.kind==='trap'){const r=absorbDamage(p,t.damage);damage=r.hpLost;absorbed=r.absorbed;p._updatedAt=now}return {playerId:p.id,damage,absorbed}});
 t.fired++;t.lastFiredAt=now;
 return {changed:true,triggers:store.triggers,message:t.name+' activated'+(t.kind==='weather'?'.':' for '+effects.length+' player'+(effects.length===1?'':'s')+'.'),cue:{kind:t.kind,name:t.name,message:t.message,...scenePresentation(t)},effects,environment:t.kind==='weather'?board.environment:undefined,encounter:t.kind==='ambush'?board.encounter?.name:undefined};
}
