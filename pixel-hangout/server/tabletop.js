// Shared virtual tabletop. All privileged actions require authenticated server-side role.
import {createHash,randomBytes,randomInt,timingSafeEqual} from 'node:crypto';
import {snapshotTransition} from '../shared/session-snapshots.js';
import {controlEnemy} from '../shared/possession.js';
import {triggerTransition} from '../shared/event-triggers.js';
import {validPriceMultiplier,quoteMatches,taxQuoteMatches,conductDialogue,activeBigotTax} from '../shared/rules.js';
import {environmentFor} from '../shared/environment.js';
import {visibleAbilities} from '../shared/custom-abilities.js';
import {syncTokenGear,tokenRoster,preserveTokenFields,assignToken,setTokenStats,moveToken,setTokenAttack,resolveAttack,tokenAction} from '../shared/tabletop-tokens.js';
import {normalizeTurns,reconcileInitiative,changeTurn,visibleInitiative} from '../shared/initiative.js';
import {encounterView,encounterTransition} from '../shared/encounter.js';
import {boardNpcPosition} from '../shared/board-npc.js';
import {SERVICES,service} from '../shared/rules.js';
const hash=x=>createHash('sha256').update(x).digest();
const colors=new Set(['gold','red','blue','green','white','purple','black']);
const bounded=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi;
const point=v=>v&&bounded(v.x,0,1)&&bounded(v.y,0,1);
const short=(v,n=80)=>typeof v==='string'?v.trim().slice(0,n):'';
const types=new Set(['token','marker','text','rect','line','fog','building','npc','wall']);
export function attachTabletop(io,{getPlayer=()=>null,getPlayers=()=>[],getWorld=()=>({}),applyWorld=()=>{}}={}){
 const secret=process.env.DM_PASSWORD||randomBytes(12).toString('hex');
 if(!process.env.DM_PASSWORD)console.log('Dungeon Master password (server terminal only): '+secret);
 const expected=hash(secret),attempts=new Map(),objects=new Map();let globalAttempts=[];
 const sceneStore={triggers:[]},saveStore={},snapshotAssets=new Map();
 let image=null,grid=24,active=false,revision=0,turns=[],activeTurn=null,round=0,notes='',explorers=new Map(),encounterDraft=null,encounter=null,suspensefulDice=false,priceMultiplier=1,environment=environmentFor();
 const publicExplorer=e=>({id:e.id,name:e.name,race:e.race,x:e.x,y:e.y,inside:e.inside,moving:e.moving,facing:e.facing,at:e.at});
 const explorerSync=()=>{for(const s of io.sockets.sockets.values())s.emit('board-explorers',[...explorers.values()].filter(e=>e.id===s.id||!getPlayer(e.id)?.ghost).map(publicExplorer))};
 const box=(o,x,y)=>x>=Math.min(o.x,o.x2)&&x<=Math.max(o.x,o.x2)&&y>=Math.min(o.y,o.y2)&&y<=Math.max(o.y,o.y2);
 const roomBlocked=(x,y)=>x<.085||x>.915||y<.20||y>.94||[.17,.72].some(a=>[.33,.63].some(b=>x>a&&x<a+.11&&y>b&&y<b+.13));
 const kind=b=>/inn|tavern|lodge|hotel/i.test(b?.label)?'inn':/market|shop|trader|smith|merchant/i.test(b?.label)?'shop':/temple|church|shrine|chapel/i.test(b?.label)?'temple':/hall|guild|palace/i.test(b?.label)?'hall':/library|study|school/i.test(b?.label)?'study':'home';
 const occupied=(x,y)=>[...objects.values()].some(o=>['building','wall'].includes(o.type)&&!o.hidden&&box(o,x,y));
 function spawn(){for(let i=0;i<30;i++){const x=.1+(i%6)*.14,y=.86-Math.floor(i/6)*.15;if(!occupied(x,y))return{x,y}}return{x:.5,y:.9}}
 const initiative=()=>({turns,objects:[...objects.values()],activeTurn,round});
 function syncInitiative(b=initiative()){reconcileInitiative(b);({turns,activeTurn,round}=b)}
 function snapshot(dm,id){const visible=[...objects.values()].filter(o=>dm||!o.hidden&&!getPlayer(o.ownerId)?.ghost);return {active,grid,revision,dm,suspensefulDice,priceMultiplier,environment,characterActions:visibleAbilities(getPlayers(),dm,id),encounter:encounterView({encounter,encounterDraft},dm,id),objects:visible,...visibleInitiative({...initiative(),objects:visible},dm),...(dm?{notes,roster:tokenRoster(getPlayers()),partyRoster:getPlayers().map(p=>({id:p.id,name:p.name,className:p.className,classes:p.classes,level:p.level,hp:p.hp,maxHp:p.maxHp,active:true,diceLocked:!!p.diceLocked,checkLocked:!!p.checkLocked,...(activeBigotTax(p)!==1?{bigotTaxUntil:p.bigotTaxUntil}:{})}))}:{})}}
 function sync(){revision++;for(const s of io.sockets.sockets.values())s.emit('board-state',snapshot(!!s.data.dm,s.id))}
 function mapSync(){io.emit('board-map',image)}
 function requireDM(s,ack){if(!s.data.dm){ack?.({error:'Dungeon Master permission required'});return false}return true}
 function imageOK(v){
  if(v===null)return true;
  if(typeof v!=='string'||v.length>2100000)return false;
  const m=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(v);if(!m)return false;
  const b=Buffer.from(m[2],'base64');if(b.length<16||b.length>1500000)return false;
  return m[1]==='png'?b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):m[1]==='jpeg'?b[0]===255&&b[1]===216&&b[2]===255:b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP';
 }
 io.on('connection',s=>{
  s.on('dm-auth',(data,ack)=>{
   if(typeof ack!=='function')return;
   const key=s.handshake.address+'|'+s.id,now=Date.now(),a=attempts.get(key);globalAttempts=globalAttempts.filter(t=>t>now-60000);if(globalAttempts.length>=40)return ack({error:'Too many password attempts. Wait one minute.'});
   if(a&&a.until>now&&a.count>=5)return ack({error:'Too many attempts. Wait one minute.'});
   if(typeof data?.password!=='string'||data.password.length>512||!timingSafeEqual(hash(data.password),expected)){
    if(attempts.size>1000)for(const [k,v] of attempts)if(v.until<now)attempts.delete(k);
    globalAttempts.push(now);attempts.set(key,{count:a&&a.until>now?a.count+1:1,until:now+60000});return ack({error:'Incorrect password'});
   }
   attempts.delete(key);s.data.dm=true;ack({ok:true});s.emit('board-state',snapshot(true,s.id));s.emit('board-map',image);
  });
  s.on('board-open',(_,ack)=>{if(typeof ack==='function')ack(snapshot(!!s.data.dm,s.id));s.emit('board-map',image)});
  s.on('dm-snapshot',(d,ack)=>{if(typeof ack!=='function'||!requireDM(s,ack))return;
   const id=image?hash(image).toString('hex'):null;if(id)snapshotAssets.set(id,image);
   const b={active,grid,round,activeTurn,turns,objects:[...objects.values()],encounter,environment,notes,mapId:id};
   Object.assign(saveStore,getWorld());const r=snapshotTransition(saveStore,b,true,d?.action,d?.data,()=>randomBytes(12).toString('hex'));
   if(!r.error&&r.restored){({grid,turns,activeTurn,round,environment,notes}=b);objects.clear();for(const o of b.objects)objects.set(o.id,o);image=b.mapId?snapshotAssets.get(b.mapId)||null:null;if(r.restored.board){explorers.clear();mapSync();explorerSync()}if(r.restored.scope==='world')applyWorld(saveStore);sync();io.emit('world-snapshot-restored',{scope:r.restored.scope,board:r.restored.board})}
   const keep=new Set([image?hash(image).toString('hex'):null,...(saveStore.sessionSaves||[]).map(x=>x.payload.board?.mapId),saveStore.rollback?.payload.board?.mapId]);for(const k of snapshotAssets.keys())if(!keep.has(k))snapshotAssets.delete(k);
   ack(r)
  });
  s.on('dm-enemy-control',(d,ack)=>{if(typeof ack!=='function'||!requireDM(s,ack))return;const b={active,grid,round,activeTurn,turns,objects:[...objects.values()],encounter};const r=controlEnemy(b,Object.fromEntries(getPlayers().map(p=>[p.id,p])),s.id,true,d,n=>randomInt(1,n+1));if(r.error)return ack(r);if(r.actionResult)io.emit('board-action-result',r.actionResult);if(r.attackResult)io.emit('board-attack-result',{...r.attackResult,suspenseful:suspensefulDice});sync();ack({enemy:r.enemy,message:r.message})});
  s.on('dm-trigger',(d,ack)=>{
   if(typeof ack!=='function'||!requireDM(s,ack))return;
   const board={active,grid,round,activeTurn,turns,objects:[...objects.values()],encounter,encounterDraft,environment};
   const players=Object.fromEntries(getPlayers().map(p=>[p.id,p])),online=new Set(getPlayers().map(p=>p.id));
   const r=triggerTransition(sceneStore,board,players,s.id,true,online,d?.action,d?.data,()=>randomBytes(12).toString('hex'),n=>randomInt(1,n+1));
   if(r.error||!r.changed)return ack(r);({environment,encounter,encounterDraft}=board);
   if(r.cue){if(r.cue.kind==='weather')io.emit('scene-cue',r.cue);else for(const e of r.effects){io.to(e.playerId).emit('scene-cue',{...r.cue,damage:e.damage});if(r.cue.kind==='trap'){const p=players[e.playerId],{studied,quests,travelDistance,lastRest,lastDice,lastWhisper,_updatedAt,...safe}=p;io.to(e.playerId).emit('profile',safe)}}if(r.encounter)io.emit('encounter-notice',{message:'Encounter ready: '+r.encounter});sync()}
   ack({triggers:r.triggers,message:r.message})
  });
  s.on('encounter',(d,ack)=>{
   if(typeof ack!=='function')return;
   const board={active,grid,round,activeTurn,turns,objects:[...objects.values()],encounter,encounterDraft};
   const players=Object.fromEntries(getPlayers().map(p=>[p.id,p]));
   const r=encounterTransition(board,players,s.id,!!s.data.dm,d?.action,d?.data,()=>randomBytes(12).toString('hex'),n=>randomInt(1,n+1));
   if(r.error)return ack(r);if(d.action==='begin'){changeTurn(board,'next');io.emit('encounter-notice',{message:board.encounter.name+' has begun.'})}
   if(d.action==='queue')io.emit('encounter-notice',{message:'Encounter ready: '+board.encounter.name});
   if(r.rewards)for(const reward of r.rewards){const p=players[reward.id];if(p){const {studied,quests,travelDistance,lastRest,lastDice,lastWhisper,...safe}=p;io.to(reward.id).emit('profile',safe)}io.to(reward.id).emit('encounter-reward',reward)}
   ({active,round,turns,activeTurn,encounter,encounterDraft}=board);
   for(const o of board.objects)objects.set(o.id,o);sync();ack({ok:true})
  });
  s.on('board-update',(d,ack)=>{
   if(typeof ack!=='function'||!requireDM(s,ack))return;
   if(encounter&&['clear','build-map','map','turns','assign-token','delete'].includes(d?.action))return ack({error:'Finish the encounter first.'});
   if(encounter&&d?.action==='active'&&d.value!==true)return ack({error:'End the encounter before closing the map.'});
   if(encounter?.phase==='joining'&&d?.action==='turn-step')return ack({error:'Start from the encounter queue.'});
   if(encounter?.phase==='active'&&d?.action==='turn-step'&&d.step==='reset')return ack({error:'Use End encounter.'});
   if(encounter?.phase==='active'&&d?.action==='upsert'&&d.object?.type==='token'&&(!objects.has(d.object.id)||d.object.hidden))return ack({error:'Avoid adding or hiding combat tokens.'});
   if(d?.action==='active'){active=!!d.value}
   else if(d?.action==='grid'&&Number.isInteger(d.value)&&bounded(d.value,4,80)){grid=d.value}
   else if(d?.action==='map'&&imageOK(d.image)){image=d.image;mapSync()}
   else if(d?.action==='notes'){notes=short(d.notes,2000)}
   else if(d?.action==='build-map'&&imageOK(d.image)&&Array.isArray(d.buildings)&&d.buildings.length<=40&&Array.isArray(d.names)&&d.names.length<=30){
    image=d.image;objects.clear();turns=[];notes=short(d.notes,2000);
    for(const b of d.buildings){if(!point(b)||!bounded(b.x2,0,1)||!bounded(b.y2,0,1)||b.x2-b.x<.012||b.y2-b.y<.012)continue;const id=randomBytes(9).toString('hex');objects.set(id,{id,type:'building',label:short(b.label,80)||'Building',x:b.x,y:b.y,x2:b.x2,y2:b.y2,hidden:false,color:'gold',size:.05})}
    for(const b of (Array.isArray(d.blocks)?d.blocks.slice(0,120):[])){if(!point(b)||!bounded(b.x2,0,1)||!bounded(b.y2,0,1)||b.x2<=b.x||b.y2<=b.y)continue;const id=randomBytes(9).toString('hex');objects.set(id,{id,type:'wall',label:'Water collision',x:b.x,y:b.y,x2:b.x2,y2:b.y2,hidden:false,color:'blue',size:.03,auto:true})}
    for(const name of d.names){const id=randomBytes(9).toString('hex'),p=Array.from({length:30},(_,i)=>({x:.1+(i%6)*.14,y:.86-Math.floor(i/6)*.15})).find(p=>!occupied(p.x,p.y)&&![...objects.values()].some(o=>o.type==='npc'&&Math.hypot(o.x-p.x,o.y-p.y)<.10))||spawn();objects.set(id,{id,type:'npc',label:short(name,40)||'Resident',...p,hidden:false,color:'green',size:.036})}
    for(const e of explorers.values())Object.assign(e,spawn(),{inside:null});mapSync();explorerSync()
   }
   else if(d?.action==='clear'){objects.clear();turns=[]}
   else if(d?.action==='delete'){objects.delete(d.id);turns=turns.filter(t=>t.id!==d.id)}
   else if(d?.action==='upsert'){
    const o=d.object;if(!o||!types.has(o.type)||!point(o)||objects.size>=300&&!objects.has(o.id))return ack({error:'Invalid object'});
    const id=typeof o.id==='string'&&/^[a-zA-Z0-9_-]{1,70}$/.test(o.id)?o.id:randomBytes(9).toString('hex');
    const item={id,type:o.type,x:o.x,y:o.y,label:short(o.label,120),color:colors.has(o.color)?o.color:'gold',hidden:!!o.hidden,size:bounded(o.size,.015,.2)?o.size:.05};
    if(['rect','line','fog','building','wall'].includes(o.type)){if(!bounded(o.x2,0,1)||!bounded(o.y2,0,1))return ack({error:'Invalid endpoints'});item.x2=o.x2;item.y2=o.y2}
    objects.set(id,preserveTokenFields(item,objects.get(id)));
   }else if(d?.action==='turns'&&Array.isArray(d.turns)&&d.turns.length<=100){turns=normalizeTurns(d.turns,[...objects.values()])}
   else if(d?.action==='assign-token'){const error=assignToken(objects.get(d.id),getPlayer(d.ownerId),d.ownerId,[...objects.values()]);if(error)return ack({error})}
   else if(d?.action==='token-stats'){const error=setTokenStats(objects.get(d.id),d);if(error)return ack({error})}
   else if(d?.action==='token-attack-config'){const error=setTokenAttack(objects.get(d.id),d);if(error)return ack({error})}
   else if(d?.action==='turn-step'&&['next','previous','reset'].includes(d.step)){const b=initiative();if(!changeTurn(b,d.step))return ack({error:'No turn in that direction'});syncInitiative(b);if(d.step==='reset')for(const o of objects.values()){delete o.moveRound;delete o.moveSpent;delete o.attackRound;delete o.dashRound;delete o.dodgeRound;delete o.lastAction}}
   else return ack({error:'Invalid board action'});
   syncInitiative();sync();ack({ok:true});
  });
  s.on('board-action',(d,ack)=>{
   if(typeof ack!=='function')return;const p=getPlayer(s.id);if(!p)return ack({error:'Join the realm first'});
   if(encounter&&(encounter.phase!=='active'||!encounter.tokenIds.includes(d?.id)))return ack({error:'Choose a participant in the active encounter.'});
   const a=objects.get(d?.id),result=tokenAction({active,round,activeTurn},a,p.id,!!s.data.dm,d?.action);
   if(result.error)return ack(result);sync();if(a.hidden){for(const socket of io.sockets.sockets.values())if(socket.data.dm)socket.emit('board-action-result',result)}else io.emit('board-action-result',result);ack({ok:true});
  });
  s.on('board-attack',(d,ack)=>{
   if(typeof ack!=='function')return;
   const p=getPlayer(s.id);if(!p)return ack({error:'Join the realm first'});
   if(encounter&&(encounter.phase!=='active'||!encounter.tokenIds.includes(d?.attackerId)||!encounter.tokenIds.includes(d?.targetId)))return ack({error:'Choose a participant in the active encounter.'});
   const a=objects.get(d?.attackerId),t=objects.get(d?.targetId);if(getPlayer(a?.ownerId)?.ghost||getPlayer(t?.ownerId)?.ghost)return ack({error:'Choose a visible combat token.'});
   const result=resolveAttack({active,grid,round,activeTurn,turns},a,t,p.id,!!s.data.dm,a?.ownerId?getPlayer(a.ownerId):null,n=>randomInt(1,n+1),d?.abilityId||null);
   if(result.error)return ack(result);sync();
   if(a.hidden||t.hidden){for(const socket of io.sockets.sockets.values())if(socket.data.dm)socket.emit('board-attack-result',{...result,suspenseful:suspensefulDice})}else io.emit('board-attack-result',{...result,suspenseful:suspensefulDice});
   ack({ok:true});
  });
  s.on('board-token-move',(d,ack)=>{if(typeof ack!=='function')return;const p=getPlayer(s.id);if(!p)return ack({error:'Join the realm first'});const error=moveToken({active,grid,round,activeTurn},objects.get(d?.id),p.id,d);if(error)return ack({error});sync();ack({ok:true})});
  s.on('board-enter',(_,ack)=>{
   if(typeof ack!=='function')return;const p=getPlayer(s.id);
   if(!active||!p)return ack({error:'Join the realm and wait for the DM to open a map.'});
   if(!explorers.has(s.id))explorers.set(s.id,{id:s.id,name:p.name,race:p.race,...spawn(),inside:null,moving:false,facing:'down',at:Date.now()});
   explorerSync();ack({ok:true});
  });
  s.on('board-leave',()=>{explorers.delete(s.id);explorerSync()});
  s.on('board-walk',(d)=>{
   const e=explorers.get(s.id);if(!active||!e||!point(d))return;
   const now=Date.now(),step=Math.hypot(e.x-d.x,e.y-d.y),limit=Math.min(.055,.012+Math.max(0,now-e.at)*.00016);
   if(now-e.at<40||step>limit)return;
   if(e.inside&&d.facing==='down'&&e.y>.88){const b=objects.get(e.inside);Object.assign(e,b?{x:(b.x+b.x2)/2,y:Math.min(.98,Math.max(b.y,b.y2)+.026)}:spawn(),{inside:null,at:now});explorerSync();return}
   if(!e.inside&&d.facing==='up'){const b=[...objects.values()].find(o=>o.type==='building'&&!o.hidden&&Math.abs(d.x-(o.x+o.x2)/2)<.025&&e.y>=Math.max(o.y,o.y2)&&d.y<Math.max(o.y,o.y2)+.025);if(b){Object.assign(e,{inside:b.id,x:.5,y:.85,at:now});explorerSync();return}}
   if(e.inside?roomBlocked(d.x,d.y):[.25,.5,.75,1].some(f=>occupied(e.x+(d.x-e.x)*f,e.y+(d.y-e.y)*f)))return;
   const facing=['up','down','left','right'].includes(d.facing)?d.facing:'down';
   Object.assign(e,{x:d.x,y:d.y,facing,moving:step>0.001,at:now});explorerSync();
  });
  s.on('board-door',(d,ack)=>{
   if(typeof ack!=='function')return;const e=explorers.get(s.id);if(!active||!e)return ack({error:'Not exploring'});
   if(e.inside){const b=objects.get(e.inside);Object.assign(e,b?{x:(b.x+b.x2)/2,y:Math.min(.98,Math.max(b.y,b.y2)+.025)}:spawn(),{inside:null});explorerSync();return ack({ok:true})}
   const b=objects.get(d?.id);
   if(!b||b.type!=='building'||b.hidden||Math.hypot(e.x-(b.x+b.x2)/2,e.y-Math.max(b.y,b.y2))>.07)return ack({error:'Walk closer to the door.'});
   Object.assign(e,{inside:b.id,x:.5,y:.85});explorerSync();ack({ok:true});
  });
  s.on('board-npc',(d,ack)=>{
   if(typeof ack!=='function')return;const e=explorers.get(s.id);if(!e)return ack({error:'Not exploring'});
   if(e.inside&&Math.hypot(e.x-.5,e.y-.28)<.18){const b=objects.get(e.inside);return ack({message:conductDialogue(getPlayer(s.id),b?.id)||'Welcome to '+(b?.label||'the house')+'. How can I help?',options:SERVICES[kind(b)]})}
   const n=objects.get(d?.id);if(n?.type==='npc'&&!n.hidden&&Math.hypot(e.x-boardNpcPosition(n,[...objects.values()]).x,e.y-boardNpcPosition(n,[...objects.values()]).y)<.13)return ack({message:(n.label||'Resident')+': '+(conductDialogue(getPlayer(s.id),n.id)||'Safe travels, adventurer.')});
   ack({error:'Walk closer to the resident.'});
  });
  s.on('board-service',(d,ack)=>{if(typeof ack==='function'&&!String(d?.id||'').startsWith('sell:')&&(!quoteMatches(d?.priceMultiplier,priceMultiplier)||!taxQuoteMatches(d?.taxFactor,getPlayer(s.id))))return ack({error:'Prices changed. Review the new prices.'});
   if(typeof ack!=='function')return;const e=explorers.get(s.id),p=getPlayer(s.id),b=e?.inside&&objects.get(e.inside);if(!p||!b||Math.hypot(e.x-.5,e.y-.28)>.18)return ack({error:'Walk closer to the resident.'});
   const r=service(p,kind(b),d?.id,'board:'+b.id,Date.now(),priceMultiplier);if(!r.error){const {visited,studied,quests,travelDistance,lastRest,...profile}=p;s.emit('profile',profile)}ack(r);
  });
  s.on('disconnect',()=>{if(explorers.delete(s.id))explorerSync()});
  s.on('board-roll',(d,ack)=>{
   if(typeof ack!=='function'||!requireDM(s,ack))return;
   const sides=Number(d?.sides),count=Number(d?.count),modifier=Number(d?.modifier||0);
   if(![4,6,8,10,12,20,100].includes(sides)||!Number.isInteger(count)||!bounded(count,1,20)||!Number.isInteger(modifier)||!bounded(modifier,-100,100))return ack({error:'Invalid dice'});
   const dice=Array.from({length:count},()=>randomInt(1,sides+1)),roll={dice,sides,modifier,total:dice.reduce((a,b)=>a+b,modifier),private:!!d.private,suspenseful:suspensefulDice};
   if(roll.private)s.emit('board-roll',roll);else io.emit('board-roll',roll);ack({ok:true});
  });
  s.emit('board-state',snapshot(false,s.id));s.emit('board-explorers',[...explorers.values()].filter(e=>e.id===s.id||!getPlayer(e.id)?.ghost).map(publicExplorer));
 });
 return {priceMultiplier:()=>priceMultiplier,setPriceMultiplier(value){if(!validPriceMultiplier(value))return false;priceMultiplier=value;sync();return true},setEnvironment(value){environment=value;sync()},suspensefulDice:()=>suspensefulDice,setSuspensefulDice(value){suspensefulDice=value;sync()},canEquip(id){return !round||![...objects.values()].some(o=>o.ownerId===id&&(encounter?.phase!=='active'||encounter.tokenIds.includes(o.id)))},refreshGear(p){for(const o of objects.values())syncTokenGear(o,p);sync()},canGhost(id){return !round&&!encounter?.members.includes(id)},canTeleport(){return !round&&!encounter},refreshPresence(){sync();explorerSync()},clearExplorers(ids){for(const id of ids)explorers.delete(id);explorerSync()}};
}
