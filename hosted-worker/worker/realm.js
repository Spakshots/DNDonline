import {createCheckRequest,visibleCheckRequest,resolveCheckRequest} from '../shared/check-requests.js';
import {abusiveChat,profaneChat,applyConductTax} from './chat-moderation.js';
import {giftItems,transferGift,transferGifts} from '../shared/item-transfer.js';
// Worker-side pure realm/event logic. Used with an optimistic D1 transaction; no Node APIs.
import {saveWorldDraft,attachWorldDraftMap} from '../shared/world-draft.js';
import {compileCampaignWorld} from '../shared/campaign-world.js';
import {publishCampaignWorld,publicCustomWorld,customWorldLayout,customExplorerEvent,customWitnesses,applyCustomWorldConduct} from '../shared/campaign-world-session.js';
import {snapshotTransition} from '../shared/session-snapshots.js';
import {controlNpc,controlEnemy} from '../shared/possession.js';
import {triggerTransition} from '../shared/event-triggers.js';
import {environmentFor,validateEnvironment} from '../shared/environment.js';
import {changeAbility,rollAbility,visibleAbilities} from '../shared/custom-abilities.js';
import {createAbilityRoll,validateAssignment} from '../shared/ability-rolls.js';
import {SPAWN,canStand,findInteraction,zoneInfo,worldLocations,teleportSpots,nearInteriorService} from '../shared/map.js';
import {RACES} from '../shared/races.js';
import {newCharacter,travel,explore,recordVisit,useItem,service,levelUp,levelDown,selectSubclass,characterCheck,setAbilities,setSkillTraining,validateCharacterTraining,chooseStartingTraining,SERVICES,campaignRules,validPriceMultiplier,quoteMatches,taxQuoteMatches,conductDialogue,activeBigotTax} from '../shared/rules.js';
import {editNpc,publicNpc,customNpcInfo,customNpcAction,questJournal} from '../shared/custom-npcs.js';
import {claimLoot,talkToNpc,populationFor,npcPosition,conductAvoidanceTargets,nearbyConductActors,applyNpcConductMotion,livingNpcPosition,normalizeCrowdedPatrols} from '../shared/population.js';
import {equipmentFor,equipGear} from '../shared/equipment.js';
import {syncTokenGear,tokenRoster,preserveTokenFields,assignToken,setTokenStats,moveToken,setTokenAttack,resolveAttack,tokenAction} from '../shared/tabletop-tokens.js';
import {normalizeTurns,reconcileInitiative,changeTurn,visibleInitiative} from '../shared/initiative.js';
import {encounterView,encounterTransition} from '../shared/encounter.js';
import {boardNpcPosition} from '../shared/board-npc.js';

