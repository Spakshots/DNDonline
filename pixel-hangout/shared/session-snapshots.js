// Session snapshots capture DM world/layout content, never player accounts,
// character inventories, XP, HP, quests, whispers, or consumed merchant stock.
import {canStand} from './map.js';
import {environmentFor} from './environment.js';
const scopes=['world','board','environment'],clone=v=>JSON.parse(JSON.stringify(v)),bytes=v=>new TextEncoder().encode(JSON.stringify(v)).byteLength;
const clean=(s,n)=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):'';
const npcArt=n=>({id:n.id,name:n.name,dialogue:n.dialogue,role:n.role,zone:n.zone,race:n.race,x:n.x,y:n.y,facing:n.facing||'down'});
function capture(s,b,scope){
 const payload={};
 if(scope!=='environment'){
  payload.board={mapId:b.mapId||null,grid:b.grid,notes:b.notes||'',objects:b.objects.filter(o=>!(o.type==='token'&&o.ownerId)).map(o=>{const q=clone(o);for(const k of ['moveRound','moveSpent','attackRound','dashRound','dodgeRound','lastAction'])delete q[k];return q})}
 }
 if(scope!=='board')payload.environment=environmentFor(b.environment);
 if(scope==='world'){payload.locationNames=clone(s.locationNames||{});payload.npcArt=(s.customNpcs||[]).map(npcArt)}
 return payload
}
function summary(snapshot){const p=snapshot.payload;return {id:snapshot.id,name:snapshot.name,scope:snapshot.scope,at:snapshot.at,rollback:!!snapshot.rollback,objects:p.board?.objects.length??0,npcs:p.npcArt?.length??0,hasMap:!!p.board?.mapId,weather:p.environment?.weather??null}}
function summaries(s){return [...(s.rollback?[s.rollback]:[]),...(s.sessionSaves||[])].map(summary)}
function fits(saves,rollback){return bytes({saves,rollback})<=350000}
const result=(s,message,changed=true,extra={})=>({snapshots:summaries(s),message,changed,...extra});
export function snapshotTransition(s,b,dm,action,data,makeId,now=Date.now()){
 if(!dm)return {error:'Dungeon Master permission required.'};
 if(action==='list')return result(s,'',false);
 if(action==='save'){
  const name=clean(data?.name,65),scope=data?.scope;if(!name||!scopes.includes(scope))return {error:'Choose a name and snapshot scope.'};
  if(b.round||b.encounter)return {error:'Finish active combat and the encounter queue before saving.'};
  const entries=s.sessionSaves||[];if(entries.length>=5)return {error:'Five saved snapshots already exist. Remove one before saving another.'};
  const payload=capture(s,b,scope);if(bytes(payload)>125000)return {error:'This world snapshot is too large. Save a smaller scope instead.'};
  const saved={id:makeId(),name,scope,at:now,payload};const proposed=[saved,...entries];
  if(!fits(proposed,s.rollback))return {error:'Snapshot storage is full. Remove an old snapshot.'};
  s.sessionSaves=proposed;return result(s,'Saved '+name+'.')
 }
 const entries=s.sessionSaves||[],snapshot=entries.find(x=>x.id===data?.id)||(s.rollback?.id===data?.id?s.rollback:null);
 if(!snapshot)return {error:'Snapshot not found.'};
 if(action==='delete'){if(data.confirm!=='DELETE')return {error:'Confirm deletion.'};if(snapshot.rollback)delete s.rollback;else s.sessionSaves=entries.filter(e=>e.id!==snapshot.id);return result(s,'Snapshot removed.')}
 if(action==='preview'){
  const playerTokens=b.objects.filter(o=>o.type==='token'&&o.ownerId).length;
  const npcMatches=snapshot.payload.npcArt?.filter(n=>(s.customNpcs||[]).some(m=>m.id===n.id)).length||0;
  return result(s,'',false,{preview:{...summary(snapshot),playerTokens,npcMatches,activeCombat:!!(b.round||b.encounter)}})
 }
 if(action!=='restore'||data.confirm!=='RESTORE')return {error:'Type RESTORE to confirm this world-only change.'};
 if(b.round||b.encounter)return {error:'Finish active combat and the encounter queue before restoring.'};
 const p=snapshot.payload,rollbackPayload=capture(s,b,snapshot.scope);
 if(bytes(rollbackPayload)>125000)return {error:'Current world is too large for a safe rollback. Restore cancelled.'};
 const rollback={id:makeId(),name:'Before restore: '+snapshot.name.slice(0,42),scope:snapshot.scope,at:now,rollback:true,payload:rollbackPayload};
 if(!fits(entries,rollback))return {error:'Not enough space for the automatic rollback. Remove an old snapshot, then try again.'};
 const liveTokens=b.objects.filter(o=>o.type==='token'&&o.ownerId),liveIds=new Set(liveTokens.map(o=>o.id));
 if(p.board&&p.board.objects.filter(o=>!liveIds.has(o.id)).length+liveTokens.length>300)return {error:'The restored layout plus current player tokens exceeds the map limit.'};
 // All validations and the rollback capture happen before any mutation.
 if(p.board){
  b.objects=[...clone(p.board.objects).filter(o=>!liveIds.has(o.id)),...liveTokens];
  b.mapId=p.board.mapId;b.grid=p.board.grid;b.notes=p.board.notes;
  const ids=new Set(b.objects.map(o=>o.id));b.turns=(b.turns||[]).filter(t=>ids.has(t.id));b.activeTurn=null;b.round=0;b.explorers={};
 }
 if(p.environment)b.environment=clone(p.environment);
 if(p.locationNames)s.locationNames=clone(p.locationNames);
 if(p.npcArt){const art=new Map(p.npcArt.map(n=>[n.id,n])),current=s.customNpcs||[];
  const later=current.filter(n=>!art.has(n.id));s.customNpcs=current.map(n=>{const saved=art.get(n.id);if(!saved)return n;
   const restored={...n,...clone(saved)};
   if(!canStand(saved.x,saved.y,saved.zone)||later.some(other=>other.zone===saved.zone&&Math.hypot(other.x-saved.x,other.y-saved.y)<12)){restored.x=n.x;restored.y=n.y;restored.zone=n.zone}
   return restored
  })
 }
 s.rollback=rollback;
 return result(s,'Restored '+snapshot.name+'. A rollback was saved first.',true,{restored:{scope:snapshot.scope,board:!!p.board,name:snapshot.name}})
}
