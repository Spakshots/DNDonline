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
// Compare a restore against exactly the content it would replace. Player
// values, shop stock and quests are intentionally outside this stamp.
const stable=v=>v&&typeof v==='object'?(Array.isArray(v)?v.map(stable):Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])]))):v;
const equal=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
function checksum(v){let a=2166136261,b=0x9e3779b9;const data=JSON.stringify(stable(v));for(let i=0;i<data.length;i++){const c=data.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822519)^(b>>>13)}return (a>>>0).toString(36)+'.'+(b>>>0).toString(36)}
function difference(current,saved){
 const added=Object.keys(saved).filter(k=>!Object.hasOwn(current,k)).length,removed=Object.keys(current).filter(k=>!Object.hasOwn(saved,k)).length,updated=Object.keys(saved).filter(k=>Object.hasOwn(current,k)&&!equal(current[k],saved[k])).length;
 return {added,removed,updated}
}
function npcRestorePlan(current,saved){
 const art=new Map(saved.map(n=>[n.id,n])),later=current.filter(n=>!art.has(n.id)),ids=new Set(current.map(n=>n.id));
 let matches=0,updated=0,blocked=0;
 const restored=current.map(n=>{const old=art.get(n.id);if(!old)return n;matches++;
  const q={...n,...clone(old)};
  if(!canStand(old.x,old.y,old.zone)||later.some(other=>other.zone===old.zone&&Math.hypot(other.x-old.x,other.y-old.y)<12)){
   if(old.x!==n.x||old.y!==n.y||old.zone!==n.zone)blocked++;
   q.x=n.x;q.y=n.y;q.zone=n.zone
  }
  if(!equal(npcArt(n),npcArt(q)))updated++;return q
 });
 return {restored,matches,updated,blocked,later:later.length,missing:saved.filter(n=>!ids.has(n.id)).length}
}
function restoreReview(s,b,snapshot){
 const p=snapshot.payload,current=capture(s,b,snapshot.scope),liveTokens=b.objects.filter(o=>o.type==='token'&&o.ownerId),liveIds=new Set(liveTokens.map(o=>o.id)),diff={};
 const activeCombat=!!(b.round||b.encounter);
 if(p.board){const old=Object.fromEntries(current.board.objects.map(o=>[o.id,o])),next=Object.fromEntries(p.board.objects.filter(o=>!liveIds.has(o.id)).map(o=>[o.id,o]));diff.board={...difference(old,next),imageChanged:current.board.mapId!==p.board.mapId,notesChanged:current.board.notes!==p.board.notes,grid:current.board.grid===p.board.grid?null:[current.board.grid,p.board.grid]}}
 if(p.environment)diff.environment=Object.entries(p.environment).filter(([key,value])=>!equal(current.environment[key],value)).map(([key,after])=>({key,before:current.environment[key],after}));
 if(p.locationNames)diff.locations=difference(current.locationNames||{},p.locationNames);
 if(p.npcArt){const {restored,...details}=npcRestorePlan(s.customNpcs||[],p.npcArt);diff.npcs=details}
 const stamp=checksum([snapshot.id,p,current,p.board?[...liveIds].sort():[],activeCombat]);
 return {...summary(snapshot),playerTokens:liveTokens.length,npcMatches:diff.npcs?.matches||0,activeCombat,diff,stamp};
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
  return result(s,'',false,{preview:restoreReview(s,b,snapshot)})
 }
 if(action!=='restore'||data.confirm!=='RESTORE')return {error:'Type RESTORE to confirm this world-only change.'};
 if(b.round||b.encounter)return {error:'Finish active combat and the encounter queue before restoring.'};
 if(typeof data.stamp!=='string'||data.stamp!==restoreReview(s,b,snapshot).stamp)return {error:'The world changed or this preview expired. Preview restore again before confirming.'};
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
 if(p.npcArt)s.customNpcs=npcRestorePlan(s.customNpcs||[],p.npcArt).restored;
 s.rollback=rollback;
 return result(s,'Restored '+snapshot.name+'. A rollback was saved first.',true,{restored:{scope:snapshot.scope,board:!!p.board,name:snapshot.name}})
}