export const freshRealm=(rules)=>({rules:campaignRules(rules),players:{},board:{active:false,grid:24,revision:0,objects:[],turns:[],activeTurn:null,round:0,notes:'',mapId:null,explorers:{}},events:[],seq:0,receipts:{}});
const bound=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
const point=v=>v&&bound(v.x,0,1)&&bound(v.y,0,1);
const text=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001F\u007F]/g,' ').trim().slice(0,n):'';
const dir=new Set(['up','down','left','right']),colors=new Set(['gold','red','blue','green','white','purple','black']);
const types=new Set(['token','marker','text','rect','line','fog','building','npc','wall']),rectTypes=new Set(['rect','line','fog','building','wall']);
const has=(o,k)=>Object.hasOwn(o,k);
const uuid=()=>crypto.randomUUID().replaceAll('-','');
const obstacle=(b,x,y)=>b.objects.some(o=>['building','wall'].includes(o.type)&&!o.hidden&&x>=Math.min(o.x,o.x2)&&x<=Math.max(o.x,o.x2)&&y>=Math.min(o.y,o.y2)&&y<=Math.max(o.y,o.y2));
const roomBlocked=(x,y)=>x<.085||x>.915||y<.20||y>.94||[.17,.72].some(a=>[.33,.63].some(b=>x>a&&x<a+.11&&y>b&&y<b+.13));
const buildingKind=b=>/inn|tavern|lodge|hotel/i.test(b?.label)?'inn':/market|shop|trader|smith|merchant/i.test(b?.label)?'shop':/temple|church|shrine|chapel/i.test(b?.label)?'temple':/hall|guild|palace/i.test(b?.label)?'hall':/library|study|school/i.test(b?.label)?'study':'home';
export const publicPlayer=p=>({id:p.id,name:p.name,race:p.race,x:p.x,y:p.y,zone:p.zone,facing:p.facing,moving:p.moving,level:p.level,equipment:equipmentFor(p)});
export function privateProfile(p){if(!p)return null;const {studied,quests,travelDistance,lastRest,_moveAt,_updatedAt,_lastAct,_lastJump,_lastDice,_lastWhisper,_lastGift,_giftReceipts,_lastConductReaction,_lastAvoidance,customQuestRecords,...safe}=p;return {...safe,equipment:equipmentFor(p)}}
const publicExplorer=e=>({id:e.id,name:e.name,race:e.race,x:e.x,y:e.y,inside:e.inside,moving:e.moving,facing:e.facing,at:e.at});
export function roster(s,id,live){return Object.values(s.players).filter(p=>p.id===id||live.has(p.id)&&!p.ghost).map(p=>p.id===id?privateProfile(p):publicPlayer(p))}
const rollInt=n=>{const range=0x100000000,ceil=range-range%n,r=new Uint32Array(1);do{crypto.getRandomValues(r)}while(r[0]>=ceil);return r[0]%n+1};
function appendEvent(s,event,data,target=null){s.events.push({seq:++s.seq,event,data,target});if(s.events.length>160)s.events.splice(0,s.events.length-160)}
function spawn(b,unique=false){return Array.from({length:30},(_,i)=>({x:.1+(i%6)*.14,y:.86-Math.floor(i/6)*.15})).find(p=>!obstacle(b,p.x,p.y)&&(!unique||!b.objects.some(o=>o.type==='npc'&&Math.hypot(o.x-p.x,o.y-p.y)<.1)))||{x:.5,y:.95}}
function visibleBoard(b,dm,players){const allowed=dm||b.active,objects=b.objects.filter(o=>dm||!o.hidden&&!players[o.ownerId]?.ghost);return {active:b.active,grid:b.grid,revision:b.revision,objects:allowed?objects:[],...visibleInitiative({...b,objects},dm,allowed),...(dm?{notes:b.notes}:{})}}
const boardFor=(b,session,players={},live=new Set())=>({...visibleBoard(b,!!session.dm,players),dm:!!session.dm,suspensefulDice:!!b.suspensefulDice,environment:environmentFor(b.environment),characterActions:visibleAbilities(Object.values(players),!!session.dm,session.client_id),encounter:encounterView(b,!!session.dm,session.client_id),...(session.dm?{roster:tokenRoster(Object.values(players)),partyRoster:Object.values(players).map(p=>({id:p.id,name:p.name,className:p.className,classes:p.classes,level:p.level,hp:p.hp,maxHp:p.maxHp,active:live.has(p.id),diceLocked:!!p.diceLocked,checkLocked:!!p.checkLocked,...(activeBigotTax(p)!==1?{bigotTaxUntil:p.bigotTaxUntil}:{})}))}:{}),campaign:{name:session.campaign_name,role:session.dm?'host':'player',...(session.dm?{code:session.campaign_code}:{})}});
export function snapshot(s,session,live,since,version){const id=session.client_id,dm=!!session.dm,b=s.board,allowed=dm||b.active;
 return {id,dm,realmId:session.campaign_id,version,seq:s.seq,pendingCheck:visibleCheckRequest(s.checkRequests?.[id]),players:Object.values(s.players).filter(p=>live.has(p.id)&&p.id!==id&&!p.ghost&&!s.customWorld?.explorers?.[p.id]?.active).map(publicPlayer),customWorld:publicCustomWorld(s.customWorld,id,live,s.players),profile:privateProfile(s.players[id]),board:{...boardFor(b,session,s.players,live),priceMultiplier:s.priceMultiplier||1,customNpcs:(s.customNpcs||[]).map(publicNpc),npcMotions:Object.values(s.npcMotions||{}).filter(m=>m.zone===s.players[id]?.zone),...(dm?{npcEditor:s.customNpcs||[]}:{})},locations:s.locationNames||{},map:allowed&&b.mapId?'/api/map/'+b.mapId:null,explorers:allowed?Object.values(b.explorers).filter(e=>live.has(e.id)&&(e.id===id||!s.players[e.id]?.ghost)&&(!e.inside||dm||!b.objects.find(o=>o.id===e.inside)?.hidden)).map(publicExplorer):[],events:s.events.filter(e=>e.seq>since&&(!e.target||e.target===id)&&(!e.data?.id||e.data.id===id||!s.players[e.data.id]?.ghost)).map(({target,...e})=>e)}
}
const no=(error,extra={})=>({changed:false,ack:{error,...extra}}),yes=(ack={ok:true})=>({changed:true,ack});
function stairExit(b,e,now){const o=b.objects.find(o=>o.id===e.inside);
 let p=o?{x:(o.x+o.x2)/2,y:Math.min(.98,Math.max(o.y,o.y2)+.026)}:spawn(b);
 if(obstacle(b,p.x,p.y))p=spawn(b);
 Object.assign(e,p,{inside:null,at:now,moving:false,facing:'down'});
}
function purgeBoardDoors(b){for(const e of Object.values(b.explorers))if(e.inside&&!b.objects.some(o=>o.id===e.inside&&o.type==='building'&&!o.hidden))stairExit(b,e,Date.now())}
function clearPath(zone,x,y,xx,yy){
 const n=Math.max(1,Math.ceil(Math.hypot(xx-x,yy-y)/4));
 for(let i=1;i<=n;i++)if(!canStand(x+(xx-x)*i/n,y+(yy-y)*i/n,zone))return false;
 return true;
}
function legalMove(p,x,y,now){
 const elapsed=Math.max(0,now-(p._moveAt||now)),limit=Math.min(120,Math.max(35,12+elapsed*.13));
 if(Math.hypot(x-p.x,y-p.y)>limit||!canStand(x,y,p.zone))return false;
 return clearPath(p.zone,p.x,p.y,x,y)||(clearPath(p.zone,p.x,p.y,x,p.y)&&clearPath(p.zone,x,p.y,x,y))||(clearPath(p.zone,p.x,p.y,p.x,y)&&clearPath(p.zone,p.x,y,x,y));
}
function boardObject(o){
 if(!o||!types.has(o.type)||!point(o))return null;
 const item={id:typeof o.id==='string'&&/^[a-zA-Z0-9_-]{1,70}$/.test(o.id)?o.id:uuid(),type:o.type,x:o.x,y:o.y,label:text(o.label,120),color:colors.has(o.color)?o.color:'gold',hidden:o.hidden===true,size:bound(o.size,.015,.2)?o.size:.05};
 if(o.type==='wall'&&o.auto===true)item.auto=true;
 if(rectTypes.has(o.type)){if(!bound(o.x2,0,1)||!bound(o.y2,0,1))return null;
  if(o.type==='line'){item.x2=o.x2;item.y2=o.y2}else{item.x=Math.min(o.x,o.x2);item.y=Math.min(o.y,o.y2);item.x2=Math.max(o.x,o.x2);item.y2=Math.max(o.y,o.y2);if(item.x2-item.x<.004||item.y2-item.y<.004)return null}}
 return item;
}
// All mutations occur on a private in-memory copy. The Worker commits this copy through D1 CAS.
export function realmEvent(s,session,event,d,mapId,live,now=Date.now()){
 const id=session.client_id,dm=!!session.dm,p=s.players[id],b=s.board;
 if(event==='ability-roll'||event==='ability-status'){
  if(p)return no('Your character already exists.');
  const existing=s.creationRolls?.[id];
  if(existing)return {changed:false,ack:{roll:existing,startLevel:campaignRules(s.rules).startLevel}};
  if(event==='ability-status')return {changed:false,ack:{roll:null,startLevel:campaignRules(s.rules).startLevel}};
  s.creationRolls??={};const result=createAbilityRoll(rollInt);s.creationRolls[id]=result;return yes({roll:result,startLevel:campaignRules(s.rules).startLevel});
 }
 if(event==='join'){
  if(p)return {changed:false,ack:{id,players:roster(s,id,live)}};
  const count=Object.keys(s.players).filter(k=>live.has(k)).length;if(count>=30)return no('Realm is full');
  // Account identities are durable. Never remove characters, inventory, or progress when a
  // browser session expires; campaign membership imposes the independent 30-account cap.
  if(Object.keys(s.players).length>=30)return no('Campaign character limit reached');
  const creation=s.creationRolls?.[id];if(creation&&!validateAssignment(creation.scores,d?.abilities))return no('Assign each of your six rolled scores exactly once.');
  const race=Number(d?.race),character={...newCharacter(d?.className,d?.abilities,s.rules,creation?.scores||null),id,name:text(d?.name,12)||'Player',...SPAWN,facing:'down',moving:false,race:Number.isInteger(race)&&RACES[race]?race:0,_moveAt:now,_updatedAt:now};
  if(d?.training!==undefined){const trained=validateCharacterTraining(character.className,d.training,character.level);if(trained.error)return no(trained.error);Object.assign(character,trained)}
  if(creation){character.abilityRollLuck=creation.luck;character.originalRolls=creation.scores.slice();delete s.creationRolls[id]}s.players[id]=character;return yes({id,players:roster(s,id,live)});
 }
 // Private in-game DM/player threads. Never publish text in the public chat or peer DTO.
 if(event==='whisper-history'||event==='whisper-send'){
  if(!p)return no('Create your character first.');
  const playerId=dm?d?.playerId:id,hostId=session.host_id;
  if(typeof playerId!=='string'||playerId===hostId||!has(s.players,playerId)||!hostId)return no('Choose a campaign player.');
  if(!dm&&d?.playerId&&d.playerId!==id)return no('You can only contact your own Dungeon Master.');
  const target=s.players[playerId],history=(s.whispers||{})[playerId]||[];
  if(event==='whisper-history')return {changed:false,ack:{history,playerId,name:target.name}};
  const message=text(d?.message,400);if(!message)return no('Enter a message.');
  if(now-(p._lastWhisper||0)<750)return no('Wait a moment before sending again.');
  p._lastWhisper=now;const entry={key:uuid(),playerId,playerName:target.name,fromDM:dm,message,at:now};s.whispers??={};s.whispers[playerId]=[...history,entry].slice(-40);
  appendEvent(s,'whisper-message',entry,playerId);appendEvent(s,'whisper-message',entry,hostId);
  return yes({entry})
 }
 // Read-only, in-game spectator view. No avatar movement, private profile,
 // chat, inventory, visited history, or ghosted player is exposed by this route.
 // A private draft is never published and cannot change the live board or world.
 if(event==='dm-world-draft'){
  if(!dm)return no('Dungeon Master permission required.');
  if(d?.action==='load')return {changed:false,ack:{draft:s.worldDraft||null}};
  if(d?.action!=='save'||typeof d.source!=='string'||d.source.length>24000)return no('Enter a bounded labeled world outline.');
  const r=saveWorldDraft(s.worldDraft,d.source,now);if(r.error)return no(r.error);s.worldDraft=r.draft;return yes({...r,message:'Private world draft saved.'})
 }
 if(event==='dm-world-draft-map'){
  if(!dm)return no('Dungeon Master permission required.');
  const r=attachWorldDraftMap(s.worldDraft,d?.zoneId,mapId,d?.buildings,d?.blocks,now);if(r.error)return no(r.error);s.worldDraft=r.draft;return yes({...r,message:'Zone map attached to the private draft.'});
 }
 if(event==='dm-world-draft-geometry'){
  if(!dm)return no('Dungeon Master permission required.');const z=s.worldDraft?.zones?.find(z=>z.id===d?.zoneId);if(!z?.map?.mapId)return no('Attach a map first.');
  const r=attachWorldDraftMap(s.worldDraft,z.id,z.map.mapId,d?.buildings,d?.blocks,now);if(r.error)return no(r.error);s.worldDraft=r.draft;return yes({...r,message:'Private map geometry saved.'})
 }
 if(event==='dm-world-preview'){
  if(!dm)return no('Dungeon Master permission required.');const r=compileCampaignWorld(s.worldDraft,now);if(r.error)return no(r.error);
  return {changed:false,ack:{revision:r.world.revision,counts:r.counts,warnings:r.warnings,world:customWorldLayout(r.world),publishedRevision:s.customWorld?.revision||null}};
 }
 if(event==='dm-world-publish'){
  if(!dm)return no('Dungeon Master permission required.');const r=publishCampaignWorld(s.customWorld,s.worldDraft,{confirm:d?.confirm,revision:d?.revision,live,now});if(r.error)return no(r.error);
  if(r.unchanged)return {changed:false,ack:{ok:true,revision:r.world.revision,message:'This version is already published.',counts:r.counts}};
  s.customWorld=r.world;return yes({ok:true,revision:r.world.revision,message:'Campaign world published. Players can enter it from the menu.',counts:r.counts,warnings:r.warnings})
 }
 if(event==='custom-world-layout')return {changed:false,ack:{world:customWorldLayout(s.customWorld)}};
 if(event==='custom-world-walk'||event==='custom-world'){
  if(!p)return no('Join the realm first.');const act=event==='custom-world-walk'?'move':d?.action;
  if(!['enter','leave','move','door','portal','talk','service','loot'].includes(act))return no('Unknown custom world action.');
  if(act==='enter'&&(b.explorers[id]||b.encounter?.members?.includes(id)||b.round&&b.objects.some(o=>o.ownerId===id)))return no('Leave battle map exploration or finish combat first.');
  // Reject stale clients after a world publication.
  if(act!=='enter'&&act!=='leave'&&d?.revision!==s.customWorld?.revision)return no('World updated. Re-enter the campaign world.');
  const r=customExplorerEvent(s.customWorld,p,act,d,now,s.priceMultiplier||1);if(r.error)return no(r.error,r.customCorrection?{customCorrection:r.customCorrection}:{});
  if(r.lesson){appendEvent(s,'progression-notice',{message:(p.ghost?'Dungeon Master':p.name)+' · +1 '+r.lesson.ability},p.ghost?id:null);for(const o of b.objects)syncTokenGear(o,p);b.revision++}
  if(act==='service'||act==='loot'||r.discoveryXP||r.lesson||act==='move')p._updatedAt=now;
  if(act==='talk'&&!r.lesson)return {changed:false,ack:r};
  return yes({...r,...(act==='service'||act==='loot'||r.discoveryXP||r.lesson?{profile:privateProfile(p)}:{})})
 }
 if(event==='dm-snapshot'){
  const r=snapshotTransition(s,b,dm,d?.action,d?.data,uuid,now);if(r.error)return no(r.error);
  if(!r.changed)return {changed:false,ack:r};
  if(r.restored){b.revision++;appendEvent(s,'world-snapshot-restored',{scope:r.restored.scope,board:r.restored.board})}
  return yes({snapshots:r.snapshots,message:r.message,restored:r.restored});
 }
 if(event==='dm-npc-control'){
  const r=controlNpc(s.customNpcs||[],s.players,live,dm,d,now);if(r.error)return no(r.error);
  if(r.speech)for(const recipient of r.recipients)appendEvent(s,'npc-speech',r.speech,recipient);
  return yes({npc:r.npc,message:r.message});
 }
 if(event==='dm-enemy-control'){
  const r=controlEnemy(b,s.players,id,dm,d,rollInt);if(r.error)return no(r.error);
  if(r.actionResult)appendEvent(s,'board-action-result',r.actionResult);
  if(r.attackResult)appendEvent(s,'board-attack-result',{...r.attackResult,suspenseful:!!b.suspensefulDice});
  b.revision++;return yes({enemy:r.enemy,message:r.message});
 }
 if(event==='dm-spectate'){
  if(!dm)return no('Dungeon Master permission required.');
  const target=has(s.players,d?.id)?s.players[d.id]:null;
  if(!target||target.id===id||target.ghost||!live.has(target.id))return no('Choose an online, visible campaign player.');
  const peers=Object.values(s.players).filter(q=>q.zone===target.zone&&live.has(q.id)&&!q.ghost).map(publicPlayer);
  return {changed:false,ack:{view:{target:publicPlayer(target),peers,npcs:(s.customNpcs||[]).filter(n=>n.zone===target.zone).map(publicNpc),at:now}}};
 }
 if(event==='dm-trigger'){
  const r=triggerTransition(s,b,s.players,id,dm,live,d?.action,d?.data,uuid,rollInt,now);
  if(r.error)return no(r.error);if(!r.changed)return {changed:false,ack:{triggers:r.triggers}};
  if(r.cue){if(r.cue.kind==='weather')appendEvent(s,'scene-cue',r.cue);else for(const e of r.effects)appendEvent(s,'scene-cue',{...r.cue,damage:e.damage},e.playerId);if(r.encounter)appendEvent(s,'encounter-notice',{message:'Encounter ready: '+r.encounter});b.revision++;}
  return yes({triggers:r.triggers,message:r.message});
 }
 if(event==='dm-npcs-list')return dm?{changed:false,ack:{editor:s.customNpcs||[]}}:no('Dungeon Master permission required.');
 if(event==='dm-npc'){
  if(!dm)return no('Dungeon Master permission required.');s.customNpcs??=[];const result=editNpc(s.customNpcs,d?.action,d?.npc,d?.id,uuid);if(!result.error&&d?.id&&s.npcMotions)delete s.npcMotions[d.id];return result.error?no(result.error):yes(result)
 }
 if(event==='dm-environment'){
  if(!dm)return no('Dungeon Master permission required.');const value=validateEnvironment(d);if(!value)return no('Invalid environment settings.');b.environment=value;b.revision++;return yes({message:'Campaign environment updated.',environment:value})
 }
 if(event==='dm-price-multiplier'){if(!dm)return no('Dungeon Master permission required.');if(!validPriceMultiplier(d?.value))return no('Enter a price multiplier from 0.1 to 10.');s.priceMultiplier=d.value;b.revision++;return yes({message:'Price multiplier set to '+d.value+'×.',priceMultiplier:d.value})}
 if(event==='dm-suspenseful-dice'){
  if(!dm||typeof d?.enabled!=='boolean')return no('Dungeon Master permission required.');
  b.suspensefulDice=d.enabled;b.revision++;return yes({message:d.enabled?'Suspenseful Dice enabled for the campaign.':'Suspenseful Dice disabled.',enabled:d.enabled});
 }
 if(event==='dm-roll-for'){
  if(!dm||!p)return no('Dungeon Master permission required.' );const target=has(s.players,d?.id)?s.players[d.id]:null;if(!target)return no('Character not found in this campaign.');
  if(target.ghost&&target.id!==p.id)return no('Character is hidden.');if(now-(p._lastDice||0)<1000)return no('Wait a moment before rolling again.');
  if(d.abilityId){const r=rollAbility(target,d.abilityId,rollInt);if(!r)return no('Ability not available.');p._lastDice=now;appendEvent(s,'ability-dice-result',{...r,suspenseful:!!b.suspensefulDice,character:target.ghost?'Dungeon Master':'DM for '+target.name,id:target.ghost?null:target.id});return yes()}
  if(!Number.isInteger(d.sides)||d.sides<2||d.sides>1000)return no('Choose 2–1000 sides.');p._lastDice=now;appendEvent(s,'world-dice-result',{suspenseful:!!b.suspensefulDice,id:target.ghost?null:target.id,name:target.ghost?'Dungeon Master':'DM for '+target.name,sides:d.sides,result:rollInt(d.sides)});return yes();
 }
 if(event==='dm-ability'){
  if(!dm)return no('Dungeon Master permission required');const target=has(s.players,d?.id)?s.players[d.id]:null;if(!target)return no('Character not found in this campaign');
  if(b.round&&b.objects.some(o=>o.ownerId===target.id&&(b.encounter?.phase!=='active'||b.encounter.tokenIds.includes(o.id))))return no('Edit abilities outside active combat.');
  const r=changeAbility(target,d.action,d.ability,d.abilityId,uuid);if(r.error)return no(r.error);target._updatedAt=now;b.revision++;return yes({...r,character:privateProfile(target)})
 }
 if(event==='dm-character-sheet'){
  if(!dm)return no('Dungeon Master permission required');const target=has(s.players,d?.id)?s.players[d.id]:null;return target?{changed:false,ack:{character:privateProfile(target)}}:no('Character not found in this campaign');
 }
 if(event==='dm-character'){
  if(!dm)return no('Dungeon Master permission required');
  const target=has(s.players,d?.id)?s.players[d.id]:null;if(!target)return no('Character not found in this campaign');
  let message;
  if(d.action==='level'){const r=levelUp(target,target.className,true);if(r.error)return no(r.error);message=target.name+' reached level '+target.level}
  else if(d.action==='level-down'){const r=levelDown(target,d.className||target.className);if(r.error)return no(r.error);message=target.name+' reduced to level '+target.level}
  else if(d.action==='abilities'){const prior={...target.abilities};const r=setAbilities(target,d.scores);if(r.error)return no(r.error);for(const o of b.objects)syncTokenGear(o,target);b.revision++;const diff=Object.keys(prior).filter(k=>prior[k]!==target.abilities[k]).map(k=>{const n=target.abilities[k]-prior[k];return (n>0?'+':'')+n+' '+k});message=target.name+(diff.length?' · '+diff.join(', '):' ability scores unchanged');}
  else if(d.action==='skill-training'){const r=setSkillTraining(target,d.skill,d.training);if(r.error)return no(r.error);message=target.name+' · '+r.message;}
  else if(d.action==='dice-lock'&&typeof d.enabled==='boolean'){target.diceLocked=d.enabled;message=target.name+' free dice rolls '+(d.enabled?'locked':'unlocked');}
  else if(d.action==='check-lock'&&typeof d.enabled==='boolean'){target.checkLocked=d.enabled;message=target.name+' character checks '+(d.enabled?'locked':'unlocked');}
  else if(d.action==='clear-conduct-tax'){if(activeBigotTax(target,now)===1)return no('This player has no active Bigot Tax.');target.bigotTaxUntil=0;target._updatedAt=now;appendEvent(s,'conduct-cleared',{message:'The Dungeon Master removed your Bigot Tax.'},target.id);return yes({message:target.name+' Bigot Tax removed.',character:privateProfile(target)})}
  else if(d.action==='health'&&Number.isInteger(d.delta)&&d.delta>=-999&&d.delta<=999&&d.delta!==0){const old=target.hp;target.hp=Math.max(0,Math.min(target.maxHp,target.hp+d.delta));message=target.name+' HP: '+old+' → '+target.hp}
  else return no('Invalid DM character adjustment');
  target._updatedAt=now;appendEvent(s,'dm-character-notice',{message,action:d.action},target.ghost?target.id:null);return yes({message,character:privateProfile(target)});
 }
 if(event==='dm-ghost'){
  if(!dm||!p)return no('Dungeon Master permission required.');
  if(typeof d?.enabled!=='boolean')return no('Invalid ghost mode setting.');
  if(b.round||b.encounter?.members.includes(id))return no('Leave the encounter and finish combat first.');
  p.ghost=d.enabled;p._updatedAt=now;b.revision++;return yes({profile:privateProfile(p),message:p.ghost?'Ghost mode enabled. You are invisible to other players.':'Ghost mode disabled.'});
 }
 if(event==='dm-location-name'){
  if(!dm)return no('Dungeon Master permission required.');
  const zone=worldLocations().find(z=>z.id===d?.zone);if(!zone)return no('Choose a valid location.');
  if(typeof d.name!=='string'||d.name.length>60)return no('A location name can have up to 60 characters.');
  const name=text(d.name,60);s.locationNames??={};
  if(!name||name===zone.name)delete s.locationNames[zone.id];else s.locationNames[zone.id]=name;
  return yes({message:'Location name updated.'});
 }
 if(event==='dm-teleport'){
  if(!dm)return no('Dungeon Master permission required.');
  if(b.round||b.encounter)return no('Finish combat and the encounter queue before teleporting.');
  const z=worldLocations().find(z=>z.id===d?.zone);if(!z||!['online','all'].includes(d.scope))return no('Choose a valid location and party scope.');
  const party=Object.values(s.players).filter(p=>d.scope==='all'||live.has(p.id)).sort((a,b)=>a.id.localeCompare(b.id));
  if(!party.length)return no('No characters to move.');
  const spots=teleportSpots(z.id,party.length);if(!spots)return no('Unable to find enough safe arrival spots.');
  party.forEach((p,i)=>{Object.assign(p,{...spots[i],zone:z.id,facing:'down',moving:false,_moveAt:now,_updatedAt:now});recordVisit(p,z.id);delete b.explorers[p.id];if(s.customWorld?.explorers?.[p.id])s.customWorld.explorers[p.id].active=false;appendEvent(s,'world-teleport',{...spots[i],zone:z.id,location:s.locationNames?.[z.id]||z.name},p.id)});
  return yes({message:'Teleported '+party.length+' character'+(party.length===1?'':'s')+' to '+(s.locationNames?.[z.id]||z.name)+'.'});
 }
 if(event==='encounter'){
  const r=encounterTransition(b,s.players,id,dm,d?.action,d?.data,uuid,rollInt);
  if(r.error)return no(r.error);
  if(d.action==='begin'){changeTurn(b,'next');appendEvent(s,'encounter-notice',{message:b.encounter.name+' has begun.'})}
  if(d.action==='queue')appendEvent(s,'encounter-notice',{message:'Encounter ready: '+b.encounter.name});
  if(r.rewards)for(const reward of r.rewards){const p=s.players[reward.id];if(p)p._updatedAt=now;appendEvent(s,'encounter-reward',reward,reward.id)}
  b.revision++;return yes();
 }
 if(event==='board-open')return {changed:false,ack:boardFor(b,session,s.players,live)};
 if(event==='board-update'){
  if(!dm)return no('Dungeon Master permission required');
  const a=d?.action;
  if(b.encounter&&['clear','build-map','map','turns','assign-token','delete'].includes(a))return no('Finish the encounter first.');
  if(b.encounter&&a==='active'&&d.value!==true)return no('End the encounter before closing the map.');
  if(b.encounter?.phase==='joining'&&a==='turn-step')return no('Start the encounter from its queue.');
  if(b.encounter?.phase==='active'&&a==='turn-step'&&d.step==='reset')return no('Use End encounter to finish.');
  if(b.encounter?.phase==='active'&&a==='upsert'&&d.object?.type==='token'&&(!b.objects.some(o=>o.id===d.object.id)||d.object.hidden))return no('Avoid adding or hiding combat tokens during an encounter.');
  if(a==='active'){b.active=d.value===true;if(!b.active)b.explorers={}}
  else if(a==='grid'&&Number.isInteger(d.value)&&bound(d.value,4,80)){b.grid=d.value}
  else if(a==='map'){if(mapId===undefined)return no('Invalid image');b.mapId=mapId}
  else if(a==='notes'){b.notes=text(d.notes,2000)}
  else if(a==='build-map'&&mapId&&Array.isArray(d.buildings)&&d.buildings.length<=40&&Array.isArray(d.names)&&d.names.length<=30){
   b.mapId=mapId;b.objects=[];b.turns=[];b.notes=text(d.notes,2000);
   for(const item of d.buildings){const o=boardObject({...item,id:uuid(),type:'building',label:text(item?.label,80)||'Building',hidden:false,color:'gold',size:.05});if(o&&o.x2-o.x>=.012&&o.y2-o.y>=.012)b.objects.push(o)}
   for(const item of (Array.isArray(d.blocks)?d.blocks.slice(0,120):[])){const o=boardObject({...item,id:uuid(),type:'wall',label:'Water collision',hidden:false,color:'blue',size:.03,auto:true});if(o)b.objects.push(o)}
   for(const n of d.names)b.objects.push({id:uuid(),type:'npc',label:text(n,40)||'Resident',...spawn(b,true),hidden:false,color:'green',size:.036});
   for(const e of Object.values(b.explorers))Object.assign(e,spawn(b),{inside:null,at:now,moving:false});
  }
  else if(a==='clear'){b.objects=[];b.turns=[]}
  else if(a==='delete'){b.objects=b.objects.filter(o=>o.id!==d.id);b.turns=b.turns.filter(o=>o.id!==d.id)}
  else if(a==='upsert'){const o=boardObject(d.object);if(!o)return no('Invalid object');const at=b.objects.findIndex(x=>x.id===o.id);if(at<0){if(b.objects.length>=300)return no('Map is full');b.objects.push(o)}else b.objects[at]=preserveTokenFields(o,b.objects[at]);b.turns=b.turns.map(t=>t.id===o.id?{...t,hidden:o.hidden}:t)}
  else if(a==='turns'&&Array.isArray(d.turns)&&d.turns.length<=100){b.turns=normalizeTurns(d.turns,b.objects)}
  else if(a==='assign-token'){const error=assignToken(b.objects.find(o=>o.id===d.id),has(s.players,d.ownerId)?s.players[d.ownerId]:null,d.ownerId,b.objects);if(error)return no(error)}
  else if(a==='token-stats'){const error=setTokenStats(b.objects.find(o=>o.id===d.id),d);if(error)return no(error)}
  else if(a==='token-attack-config'){const error=setTokenAttack(b.objects.find(o=>o.id===d.id),d);if(error)return no(error)}
  else if(a==='turn-step'&&['next','previous','reset'].includes(d.step)){if(!changeTurn(b,d.step))return no('No turn in that direction');if(d.step==='reset')for(const o of b.objects){delete o.moveRound;delete o.moveSpent;delete o.attackRound;delete o.dashRound;delete o.dodgeRound;delete o.lastAction}}
  else return no('Invalid board action');
  reconcileInitiative(b);b.revision++;purgeBoardDoors(b);return yes();
 }
 if(event==='board-roll'){
  if(!dm)return no('Dungeon Master permission required');
  const sides=Number(d?.sides),count=Number(d?.count),modifier=Number(d?.modifier||0);
  if(![4,6,8,10,12,20,100].includes(sides)||!Number.isInteger(count)||!bound(count,1,20)||!Number.isInteger(modifier)||!bound(modifier,-100,100))return no('Invalid dice');
  const dice=Array.from({length:count},()=>rollInt(sides)),r={dice,sides,modifier,total:dice.reduce((a,x)=>a+x,modifier),private:d.private===true,suspenseful:!!b.suspensefulDice};
  appendEvent(s,event,r,r.private?id:null);return yes();
 }
 if(!p)return no('Join the realm first');
 if(s.customWorld?.explorers?.[id]?.active&&['move','interact','talk-npc','claim-loot','building-service','custom-npc-action','board-enter','board-walk','board-door','board-npc','board-service'].includes(event))return no('Return to the original realm first.');
 if(event==='board-action'){
  if(b.encounter&&(b.encounter.phase!=='active'||!b.encounter.tokenIds.includes(d?.id)))return no('Choose a participant in the active encounter.');
  const a=b.objects.find(o=>o.id===d?.id),result=tokenAction(b,a,id,dm,d?.action);if(result.error)return no(result.error);
  b.revision++;appendEvent(s,'board-action-result',result,a.hidden?id:null);return yes();
 }
 if(event==='board-attack'){
  if(b.encounter&&(b.encounter.phase!=='active'||!b.encounter.tokenIds.includes(d?.attackerId)||!b.encounter.tokenIds.includes(d?.targetId)))return no('Choose a participant in the active encounter.');
  if(b.objects.some(o=>(o.id===d?.attackerId||o.id===d?.targetId)&&s.players[o.ownerId]?.ghost))return no('Choose a visible combat token.');
  const a=b.objects.find(o=>o.id===d?.attackerId),t=b.objects.find(o=>o.id===d?.targetId);
  const result=resolveAttack(b,a,t,id,dm,a?.ownerId?s.players[a.ownerId]:null,rollInt,d?.abilityId||null);if(result.error)return no(result.error);
  b.revision++;appendEvent(s,'board-attack-result',{...result,suspenseful:!!b.suspensefulDice},a.hidden||t.hidden?id:null);return yes();
 }
 if(event==='board-token-move'){const error=moveToken(b,b.objects.find(o=>o.id===d?.id),id,d);if(error)return no(error);b.revision++;return yes()}
 if(event.startsWith('board-')){
  const e=b.explorers[id];
  if(event==='board-enter'){if(!b.active)return no('The DM has not opened a map.');if(e)return {changed:false,ack:{ok:true}};b.explorers[id]={id,name:p.name,race:p.race,...spawn(b),inside:null,moving:false,facing:'down',at:now};return yes()}
  if(event==='board-leave'){if(!e)return {changed:false,ack:{ok:true}};delete b.explorers[id];return yes()}
  if(!b.active||!e)return no('Not exploring');
  if(event==='board-walk'){
   if(!point(d))return no('Invalid movement');const step=Math.hypot(e.x-d.x,e.y-d.y),limit=Math.min(.075,.012+Math.max(0,now-e.at)*.00020);
   if(now-e.at<40||step>limit)return no('Invalid movement');
   if(e.inside&&d.facing==='down'&&e.y>.88){stairExit(b,e,now);return yes()}
   if(!e.inside&&d.facing==='up'){const o=b.objects.find(o=>o.type==='building'&&!o.hidden&&Math.abs(d.x-(o.x+o.x2)/2)<.025&&e.y>=Math.max(o.y,o.y2)&&d.y<Math.max(o.y,o.y2)+.025);if(o){Object.assign(e,{inside:o.id,x:.5,y:.85,at:now,moving:false,facing:'up'});return yes()}}
   if(e.inside?roomBlocked(d.x,d.y):[.2,.4,.6,.8,1].some(f=>obstacle(b,e.x+(d.x-e.x)*f,e.y+(d.y-e.y)*f)))return no('Blocked');
   Object.assign(e,{x:d.x,y:d.y,facing:dir.has(d.facing)?d.facing:'down',moving:step>.001,at:now});return yes();
  }
  if(event==='board-door'){
   if(e.inside){stairExit(b,e,now);return yes()}
   const o=b.objects.find(o=>o.id===d?.id&&o.type==='building'&&!o.hidden);
   if(!o||Math.hypot(e.x-(o.x+o.x2)/2,e.y-Math.max(o.y,o.y2))>.07)return no('Walk closer to the door.');
   Object.assign(e,{inside:o.id,x:.5,y:.85,at:now,moving:false});return yes();
  }
  if(event==='board-npc'){
   if(e.inside&&Math.hypot(e.x-.5,e.y-.28)<.18){const o=b.objects.find(o=>o.id===e.inside);return {changed:false,ack:{message:conductDialogue(p,o?.id,now)||'Welcome to '+(o?.label||'the house')+'. How can I help?',options:SERVICES[buildingKind(o)]}}}
   const o=b.objects.find(o=>o.id===d?.id&&o.type==='npc'&&!o.hidden);if(o){const n=boardNpcPosition(o,b.objects,now);if(Math.hypot(e.x-n.x,e.y-n.y)<.13)return {changed:false,ack:{message:(o.label||'Resident')+': '+(conductDialogue(p,o.id,now)||'Safe travels, adventurer.')}}}return no('Walk closer to the resident.')
  }
  if(event==='board-service'){if(!String(d?.id||'').startsWith('sell:')&&(!quoteMatches(d?.priceMultiplier,s.priceMultiplier||1)||!taxQuoteMatches(d?.taxFactor,p,now)))return no('Prices changed. Review the new prices.');
   const o=b.objects.find(o=>o.id===e.inside&&o.type==='building'&&!o.hidden);if(!o||Math.hypot(e.x-.5,e.y-.28)>.18)return no('Walk closer to the resident.');
   const r=service(p,buildingKind(o),d?.id,'board:'+o.id,now,s.priceMultiplier||1);if(r.error)return no(r.error);p._updatedAt=now;return yes({...r,profile:privateProfile(p)});
  }
  return no('Unknown board action');
 }
 if(event==='move'){
  if(!dir.has(d?.facing)||d.zone&&d.zone!==p.zone||!Number.isFinite(d.x)||!Number.isFinite(d.y)||!legalMove(p,d.x,d.y,now))return no('Invalid movement',{correction:publicPlayer(p)});
  travel(p,Math.hypot(d.x-p.x,d.y-p.y));Object.assign(p,{x:d.x,y:d.y,facing:d.facing,moving:!!d.moving,_moveAt:now,_updatedAt:now});
  normalizeCrowdedPatrols(p.zone,s.customNpcs||[],s.npcMotions,now);
  if(!p.ghost&&activeBigotTax(p,now)!==1&&!b.explorers[id]&&now-(p._lastAvoidance||0)>=350){s.npcMotions??={};p._lastAvoidance=now;applyNpcConductMotion(p,s.customNpcs||[],s.npcMotions,now,'avoid')}
  return yes();
 }
 if(event==='interact'){const q=findInteraction(p.zone,d?.id,p.x,p.y);if(!q||!canStand(...q.arrival,q.destination))return no('Move closer');Object.assign(p,{zone:q.destination,x:q.arrival[0],y:q.arrival[1],moving:false,facing:'down',_moveAt:now,_updatedAt:now});const notice=explore(p,p.zone);return yes({player:privateProfile(p),notice})}
 if(event==='chat'||event==='action'){
  if(now-(p._lastAct||0)<550)return no('Wait a moment.');
  if(p.ghost&&event==='chat')return no('Exit ghost mode to chat publicly.');
  const message=event==='chat'?text(d,120):null;if(event==='chat'&&!message||event==='action'&&d!==0&&d!==1)return no('Invalid action');
  if(event==='chat'&&(abusiveChat(message)||profaneChat(message))){
   const slur=abusiveChat(message);
   // Server-authoritative hearing: NPC reactions and tax depend on the player's current location, not chat visibility.
   const explorer=b.explorers[id],customActive=s.customWorld?.explorers?.[id]?.active;s.npcMotions??={};const nearby=explorer||customActive?[]:nearbyConductActors(p,s.customNpcs||[],s.npcMotions,now).map(o=>o.npc.id);
   const customNearby=customActive?customWitnesses(s.customWorld,id,now):[];
   if(customNearby.length&&now-(p._lastConductReaction||0)>=8000){p._lastConductReaction=now;const e=s.customWorld.explorers[id];applyCustomWorldConduct(s.customWorld,e,'panic',now);for(const q of Object.values(s.customWorld.explorers))if(q.active&&live.has(q.id)&&q.zone===e.zone&&q.room===e.room&&Math.hypot(q.x-e.x,q.y-e.y)<=.3)appendEvent(s,'custom-world-recoil',{zone:e.zone,room:e.room,npcs:customNearby,at:now},q.id)}
   const boardHeard=explorer&&(explorer.inside?Math.hypot(explorer.x-.5,explorer.y-.28)<=.18:b.objects.some(o=>o.type==='npc'&&!o.hidden&&(()=>{const n=boardNpcPosition(o,b.objects,now);return Math.hypot(explorer.x-n.x,explorer.y-n.y)<=.18})()));
   if(nearby.length&&now-(p._lastConductReaction||0)>=8000){p._lastConductReaction=now;applyNpcConductMotion(p,s.customNpcs||[],s.npcMotions,now,'panic');
    for(const q of Object.values(s.players))if(live.has(q.id)&&!b.explorers[q.id]&&q.zone===p.zone&&Math.hypot(q.x-p.x,q.y-p.y)<=200)appendEvent(s,'npc-recoil',{zone:p.zone,x:p.x,y:p.y,npcs:nearby,at:now},q.id);
   }
   if(slur&&(nearby.length||boardHeard||customNearby.length)){const until=applyConductTax(p,now);p._lastAct=now;p._updatedAt=now;appendEvent(s,'conduct-notice',{message:'Bigot Tax: double merchant purchase prices for 20 minutes.',until},id);appendEvent(s,'chat',{id,name:p.name,text:message});return yes({profile:privateProfile(p),taxed:true})}
  }
  p._lastAct=now;appendEvent(s,event,event==='chat'?{id,name:p.name,text:message}:{id,name:p.name,race:p.race,n:d},p.ghost?id:null);return yes();
 }
 if(event==='jump'){if(now-(p._lastJump||0)<500)return no('Wait a moment.');p._lastJump=now;appendEvent(s,event,{id},p.ghost?id:null);return yes()}
 if(event==='talk-npc'){const custom=(s.customNpcs||[]).find(n=>n.id===d?.id);if(custom){const r=customNpcInfo(p,{...custom,...livingNpcPosition(custom,s.npcMotions,now)},s.priceMultiplier||1,now);return {changed:false,ack:r}}const r=talkToNpc(p,d?.id,now,s.npcMotions);if(r.lesson){appendEvent(s,'progression-notice',{message:(p.ghost?'Dungeon Master':p.name)+' · +1 '+r.lesson.ability},p.ghost?id:null);p._updatedAt=now;for(const o of b.objects)syncTokenGear(o,p);b.revision++;return yes({...r,profile:privateProfile(p)})}return {changed:false,ack:r}}
 if(event==='custom-npc-action'){if(d?.action==='buy'&&(!quoteMatches(d?.priceMultiplier,s.priceMultiplier||1)||!taxQuoteMatches(d?.taxFactor,p,now)))return no('Prices changed. Review the new prices.');const n=(s.customNpcs||[]).find(n=>n.id===d?.id);if(!n)return no('NPC not found.');const r=customNpcAction(p,{...n,...livingNpcPosition(n,s.npcMotions,now)},d?.action,d?.key,s.priceMultiplier||1,now);if(r.error)return no(r.error);p._updatedAt=now;return yes({...r,profile:privateProfile(p)})}
 if(event==='gift-options')return {changed:false,ack:{items:giftItems(p,{includeUnavailable:true}),recipients:Object.values(s.players).filter(q=>q.id!==id&&!q.ghost&&live.has(q.id)).map(q=>({id:q.id,name:q.name}))}};
 if(event==='give-item'){
  if(typeof d?.giftId!=='string'||!/^[-a-zA-Z0-9]{12,80}$/.test(d.giftId))return no('Invalid gift identifier.');
  const fingerprint=JSON.stringify(d.items===undefined?[d.recipientId,d.key,d.quantity]:[d.recipientId,d.items]),previous=(p._giftReceipts||[]).find(r=>r.id===d.giftId);
  if(previous)return previous.fingerprint===fingerprint?{changed:false,ack:{message:previous.message,profile:privateProfile(p)}}:no('Gift identifier already used.');
  const q=typeof d?.recipientId==='string'&&has(s.players,d.recipientId)?s.players[d.recipientId]:null;
  if(!q||q.id===id||q.ghost||!live.has(q.id))return no('Choose another online adventurer.');
  if(now-(p._lastGift||0)<500)return no('Wait a moment.');
  const gift=d.items===undefined?transferGift(p,q,d.key,d.quantity):transferGifts(p,q,d.items);if(gift.error)return no(gift.error);
  p._lastGift=now;p._updatedAt=q._updatedAt=now;
  appendEvent(s,'gift-received',{message:(p.ghost?'Dungeon Master':p.name)+' gave you '+gift.label+'.',key:gift.key||gift.items?.[0]?.key},q.id);
  const message='Gave '+gift.label+' to '+q.name+'.';p._giftReceipts=[...(p._giftReceipts||[]),{id:d.giftId,fingerprint,message}].slice(-50);return yes({message,profile:privateProfile(p)})
 }
 if(event==='ability-dice'){
  if(p.diceLocked)return no('The DM has locked your free dice rolls.');
  if(p.ghost&&!dm)return no('Dungeon Master permission required.');if(now-(p._lastDice||0)<1000)return no('Wait a moment before rolling again.');
  const r=rollAbility(p,d?.abilityId,rollInt);if(!r)return no('Ability not available.');p._lastDice=now;appendEvent(s,'ability-dice-result',{...r,suspenseful:!!b.suspensefulDice,character:p.ghost?'Dungeon Master':p.name,id:p.ghost?null:id});return yes()
 }
 if(event==='world-dice'){
  const privateRoll=d?.private===true;if(privateRoll&&!dm)return no('Dungeon Master permission required.');
  if(p.diceLocked)return no('The DM has locked your free dice rolls.');if(p.ghost&&!dm)return no('Dungeon Master permission required.');
  if(!Number.isInteger(d?.sides)||d.sides<2||d.sides>1000)return no('Choose 2–1000 sides.');
  if(now-(p._lastDice||0)<1200)return no('Wait a moment before rolling again.');
  p._lastDice=now;appendEvent(s,'world-dice-result',{suspenseful:!!b.suspensefulDice,id:p.ghost&&!privateRoll?null:id,name:privateRoll||p.ghost?'Dungeon Master':p.name,sides:d.sides,result:rollInt(d.sides),private:privateRoll},privateRoll?id:null);return yes();
 }
 if(event==='quest-journal'||event==='dm-quest-journal'){if(event==='dm-quest-journal'&&!dm)return no('Dungeon Master permission required.');const target=event==='dm-quest-journal'?(has(s.players,d?.id)?s.players[d.id]:null):p;if(!target)return no('Character not found.');return {changed:false,ack:{quests:questJournal(target,s.customNpcs||[],s.locationNames||{},s.customWorld)}}}
 if(event==='choose-training'){const r=chooseStartingTraining(p,d?.training);if(r.error)return no(r.error);p._updatedAt=now;return yes({...r,profile:privateProfile(p)})}
 if(event==='dm-request-check'||event==='dm-cancel-check'){
  if(!dm)return no('Dungeon Master permission required.');const target=has(s.players,d?.id)?s.players[d.id]:null;if(!target)return no('Character not found in this campaign.');
  s.checkRequests??={};if(event==='dm-cancel-check'){if(!s.checkRequests[target.id])return no('No pending check request.');delete s.checkRequests[target.id];return yes({message:'Check request cancelled.'})}
  const r=createCheckRequest(target,d,uuid,now);if(r.error)return no(r.error);s.checkRequests[target.id]=r.request;return yes({message:'Requested '+r.request.label+' from '+target.name+'.',request:visibleCheckRequest(r.request,now)});
 }
 if(event==='accept-check-request'||event==='decline-check-request'){
  const pending=s.checkRequests?.[id];if(!pending||pending.id!==d?.id||pending.expiresAt<=now)return no('That check request expired or is no longer available.');
  if(event==='decline-check-request'){delete s.checkRequests[id];appendEvent(s,'check-request-outcome',{targetName:p.name,label:pending.label,declined:true},session.host_id);return yes({message:'Check request declined.'})}
  if(now-(p._lastDice||0)<1000)return no('Wait a moment before rolling again.');const r=resolveCheckRequest(pending,p,d?.id,()=> (rollInt(20)-.5)/20,now);if(r.error)return no(r.error);
  delete s.checkRequests[id];p._lastDice=now;appendEvent(s,'check-result',{...r.roll,...r.publicContext,id:p.ghost?null:p.id,name:p.ghost?'Dungeon Master':p.name,suspenseful:!!b.suspensefulDice});appendEvent(s,'check-request-outcome',r.dmOutcome,session.host_id);return yes({roll:r.roll});
 }
 if(event==='roll-check'||event==='dm-roll-check'){
  const asDM=event==='dm-roll-check';if(asDM&&!dm)return no('Dungeon Master permission required.');const target=asDM?(has(s.players,d?.id)?s.players[d.id]:null):p;if(!target)return no('Character not found in this campaign.');
  if(target.ghost&&target.id!==p.id||p.ghost&&!dm)return no('Character is hidden.');if(!asDM&&p.diceLocked)return no('The DM has locked your free dice rolls.');if(!asDM&&p.checkLocked)return no('The DM has locked your character checks.');if(now-(p._lastDice||0)<1000)return no('Wait a moment before rolling again.');
  const r=characterCheck(target,d,()=> (rollInt(20)-.5)/20);if(!r)return no('Select an ability');p._lastDice=now;appendEvent(s,'check-result',{...r,id:target.ghost?null:target.id,name:target.ghost?'Dungeon Master':asDM?'DM for '+target.name:target.name,suspenseful:!!b.suspensefulDice});return yes({roll:r})
 }
 let r;
 if(event==='claim-loot')r=claimLoot(p,d?.id);
 else if(event==='equip-gear'){if(b.round&&b.objects.some(o=>o.ownerId===id&&(b.encounter?.phase!=='active'||b.encounter.tokenIds.includes(o.id))))return no('Change equipment outside combat.');r=equipGear(p,d?.key,d?.slot,d?.remove===true);if(!r.error){for(const o of b.objects)syncTokenGear(o,p);b.revision++}}
 else if(event==='use-item')r=useItem(p,d?.id,()=> (rollInt(0x1000000)-1)/0x1000000);
 else if(event==='level-up')r=levelUp(p,d?.className);
 else if(event==='subclass')r=selectSubclass(p,d?.className);
 else if(event==='building-service'){if(!String(d?.id||'').startsWith('sell:')&&(!quoteMatches(d?.priceMultiplier,s.priceMultiplier||1)||!taxQuoteMatches(d?.taxFactor,p,now)))return no('Prices changed. Review the new prices.');const z=zoneInfo(p.zone);if(z?.biome!=='interior'||!nearInteriorService(p.zone,p.x,p.y))return no('Move closer to the service desk');r=service(p,z.building.kind,d?.id,p.zone,now,s.priceMultiplier||1)}
 else return no('Unknown action');
 if(r.error)return no(r.error);if(event==='level-up'||event==='subclass')appendEvent(s,'progression-notice',{message:(p.ghost?'Dungeon Master':p.name)+' · '+r.message},p.ghost?id:null);p._updatedAt=now;return yes({...r,profile:privateProfile(p)});
}
