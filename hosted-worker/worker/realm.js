import {combatPotionActions,combatPotionKey,useCombatPotion} from '../shared/combat-potions.js';
import {springAction,springCancel} from '../shared/thermal-springs.js';
import {LAND_RIDES,landRideTransition,LAND_RIDE_SEAT,recordJourneyStamp} from '../shared/land-transport.js';
import {BATTLE_DICE_EVENTS,battlePresentationScope} from '../shared/dice-presentation.js';
import {archiveVictory} from '../shared/battle-chronicle.js';
import {creatureJournalBefore,recordCreatureJournal,recordWildlifeObservation} from '../shared/creature-journal.js';
import {combatIntent,staleCombatIntent} from '../shared/combat-intent.js';
import {applyBattleHazard,hazardEligible} from '../shared/battle-hazards.js';
import {battleCuePlan} from '../shared/battle-scene-cues.js';
import {inspectionRevision} from '../shared/inspection-revision.js';
import {beginShove,resolveShove,cancelShove,visiblePendingShove,setShoveProfile} from '../shared/shove.js';
import {applyForcedMotion} from '../shared/forced-motion.js';
import {linkedGrapple,setLinkedGrapple,clearGrapple,reconcileGrapples,escapeGrapple} from '../shared/grapple.js';
import {activeConcentration,pendingConcentration,clearConcentration,startConcentration,queueConcentrationDamage,reconcileConcentration,resolveConcentration} from '../shared/concentration.js';
import {combatCheck} from '../shared/combat-checks.js';
import {setConditionTimers,hasAnyCondition,ACTION_BLOCKING_CONDITIONS} from '../shared/conditions.js';
import {WILD_ANIMALS,nearbyEncounterWildlife,recordNaturalistSighting} from '../shared/wildlife.js';
import {speciesTalents,speciesTalent,spendSpeciesTalent,speciesSupport,speciesFieldEligible,SPECIES_EFFECTS} from '../shared/species-talents.js';
import {companionAction,companionView,companionSpeed,pendingCompanion,animalRequests,packView,packUpgradeDirectory,wildTamingHolds} from '../shared/companions.js';
import {trailElevationProfile,trailMovementCost} from '../shared/trail-elevation.js';
import {questDirections,customQuestDirections} from '../shared/quest-directions.js';
import {setAttackCover,setAttackMode,visibleAttackCover,visibleAttackModes,invalidateAttackCoverFor} from '../shared/battle-cover.js';
import {dmPlacementTransition,nearbyPlacementCaches,claimPlacementCache,customObjectiveSite} from '../shared/world-placement-live.js';
import {maimTable,validateMaimTable,maimStatus,markMaimDrop,rollMaim,skipMaim,removeMaim,effectiveMaxHp,maimModifiers} from '../shared/maim.js';
import {gather} from '../shared/gathering.js';
import {bellAction} from '../shared/tavern-bells.js';
import {wispAction} from '../shared/lantern-wisp.js';
import {gatherTidepool} from '../shared/tidepools.js';
import {observeVista} from '../shared/vista-journal.js';
import {solveSkyLens} from '../shared/sky-lens.js';
import {solveGlassMosaic} from '../shared/glass-mosaic.js';
import {recordMonument} from '../shared/monument-lore.js';
import {activateGrottoSignal} from '../shared/grotto-signals.js';
import {archeryAction} from '../shared/archery-contest.js';
import {activateWoodlandRune,woodlandGateError} from '../shared/woodland-runes.js';
import {cookAtCamp} from '../shared/camp-cooking.js';
import {awardAnglerCollection,fishStart,fishCancel,catchFish,activeFishing} from '../shared/fishing.js';
import {rollDeathSave,stabilizeToken,dmTokenHealthChange} from '../shared/death-saves.js';
import {temporaryHp,replaceTemporaryHp,absorbDamage} from '../shared/temporary-hp.js';
import {restView,dmRestTransition,spendHitDie} from '../shared/party-rest.js';
import {regionalJournal,regionalActivityEligibility,regionalRequestView,REGIONAL_REQUEST_TTL} from '../shared/regional-services.js';
import {objectiveLocations,objectiveTransition,dmObjectiveList,visibleObjectives,noteObjectiveVisit} from '../shared/campaign-objectives.js';
import {applyPartyReward,previewPartyReward} from '../shared/party-rewards.js';
import {createCheckRequest,visibleCheckRequest,hostCheckRequest,resolveCheckRequest} from '../shared/check-requests.js';
import {abusiveChat,profaneChat,applyConductTax} from './chat-moderation.js';
import {giftItems,transferGift,transferGifts} from '../shared/item-transfer.js';
// Worker-side pure realm/event logic. Used with an optimistic D1 transaction; no Node APIs.
import {saveWorldDraft,attachWorldDraftMap,attachWorldDraftAtlas} from '../shared/world-draft.js';
import {compileCampaignWorld} from '../shared/campaign-world.js';
import {publishCampaignWorld,publicCustomWorld,customWorldLayout,customExplorerEvent,customTeleportPlan,applyCustomTeleport,customWitnesses,applyCustomWorldConduct} from '../shared/campaign-world-session.js';
import {snapshotTransition} from '../shared/session-snapshots.js';
import {controlNpc,controlEnemy} from '../shared/possession.js';
import {bossTargetProjection,defaultBossTarget,isActingBoss} from '../shared/boss-targets.js';
import {triggerTransition} from '../shared/event-triggers.js';
import {environmentFor,validateEnvironment} from '../shared/environment.js';
import {changeAbility,rollAbility,visibleAbilities,listAbilities,quickAttack,abilityProfile} from '../shared/custom-abilities.js';
import {createAbilityRoll,validateAssignment} from '../shared/ability-rolls.js';
import {SPAWN,newCharacterSpawn,canStand,findInteraction,ferryTransition,zoneInfo,worldLocations,teleportSpots,nearInteriorService} from '../shared/map.js';
import {RACES} from '../shared/races.js';
import {newCharacter,merchantSeed,modifier,travel,awardXP,explore,recordVisit,useItem,service,skillModifier,levelUp,adjustLevels,settleXPLevels,canMulticlass,selectSubclass,characterCheck,generalDice,setAbilities,setSkillTraining,validateCharacterTraining,chooseStartingTraining,SERVICES,campaignRules,validPriceMultiplier,quoteMatches,taxQuoteMatches,serviceSiteMatches,MERCHANT_MOVED,conductDialogue,activeBigotTax,ITEMS} from '../shared/rules.js';
import {editNpc,publicNpc,customNpcInfo,customNpcAction,questJournal} from '../shared/custom-npcs.js';
import {claimLoot,talkToNpc,populationFor,npcPosition,conductAvoidanceTargets,nearbyConductActors,applyNpcConductMotion,affectionateChat,planAffectionApproach,livingNpcPosition,normalizeCrowdedPatrols} from '../shared/population.js';
import {equipmentFor,equipGear} from '../shared/equipment.js';
import {syncTokenGear,tokenRoster,preserveTokenFields,assignToken,setTokenStats,setTokenAffinities,moveToken,setTokenAttack,resolveAttack,resolveSpeciesEffect,finishAttackDamage,visiblePendingDamage,tokenAction,attackProfile} from '../shared/tabletop-tokens.js';
import {selectEncounterTurn,normalizeTurns,reconcileInitiative,changeTurn,visibleInitiative,endOwnedTurn,rollMissingInitiative,missingInitiativeTokens,reorderInitiativeTie} from '../shared/initiative.js';
import {encounterHealthBefore,reconcileEncounterHealth,encounterView,encounterTransition,encounterReport,encounterRallyView,recordEncounterContribution,ENEMY_PRESETS,applyReinforcements,forecastReinforcements} from '../shared/encounter.js';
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
export const publicPlayer=p=>({id:p.id,name:p.name,race:p.race,x:p.x,y:p.y,zone:p.zone,travelRevision:p.travelRevision||0,facing:p.facing,moving:p.moving,level:p.level,equipment:equipmentFor(p),fishing:activeFishing(p),...(Number(p.victoryAuraUntil)>Date.now()?{victoryAuraUntil:p.victoryAuraUntil}:{})});
export function privateProfile(p,table){if(!p)return null;const {studied,quests,travelDistance,lastRest,_moveAt,_updatedAt,_lastAct,_lastJump,_lastDice,_lastWhisper,_lastGift,_giftReceipts,_lastConductReaction,_lastAffection,_lastAvoidance,customQuestRecords,restRolls,maim,_regionalRequest,_companionRequest,_lastCompanionAttempt,_lastCompanionPraise,_packUpgradeReceipts,_packUpgradeVendors,_wildlifeObservations,...safe}=p;return {...safe,travelRevision:p.travelRevision||0,tempHp:temporaryHp(p),regionalRequest:regionalRequestView(p),companionRequest:pendingCompanion(p,Date.now()),companionPack:packView(p),packUpgradeDirectory:packUpgradeDirectory(p),maxHp:effectiveMaxHp(p),maim:maimStatus(p,table),equipment:equipmentFor(p),fishing:activeFishing(p)}}
const publicExplorer=e=>({id:e.id,name:e.name,race:e.race,x:e.x,y:e.y,inside:e.inside,moving:e.moving,facing:e.facing,at:e.at});
// Older realms stored chest history per character. Union it when reading and
// on the first new successful claim, without altering anyone's inventory.
export function realmCacheClaims(s){
 const ids=new Set(),add=list=>{if(Array.isArray(list))for(const id of list)if(typeof id==='string'&&id.length<=200&&(id.startsWith('cache:')||id.startsWith('custom-cache:')))ids.add(id)};
 add(s.realmClaimedLoot);for(const p of Object.values(s.players||{}))add(p.claimedLoot);return [...ids].sort();
}
function liveRestStatus(s,p,now=Date.now()){return {...restView(s?.partyRest?.current,p,now),blocked:!!(s?.board?.round||s?.board?.encounter)}}
function inspectionProfile(s,p){const profile=privateProfile(p,s.maimTable);return profile?{...profile,restStatus:liveRestStatus(s,p)}:null}
function realmProfile(s,id){const p=inspectionProfile(s,s.players[id]);return p?{...p,realmClaimedLoot:realmCacheClaims(s),marketSeed:s.marketSeed,marketClaims:s.marketClaims||[]}:null}
function rememberRealmCache(s,id){s.realmClaimedLoot=[...new Set([...realmCacheClaims(s),id])].sort()}
export function roster(s,id,live){return Object.values(s.players).filter(p=>p.id===id||live.has(p.id)&&!p.ghost).map(p=>p.id===id?realmProfile(s,id):publicPlayer(p))}
// Pending rulings are not a rolling history: never evict an unanswered
// decision merely because someone rolls again. Bound ordinary unresolved
// entries to protect shared realm storage; animal requests have their own
// per-character limit and must remain resolvable.
export const MAX_PENDING_GENERAL_RULINGS=128;
const GENERAL_RULING_EVENTS=new Set(['world-dice','board-roll','roll-check','dm-roll-check','dm-fulfill-check','accept-check-request']);
const generalRulingQueueFull=s=>(s.rollRulings||[]).filter(r=>!r.outcome&&!r.companionRuling).length>=MAX_PENDING_GENERAL_RULINGS;
function retainRulings(s){let historical=0;s.rollRulings=(s.rollRulings||[]).filter(r=>!r.outcome||historical++<24)}
const rollInt=n=>{const range=0x100000000,ceil=range-range%n,r=new Uint32Array(1);do{crypto.getRandomValues(r)}while(r[0]>=ceil);return r[0]%n+1};
function appendEvent(s,event,data,target=null,rulingEligible=false){
 const seq=++s.seq;
 if(rulingEligible||event==='world-dice-result'||event==='board-roll'){
  const total=event==='world-dice-result'?data.result:data.total;
  if(Number.isInteger(total)||event==='check-result'&&data.automatic===true){
   const label=event==='world-dice-result'?'d'+data.sides:event==='board-roll'?data.dice.length+'d'+data.sides:data.label||'Check';
   const {companionRuling,...visibleData}=data;data=visibleData;const entry={rollId:seq,name:data.name||'Dungeon Master',label,total,target,private:!!target,outcome:null,...(companionRuling?{companionRuling}:{}),...(data.automatic?{automatic:true,conditionNote:data.conditionNote}:{})};
   s.rollRulings??=[];s.rollRulings.unshift(entry);retainRulings(s);
   data={...data,rollId:seq};
  }
 }
 if(BATTLE_DICE_EVENTS.includes(event))data={...data,encounterId:battlePresentationScope(s.board)};
 if(['world-dice-result','board-roll','board-attack-result','board-damage-result','death-save-result','first-aid-result','concentration-save-result','grapple-escape-result','shove-save-result','check-result','ability-dice-result','rest-die-result','maim-result'].includes(event))data={...data,eventSeq:seq};
 s.events.push({seq,event,data,target});if(s.events.length>160)s.events.splice(0,s.events.length-160)
}
function publishRollRuling(s,entry,outcome){entry.outcome=outcome;const {target,companionRuling,...result}=entry;appendEvent(s,'roll-ruling-result',result,target);retainRulings(s)}
function pendingDamageNotice(s,pending,reason){
 const base=pending?.base;if(!base||!pending.id)return null;
 const a=s.board.objects.find(o=>o.id===base.attackerId),t=s.board.objects.find(o=>o.id===base.targetId),privateRoll=!a||!t||a.hidden||t.hidden||s.players[a.ownerId]?.ghost||s.players[t.ownerId]?.ghost;
 return {data:{damageRollId:pending.id,attack:base.attack,target:base.target,reason,private:!!privateRoll},privateRoll};
}
// Manual health rulings and private-source outcomes use no dice animation
// for observers who cannot see the source. Only a visible defeated token's
// own public outcome is sent; no hidden actor identity or roll details.
function notifyEnemyDefeat(s,b,t,oldHp,session,cause){
 if(!t||t.type!=='token'||t.ownerId||!(oldHp>0)||t.hp!==0||b.encounter?.phase!=='active'||!b.encounter.tokenIds.includes(t.id))return;
 if(cause==='unseen'&&t.hidden)return;
 appendEvent(s,'board-enemy-defeated',{encounterId:b.encounter.id,targetId:t.id,name:t.label||'Enemy',hpLost:oldHp,cause,private:!!t.hidden},t.hidden?session.host_id:null);
}
function spawn(b,unique=false){return Array.from({length:30},(_,i)=>({x:.1+(i%6)*.14,y:.86-Math.floor(i/6)*.15})).find(p=>!obstacle(b,p.x,p.y)&&(!unique||!b.objects.some(o=>o.type==='npc'&&Math.hypot(o.x-p.x,o.y-p.y)<.1)))||{x:.5,y:.95}}
function visibleBoard(b,dm,players){const allowed=dm||b.active,objects=b.objects.filter(o=>dm||!o.hidden&&!players[o.ownerId]?.ghost).map(o=>{if(dm)return o;const safe={...o};if(!o.ownerId){delete safe.damageAffinities;delete safe.shoveStr;delete safe.shoveDex;delete safe.shoveDC}if(o.grapple&&!b.objects.some(t=>t.id===o.grapple.sourceId&&!t.hidden&&!players[t.ownerId]?.ghost)){const {dc,reach}=o.grapple;safe.grapple={dc,reach,sourceHidden:true}}if(o.helpTargetId&&!b.objects.some(t=>t.id===o.helpTargetId&&!t.hidden&&!players[t.ownerId]?.ghost)){delete safe.helpTargetId;delete safe.helpRound}return safe});return {active:b.active,grid:b.grid,revision:b.revision,objects:allowed?objects:[],...visibleInitiative({...b,objects},dm,allowed),attackCover:allowed?visibleAttackCover(b,objects):[],attackModes:allowed?visibleAttackModes(b,objects):[],pendingDamage:allowed?visiblePendingDamage(b,dm,objects):null,pendingShove:allowed?visiblePendingShove(b,objects):null,...(dm?{notes:b.notes,...bossTargetProjection(b,players)}:{})}}
function rallyPosition(s,id){
 const custom=s.customWorld?.explorers?.[id];
 if(custom?.active){const zone=s.customWorld.zones?.find(z=>z.id===custom.zone);if(!zone)return null;const room=zone.buildings?.find(b=>b.id===custom.room);return {key:'custom:'+s.customWorld.revision+':'+zone.id+':'+(custom.room||''),label:room?.name||zone.name,biome:room?'interior':zone.biome}}
 const p=s.players[id];if(!p||p.ferryTransit||s.board.explorers?.[id])return null;
 return {key:p.zone,label:s.locationNames?.[p.zone]||worldLocations().find(z=>z.id===p.zone)?.name||p.zone,biome:zoneInfo(p.zone)?.biome}
}
// Host-only roster labels are derived from the authoritative current
// realm/custom-world/battle position; no player coordinates are exposed.
function dmRosterLocation(s,p){
 if(!s||!p)return '';
 const encounter=s.board?.encounter;
 if(encounter?.phase==='active'&&encounter.members?.includes(p.id))return 'Encounter: '+(encounter.name||'Battle map');
 if(s.board?.explorers?.[p.id])return 'Battle map';
 const custom=s.customWorld?.explorers?.[p.id];
 if(custom?.active){
  const zone=s.customWorld.zones?.find(z=>z.id===custom.zone),room=zone?.buildings?.find(b=>b.id===custom.room);
  if(zone)return room?zone.name+' / '+room.name:zone.name;
 }
 const zone=zoneInfo(p.zone);
 if(!zone)return '';
 const name=s.locationNames?.[p.zone]||zone.name;
 const parent=zone.parent&&zoneInfo(zone.parent);
 return parent?(s.locationNames?.[parent.id]||parent.name)+' / '+name:name;
}
// The host can open a location marker, but never receives a new coordinate
// feed. Transient ride interiors and active battle maps are not atlas targets.
function dmRosterLocationId(s,p){
 if(!s||!p||s.board?.explorers?.[p.id]||s.board?.encounter?.phase==='active'&&s.board.encounter.members?.includes(p.id))return null;
 const custom=s.customWorld?.explorers?.[p.id];
 if(custom?.active){
  const zone=s.customWorld.zones?.find(z=>z.id===custom.zone),room=zone?.buildings?.find(b=>b.id===custom.room);
  return zone?'custom:'+zone.id+(room?':'+room.id:''):null;
 }
 const zone=zoneInfo(p.zone);
 return zone&&!zone.transport?zone.id:null;
}
function encounterSites(s){
 return objectiveLocations(s.customWorld).map(z=>{
  if(z.id.startsWith('custom:'))return {...z,name:'Custom · '+z.name};
  const meta=zoneInfo(z.id),name=s.locationNames?.[z.id]||z.name,parent=meta?.parent&&zoneInfo(meta.parent);
  return {id:z.id,name:parent?(s.locationNames?.[parent.id]||parent.name)+' / '+name:name};
 });
}
function encounterSite(s,siteId){
 if(typeof siteId!=='string')return null;
 const custom=s.customWorld;
 for(const z of custom?.zones||[]){
  if(siteId==='custom:'+z.id)return {key:'custom:'+custom.revision+':'+z.id+':',label:z.name,biome:z.biome};
  const room=(z.buildings||[]).find(b=>siteId==='custom:'+z.id+':'+b.id);
  if(room)return {key:'custom:'+custom.revision+':'+z.id+':'+room.id,label:z.name+' / '+room.name,biome:'interior'};
 }
 const loc=worldLocations().find(z=>z.id===siteId);
 if(!loc)return null;
 const meta=zoneInfo(loc.id),parent=meta?.parent&&zoneInfo(meta.parent),name=s.locationNames?.[loc.id]||loc.name;
 return {key:loc.id,label:parent?(s.locationNames?.[parent.id]||parent.name)+' / '+name:name,biome:meta?.biome};
}
// A local environment applies only while physically at its exact site. Imported
// sites are tied to the published revision so a replaced world never inherits it.
function environmentAt(s,b,id){
 if(!s||!b.locationEnvironments)return environmentFor(b.environment);
 const p=s.players[id],custom=s.customWorld?.explorers?.[id];
 const key=b.encounter?.phase==='active'&&b.encounter.rally?.key?b.encounter.rally.key:custom?.active?'custom:'+s.customWorld.revision+':'+custom.zone+':'+(custom.room||''):p&&!b.explorers?.[id]?p.zone:null;
 return environmentFor(key&&b.locationEnvironments[key]?.settings||b.environment);
}
function environmentEditor(s,b){
 const overrides={};
 for(const [key,entry] of Object.entries(b.locationEnvironments||{})){
  if(entry.siteId.startsWith('custom:')?key.startsWith('custom:'+s.customWorld?.revision+':'):!!zoneInfo(entry.siteId))overrides[entry.siteId]=environmentFor(entry.settings);
 }
 return {global:environmentFor(b.environment),overrides,revision:s.customWorld?.revision||null};
}
function makeRally(s,id,live,includeHost,siteId=null){
 const site=siteId?encounterSite(s,siteId):rallyPosition(s,id);if(!site)return null;
 const available=Object.values(s.players).filter(p=>p.hp>0&&!p.ghost&&(p.id===id||live.has(p.id)));
 let required=available.filter(p=>includeHost||p.id!==id).map(p=>p.id);
 if(!required.length&&available.some(p=>p.id===id))required=[id];
 return required.length?{...site,required}:null
}
// A trail animal may be requested only from a genuine, nearby server-verified
// sighting. The DM decides whether to stage it using the standard rally flow.
const currentWildlifeRequests=(s,now=Date.now())=>(s?.wildlifeRequests||[]).filter(r=>r.expiresAt>now);
const wildlifeTerrain=zone=>({mediterranean:'forest',pine:'forest',jungle:'jungle',desert:'desert',swamp:'swamp',snow:'snow'})[zoneInfo(zone)?.biome]||'forest';
const currentWildlifeClaims=(s,now=Date.now())=>(s?.wildlifeClaims||[]).filter(r=>r.expiresAt>now);
function wildlifeView(s,session,now=Date.now()){
 const requests=currentWildlifeRequests(s,now);
 return {claims:[...currentWildlifeClaims(s,now).map(r=>r.sightingId),...wildTamingHolds(s,now).map(r=>r.id)],pending:requests.find(r=>r.playerId===session.client_id)||null,...(session.dm?{requests}: {})};
}
function wildlifeEligible(s,p){
 return !!p&&p.hp>0&&!p.ghost&&!p.ferryTransit&&!s.board.round&&!s.board.encounter&&!s.board.explorers?.[p.id]&&!s.customWorld?.explorers?.[p.id]?.active;
}
// NPC encounters are proposals for the DM, never an automatic fight or deletion.
const currentNpcRequests=(s,now=Date.now())=>(s?.npcEncounterRequests||[]).filter(r=>r.expiresAt>now);
function npcEncounterView(s,session,now=Date.now()){
 const requests=currentNpcRequests(s,now);return {pending:requests.find(r=>r.playerId===session.client_id)||null,...(session.dm?{requests}:{})};
}
function encounterNpcAt(s,zone,npcId){
 if(typeof npcId!=='string'||!zoneInfo(zone))return null;
 return (s.customNpcs||[]).find(n=>n.id===npcId&&n.zone===zone)||populationFor(zone).npcs.find(n=>n.id===npcId)||null;
}
function authorizeNpcEncounter(s,p,npcId,now){
 if(!wildlifeEligible(s,p)||!encounterNpcAt(s,p.zone,npcId))return;
 s.npcEncounterTalks??={};s.npcEncounterTalks[p.id]={npcId,zone:p.zone,expiresAt:now+120000};
}
function checkRally(s,live){
 const rally=s?.board.encounter?.rally;if(!rally)return null;
 return encounterRallyView(rally,s.players,live,pid=>rallyPosition(s,pid)?.key===rally.key)
}
// Every invited adventurer receives only their own next travel instruction.
function rallyNavigation(s,id){
 const e=s?.board?.encounter,r=e?.rally,p=s?.players?.[id];
 if(e?.phase!=='joining'||!r||!p||!r.required.includes(id)||rallyPosition(s,id)?.key===r.key)return {};
 if(p.hp<=0)return {routeHint:'Recover before travelling to the encounter.'};
 if(s.board.explorers?.[id])return {routeHint:'Return to the realm from battle-map exploration first.'};
 if(p.ferryTransit)return {routeHint:'Finish the ferry crossing first.'};
 const world=s.customWorld,me=world?.explorers?.[id];
 if(r.key.startsWith('custom:')){
  for(const z of world?.zones||[]){
   const room=z.buildings.find(b=>r.key==='custom:'+world.revision+':'+z.id+':'+b.id);
   if(!room&&r.key!=='custom:'+world.revision+':'+z.id+':')continue;
   if(!me?.active)return {routeHint:'Open Menu → Explore '+world.title+' to reach this encounter.'};
   return {routeHint:customQuestDirections(world,me.zone,me.room||undefined,z.id,room?.id),routeSite:customObjectiveSite(z.id,room?.id)};
  }
  return {routeHint:'The campaign map changed. Ask your DM to choose the encounter location again.'};
 }
 if(me?.active)return {routeHint:'Return to the original realm to reach this encounter.'};
 if(!zoneInfo(r.key))return {routeHint:'This encounter location is no longer available.'};
 return {routeHint:questDirections(p.zone,r.key),routeSite:r.key};
}
function activeWeapon(b,session,players){
 const o=b.round&&b.objects.find(o=>o.id===b.activeTurn&&o.type==='token');
 if(!o||(!session.dm&&(!b.active||o.hidden||o.ownerId!==session.client_id||players[o.ownerId]?.ghost)))return null;
 const profile=attackProfile(o,players[o.ownerId]);return {tokenId:o.id,name:profile.name,range:profile.range,bonus:profile.bonus,die:profile.die,damage:profile.damage,damageType:profile.damageType};
}
function validQuickMove(b){const q=b.quickMove;return q&&b.active&&b.round&&q.sequence===b.turnSequence&&q.tokenId===b.activeTurn?q:null}
function visibleQuickMoveRequest(b,session,players){
 const q=b.quickMoveRequest;
 if(!q||!b.active||b.encounter?.phase!=='active'||q.encounterId!==b.encounter.id||q.sequence!==b.turnSequence||q.tokenId!==b.activeTurn||q.campaignId!==session.campaign_id)return null;
 const actor=b.objects.find(o=>o.id===q.tokenId&&o.type==='token'&&!o.hidden),owner=actor&&players[actor.ownerId];
 if(!actor||!owner||owner.ghost||actor.hp===0||(actor.attackRound||0)>=b.round||!b.encounter.tokenIds.includes(actor.id)||owner.id!==q.playerId||(!session.dm&&owner.id!==session.client_id))return null;
 return {id:q.id,tokenId:q.tokenId,sequence:q.sequence,encounterId:q.encounterId,playerId:q.playerId,playerName:owner.name,permanent:q.permanent,ability:q.ability};
}
function boardCharacterActions(b,players,session){
 const actions=visibleAbilities(Object.values(players),!!session.dm,session.client_id),q=validQuickMove(b),a=q&&b.objects.find(o=>o.id===q.tokenId),owner=a&&players[a.ownerId];
 for(const p of Object.values(players))if(!p.ghost&&(session.dm||p.id===session.client_id))actions[p.id]=[...(actions[p.id]||[]),...speciesTalents(p),...(b.encounter?.phase==='active'&&b.encounter.members.includes(p.id)?combatPotionActions(p):[])];
 if(owner&&!owner.ghost&&(session.dm||owner.id===session.client_id))actions[owner.id]=[...(actions[owner.id]||[]),{...q.ability,temporary:true}];
 for(const [pid,list] of Object.entries(actions)){
  const p=players[pid];if(!p||p.ghost)continue;
  actions[pid]=list.map(a=>{if(a.type==='talent'||a.consumable)return a;const v=abilityProfile({...p,customAbilities:[a]},a.id);return v?{...a,combatProfile:{bonus:v.bonus-(a.type==='attack'?maimModifiers(p).attackPenalty:0),die:v.die,count:v.count,damage:v.damage,damageType:v.damageType,...(v.damageMultiplier?{damageMultiplier:v.damageMultiplier}:{})}}:a})
 }
 return actions;
}
function previewPlayerOptions(b,players){const ids=new Set();return b.active?b.objects.filter(o=>o.type==='token'&&!o.hidden&&o.ownerId&&players[o.ownerId]&&!players[o.ownerId].ghost&&(b.encounter?.phase!=='active'||b.encounter.tokenIds.includes(o.id))&&!ids.has(o.ownerId)&&ids.add(o.ownerId)).map(o=>({id:o.ownerId,name:players[o.ownerId].name})):[]}
function completedVictory(b,id,players,dm=false){
 const last=b.lastVictory,member=last?.report?.party?.find(p=>p.id===id);
 if(b.encounter||!last||(!dm&&(!member||players[id]?.ghost)))return null;
 const {report,at}=last;
 // A participant gets their own actual earned items, never another player's
 // reward inventory. The final scoreboard retains public contribution stats.
 const party=report.party.map(({gear,...row})=>({...row,...(row.id===id&&!players[id]?.ghost&&gear?{gear}:{})}));
 return {id:report.id,playerId:id,at,terrain:report.terrain,gear:report.claimed&&member&&!players[id]?.ghost?(member.gear||[]):[],report:{...report,party}};
}
const boardFor=(b,session,players={},live=new Set(),s=null)=>({...visibleBoard(b,!!session.dm,players),dm:!!session.dm,dmOnlyRolls:!!b.dmOnlyRolls,suspensefulDice:!!b.suspensefulDice,environment:environmentAt(s,b,session.client_id),completedVictory:completedVictory(b,session.client_id,players,!!session.dm),...(session.dm&&s?{environmentEditor:environmentEditor(s,b)}:{}),placementCaches:s?nearbyPlacementCaches(s,session.client_id):[],wildlife:wildlifeView(s,session),npcEncounters:npcEncounterView(s,session),activeWeapon:activeWeapon(b,session,players),characterActions:boardCharacterActions(b,players,session),quickMoveRequest:visibleQuickMoveRequest(b,session,players),encounter:{...encounterView(b,!!session.dm,session.client_id,checkRally(s,live),players),...rallyNavigation(s,session.client_id),...(session.dm?{rallyLocation:s?rallyPosition(s,session.client_id)?.label||null:null,rallySites:s?encounterSites(s):[]}:{})},...(session.dm?{hazardEligibleIds:hazardEligible(b,players).map(o=>o.id),previewPlayers:previewPlayerOptions(b,players),initiativeMissingCount:missingInitiativeTokens(b,players).length,rollRulings:(s?.rollRulings||[]).filter(r=>!r.target||r.target===session.client_id).map(({target,...r})=>r),roster:tokenRoster(Object.values(players)),partyRoster:Object.values(players).map(p=>({id:p.id,name:p.name,location:dmRosterLocation(s,p),locationId:dmRosterLocationId(s,p),inspectionRevision:inspectionRevision(p,s?.maimTable),restStatus:liveRestStatus(s,p),className:p.className,classes:p.classes,level:p.level,maxLevel:p.rules?.maxLevel||20,hp:p.hp,tempHp:temporaryHp(p),maxHp:effectiveMaxHp(p),active:live.has(p.id),diceLocked:!!p.diceLocked,checkLocked:!!p.checkLocked,pendingCheck:hostCheckRequest(s?.checkRequests?.[p.id]),pendingRegional:regionalRequestView(p),...(activeBigotTax(p)!==1?{bigotTaxUntil:p.bigotTaxUntil}:{})}))}:{}),campaign:{name:session.campaign_name,role:session.dm?'host':'player',...(session.dm?{code:session.campaign_code}:{})}});
const giftRecipients=(s,id,live)=>Object.values(s.players).filter(q=>q.id!==id&&!q.ghost&&live.has(q.id)).map(q=>({id:q.id,name:q.name}));
export function snapshot(s,session,live,since,version){s.marketSeed=merchantSeed(session.campaign_id);const id=session.client_id,dm=!!session.dm,b=s.board,allowed=dm||b.active,projected=boardFor(b,session,s.players,live,s),generated=projected.encounter.phase==='active'&&projected.encounter.terrain!=='map';
 return {id,dm,realmId:session.campaign_id,version,seq:s.seq,serverTime:Date.now(),pendingCheck:visibleCheckRequest(s.checkRequests?.[id]),giftRecipients:giftRecipients(s,id,live),players:Object.values(s.players).filter(p=>live.has(p.id)&&p.id!==id&&!p.ghost&&!s.customWorld?.explorers?.[p.id]?.active).map(publicPlayer),customWorld:publicCustomWorld(s.customWorld,id,live,s.players),profile:realmProfile(s,id),board:{...projected,priceMultiplier:s.priceMultiplier||1,companions:companionView(s,s.players[id],live),...(dm?{animalRequests:animalRequests(s,Date.now())}:{}),customNpcs:(s.customNpcs||[]).map(publicNpc),npcMotions:Object.values(s.npcMotions||{}).filter(m=>m.zone===s.players[id]?.zone),...(dm?{npcEditor:s.customNpcs||[]}:{})},locations:s.locationNames||{},map:allowed&&!generated&&b.mapId?'/api/map/'+b.mapId:null,explorers:allowed?Object.values(b.explorers).filter(e=>live.has(e.id)&&(e.id===id||!s.players[e.id]?.ghost)&&(!e.inside||dm||!b.objects.find(o=>o.id===e.inside)?.hidden)).map(publicExplorer):[],events:s.events.filter(e=>e.seq>since&&(!e.target||e.target===id)&&(!e.data?.id||e.data.id===id||!s.players[e.data.id]?.ghost)).map(({target,...e})=>e)}
}
const no=(error,extra={})=>({changed:false,ack:{error,...extra}}),yes=(ack={ok:true})=>({changed:true,ack});
function stairExit(b,e,now){const o=b.objects.find(o=>o.id===e.inside);
 let p=o?{x:(o.x+o.x2)/2,y:Math.min(.98,Math.max(o.y,o.y2)+.026)}:spawn(b);
 if(obstacle(b,p.x,p.y))p=spawn(b);
 Object.assign(e,p,{inside:null,at:now,moving:false,facing:'down'});
}
function purgeBoardDoors(b){if(b.encounter?.phase==='active')return;for(const e of Object.values(b.explorers))if(e.inside&&!b.objects.some(o=>o.id===e.inside&&o.type==='building'&&!o.hidden))stairExit(b,e,Date.now())}
function clearPath(zone,x,y,xx,yy){
 const n=Math.max(1,Math.ceil(Math.hypot(xx-x,yy-y)/4));
 for(let i=1;i<=n;i++)if(!canStand(x+(xx-x)*i/n,y+(yy-y)*i/n,zone))return false;
 return true;
}
function legalMove(p,x,y,now,path){
 const elapsed=Math.max(0,now-(p._moveAt||now)),hasPath=Array.isArray(path),limit=maimModifiers(p).speedFactor*companionSpeed(p)*Math.min(hasPath?240:120,Math.max(35,12+elapsed*.13));
 if(path!==undefined&&(!hasPath||!path.length||path.length>48||path.some(q=>!Array.isArray(q)||q.length!==2||!q.every(Number.isFinite))||path.at(-1)[0]!==x||path.at(-1)[1]!==y))return false;
 const route=hasPath?path:[[x,y]],slope=p.ghost?null:trailElevationProfile(p.zone);let old={x:p.x,y:p.y},total=0;
 for(const [nx,ny] of route){
  // Uphill cost samples a segment in small intervals. Reject impossible or
  // off-map coordinates before sampling (including very large finite inputs).
  const raw=Math.hypot(nx-old.x,ny-old.y);if(!Number.isFinite(raw)||total+raw>limit||!canStand(nx,ny,p.zone))return false;
  total+=trailMovementCost(slope,old.x,old.y,nx,ny);if(total>limit)return false;
  if(!(clearPath(p.zone,old.x,old.y,nx,ny)||(clearPath(p.zone,old.x,old.y,nx,old.y)&&clearPath(p.zone,nx,old.y,nx,ny))||(clearPath(p.zone,old.x,old.y,old.x,ny)&&clearPath(p.zone,old.x,ny,nx,ny))))return false;old={x:nx,y:ny}}
 return true
}

function boardObject(o){
 if(!o||!types.has(o.type)||!point(o))return null;
 const item={id:typeof o.id==='string'&&/^[a-zA-Z0-9_-]{1,70}$/.test(o.id)?o.id:uuid(),type:o.type,x:o.x,y:o.y,label:text(o.label,120),color:colors.has(o.color)?o.color:'gold',hidden:o.hidden===true,size:bound(o.size,.015,.2)?o.size:.05};
 if(o.type==='wall'&&o.auto===true)item.auto=true;
 if(rectTypes.has(o.type)){if(!bound(o.x2,0,1)||!bound(o.y2,0,1))return null;
  if(o.type==='line'){item.x2=o.x2;item.y2=o.y2}else{item.x=Math.min(o.x,o.x2);item.y=Math.min(o.y,o.y2);item.x2=Math.max(o.x,o.x2);item.y2=Math.max(o.y,o.y2);if(item.x2-item.x<.004||item.y2-item.y<.004)return null}}
 return item;
}
// Only an actually downed character revives; delayed injury results must not
// overwrite existing positive HP. Keep the recovery on the authoritative token.
function recoverMaim(s,p,now,hostId){
 const b=s.board,combat=b.active&&b.round>0&&!p.ghost,token=b.objects.find(o=>o.type==='token'&&o.ownerId===p.id&&(!b.encounter||b.encounter.phase==='active'&&b.encounter.tokenIds.includes(o.id)));
 if(!combat||!token){if(p.hp===0){p.hp=1;p._updatedAt=now}return}
 if(token.hp!==0&&p.hp!==0)return;
 p.hp=1;p._updatedAt=now;token.hp=1;dmTokenHealthChange(token,0);token.maimProtection=b.turnSequence||0;
 if(b.pendingDamage?.base?.targetId===token.id){const cancelled=pendingDamageNotice(s,b.pendingDamage,'Target recovered with Maim protection');delete b.pendingDamage;if(cancelled)appendEvent(s,'board-damage-cancelled',cancelled.data,cancelled.privateRoll?hostId:null)}
 if(b.pendingShove?.targetId===token.id)cancelShove(b,b.pendingShove.id);
}
function syncMaim(s,p){
 p.hp=Math.min(p.hp,effectiveMaxHp(p));
 for(const o of s.board.objects.filter(t=>t.type==='token'&&t.ownerId===p.id)){
  o.maimBaseMaxHp??=o.maxHp;
  o.maxHp=effectiveMaxHp(p,o.maimBaseMaxHp);o.hp=Math.min(o.hp,o.maxHp);
  syncTokenGear(o,p)
 }
 s.board.revision++
}
// All mutations occur on a private in-memory copy. The Worker commits this copy through D1 CAS.
export function realmEvent(s,session,event,d,mapId,live,now=Date.now()){
 s.marketSeed=merchantSeed(session.campaign_id);
 // Detect a real crossing once, independent of the damage source. Restoring
 // archived tabletop state isn't a new injury and must not replay a prompt.
 const track=!(event==='dm-snapshot'&&d?.action==='restore'),liveHp=new Set(),healthyTokens=new Map();
 if(track){
  for(const p of Object.values(s.players))if(p.hp>=1)liveHp.add(p.id);
  for(const o of s.board.objects)if(o.type==='token'&&o.ownerId&&(o.hp??10)>=1)healthyTokens.set(o.id,o.ownerId);
 }
 const concentrationBefore=track&&s.board.active&&s.board.round?new Map(s.board.objects.filter(o=>activeConcentration(o)).map(o=>[o.id,{hp:o.hp??10,tempHp:temporaryHp(o),label:o.concentration.label,hidden:!!o.hidden}])):new Map(),concentrationSeq=s.seq;
 const healthBefore=track?encounterHealthBefore(s.board,s.players):[],xpBefore=new Map(Object.values(s.players).map(p=>[p.id,p.xp])),previousEncounter=s.board.encounter?.phase==='active'?new Set(s.board.encounter.members):new Set();
 const journalBefore=track?creatureJournalBefore(s.board):null;
 const result=applyRealmEvent(s,session,event,d,mapId,live,now);
 if(!track||!result.changed)return result;
 const journalChanged=recordCreatureJournal(s.board,s.players,journalBefore,now);
 if(journalChanged.includes(session.client_id)&&result.ack.profile)result.ack.profile=realmProfile(s,session.client_id);
 const healthChanges=reconcileEncounterHealth(s.board,s.players,healthBefore,now);
 if(s.board.active&&s.board.round&&concentrationBefore.size){
  const damageEvents=s.events.filter(e=>e.seq>concentrationSeq).flatMap(e=>e.event==='board-hazard-result'?(e.data?.rows||[]).map(r=>({data:{targetId:r.id,damage:r.damage,hit:true}})):['board-attack-result','board-damage-result'].includes(e.event)&&e.data?.hit?[e]:[]).filter(e=>Number.isInteger(e.data.damage)&&e.data.damage>0);
  for(const o of s.board.objects){if(!concentrationBefore.has(o.id)||!activeConcentration(o))continue;
   const manualDamage=event==='dm-character'&&d?.action==='health'&&d.delta<0&&d.id===o.ownerId||event==='board-update'&&d?.action==='token-stats'&&d.id===o.id;
   const damage=damageEvents.filter(e=>e.data.targetId===o.id).reduce((n,e)=>n+e.data.damage,0)||(manualDamage?Math.max(0,concentrationBefore.get(o.id).hp-(o.hp??10))+(event==='dm-character'?Math.max(0,concentrationBefore.get(o.id).tempHp-temporaryHp(o)):0):0);
   if(damage&&queueConcentrationDamage(o,damage,uuid(),now,s.board.suspensefulDice?2600:820))s.board.revision++;
  }
 }
 for(const o of s.board.objects)if(s.players[o.ownerId]?.ghost&&clearConcentration(o))s.board.revision++;
 if(reconcileConcentration(s.board))s.board.revision++;
 for(const o of s.board.objects)if(o.maimProtection!==undefined&&(!s.board.active||!s.board.round||o.hp===0||s.players[o.ownerId]?.ghost)){delete o.maimProtection;s.board.revision++}
 const grappleReleases=reconcileGrapples(s.board,s.players);
 if(grappleReleases.length){s.board.revision++;if(s.board.round&&s.board.active)for(const q of grappleReleases)appendEvent(s,'grapple-notice',{message:q.name+' is no longer grappled.'},q.hidden?session.host_id:null)}

 if(s.board.active&&s.board.round&&!event.startsWith('board-concentration-'))for(const o of s.board.objects){
  const before=concentrationBefore.get(o.id);if(before&&!activeConcentration(o)&&!s.players[o.ownerId]?.ghost)appendEvent(s,'concentration-notice',{message:(o.label||'Token')+' · '+before.label+' ended.'},before.hidden||o.hidden?session.host_id:null);
 }

 if(healthChanges.includes(session.client_id)&&result.ack.profile)result.ack.profile=privateProfile(s.players[session.client_id],s.maimTable);
 if(result.ack.character&&healthChanges.includes(result.ack.character.id))result.ack.character=privateProfile(s.players[result.ack.character.id],s.maimTable);
 const downs=new Set();
 for(const id of liveHp)if(s.players[id]?.hp<1)downs.add(id);
 if(!(event==='encounter'&&d?.action==='end'))for(const o of s.board.objects)if(o.type==='token'&&o.ownerId&&healthyTokens.get(o.id)===o.ownerId&&o.hp<1)downs.add(o.ownerId);
 let sides;
 for(const id of downs)if(markMaimDrop(s.players[id],uuid(),s.maimTable)){sides??=maimTable(s.maimTable).sides;appendEvent(s,'maim-prompt',{sides},id)}
 if(sides!==undefined){
  if(result.ack.profile&&downs.has(session.client_id))result.ack.profile=privateProfile(s.players[session.client_id],s.maimTable);
  if(result.ack.character&&downs.has(result.ack.character.id))result.ack.character=privateProfile(s.players[result.ack.character.id],s.maimTable);
 }
 // Do not recalculate a living battle token mid-encounter: reward levels
 // settle immediately when the party returns, carrying their wounds with them.
 const explicitLevel=event==='dm-character'&&['level','level-down'].includes(d?.action)||event==='level-up';
 for(const target of Object.values(s.players)){
  const fromEncounter=previousEncounter.has(target.id)&&s.board.encounter?.phase!=='active',earned=target.xp>(xpBefore.get(target.id)??target.xp);
  if(explicitLevel||(!earned&&!fromEncounter&&target.id!==session.client_id)||s.board.encounter?.phase==='active'&&s.board.encounter.members?.includes(target.id))continue;
  const gain=settleXPLevels(target);if(!gain)continue;
  target._updatedAt=now;for(const o of s.board.objects)syncTokenGear(o,target);s.board.revision++;
  appendEvent(s,'progression-notice',{message:(target.ghost?'Dungeon Master':target.name)+' reached level '+gain.level+'.'},target.ghost?target.id:null);
  if(target.id===session.client_id){if(result.ack.profile)result.ack.profile=realmProfile(s,target.id);if(result.ack.player)result.ack.player=realmProfile(s,target.id)}
  if(result.ack.character?.id===target.id)result.ack.character=privateProfile(target,s.maimTable);
 }
 return result;
}
const DM_ONLY_ROLL_EVENTS=new Set(['world-dice','roll-check','ability-dice','species-field','board-attack','board-damage','board-death-save','board-first-aid','board-concentration-save','board-grapple-escape','board-shove-begin','board-shove-save','rest-spend']);
function applyRealmEvent(s,session,event,d,mapId,live,now){
 const id=session.client_id,dm=!!session.dm,p=s.players[id],b=s.board;
 // Explicit DM requests are one-use authorizations, while character creation
 // and passive loot/item outcomes are not player-spammable campaign dice.
 if(!dm&&b.dmOnlyRolls&&(DM_ONLY_ROLL_EVENTS.has(event)||(event==='maim-action'&&d?.action==='roll')||(event==='building-service'&&d?.id==='regional:activity')))return no('The Dungeon Master has enabled DM-only rolls.');
 const staleIntent=staleCombatIntent(b,event,d);if(staleIntent)return no(staleIntent);
 // A roll submitted from the DM's projected player view is still a DM
 // request, but can only act on the viewed character and visible targets.
 if(d?.previewPlayerId!==undefined){
  if(!dm||!['board-attack','board-damage','board-shove-begin','board-shove-save','board-action'].includes(event))return no('Dungeon Master permission required.');
  const current=combatIntent(b),pid=d.previewPlayerId;
  if(d.sequence!==current.sequence||d.encounterId!==current.encounterId)return no('The turn or encounter has already changed.');
  const visible=oid=>b.objects.find(o=>o.type==='token'&&o.id===oid&&!o.hidden&&!s.players[o.ownerId]?.ghost&&(b.encounter?.phase!=='active'||b.encounter.tokenIds.includes(o.id)));
  const pending=event==='board-damage'?b.pendingDamage?.base:event==='board-shove-save'?b.pendingShove:null;
  const utility=event==='board-action';
  if(utility&&!['dash','dodge','help','stand'].includes(d.action))return no('Choose an available tactical action.');
  const a=visible(utility?d.id:pending?pending.attackerId:d.attackerId),t=visible(pending?pending.targetId:d.targetId),own=event==='board-shove-save'?t:a,needsTarget=!utility||d.action==='help';
  if(!b.active||!b.round||!a||needsTarget&&!t||!s.players[pid]||s.players[pid].ghost||own?.ownerId!==pid||a.id!==b.activeTurn)return no('Choose the visible character and target for this turn.');
 }

 if((GENERAL_RULING_EVENTS.has(event)||event==='dm-roll-for'&&!d?.abilityId)&&generalRulingQueueFull(s))return no('The DM has 128 unanswered rolls. Resolve a roll in DM Tools before rolling again.');


 if(b.pendingShove){
  const blocked=['board-attack','board-damage','board-action','board-death-save','board-first-aid','board-end-turn','board-quick-move','board-quick-move-request','board-quick-move-review','board-grapple-escape','board-grapple-release','board-token-move','board-shove-begin','dm-enemy-control','dm-ghost','dm-character','board-cover','board-attack-mode','dm-snapshot'].includes(event)||event==='board-update'&&d?.action!=='notes';
  if(blocked)return no('Resolve or cancel the pending '+(b.pendingShove.effect==='grapple'?'grapple':'shove')+' first.');
 }
 const pendingFocus=pendingConcentration(b);
 const focusBlocked=['board-attack','board-action','board-death-save','board-first-aid','board-end-turn','board-quick-move','board-quick-move-request','board-quick-move-review','board-grapple-escape'].includes(event)||event==='board-update'&&['turn-select','turn-step','turns','roll-initiative'].includes(d?.action)||event==='dm-enemy-control'&&['attack','dash','dodge'].includes(d?.action);
 if(pendingFocus.length&&focusBlocked&&(dm||pendingFocus.some(o=>!o.hidden)))return no('Resolve pending concentration saves first.');
 if(pendingFocus.length&&event==='dm-character'&&d?.action==='health'&&d.delta<0&&pendingFocus.some(o=>o.ownerId===d.id))return no('Resolve or end that character’s concentration first.');
 if(pendingFocus.length&&event==='board-update'&&d?.action==='token-stats'&&pendingFocus.some(o=>o.id===d.id&&d.hp<o.hp))return no('Resolve or end that token’s concentration first.');
 if(b.pendingDamage&&((event==='dm-character'&&d?.action==='health'&&d.delta<0&&b.objects.some(o=>o.ownerId===d.id&&activeConcentration(o)))||(event==='board-update'&&d?.action==='token-stats'&&b.objects.some(o=>o.id===d.id&&activeConcentration(o)&&d.hp<o.hp))))return no('Roll or cancel pending damage first.');

 if(event==='board-reinforcements-preview'){
  if(!dm)return no('Dungeon Master permission required.');
  const plan=forecastReinforcements(b,s.players,d);if(plan.error)return no(plan.error);
  return {changed:false,ack:{stamp:plan.stamp,rating:plan.rating,rewards:plan.rewards}};
 }
 if(event==='board-reinforcements'){
  if(!dm)return no('Dungeon Master permission required.');
  const r=applyReinforcements(b,s.players,d,uuid);if(r.error)return no(r.error);
  b.revision++;const recipients=new Set([id,...b.encounter.members.filter(pid=>s.players[pid]&&!s.players[pid].ghost)]);
  for(const recipient of recipients)appendEvent(s,'board-reinforcements-result',{encounterId:b.encounter.id,tokens:r.tokens,side:r.side,initiative:r.initiative},recipient);
  return yes({count:r.tokens.length,side:r.side,initiative:r.initiative,rating:r.rating});
 }
 if(event==='board-scene-cue'){
  if(!dm)return no('Dungeon Master permission required.');
  const plan=battleCuePlan(b,d,s.players,id,now,uuid);if(plan.error)return no(plan.error);
  b.arenaCue={encounterId:plan.cue.encounterId,until:plan.until};
  for(const recipient of plan.recipients)appendEvent(s,'board-scene-cue-result',plan.cue,recipient);
  return yes({count:plan.recipients.length,cue:plan.cue});
 }
 if(event==='board-hazard'){
  if(!dm)return no('Dungeon Master permission required.');
  const r=applyBattleHazard(b,d,s.players);if(r.error)return no(r.error);
  for(const result of r.rows){const target=b.objects.find(o=>o.id===result.id);recordEncounterContribution(b,'hazard',{targetId:result.id,remaining:result.remaining},result.hp);notifyEnemyDefeat(s,b,target,result.hp,session,'hazard')}
  reconcileInitiative(b);b.revision++;appendEvent(s,'board-hazard-result',{encounterId:b.encounter.id,name:r.name,type:r.type,rows:r.rows.map(({id,name,damage,affinity,hpLost,absorbed,remaining,saveResult})=>({id,name,damage,affinity,hpLost,absorbed,remaining,...(saveResult?{saveResult}:{})}))});return yes({count:r.rows.length});
 }
 if(event==='board-concentration-set'||event==='board-concentration-end'||event==='board-concentration-save'){
  if(!p||!b.active||!b.round)return no('Choose a token in active combat.');
  const token=b.objects.find(o=>o.type==='token'&&o.id===d?.id);
  if(!token||s.players[token.ownerId]?.ghost||b.encounter?.phase==='active'&&!b.encounter.tokenIds.includes(token.id)||!dm&&(token.hidden||token.ownerId!==id))return no('Choose a token you control.');
  if(event==='board-concentration-set'){if(!dm)return no('Dungeon Master permission required.');const r=startConcentration(b,token,d);if(r.error)return no(r.error);b.revision++;return yes(r)}
  if(event==='board-concentration-end'){if(!clearConcentration(token))return no('No concentration effect to end.');b.revision++;return yes()}
  const result=resolveConcentration(b,token,token.ownerId?s.players[token.ownerId]:null,d,rollInt,now);if(result.error)return no(result.error);
  const privateRoll=!!token.hidden;b.revision++;appendEvent(s,'concentration-save-result',{...result,private:privateRoll,suspenseful:!!b.suspensefulDice},privateRoll?id:null);return yes(result)
 }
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
  const race=Number(d?.race),character={...newCharacter(d?.className,d?.abilities,s.rules,creation?.scores||null),id,name:text(d?.name,12)||'Player',...newCharacterSpawn(Object.values(s.players)),travelRevision:0,facing:'down',moving:false,race:Number.isInteger(race)&&RACES[race]?race:0,_moveAt:now,_updatedAt:now};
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
 if(event==='dm-world-placement'){
  if(!dm)return no('Dungeon Master permission required.');
  const r=dmPlacementTransition(s,id,live,d,uuid,rollInt,now);if(r.error)return no(r.error);
  if(r.list)return {changed:false,ack:r};
  if(r.encounter){b.revision++;appendEvent(s,'encounter-notice',{message:'Encounter ready: '+r.encounter});}
  for(const target of r.targets||[])appendEvent(s,'campaign-objective-notice',{message:target.message},target.id);
  return yes({message:r.message})
 }
 if(event==='claim-placement-cache'){
  const r=claimPlacementCache(s,id,d?.id);if(r.error)return no(r.error);
  p._updatedAt=now;return yes({...r,profile:privateProfile(p,s.maimTable)})
 }
 if(event==='dm-world-draft'){
  if(!dm)return no('Dungeon Master permission required.');
  if(d?.action==='load')return {changed:false,ack:{draft:s.worldDraft||null}};
  if(d?.action!=='save'||typeof d.source!=='string'||d.source.length>24000)return no('Enter a bounded labeled world outline.');
  const r=saveWorldDraft(s.worldDraft,d.source,now);if(r.error)return no(r.error);s.worldDraft=r.draft;return yes({...r,message:'Private world draft saved.'})
 }
 if(event==='dm-world-atlas-map'||event==='dm-world-atlas-layout'){
  if(!dm)return no('Dungeon Master permission required.');
  const asset=event==='dm-world-atlas-map'?mapId:s.worldDraft?.atlas?.mapId;
  const r=attachWorldDraftAtlas(s.worldDraft,d?.source,asset,d?.markers,now);if(r.error)return no(r.error);s.worldDraft=r.draft;return yes({...r,message:'Private atlas and named routes saved.'})
 }
 if(event==='dm-world-draft-map'){
  if(!dm)return no('Dungeon Master permission required.');
  const prepared=typeof d?.source==='string'?saveWorldDraft(s.worldDraft,d.source,now):{draft:s.worldDraft};if(prepared.error)return no(prepared.error);
  const r=attachWorldDraftMap(prepared.draft,d?.zoneId,mapId,d?.buildings,d?.blocks,now);if(r.error)return no(r.error);s.worldDraft=r.draft;return yes({...r,message:'Zone map attached to the private draft.'});
 }
 if(event==='dm-world-draft-geometry'){
  if(!dm)return no('Dungeon Master permission required.');const z=s.worldDraft?.zones?.find(z=>z.id===d?.zoneId);if(!z?.map?.mapId)return no('Attach a map first.');
  const prepared=typeof d?.source==='string'?saveWorldDraft(s.worldDraft,d.source,now):{draft:s.worldDraft};if(prepared.error)return no(prepared.error);
  const r=attachWorldDraftMap(prepared.draft,z.id,z.map.mapId,d?.buildings,d?.blocks,now);if(r.error)return no(r.error);s.worldDraft=r.draft;return yes({...r,message:'Private map geometry saved.'})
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
  if(!['enter','leave','move','door','portal','talk','service','loot','fishing'].includes(act))return no('Unknown custom world action.');
  if(act==='enter'&&LAND_RIDES[p.zone])return no('Finish your land journey first.');
  if(act==='enter'&&(b.explorers[id]||b.encounter?.members?.includes(id)||b.round&&b.objects.some(o=>o.ownerId===id)))return no('Leave battle map exploration or finish combat first.');
  // Reject stale clients after a world publication.
  if(act!=='enter'&&act!=='leave'&&d?.revision!==s.customWorld?.revision)return no('World updated. Re-enter the campaign world.');
  if(act==='loot'&&realmCacheClaims(s).includes(d?.id))return no('This cache has already been opened by the party.');
  const r=customExplorerEvent(s.customWorld,p,act,d,now,s.priceMultiplier||1,rollInt,uuid);if(r.error)return no(r.error,r.customCorrection?{customCorrection:r.customCorrection}:{});
  if(act==='loot'&&r.lootId)rememberRealmCache(s,r.lootId);
  if(r.lesson){appendEvent(s,'progression-notice',{message:(p.ghost?'Dungeon Master':p.name)+' · +1 '+r.lesson.ability},p.ghost?id:null);for(const o of b.objects)syncTokenGear(o,p);b.revision++}
  if((act==='enter'||act==='portal'||act==='door')&&r.explorer?.zone)for(const message of noteObjectiveVisit(s.campaignObjectives,p,customObjectiveSite(r.explorer.zone,r.explorer.room)))appendEvent(s,'campaign-objective-notice',{message},p.id);
  if(act==='service'||act==='loot'||act==='fishing'||r.discoveryXP||r.lesson||act==='move')p._updatedAt=now;
  if(act==='talk'&&!r.lesson)return {changed:false,ack:r};
  return yes({...r,...(act==='service'||act==='loot'||act==='fishing'||r.discoveryXP||r.lesson?{profile:privateProfile(p,s.maimTable)}:{})})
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
  if(dm&&d?.action==='attack'&&(d.targetId==null||d.targetId==='')){
   const actor=b.objects.find(o=>o.id===d.id);
   if(isActingBoss(b,actor)){
    const target=defaultBossTarget(b,actor,s.players);
    if(!target)return no('No eligible adventurer to target. Move the boss or choose a target.');
    d={...d,targetId:target.id};
   }
  }
  const priorTargetHp=b.objects.find(o=>o.id===d?.targetId)?.hp;
  const r=controlEnemy(b,s.players,id,dm,d,rollInt,{id:uuid(),availableAt:now+(b.suspensefulDice?2600:820)});if(r.error)return no(r.error);
  if(r.actionResult){recordEncounterContribution(b,'action',r.actionResult);appendEvent(s,'board-action-result',r.actionResult)}
  if(r.attackResult){recordEncounterContribution(b,'attack',r.attackResult,priorTargetHp);appendEvent(s,'board-attack-result',{...r.attackResult,suspenseful:!!b.suspensefulDice})}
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
  if(r.error)return no(r.error);if(!r.changed)return {changed:false,ack:{triggers:r.triggers,locations:objectiveLocations(s.customWorld)}};
  if(r.cue){if(r.cue.kind==='weather')appendEvent(s,'scene-cue',r.cue);else for(const e of r.effects)appendEvent(s,'scene-cue',{...r.cue,damage:e.damage,absorbed:e.absorbed||0},e.playerId);if(r.encounter){const rally=makeRally(s,id,live,false);if(rally)b.encounter.rally=rally;appendEvent(s,'encounter-notice',{message:'Encounter ready: '+r.encounter})}b.revision++;}
  return yes({triggers:r.triggers,message:r.message,locations:objectiveLocations(s.customWorld)});
 }
 if(event==='dm-maim'){
  if(!dm)return no('Dungeon Master permission required.');
  if(d?.action==='load')return {changed:false,ack:{table:maimTable(s.maimTable)}};
  if(d?.action==='save'){const r=validateMaimTable(d.table);if(r.error)return no(r.error);s.maimTable=r.table;return yes({table:r.table,message:'Maim Table saved.'})}
  if(d?.action==='clear'){
   const target=has(s.players,d.id)?s.players[d.id]:null;if(!target||!removeMaim(target,d.effectId))return no('Lingering effect not found.');
   syncMaim(s,target);return yes({character:inspectionProfile(s,target),revision:inspectionRevision(target,s.maimTable),message:'Lingering effect removed.'})
  }
  return no('Choose a Maim Table action.');
 }
 if(event==='maim-action'){
  const delegated=d?.id!==undefined;
  if(delegated&&!dm)return no('Dungeon Master permission required.');
  const target=delegated?(has(s.players,d.id)?s.players[d.id]:null):p;
  if(!target||target.ghost&&delegated&&target.id!==id)return no('Choose a visible campaign adventurer.');
  if(delegated&&(d.action!=='roll'||typeof d.pendingId!=='string'||!d.pendingId))return no('Choose the character’s pending Maim roll.');
  const getProfile=()=>delegated?{character:inspectionProfile(s,target),revision:inspectionRevision(target,s.maimTable)}:{profile:privateProfile(target,s.maimTable)};
  if(d?.pendingId!==undefined&&d.pendingId!==target.maim?.pendingId)return no('That Maim choice has already been handled.');
  if(d?.action==='skip'){if(!skipMaim(target))return no('No unresolved Maim Table roll.');return yes({...getProfile(),message:'Maim roll skipped.'})}
  if(d?.action!=='roll')return no('Choose Roll or Skip.');
  const r=rollMaim(target,s.maimTable,rollInt,now);if(r.error)return no(r.error);
  recoverMaim(s,target,now,session.host_id);
  // Maim is a campaign-wide cinematic, including anonymous ghost DM rolls.
  syncMaim(s,target);appendEvent(s,'maim-result',{name:target.ghost?'Dungeon Master':delegated?'DM for '+target.name:target.name,face:r.face,sides:r.sides,outcome:r.effect.name,description:r.effect.description});
  return yes({...getProfile(),message:r.effect.name})
 }
 if(event==='dm-npcs-list')return dm?{changed:false,ack:{editor:s.customNpcs||[]}}:no('Dungeon Master permission required.');
 if(event==='dm-npc'){
  if(!dm)return no('Dungeon Master permission required.');s.customNpcs??=[];const result=editNpc(s.customNpcs,d?.action,d?.npc,d?.id,uuid);if(!result.error&&d?.id&&s.npcMotions)delete s.npcMotions[d.id];return result.error?no(result.error):yes(result)
 }
 if(event==='dm-environment'){
  if(!dm)return no('Dungeon Master permission required.');
  const scoped=d?.siteId!==undefined&&d.siteId!==null&&d.siteId!=='';
  if(scoped){
   const site=encounterSite(s,d.siteId);if(!site)return no('Choose an available location.');
   if(d.siteId.startsWith('custom:')&&d.worldRevision!==s.customWorld?.revision)return no('The campaign map changed. Reopen the environment controller.');
   const existing=b.locationEnvironments||{},entries=Object.fromEntries(Object.entries(existing).filter(([key,v])=>encounterSite(s,v.siteId)?.key===key));
   if(d.action==='clear'){delete entries[site.key];b.locationEnvironments=entries;b.revision++;return yes({message:site.label+' now follows the campaign environment.',environment:environmentAt(s,b,id),environmentEditor:environmentEditor(s,b)})}
   const value=validateEnvironment(d);if(!value)return no('Invalid environment settings.');
   if(!Object.hasOwn(entries,site.key)&&Object.keys(entries).length>=30)return no('Thirty location overrides are already saved. Clear one first.');
   entries[site.key]={siteId:d.siteId,settings:value};b.locationEnvironments=entries;b.revision++;
   return yes({message:'Environment updated at '+site.label+'.',environment:environmentAt(s,b,id),environmentEditor:environmentEditor(s,b)});
  }
  if(d?.action==='clear')return no('Choose a specific location to clear.');
  const value=validateEnvironment(d);if(!value)return no('Invalid environment settings.');b.environment=value;b.revision++;return yes({message:'Campaign environment updated.',environment:environmentAt(s,b,id),environmentEditor:environmentEditor(s,b)});
 }
 if(event==='dm-price-multiplier'){if(!dm)return no('Dungeon Master permission required.');if(!validPriceMultiplier(d?.value))return no('Enter a price multiplier from 0.1 to 10.');s.priceMultiplier=d.value;b.revision++;return yes({message:'Price multiplier set to '+d.value+'×.',priceMultiplier:d.value})}
 if(event==='dm-only-rolls'){
  if(!dm||typeof d?.enabled!=='boolean')return no('Dungeon Master permission required.');
  if(!!b.dmOnlyRolls===d.enabled)return {changed:false,ack:{enabled:d.enabled,message:d.enabled?'DM-only rolls already enabled.':'Player rolls already enabled.'}};
  b.dmOnlyRolls=d.enabled;b.revision++;return yes({enabled:d.enabled,message:d.enabled?'DM-only rolls enabled for the entire campaign.':'Player rolls restored; individual locks remain.'});
 }
 if(event==='dm-suspenseful-dice'){
  if(!dm||typeof d?.enabled!=='boolean')return no('Dungeon Master permission required.');
  b.suspensefulDice=d.enabled;b.revision++;return yes({message:d.enabled?'Suspenseful Dice enabled for the campaign.':'Suspenseful Dice disabled.',enabled:d.enabled});
 }
 if(event==='dm-roll-ruling'){
  if(!dm||!p)return no('Dungeon Master permission required.');
  if(!Number.isSafeInteger(d?.rollId)||!['success','failure'].includes(d?.outcome))return no('Choose a recent roll and a valid outcome.');
  const entry=(s.rollRulings||[]).find(r=>r.rollId===d.rollId&&(!r.target||r.target===id));
  if(!entry)return no('That roll is no longer available.');
  if(entry.outcome===d.outcome)return {changed:false,ack:{ok:true,outcome:entry.outcome}};
  if(entry.companionRuling){
   if(entry.outcome)return no('This animal check has already been resolved.');
   const {playerId,requestId}=entry.companionRuling,result=companionAction(s,p,{action:'dm-rule',playerId,requestId,outcome:d.outcome},now,uuid,rollInt,true,live);
   if(result.error){
    if(!pendingCompanion(s.players[playerId],now)||s.players[playerId]._companionRequest.id!==requestId){
     if(d.outcome==='failure'){publishRollRuling(s,entry,'failure');return yes({ok:true,outcome:'failure',message:'Expired animal check dismissed.'})}
     return no('This animal check expired. Choose Failure to dismiss it.');
    }
    return no(result.error);
   }
   if(result.noticePlayer){s.players[result.noticePlayer]._updatedAt=now;appendEvent(s,'companion-notice',{message:result.message},result.noticePlayer)}
   publishRollRuling(s,entry,d.outcome);return yes({ok:true,outcome:entry.outcome,message:result.message});
  }
  publishRollRuling(s,entry,d.outcome);return yes({ok:true,outcome:entry.outcome});
 }
 if(event==='dm-roll-for'){
  if(!dm||!p)return no('Dungeon Master permission required.' );const target=has(s.players,d?.id)?s.players[d.id]:null;if(!target)return no('Character not found in this campaign.');
  if(target.ghost&&target.id!==p.id)return no('Character is hidden.');if(now-(p._lastDice||0)<1000)return no('Wait a moment before rolling again.');
  if(d.abilityId){const r=rollAbility(target,d.abilityId,rollInt);if(!r)return no('Ability not available.');p._lastDice=now;appendEvent(s,'ability-dice-result',{...r,suspenseful:!!b.suspensefulDice,character:target.ghost?'Dungeon Master':'DM for '+target.name,id:target.ghost?null:target.id});return yes()}
  if(!Number.isInteger(d.sides)||d.sides<2||d.sides>1000)return no('Choose 2–1000 sides.');const rolled=generalDice(d.sides,1,d.mode??'normal',rollInt);if(!rolled)return no('Choose a valid roll mode.');p._lastDice=now;appendEvent(s,'world-dice-result',{suspenseful:!!b.suspensefulDice,id:target.ghost?null:target.id,name:target.ghost?'Dungeon Master':'DM for '+target.name,sides:d.sides,...rolled});return yes();
 }
 if(event==='dm-ability'){
  if(!dm)return no('Dungeon Master permission required');const target=has(s.players,d?.id)?s.players[d.id]:null;if(!target)return no('Character not found in this campaign');
  if(b.round&&b.objects.some(o=>o.ownerId===target.id&&(b.encounter?.phase!=='active'||b.encounter.tokenIds.includes(o.id))))return no('Edit abilities outside active combat.');
  const r=changeAbility(target,d.action,d.ability,d.abilityId,uuid);if(r.error)return no(r.error);target._updatedAt=now;b.revision++;return yes({...r,character:inspectionProfile(s,target),revision:inspectionRevision(target,s.maimTable)})
 }
 if(event==='dm-campaign-objectives'){
  if(!dm)return no('Dungeon Master permission required.');s.campaignObjectives??=[];
  if(d?.action==='list')return {changed:false,ack:{objectives:dmObjectiveList(s.campaignObjectives,s.players),locations:objectiveLocations(s.customWorld),players:Object.values(s.players).map(p=>({id:p.id,name:p.name,active:live.has(p.id)}))}};
  if(d?.action==='revise-placement')return no('Edit this quest in World & map importer.');
  const r=objectiveTransition(s.campaignObjectives,s.players,d,s.customWorld,now);if(r.error)return no(r.error);if(r.replay)return {changed:false,ack:{message:r.message}};
  for(const recipient of r.targets)appendEvent(s,'campaign-objective-notice',{message:recipient.message},recipient.id);
  return yes({message:r.message});
 }
 // Old open tabs may still submit a standalone poll; no new state or prompts.
 if(event==='dm-ready-check'||event==='ready-check-answer')return no('Party Ready Check has been retired.');
 if(event==='rest-status'){
  if(d?.id!==undefined&&!dm)return no('Dungeon Master permission required.');
  const target=d?.id!==undefined?(has(s.players,d.id)?s.players[d.id]:null):p;
  if(!target)return no('Choose a campaign adventurer.');
  return {changed:false,ack:{rest:liveRestStatus(s,target,now)}}
 }
 if(event==='dm-party-rest'){
  if(!dm)return no('Dungeon Master permission required.');
  s.partyRest??={current:null,receipts:[]};
  if(d?.action==='status')return {changed:false,ack:{current:s.partyRest.current?.expiresAt>now?s.partyRest.current:null,players:Object.values(s.players).map(p=>({id:p.id,name:p.name,hp:p.hp,maxHp:effectiveMaxHp(p),active:live.has(p.id),ghost:!!p.ghost}))}};
  if(d?.action!=='close'&&(b.round||b.encounter))return no('Finish combat before resting.');
  const result=dmRestTransition(s.partyRest,s.players,d,now);if(result.error)return no(result.error);if(result.replay)return {changed:false,ack:result};
  for(const recip of result.targets){const target=s.players[recip];if(!target)continue;target._updatedAt=now;if(result.kind==='long')for(const o of b.objects)syncTokenGear(o,target);appendEvent(s,'rest-notice',{message:result.message,kind:result.kind},recip)}if(result.kind==='long')b.revision++;return yes(result)
 }
 if(event==='rest-spend'){
  if(b.round||b.encounter)return no('Finish combat before spending Hit Dice.');
  const delegated=d?.id!==undefined;
  if(delegated&&!dm)return no('Dungeon Master permission required.');
  const target=delegated?(has(s.players,d.id)?s.players[d.id]:null):p;
  if(!target)return no('Choose a campaign adventurer.');
  const result=spendHitDie(target,s.partyRest||{},d,rollInt,now);if(result.error)return no(result.error);
  const response=()=>({...result,...(delegated?{character:inspectionProfile(s,target),revision:inspectionRevision(target,s.maimTable)}:{profile:inspectionProfile(s,target)}),rest:liveRestStatus(s,target,now)});
  if(result.replay)return {changed:false,ack:response()};
  target._updatedAt=now;for(const o of b.objects)syncTokenGear(o,target);b.revision++;
  const dice={...result,suspenseful:!!b.suspensefulDice,...(delegated?{name:'DM for '+target.name}:{})};
  appendEvent(s,'rest-die-result',dice,target.id);if(delegated&&target.id!==id)appendEvent(s,'rest-die-result',dice,id);
  return yes(response())
 }
 if(event==='dm-party-reward-roster'){
  if(!dm)return no('Dungeon Master permission required.');
  return {changed:false,ack:{players:Object.values(s.players).map(p=>({id:p.id,name:p.name,gold:p.gold,xp:p.xp,inventory:{...p.inventory},active:live.has(p.id)}))}}
 }
 if(event==='dm-party-reward'){
  if(!dm)return no('Dungeon Master permission required.');
  if(d?.preview===true){const r=previewPartyReward(s.players,d);return r.error?no(r.error):{changed:false,ack:{message:r.parts.join(' · ')+' per character',names:r.targets.map(p=>p.name)}}}
  if(d?.confirm!=='APPLY')return no('Review and confirm the reward or adjustment.');
  s.partyRewardReceipts??=[];const r=applyPartyReward(s.players,s.partyRewardReceipts,d);if(r.error)return no(r.error);if(r.replay)return {changed:false,ack:r};
  for(const id of r.recipients){s.players[id]._updatedAt=now;appendEvent(s,'dm-party-reward-notice',{mode:r.mode,rewards:r.rewards,message:(r.mode==='grant'?'DM reward: ':'DM adjustment: ')+r.parts.join(' · ')+(r.reason?' · '+r.reason:'')},id)}
  return yes(r)
 }
 if(event==='dm-character-sheet'){
  if(!dm)return no('Dungeon Master permission required');const target=has(s.players,d?.id)?s.players[d.id]:null;return target?{changed:false,ack:{character:inspectionProfile(s,target),revision:inspectionRevision(target,s.maimTable)}}:no('Character not found in this campaign');
 }
 if(event==='dm-character'){
  if(!dm)return no('Dungeon Master permission required');
  const target=has(s.players,d?.id)?s.players[d.id]:null;if(!target)return no('Character not found in this campaign');
  let message;
  if(d.action==='level'||d.action==='level-down'){const amount=d.amount===undefined?1:d.amount;if(!Number.isInteger(amount)||amount<1||amount>19)return no('Enter 1–19 levels.');const up=d.action==='level',r=adjustLevels(target,up?target.className:d.className||target.className,up?amount:-amount);if(r.error)return no(r.error);message=target.name+(up?' reached level ':' reduced to level ')+target.level}
  else if(d.action==='abilities'){const prior={...target.abilities};if(d.expectedScores!==undefined&&(!d.expectedScores||typeof d.expectedScores!=='object'||Object.keys(prior).some(k=>prior[k]!==d.expectedScores[k])))return no('Ability scores changed. Reopen this character to review before saving.');const r=setAbilities(target,d.scores);if(r.error)return no(r.error);for(const o of b.objects)syncTokenGear(o,target);b.revision++;const diff=Object.keys(prior).filter(k=>prior[k]!==target.abilities[k]).map(k=>{const n=target.abilities[k]-prior[k];return (n>0?'+':'')+n+' '+k});message=target.name+(diff.length?' · '+diff.join(', '):' ability scores unchanged');}
  else if(d.action==='skill-training'){const r=setSkillTraining(target,d.skill,d.training);if(r.error)return no(r.error);message=target.name+' · '+r.message;}
  else if(d.action==='dice-lock'&&typeof d.enabled==='boolean'){target.diceLocked=d.enabled;message=target.name+' free dice rolls '+(d.enabled?'locked':'unlocked');}
  else if(d.action==='check-lock'&&typeof d.enabled==='boolean'){target.checkLocked=d.enabled;message=target.name+' character checks '+(d.enabled?'locked':'unlocked');}
  else if(d.action==='clear-conduct-tax'){if(activeBigotTax(target,now)===1)return no('This player has no active Bigot Tax.');target.bigotTaxUntil=0;target._updatedAt=now;appendEvent(s,'conduct-cleared',{message:'The Dungeon Master removed your Bigot Tax.'},target.id);return yes({message:target.name+' Bigot Tax removed.',character:inspectionProfile(s,target)})}
  else if(d.action==='temp-hp'){const error=replaceTemporaryHp(target,d.value);if(error)return no(error);message=target.name+' · '+temporaryHp(target)+' temporary HP'}
  else if(d.action==='health'&&Number.isInteger(d.delta)&&d.delta>=-999&&d.delta<=999&&d.delta!==0){const old=target.hp,r=d.delta<0?absorbDamage(target,-d.delta):null;if(!r)target.hp=Math.min(effectiveMaxHp(target),target.hp+d.delta);message=target.name+' HP: '+old+' → '+target.hp+(r?.absorbed?' · '+r.absorbed+' temporary HP absorbed':'')}
  else return no('Invalid DM character adjustment');
  target._updatedAt=now;appendEvent(s,'dm-character-notice',{message,action:d.action},target.ghost?target.id:null);return yes({message,character:inspectionProfile(s,target),revision:inspectionRevision(target,s.maimTable)});
 }
 if(event==='dm-ghost'){
  if(!dm||!p)return no('Dungeon Master permission required.');
  if(typeof d?.enabled!=='boolean')return no('Invalid ghost mode setting.');
  if(b.round||b.encounter?.members.includes(id))return no('Leave the encounter and finish combat first.');
  p.ghost=d.enabled;if(p.ghost)for(const o of b.objects)if(o.ownerId===id){delete o.helpRound;delete o.helpTargetId}p._updatedAt=now;b.revision++;return yes({profile:privateProfile(p,s.maimTable),message:p.ghost?'Ghost mode enabled. You are invisible to other players.':'Ghost mode disabled.'});
 }
 if(event==='dm-location-name'){
  if(!dm)return no('Dungeon Master permission required.');
  const zone=worldLocations().find(z=>z.id===d?.zone);if(!zone)return no('Choose a valid location.');
  if(typeof d.name!=='string'||d.name.length>60)return no('A location name can have up to 60 characters.');
  const name=text(d.name,60);s.locationNames??={};
  if(!name||name===zone.name)delete s.locationNames[zone.id];else s.locationNames[zone.id]=name;
  return yes({message:'Location name updated.'});
 }
 if(event==='dm-teleport-locations'){
  if(!dm)return no('Dungeon Master permission required.');
  return {changed:false,ack:{locations:encounterSites(s).filter(z=>z.id.startsWith('custom:')),revision:s.customWorld?.revision||null}};
 }
 if(event==='dm-teleport'){
  if(!dm)return no('Dungeon Master permission required.');
  if(b.round||b.encounter?.phase==='active')return no('Finish combat before teleporting.');
  if(b.encounter&&(b.encounter.phase!=='joining'||!b.encounter.rally||encounterSite(s,d?.zone)?.key!==b.encounter.rally.key))return no('During this queue, teleport only to the encounter rally location.');
  if(!['online','all'].includes(d?.scope))return no('Choose a valid location and party scope.');
  const party=Object.values(s.players).filter(p=>d.scope==='all'||live.has(p.id)).sort((a,b)=>a.id.localeCompare(b.id));
  if(!party.length)return no('No characters to move.');
  if(typeof d.zone==='string'&&d.zone.startsWith('custom:')){
   if(!s.customWorld||d.revision!==s.customWorld.revision)return no('The published world changed. Reopen the DM tools and choose a destination.');
   const plan=customTeleportPlan(s.customWorld,d.zone,party.length);if(!plan)return no('Choose a valid destination with enough safe arrival spots.');
   party.forEach((p,i)=>{const position=applyCustomTeleport(s.customWorld,p,plan,i,now,uuid());delete b.explorers[p.id];p._updatedAt=now;appendEvent(s,'custom-world-teleport',{position,location:plan.label,revision:s.customWorld.revision},p.id)});
   return yes({message:'Teleported '+party.length+' character'+(party.length===1?'':'s')+' to '+plan.label+'.'});
  }
  const z=worldLocations().find(z=>z.id===d?.zone);if(!z)return no('Choose a valid location and party scope.');
  const spots=teleportSpots(z.id,party.length);if(!spots)return no('Unable to find enough safe arrival spots.');
  party.forEach((p,i)=>{fishCancel(p,now);delete p.ferryTransit;Object.assign(p,{...spots[i],zone:z.id,travelRevision:(p.travelRevision||0)+1,facing:'down',moving:false,_moveAt:now,_updatedAt:now});recordVisit(p,z.id);delete b.explorers[p.id];if(s.customWorld?.explorers?.[p.id])s.customWorld.explorers[p.id].active=false;appendEvent(s,'world-teleport',{...spots[i],zone:z.id,location:s.locationNames?.[z.id]||z.name},p.id)});
  return yes({message:'Teleported '+party.length+' character'+(party.length===1?'':'s')+' to '+(s.locationNames?.[z.id]||z.name)+'.'});
 }
 if(event==='naturalist-sighting'){
  if(!wildlifeEligible(s,p))return no('Finish the current encounter before observing wildlife.');
  const claims=[...currentWildlifeClaims(s,now).map(r=>r.sightingId),...wildTamingHolds(s,now).map(r=>r.id)];
  const result=recordNaturalistSighting(p,d?.sightingId,now,claims,awardXP);if(result.error)return no(result.error);
  if(result.replay)return {changed:false,ack:result};p._updatedAt=now;return yes({...result,profile:privateProfile(p,s.maimTable)});
 }
 if(event==='npc-encounter'){
  const requests=currentNpcRequests(s,now),action=d?.action;
  if(action==='request'){
   if(p?.ghost)return no('Cannot request an encounter while in ghost mode.');
   if(!wildlifeEligible(s,p))return no('You must be alive and outside an active encounter.');
   if(requests.some(r=>r.playerId===id)||currentWildlifeRequests(s,now).some(r=>r.playerId===id))return no('You already have an encounter request pending.');
   const npc=encounterNpcAt(s,p.zone,d?.npcId),talk=s.npcEncounterTalks?.[id];
   if(!npc||talk?.npcId!==npc.id||talk?.zone!==p.zone||talk.expiresAt<=now)return no('Talk to this person first.');
   if(requests.some(r=>r.npcId===npc.id&&r.zone===p.zone))return no('This person already has an encounter request pending.');
   const req={id:uuid(),npcId:npc.id,playerId:id,playerName:p.name,zone:p.zone,location:rallyPosition(s,id)?.label||p.zone,name:npc.name,role:npc.role,expiresAt:now+120000};
   s.npcEncounterRequests=[...requests,req];delete s.npcEncounterTalks[id];b.revision++;
   return yes({message:'Encounter with '+npc.name+' requested. Your DM can review and queue it.',request:req});
  }
  const req=requests.find(r=>r.id===d?.requestId);
  if(!req)return no('This NPC encounter request has expired.');
  if(action==='withdraw'||action==='dismiss'){
   if(action==='dismiss'?!dm:req.playerId!==id)return no('Permission required.');
   s.npcEncounterRequests=requests.filter(r=>r.id!==req.id);b.revision++;
   if(action==='dismiss')appendEvent(s,'npc-encounter-notice',{message:'The Dungeon Master dismissed your encounter request with '+req.name+'.'},req.playerId);
   return yes({message:action==='dismiss'?'NPC encounter request dismissed.':'NPC encounter request withdrawn.'});
  }
  if(action!=='queue'||!dm)return no('Dungeon Master permission required.');
  const requester=s.players[req.playerId],npc=encounterNpcAt(s,req.zone,req.npcId);
  if(!wildlifeEligible(s,requester)||!live.has(req.playerId)||requester.zone!==req.zone||!npc)return no('The adventurer or NPC is no longer available.');
  const rally=makeRally(s,id,live,req.playerId===id||d.includeHost===true,req.zone);if(!rally||!rally.required.includes(req.playerId))return no('No living party can gather there.');
  const preset=/guard|knight|soldier|watch/i.test(npc.role)?'knight':/mage|priest|cleric|mystic/i.test(npc.role)?'mystic':'scout';
  const draft={name:('NPC · '+npc.name).slice(0,80),siteId:req.zone,terrain:'auto',difficulty:3,soloSize:1,partyScale:false,notes:'Requested by '+req.playerName+' · '+npc.role+' · '+req.location+'. The original NPC remains in the realm. Review the encounter and set any rewards manually.',rewards:{xp:0,gold:0,loot:false},enemies:[{...ENEMY_PRESETS[preset],preset,name:npc.name}]};
  const result=encounterTransition(b,s.players,id,true,'save-queue',{draft},uuid,rollInt,rally);if(result.error)return no(result.error);
  s.npcEncounterRequests=requests.filter(r=>r.id!==req.id);b.revision++;
  appendEvent(s,'encounter-notice',{message:'Encounter queued: '+b.encounter.name+' · Gather at '+rally.label});
  return yes({message:'NPC encounter queued. Review it before starting.'});
 }
 if(event==='wildlife-encounter'){
  const requests=currentWildlifeRequests(s,now),claims=currentWildlifeClaims(s,now),holds=wildTamingHolds(s,now).map(r=>r.id),action=d?.action;
  if(action==='observe'){
   if(!wildlifeEligible(s,p))return no('Finish the current encounter before observing wildlife.');
   const excluded=claims.map(r=>r.sightingId),sight=[now,now-1200].map(at=>nearbyEncounterWildlife(p.zone,p.x,p.y,at,excluded)).find(a=>a&&a.id===d.sightingId);
   const animal=sight&&WILD_ANIMALS[sight.kind];
   if(!animal)return no('That animal is no longer nearby. Follow the trail to find another.');
   const recorded=recordWildlifeObservation(p,animal.preset,sight.id,wildlifeTerrain(p.zone),now);
   const ack={message:recorded?sight.name+' recorded in your creature journal.':sight.name+' is already recorded from this sighting.',profile:privateProfile(p,s.maimTable),recorded};
   return recorded?yes(ack):{changed:false,ack};
  }
  if(action==='request'){
   if(!wildlifeEligible(s,p))return no('Finish the current encounter before approaching wildlife.');
   if(requests.some(r=>r.playerId===id)||currentNpcRequests(s,now).some(r=>r.playerId===id))return no('You already have an encounter request pending.');
   const sight=nearbyEncounterWildlife(p.zone,p.x,p.y,now,[...claims.map(r=>r.sightingId),...holds])||nearbyEncounterWildlife(p.zone,p.x,p.y,now-1200,[...claims.map(r=>r.sightingId),...holds]);
   if(!sight||sight.id!==d.sightingId||requests.some(r=>r.sightingId===sight.id))return no('That animal is no longer nearby or is already requested.');
   const req={id:uuid(),sightingId:sight.id,playerId:id,playerName:p.name,zone:p.zone,location:rallyPosition(s,id)?.label||p.zone,kind:sight.kind,name:sight.name,expiresAt:now+120000};
   s.wildlifeRequests=[...requests,req];b.revision++;return yes({message:'Wildlife encounter requested. Your DM can review and queue it.'});
  }
  const req=requests.find(r=>r.id===d?.requestId);
  if(!req)return no('This wildlife request has expired.');
  if(action==='withdraw'||action==='dismiss'){
   if(action==='dismiss'?!dm:req.playerId!==id)return no('Permission required.');
   s.wildlifeRequests=requests.filter(r=>r.id!==req.id);b.revision++;
   if(action==='dismiss')appendEvent(s,'wildlife-notice',{message:'The Dungeon Master dismissed your '+req.name.toLowerCase()+' encounter.'},req.playerId);
   return yes({message:action==='dismiss'?'Wildlife request dismissed.':'Wildlife request withdrawn.'});
  }
  if(action!=='queue'||!dm)return no('Dungeon Master permission required.');
  const requester=s.players[req.playerId],animal=WILD_ANIMALS[req.kind],preset=animal&&ENEMY_PRESETS[animal.preset];
  if(!wildlifeEligible(s,requester)||!live.has(req.playerId)||requester.zone!==req.zone||claims.some(r=>r.sightingId===req.sightingId)||holds.includes(req.sightingId)||!preset)return no('The adventurer or animal is no longer available.');
  const rally=makeRally(s,id,live,req.playerId===id||d.includeHost===true,req.zone);if(!rally||!rally.required.includes(req.playerId))return no('No living party can gather there.');
  const draft={name:'Wildlife · '+animal.name,siteId:req.zone,terrain:wildlifeTerrain(req.zone),difficulty:animal.difficulty,notes:'Trail sighting requested by '+req.playerName+'. Adjust the encounter before starting; allow peaceful resolution if the party prefers.',rewards:{xp:null,gold:null,loot:true},enemies:[{preset:animal.preset,...preset}]};
  const result=encounterTransition(b,s.players,id,true,'save-queue',{draft},uuid,rollInt,rally);
  if(result.error)return no(result.error);
  s.wildlifeRequests=requests.filter(r=>r.id!==req.id);s.wildlifeClaims=[...claims,{sightingId:req.sightingId,expiresAt:now+300000}].slice(-150);b.revision++;
  appendEvent(s,'encounter-notice',{message:'Encounter queued: '+b.encounter.name+' · Gather at '+rally.label});
  return yes({message:'Wildlife encounter queued. Wait for the party, then review and start it.'});
 }
 if(event==='encounter'){
  let rally=checkRally(s,live);
  if(dm&&['save','library-add'].includes(d?.action)&&d.data?.siteId&&!encounterSite(s,d.data.siteId))return no('This encounter location is no longer available.');
  if(dm&&['queue','save-queue'].includes(d?.action)){
   const siteId=(d.action==='save-queue'?d.data?.draft?.siteId:b.encounterDraft?.siteId)||null;
   rally=makeRally(s,id,live,d.data?.includeHost===true,siteId);
   if(!rally)return no('Choose an available encounter location and at least one living online character.');
  }
  const discarded=d?.action==='end'?pendingDamageNotice(s,b.pendingDamage,'Encounter ended'):null;
  const r=encounterTransition(b,s.players,id,dm,d?.action,d?.data,uuid,rollInt,rally,now);
  if(r.error)return no(r.error);
  if(d.action==='victory'||r.report)archiveVictory(r.report||encounterReport(b,s.players),s.players,now);
  if(discarded)appendEvent(s,'board-damage-cancelled',discarded.data,discarded.privateRoll?id:null);
  if(d.action==='library-read')return {changed:false,ack:{ok:true,libraryDraft:r.libraryDraft}};
  if(d.action==='begin'){changeTurn(b,'next');appendEvent(s,'encounter-notice',{message:b.encounter.name+' has begun.'})}
  if(['queue','save-queue'].includes(d.action))appendEvent(s,'encounter-notice',{message:'Encounter queued: '+b.encounter.name+' · Gather at '+b.encounter.rally.label});
  if(r.rewards)for(const reward of r.rewards){const p=s.players[reward.id];if(p)p._updatedAt=now;appendEvent(s,'encounter-reward',{...reward,encounterId:d.data?.id||b.encounter?.id},reward.id)}
  b.revision++;return yes();
 }
 if(event==='board-player-preview'){
  if(!dm)return no('Dungeon Master permission required.');
  if(!b.active)return no('Open the battle map to players first.');
  const targetId=d?.playerId,target=typeof targetId==='string'&&has(s.players,targetId)?s.players[targetId]:null;
  const own=target&&!target.ghost&&b.objects.find(o=>o.type==='token'&&!o.hidden&&o.ownerId===targetId&&(b.encounter?.phase!=='active'||b.encounter.tokenIds.includes(o.id)));
  if(!own)return no('Choose a visible player character currently on the battle map.');
  // Reuse the actual player projection, never a client filter of the full DM
  // map. Do not include DM notes, private check requests, code or private logs.
  const projected=boardFor(b,{...session,dm:false,client_id:targetId},s.players,live,s);
  const {active,grid,revision,objects,turns,activeTurn,round,turnSequence,pendingDamage,pendingShove,dmOnlyRolls,activeWeapon,characterActions,attackCover,attackModes,environment}=projected;
  const encounter=projected.encounter,visibleIds=new Set(objects.map(o=>o.id));
  const visibleEncounter={phase:encounter.phase,...(encounter.phase==='active'?{id:encounter.id,name:encounter.name,terrain:encounter.terrain,settingBiome:encounter.settingBiome,strictRange:encounter.strictRange,won:encounter.won,victoryReady:encounter.victoryReady,rewarded:encounter.rewarded,participants:encounter.participants.filter(id=>visibleIds.has(id)),count:encounter.count,joined:true}: {})};
  return {changed:false,ack:{playerId:targetId,playerName:target.name,playerHealth:{hp:target.hp,tempHp:temporaryHp(target),maxHp:effectiveMaxHp(target)},board:{active,grid,revision,objects,turns,activeTurn,round,turnSequence,pendingDamage,pendingShove,dmOnlyRolls,activeWeapon,characterActions,attackCover,attackModes,environment,encounter:visibleEncounter}}};
 }
 if(event==='board-open')return {changed:false,ack:boardFor(b,session,s.players,live,s)};
 if(event==='board-update'){
  if(!dm)return no('Dungeon Master permission required');
  const a=d?.action;
  if(b.encounter&&['clear','build-map','map','turns','assign-token'].includes(a))return no('Finish the encounter first.');
  if(b.encounter&&a==='active'&&d.value!==true)return no('End the encounter before closing the map.');
  if(b.encounter?.phase==='joining'&&a==='turn-step')return no('Start the encounter from its queue.');
  if(b.encounter?.phase==='active'&&a==='turn-step'&&d.step==='reset')return no('Use End encounter to finish.');
  if(b.encounter&&a==='delete'&&(b.encounter.phase!=='active'||b.encounter.tokenIds?.includes(d.id)||b.objects.find(o=>o.id===d.id)?.type==='token'))return no('Only encounter scenery can be removed during combat.');
  if(b.encounter?.phase==='active'&&a==='upsert'&&b.encounter.tokenIds?.includes(d.object?.id)&&d.object?.type!=='token')return no('Combatants must remain tokens.');
  if(b.encounter?.phase==='active'&&a==='upsert'&&d.object?.type==='token'&&(!b.objects.some(o=>o.id===d.object.id)||d.object.hidden))return no('Avoid adding or hiding combat tokens during an encounter.');
  if(a==='active'){b.active=d.value===true;if(!b.active)b.explorers={}}
  else if(a==='grid'&&Number.isInteger(d.value)&&bound(d.value,4,80)){b.grid=d.value}
  else if(a==='map'){if(mapId===undefined)return no('Invalid image');b.mapId=mapId}
  else if(a==='notes'){b.notes=text(d.notes,2000)}
  else if(a==='build-map'&&mapId&&Array.isArray(d.buildings)&&d.buildings.length<=40&&Array.isArray(d.names)&&d.names.length<=30){
   b.mapId=mapId;delete b.attackCover;b.objects=[];b.turns=[];b.notes=text(d.notes,2000);
   for(const item of d.buildings){const o=boardObject({...item,id:uuid(),type:'building',label:text(item?.label,80)||'Building',hidden:false,color:'gold',size:.05});if(o&&o.x2-o.x>=.012&&o.y2-o.y>=.012)b.objects.push(o)}
   for(const item of (Array.isArray(d.blocks)?d.blocks.slice(0,120):[])){const o=boardObject({...item,id:uuid(),type:'wall',label:'Water collision',hidden:false,color:'blue',size:.03,auto:true});if(o)b.objects.push(o)}
   for(const n of d.names)b.objects.push({id:uuid(),type:'npc',label:text(n,40)||'Resident',...spawn(b,true),hidden:false,color:'green',size:.036});
   for(const e of Object.values(b.explorers))Object.assign(e,spawn(b),{inside:null,at:now,moving:false});
  }
  else if(a==='clear'){delete b.attackCover;b.objects=[];b.turns=[]}
  else if(a==='delete'){invalidateAttackCoverFor(b,d.id);b.objects=b.objects.filter(o=>o.id!==d.id);b.turns=b.turns.filter(o=>o.id!==d.id)}
  else if(a==='upsert'){const o=boardObject(d.object);if(!o)return no('Invalid object');const at=b.objects.findIndex(x=>x.id===o.id);if(at<0){if(b.objects.length>=300)return no('Map is full');b.objects.push(o)}else {const prev=b.objects[at];if(prev.x!==o.x||prev.y!==o.y||prev.type!==o.type||prev.hidden!==o.hidden)invalidateAttackCoverFor(b,o.id);b.objects[at]=preserveTokenFields(o,prev)};b.turns=b.turns.map(t=>t.id===o.id?{...t,hidden:o.hidden}:t)}
  else if(a==='initiative-tie'){const r=reorderInitiativeTie(b,d);if(r.error)return no(r.error);b.revision++;return yes(r)}
  else if(a==='roll-initiative'){const r=rollMissingInitiative(b,s.players,rollInt);if(r.error)return no(r.error);b.revision++;return yes({count:r.count})}
  else if(a==='turns'&&Array.isArray(d.turns)&&d.turns.length<=100){b.turns=normalizeTurns(d.turns.map(t=>{const old=b.turns.find(o=>o.id===t?.id);return {id:t?.id,initiative:t?.initiative,...(old?.initiative===t?.initiative?{...(Number.isInteger(old?.tieRank)?{tieRank:old.tieRank}:{}),...(old?.initiativeDetail?{initiativeDetail:old.initiativeDetail}:{})}:{})}}),b.objects)}
  else if(a==='assign-token'){const error=assignToken(b.objects.find(o=>o.id===d.id),has(s.players,d.ownerId)?s.players[d.ownerId]:null,d.ownerId,b.objects);if(error)return no(error)}
  else if(a==='token-stats'){const token=b.objects.find(o=>o.id===d.id),prior=token?.maxHp,oldHp=token?.hp,error=setTokenStats(token,d);if(error)return no(error);if(token.ownerId&&token.maxHp!==prior){token.maimBaseMaxHp=Math.ceil(token.maxHp/maimModifiers(s.players[token.ownerId]).healthFactor)}notifyEnemyDefeat(s,b,token,oldHp,session,'ruling')}
  else if(a==='token-conditions'){const error=setConditionTimers(b.objects.find(o=>o.id===d.id),d.conditions,d.conditionExpiries,b.round||0);if(error)return no(error)}
  else if(a==='token-grapple'){const target=b.objects.find(o=>o.id===d.id&&o.type==='token');if(!target)return no('Choose a token.');if(d.sourceId===null){if(!clearGrapple(target))return no('This token is not grappled.')}else{const source=b.objects.find(o=>o.id===d.sourceId),r=setLinkedGrapple(b,target,source,s.players,d);if(r.error)return no(r.error)}}
  else if(a==='token-shove-profile'){const error=setShoveProfile(b.objects.find(o=>o.id===d.id&&o.type==='token'),d);if(error)return no(error)}
  else if(a==='token-force-motion'){const target=b.objects.find(o=>o.id===d.id&&o.type==='token');if(!target||s.players[target.ownerId]?.ghost)return no('Choose a combat token.');const r=applyForcedMotion(b,target,d);if(r.error)return no(r.error);b.revision++;appendEvent(s,'forced-motion-result',{id:target.id,name:target.label||'Token',distance:r.moved,private:!!target.hidden},target.hidden?session.host_id:null);return yes(r)}
  else if(a==='token-affinities'){if(b.pendingDamage?.base?.targetId===d.id)return no('Resolve the pending damage before changing its target defenses.');const error=setTokenAffinities(b.objects.find(o=>o.id===d.id),d.damageAffinities);if(error)return no(error)}
  else if(a==='token-attack-config'){const error=setTokenAttack(b.objects.find(o=>o.id===d.id),d);if(error)return no(error)}
  else if(a==='turn-select'){const error=selectEncounterTurn(b,d.id,d.sequence);if(error)return no(error)}
  else if(a==='turn-step'&&['next','previous','reset'].includes(d.step)){if(b.pendingDamage)return no('Roll or cancel pending damage first.');if(d.sequence!==undefined&&d.sequence!==(b.turnSequence||0))return no('The turn has already changed.');if(!changeTurn(b,d.step))return no('No turn in that direction');if(d.step==='reset')for(const o of b.objects){delete o.moveRound;delete o.moveSpent;delete o.moveSpentFeet;delete o.attackRound;delete o.dashRound;delete o.dodgeRound;delete o.helpRound;delete o.helpTargetId;delete o.lastAction;delete o.deathSaveRound;for(const k of SPECIES_EFFECTS)delete o[k]}}
  else return no('Invalid board action');
  reconcileInitiative(b);b.revision++;purgeBoardDoors(b);return yes();
 }
 if(event==='board-cover'||event==='board-attack-mode'){
  if(!dm)return no('Dungeon Master permission required.');
  const a=b.objects.find(o=>o.id===b.activeTurn),t=b.objects.find(o=>o.id===d?.targetId);
  if(b.encounter&&(b.encounter.phase!=='active'||!b.encounter.tokenIds.includes(a?.id)||!b.encounter.tokenIds.includes(t?.id)))return no('Choose participants in the current encounter.');
  if(s.players[a?.ownerId]?.ghost||s.players[t?.ownerId]?.ghost)return no('Choose visible campaign characters.');
  const error=(event==='board-cover'?setAttackCover:setAttackMode)(b,a,t,d);if(error)return no(error);b.revision++;return yes();
 }
 if(event==='board-roll'){
  if(!dm)return no('Dungeon Master permission required');
  const sides=Number(d?.sides),count=Number(d?.count),modifier=Number(d?.modifier||0);
  if(![4,6,8,10,12,20,100].includes(sides)||!Number.isInteger(count)||!bound(count,1,20)||!Number.isInteger(modifier)||!bound(modifier,-100,100))return no('Invalid dice');
  const rolled=generalDice(sides,count,d.mode??'normal',rollInt);if(!rolled)return no('Advantage/disadvantage requires one die and a valid roll mode.');const r={...rolled,sides,modifier,total:rolled.result+modifier,private:d.private===true,suspenseful:!!b.suspensefulDice};
  appendEvent(s,event,r,r.private?id:null);return yes();
 }
 if(!p)return no('Join the realm first');
 if(s.customWorld?.explorers?.[id]?.active&&['move','interact','talk-npc','claim-loot','building-service','custom-npc-action','board-enter','board-walk','board-door','board-npc','board-service'].includes(event))return no('Return to the original realm first.');
 if(event==='board-end-turn'){if(b.pendingDamage)return no('Roll pending damage first.');const error=endOwnedTurn(b,p,d);if(error)return no(error);b.revision++;return yes()}
 if(event==='board-death-save'||event==='board-first-aid'){
  const a=b.objects.find(o=>o.id===d?.id),t=b.objects.find(o=>o.id===d?.targetId);
  if(s.players[a?.ownerId]?.ghost||s.players[t?.ownerId]?.ghost)return no('Choose a visible combat token.');
  if(b.encounter&&(b.encounter.phase!=='active'||!b.encounter.tokenIds.includes(a?.id)||(event==='board-first-aid'&&!b.encounter.tokenIds.includes(t?.id))))return no('Choose participants in the active encounter.');
  const result=event==='board-death-save'?rollDeathSave(b,a,id,dm,rollInt):stabilizeToken(b,a,t,id,dm,rollInt,a?.ownerId&&s.players[a.ownerId]?skillModifier(s.players[a.ownerId],'Medicine'):0);
  if(result.error)return no(result.error);
  if(event==='board-first-aid')recordEncounterContribution(b,'aid',result);
  const privateRoll=!!(a?.hidden||t?.hidden);b.revision++;appendEvent(s,event==='board-death-save'?'death-save-result':'first-aid-result',{...result,private:privateRoll,suspenseful:!!b.suspensefulDice},privateRoll?id:null);return yes(result)
 }

 if(event==='board-shove-begin'||event==='board-shove-save'||event==='board-shove-cancel'){
  if(event==='board-shove-cancel'){if(!dm)return no('Only the Dungeon Master may cancel a shove.');const r=cancelShove(b,d?.id);if(r.error)return no(r.error);b.revision++;return yes(r)}
  const pending=b.pendingShove,a=b.objects.find(o=>o.id===(event==='board-shove-begin'?d?.attackerId:pending?.attackerId)&&o.type==='token'),t=b.objects.find(o=>o.id===(event==='board-shove-begin'?d?.targetId:pending?.targetId)&&o.type==='token');
  if(!a||!t||a.hidden||t.hidden||s.players[a.ownerId]?.ghost||s.players[t.ownerId]?.ghost)return no('Choose visible combat tokens.');
  if(event==='board-shove-begin'){
   if(!dm&&a.ownerId!==id)return no('You can only act with your own character.');
   const r=beginShove(b,a,t,s.players[a.ownerId],d,uuid());if(r.error)return no(r.error);b.revision++;return yes({id:r.id,dc:r.dc});
  }
  if(!dm&&t.ownerId!==id)return no('Only the defender or Dungeon Master may roll this save.');
  const r=resolveShove(b,d,s.players[t.ownerId],rollInt,s.players);if(r.error)return no(r.error);
  if(!r.passed&&!t.ownerId&&r.outcome!=='Blocked by terrain')recordEncounterContribution(b,'action',{id:a.id,action:'shove'});
  b.revision++;appendEvent(s,'shove-save-result',{...r,suspenseful:!!b.suspensefulDice});return yes(r)
 }
 if(event==='board-grapple-release'||event==='board-grapple-escape'){
  const target=b.objects.find(o=>o.id===d?.id&&o.type==='token'),link=linkedGrapple(target),source=link&&b.objects.find(o=>o.id===link.sourceId);
  if(!target||!link||!source||!b.active||!b.round||s.players[target.ownerId]?.ghost||s.players[source.ownerId]?.ghost)return no('This grapple is no longer active.');
  if(event==='board-grapple-release'){if(!dm&&(source.hidden||source.ownerId!==id))return no('Only the grappler or Dungeon Master may release this hold.');clearGrapple(target);b.revision++;appendEvent(s,'grapple-notice',{message:(target.label||'Token')+' was released.'},target.hidden?session.host_id:null);return yes()}
  if(!dm&&(target.hidden||target.ownerId!==id))return no('You can only roll your character’s escape.');
  const result=escapeGrapple(b,target,s.players[target.ownerId],d,()=> (rollInt(20)-.5)/20,dm);if(result.error)return no(result.error);
  b.revision++;appendEvent(s,'grapple-escape-result',{...result,private:!!target.hidden,suspenseful:!!b.suspensefulDice},target.hidden?session.host_id:null);return yes(result)
 }
 if(event==='board-action'){
  if(b.encounter&&(b.encounter.phase!=='active'||!b.encounter.tokenIds.includes(d?.id)))return no('Choose a participant in the active encounter.');
  const a=b.objects.find(o=>o.id===d?.id),t=b.objects.find(o=>o.id===d?.targetId);
  if(s.players[a?.ownerId]?.ghost)return no('Choose a visible adventurer.');
  if(d?.action==='stand'&&b.pendingDamage)return no('Roll or cancel pending damage first.');
  if(d?.action==='help'){
   if(s.players[a?.ownerId]?.ghost)return no('Choose a visible adventurer.');
   if(b.encounter&&!b.encounter.tokenIds.includes(t?.id))return no('Choose an enemy in this encounter.');
  }
  const result=tokenAction(b,a,id,dm,d?.action,t);if(result.error)return no(result.error);
  recordEncounterContribution(b,'action',result);b.revision++;appendEvent(s,'board-action-result',result,a.hidden?id:null);return yes();
 }
 if(event==='board-quick-move'||event==='board-quick-move-request'||event==='board-quick-move-review'){
  const proposal=event==='board-quick-move-request',review=event==='board-quick-move-review';
  if(!p||(!dm&&!proposal)||dm&&proposal)return no('Dungeon Master permission required.');
  if((proposal||review)&&(b.encounter?.phase!=='active'||d?.encounterId!==b.encounter.id))return no('Choose the current active encounter.');
  if(!b.active||!b.round||b.pendingDamage||d?.sequence!==b.turnSequence||d?.tokenId!==b.activeTurn)return no('Choose the current active turn.');
  if(b.encounter&&b.encounter.phase!=='active')return no('Start the encounter first.');
  const a=b.objects.find(o=>o.id===d.tokenId&&o.type==='token'),target=a&&s.players[a.ownerId];
  if(!a||!target||target.ghost||a.hidden||a.hp===0||(a.attackRound||0)>=b.round||hasAnyCondition(a,ACTION_BLOCKING_CONDITIONS)||b.encounter&&!b.encounter.tokenIds.includes(a.id))return no('Choose a living player with an available action.');
  if(proposal&&a.ownerId!==id)return no('Request a move only for your own character on your turn.');
  const current=visibleQuickMoveRequest(b,session,s.players);
  if(review&&(!current||current.id!==d.requestId||current.tokenId!==a.id||current.playerId!==a.ownerId||!['approve','dismiss'].includes(d.decision)))return no('This move request has expired or was already reviewed.');
  if(review&&d.decision==='dismiss'){delete b.quickMoveRequest;b.revision++;appendEvent(s,'quick-move-reviewed',{message:current.ability.name+' request declined by the DM.'},target.id);return yes({message:'Move request declined.'})}
  if(proposal&&current)return no('The DM must review your existing request first.');
  const permanent=review?current.permanent:d.permanent;
  if(typeof permanent!=='boolean')return no('Choose whether to keep this move.');
  const ability=review?current.ability:quickAttack(d,uuid());if(!ability)return no('Enter a name, valid damage, multiplier and roll mode.');
  if(proposal){
   b.quickMoveRequest={id:uuid(),campaignId:session.campaign_id,encounterId:b.encounter.id,tokenId:a.id,sequence:b.turnSequence,playerId:id,ability,permanent};
   b.revision++;return yes({message:ability.name+' sent to the DM for approval.'});
  }
  if(permanent){const r=changeAbility(target,'save',ability,null,()=>ability.id);if(r.error)return no(r.error);target._updatedAt=now}
  else b.quickMove={tokenId:a.id,sequence:b.turnSequence,ability};
  if(review){delete b.quickMoveRequest;appendEvent(s,'quick-move-reviewed',{message:ability.name+' approved by the DM.'},target.id)}
  b.revision++;
  return yes({ability,message:ability.name+(permanent?' added permanently.':' ready for this turn.')});
 }
 if(event==='board-attack'){
  if(dm&&(d?.targetId==null||d.targetId==='')&&!d?.abilityId){
   const actor=b.objects.find(o=>o.id===d?.attackerId);
   if(isActingBoss(b,actor)){
    const target=defaultBossTarget(b,actor,s.players);
    if(!target)return no('No eligible adventurer to target. Move the boss or choose a target.');
    d={...d,targetId:target.id};
   }
  }
  if(b.encounter&&(b.encounter.phase!=='active'||!b.encounter.tokenIds.includes(d?.attackerId)||!b.encounter.tokenIds.includes(d?.targetId)))return no('Choose a participant in the active encounter.');
  if(b.objects.some(o=>(o.id===d?.attackerId||o.id===d?.targetId)&&s.players[o.ownerId]?.ghost))return no('Choose a visible combat token.');
  const a=b.objects.find(o=>o.id===d?.attackerId),t=b.objects.find(o=>o.id===d?.targetId);
  const priorTargetHp=t?.hp;
  const owner=a?.ownerId?s.players[a.ownerId]:null,q=validQuickMove(b),useQuick=q&&q.tokenId===a?.id&&q.ability.id===d?.abilityId;
  const potionKey=combatPotionKey(d?.abilityId);
  if(potionKey!==null){
   const intent=combatIntent(b);
   if(d.sequence!==intent.sequence||d.encounterId!==intent.encounterId)return no('The turn or encounter has already changed.');
   const result=useCombatPotion(b,a,t,owner,id,dm,potionKey,rollInt);if(result.error)return no(result.error);
   owner._updatedAt=now;recordEncounterContribution(b,'attack',result,priorTargetHp);b.revision++;
   appendEvent(s,'board-attack-result',{...result,encounterId:b.encounter.id,private:false,suspenseful:!!b.suspensefulDice});return yes();
  }
  const speciesId=/^species-[01]$/.test(d?.abilityId||''),talent=speciesId&&owner?speciesTalent(owner,Number(d.abilityId.slice(-1))):null;
  if(speciesId&&(!talent||talent.spent||!a||a.hidden||(!dm&&a.ownerId!==id)))return no('This species talent is unavailable until a long rest.');
  if(talent&&speciesSupport(talent)&&(!t?.ownerId||t.hidden))return no('Choose a visible allied adventurer.');
  if(talent?.type==='talent'){
   const result=resolveSpeciesEffect(b,a,t,id,dm,talent);if(result.error)return no(result.error);
   spendSpeciesTalent(owner,talent.index);owner._updatedAt=now;recordEncounterContribution(b,'action',result);b.revision++;appendEvent(s,'board-species-result',result);return yes();
  }
  const extra=talent|| (useQuick?q.ability:null),acting=extra&&owner?{...owner,customAbilities:[...listAbilities(owner),extra]}:owner;
  const result=resolveAttack(b,a,t,id,dm,acting,rollInt,d?.abilityId||null,{id:uuid(),availableAt:now+(b.suspensefulDice?2600:820)});if(result.error)return no(result.error);
  if(talent){spendSpeciesTalent(owner,talent.index);owner._updatedAt=now;}
  if(useQuick)delete b.quickMove;
  recordEncounterContribution(b,'attack',result,priorTargetHp);
  const privateRoll=!!(a.hidden||t.hidden);b.revision++;appendEvent(s,'board-attack-result',{...result,encounterId:b.encounter?.phase==='active'?b.encounter.id:null,private:privateRoll,suspenseful:!!b.suspensefulDice},privateRoll?id:null);if(privateRoll)notifyEnemyDefeat(s,b,t,priorTargetHp,session,'unseen');return yes();
 }
 if(event==='board-damage'||event==='board-damage-cancel'){
  const pending=b.pendingDamage;if(!pending||pending.id!==d?.id)return no('This damage roll is no longer pending.');
  if(event==='board-damage-cancel'){
   if(!dm)return no('Dungeon Master permission required.');
   const cancelled=pendingDamageNotice(s,pending,'DM cancelled damage');delete b.pendingDamage;b.revision++;if(cancelled)appendEvent(s,'board-damage-cancelled',cancelled.data,cancelled.privateRoll?id:null);return yes();
  }
  const a=b.objects.find(o=>o.id===pending.base.attackerId),t=b.objects.find(o=>o.id===pending.base.targetId);
  if(s.players[a?.ownerId]?.ghost||s.players[t?.ownerId]?.ghost)return no('Choose visible campaign characters. The DM can cancel this roll.');
  const priorTargetHp=t?.hp;
  const result=finishAttackDamage(b,d.id,id,dm,rollInt,now);if(result.error)return no(result.error);
  recordEncounterContribution(b,'attack',result,priorTargetHp);
  const privateRoll=!!(a.hidden||t.hidden);b.revision++;
  appendEvent(s,'board-damage-result',{...result,encounterId:b.encounter?.phase==='active'?b.encounter.id:null,private:privateRoll,suspenseful:!!b.suspensefulDice},privateRoll?id:null);if(privateRoll)notifyEnemyDefeat(s,b,t,priorTargetHp,session,'unseen');return yes();
 }
 if(event==='board-token-move'){if(p.ghost)return no('Choose a visible combat token.');if(b.encounter&&d?.step!==undefined&&(b.encounter.phase!=='active'||!b.encounter.tokenIds.includes(d?.id)))return no('Choose a participant in the active encounter.');const error=moveToken(b,b.objects.find(o=>o.id===d?.id),id,d,s.players);if(error)return no(error);b.revision++;return yes()}
 if(event.startsWith('board-')){
  const e=b.explorers[id];
  // The temporary arena is not the persistent explorable tabletop. Allow
  // leaving an existing exploration session, but never move or trade in it
  // while a combat arena is borrowing the board (including older clients).
  if(b.encounter?.phase==='active'&&['board-enter','board-walk','board-door','board-npc','board-service'].includes(event))return no('Finish the encounter before exploring the tabletop.');
  if(event==='board-enter'){if(LAND_RIDES[p.zone])return no('Finish your land journey first.');if(!b.active)return no('The DM has not opened a map.');if(e)return {changed:false,ack:{ok:true}};b.explorers[id]={id,name:p.name,race:p.race,...spawn(b),inside:null,moving:false,facing:'down',at:now};return yes()}
  if(event==='board-leave'){if(!e)return {changed:false,ack:{ok:true}};delete b.explorers[id];return yes()}
  if(!b.active||!e)return no('Not exploring');
  if(event==='board-walk'){
   if(!point(d))return no('Invalid movement');const step=Math.hypot(e.x-d.x,e.y-d.y),limit=maimModifiers(p).speedFactor*Math.min(.075,.012+Math.max(0,now-e.at)*.00020);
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
  if(event==='board-service'){if(!serviceSiteMatches(d?.expectedSite,e.inside))return no(MERCHANT_MOVED);if(!String(d?.id||'').startsWith('sell:')&&(!quoteMatches(d?.priceMultiplier,s.priceMultiplier||1)||!taxQuoteMatches(d?.taxFactor,p,now)))return no('Prices changed. Review the new prices.');
   const o=b.objects.find(o=>o.id===e.inside&&o.type==='building'&&!o.hidden);if(!o||Math.hypot(e.x-.5,e.y-.28)>.18)return no('Walk closer to the resident.');
   const r=service(p,buildingKind(o),d?.id,'board:'+o.id,now,s.priceMultiplier||1,Math.random,1,{quotedUnitPrice:d?.quotedUnitPrice});if(r.error)return no(r.error);p._updatedAt=now;return yes({...r,profile:privateProfile(p,s.maimTable)});
  }
  return no('Unknown board action');
 }
 if(event==='steamveil-soak'){
  if(b.explorers[id]||s.customWorld?.explorers?.[id]?.active||b.encounter?.members?.includes(id)||b.round&&b.objects.some(o=>o.ownerId===id))return no('Return to the baths outside combat first.');
  const result=springAction(p,d,now,uuid());if(result.error)return no(result.error);if(result.unchanged)return {changed:false,ack:result};p._updatedAt=now;return yes({...result,profile:privateProfile(p,s.maimTable)});
 }
 if(event==='bell-court'){
  if(b.explorers[id]||s.customWorld?.explorers?.[id]?.active||b.encounter?.members?.includes(id)||b.round&&b.objects.some(o=>o.ownerId===id))return no('Return to Bell Court Tavern first.');
  const result=bellAction(p,d,now,awardXP,uuid());if(result.error)return no(result.error);p._updatedAt=now;return yes({...result,profile:privateProfile(p,s.maimTable)});
 }
 if(event==='lantern-wisp'){
  if(b.explorers[id]||s.customWorld?.explorers?.[id]?.active||b.encounter?.members?.includes(id)||b.round&&b.objects.some(o=>o.ownerId===id))return no('Return to Lantern Fen first.');
  const result=wispAction(p,d,now,awardXP,uuid());if(result.error)return no(result.error);p._updatedAt=now;return yes({...result,profile:privateProfile(p,s.maimTable)});
 }
 if(event==='gather-tidepool'){
  if(b.explorers[id]||s.customWorld?.explorers?.[id]?.active||b.encounter?.members?.includes(id)||b.round&&b.objects.some(o=>o.ownerId===id))return no('Return to the island beach first.');
  const result=gatherTidepool(p,d?.id,now);if(result.error)return no(result.error);p._updatedAt=now;return yes({...result,profile:privateProfile(p,s.maimTable)});
 }
 if(event==='grotto-signal'){
  if(b.explorers[id]||s.customWorld?.explorers?.[id]?.active||b.encounter?.members?.includes(id)||b.round&&b.objects.some(o=>o.ownerId===id))return no('Return to the tidal grotto outside combat first.');
  const result=activateGrottoSignal(p,d?.id,awardXP);if(result.error)return no(result.error);
  if(result.replay)return {changed:false,ack:result};p._updatedAt=now;return yes({...result,profile:privateProfile(p,s.maimTable)});
 }
 if(event==='glass-mosaic'){
  if(b.explorers[id]||s.customWorld?.explorers?.[id]?.active||b.encounter?.members?.includes(id)||b.round&&b.objects.some(o=>o.ownerId===id))return no('Return to Sunstone Glassworks first.');
  const result=solveGlassMosaic(p,d?.tiles,awardXP);if(result.error)return no(result.error);
  if(result.replay||result.mistake)return {changed:false,ack:result};p._updatedAt=now;return yes({...result,profile:privateProfile(p,s.maimTable)});
 }
 if(event==='sky-lens'){
  if(b.explorers[id]||s.customWorld?.explorers?.[id]?.active||b.encounter?.members?.includes(id)||b.round&&b.objects.some(o=>o.ownerId===id))return no('Return to the Star Chamber first.');
  const result=solveSkyLens(p,d?.rings,awardXP);if(result.error)return no(result.error);
  if(result.replay||result.mistake)return {changed:false,ack:result};p._updatedAt=now;return yes({...result,profile:privateProfile(p,s.maimTable)});
 }
 if(event==='study-monument'){
  if(b.explorers[id]||s.customWorld?.explorers?.[id]?.active||b.encounter?.members?.includes(id)||b.round&&b.objects.some(o=>o.ownerId===id))return no('Return to the realm outside combat first.');
  const result=recordMonument(p,awardXP);if(result.error)return no(result.error);
  if(result.replay)return {changed:false,ack:result};p._updatedAt=now;return yes({...result,profile:privateProfile(p,s.maimTable)});
 }
 if(event==='observe-vista'){
  if(b.explorers[id]||s.customWorld?.explorers?.[id]?.active||b.encounter?.members?.includes(id)||b.round&&b.objects.some(o=>o.ownerId===id))return no('Return to the lookout first.');
  const result=observeVista(p,awardXP);if(result.error)return no(result.error);
  if(result.replay)return {changed:false,ack:result};p._updatedAt=now;return yes({...result,profile:privateProfile(p,s.maimTable)});
 }
 if(event==='archery-contest'){
  if(b.explorers[id]||s.customWorld?.explorers?.[id]?.active||b.encounter?.members?.includes(id)||b.round&&b.objects.some(o=>o.ownerId===id))return no('Return to the roadside field first.');
  const result=archeryAction(p,d,now,awardXP,uuid());if(result.error)return no(result.error);
  if(result.replay)return {changed:false,ack:{...result,profile:privateProfile(p,s.maimTable)}};p._updatedAt=now;return yes({...result,profile:privateProfile(p,s.maimTable)});
 }
 if(event==='woodland-rune'){
  if(b.explorers[id]||s.customWorld?.explorers?.[id]?.active||b.encounter?.members?.includes(id)||b.round&&b.objects.some(o=>o.ownerId===id))return no('Return to the grove first.');
  const result=activateWoodlandRune(p,d?.id,now,awardXP);if(result.error)return no(result.error);
  if(result.unchanged)return {changed:false,ack:result};p._updatedAt=now;return yes({...result,profile:privateProfile(p,s.maimTable)});
 }
 if(event==='gather'){
  if(b.explorers[id]||s.customWorld?.explorers?.[id]?.active||b.encounter?.members?.includes(id)||b.round&&b.objects.some(o=>o.ownerId===id))return no('Return to the trail first.');
  const result=gather(p,d?.id,now);if(result.error)return no(result.error);
  p._updatedAt=now;return yes({...result,profile:privateProfile(p,s.maimTable)});
 }
 if(event==='camp-cook'){
  if(b.explorers[id]||s.customWorld?.explorers?.[id]?.active||b.encounter?.members?.includes(id)||b.round&&b.objects.some(o=>o.ownerId===id))return no('Return to a world campfire first.');
  const result=cookAtCamp(p,d?.recipe,now);if(result.error)return no(result.error);
  p._updatedAt=now;return yes({...result,profile:privateProfile(p,s.maimTable)})
 }
 if(event==='fishing'){
  if(b.explorers[id]||s.customWorld?.explorers?.[id]?.active||b.encounter?.members?.includes(id)||b.round&&b.objects.some(o=>o.ownerId===id))return no('Return to the world waterfront to fish.');
  if(d?.action==='cancel'){const result=fishCancel(p,now);return result.cancelled?yes({profile:privateProfile(p,s.maimTable)}):{changed:false,ack:{ok:true}}}
  if(d?.action==='start'){const result=fishStart(p,now,rollInt,uuid());if(result.error)return no(result.error);if(result.replay)return {changed:false,ack:{...result,profile:privateProfile(p,s.maimTable)}};p._updatedAt=now;return yes({...result,profile:privateProfile(p,s.maimTable)})}
  if(d?.action==='reel'){const result=awardAnglerCollection(p,catchFish(p,d.id,now,rollInt),awardXP);if(result.error)return no(result.error);p._updatedAt=now;return yes({...result,profile:privateProfile(p,s.maimTable)})}
  return no('Choose a fishing action.');
 }
 if(event==='move'){
  if(LAND_RIDES[p.zone])return d?.zone===p.zone&&d.x===LAND_RIDE_SEAT[0]&&d.y===LAND_RIDE_SEAT[1]?{changed:false,ack:{ok:true}}:no('Stay seated during your journey.',{correction:publicPlayer(p)});
  if(d?.travelRevision!==undefined&&d.travelRevision!==(p.travelRevision||0))return no('Location changed; ignoring old movement.',{correction:publicPlayer(p)});
  if(!dir.has(d?.facing)||d.zone&&d.zone!==p.zone||!Number.isFinite(d.x)||!Number.isFinite(d.y)||!legalMove(p,d.x,d.y,now,d.path))return no('Invalid movement',{correction:publicPlayer(p)});
  if(p.fishing&&Math.hypot(d.x-p.fishing.originX,d.y-p.fishing.originY)>8)fishCancel(p,now);springCancel(p,d.x,d.y,p.zone);travel(p,Math.hypot(d.x-p.x,d.y-p.y));Object.assign(p,{x:d.x,y:d.y,facing:d.facing,moving:!!d.moving,_moveAt:now,_updatedAt:now});
  normalizeCrowdedPatrols(p.zone,s.customNpcs||[],s.npcMotions,now);
  if(!p.ghost&&activeBigotTax(p,now)!==1&&!b.explorers[id]&&now-(p._lastAvoidance||0)>=350){s.npcMotions??={};p._lastAvoidance=now;applyNpcConductMotion(p,s.customNpcs||[],s.npcMotions,now,'avoid')}
  return yes();
 }
 if(event==='interact'){
  if(d?.travelRevision!==undefined&&d.travelRevision!==(p.travelRevision||0))return no('Location changed; try this interaction again.');
  const q=findInteraction(p.zone,d?.id,p.x,p.y);if(!q||!canStand(...q.arrival,q.destination))return no('Move closer');
  const runeError=woodlandGateError(p,q);if(runeError)return no(runeError);
  if(LAND_RIDES[q.destination]&&(b.explorers[id]||b.encounter||b.round||s.customWorld?.explorers?.[id]?.active))return no('Finish combat or leave the battle map before boarding.');
  const land=landRideTransition(p,q,now),crossing=land||ferryTransition(p,q,now);if(crossing.error)return no(crossing.error);
  const destination=land?.recovery?.zone||q.destination,arrival=land?.recovery?.arrival||q.arrival;
  fishCancel(p,now);springCancel(p,arrival[0],arrival[1],destination);Object.assign(p,{zone:destination,x:arrival[0],y:arrival[1],travelRevision:(p.travelRevision||0)+1,moving:false,facing:'down',_moveAt:now,_updatedAt:now});
  // Boarding is a journey, not a new treasure-filled exploration zone.
  const notice=land?.boarding?null:explore(p,p.zone);if(!land?.boarding)for(const message of noteObjectiveVisit(s.campaignObjectives,p,p.zone))appendEvent(s,'campaign-objective-notice',{message},p.id);
  const journeyStamp=land?.completedTransport?recordJourneyStamp(p,land.completedTransport,awardXP):null;
  return yes({player:privateProfile(p,s.maimTable),notice,...(journeyStamp?{journeyStamp}:{})});
 }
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
   if(slur&&(nearby.length||boardHeard||customNearby.length)){const until=applyConductTax(p,now);p._lastAct=now;p._updatedAt=now;appendEvent(s,'conduct-notice',{message:'Bigot Tax: double merchant purchase prices for 20 minutes.',until},id);appendEvent(s,'chat',{id,name:p.name,text:message});return yes({profile:privateProfile(p,s.maimTable),taxed:true})}
  }
  if(event==='chat'&&affectionateChat(message)&&!abusiveChat(message)&&!profaneChat(message)&&!b.round&&!b.encounter&&!b.explorers[id]&&!s.customWorld?.explorers?.[id]?.active&&now-(p._lastAffection||0)>=45000){
   s.npcMotions??={};const reaction=planAffectionApproach(p,s.customNpcs||[],s.npcMotions,now);
   if(reaction){p._lastAffection=now;s.npcMotions[reaction.npcId]=reaction.plan;const data={zone:p.zone,npcId:reaction.npcId,playerId:id,x:reaction.x,y:reaction.y,at:now,arrivalAt:reaction.arrivalAt,until:reaction.until};
    for(const q of Object.values(s.players))if(live.has(q.id)&&!q.ghost&&!b.explorers[q.id]&&!s.customWorld?.explorers?.[q.id]?.active&&q.zone===p.zone&&Math.hypot(q.x-p.x,q.y-p.y)<=200)appendEvent(s,'npc-affection',data,q.id);
   }
  }
  p._lastAct=now;appendEvent(s,event,event==='chat'?{id,name:p.name,text:message}:{id,name:p.name,race:p.race,n:d},p.ghost?id:null);return yes();
 }
 if(event==='jump'){if(now-(p._lastJump||0)<500)return no('Wait a moment.');p._lastJump=now;appendEvent(s,event,{id},p.ghost?id:null);return yes()}
 if(event==='companion-action'){
  if(!p)return no('Create your character first.');
  const oldRequest=d?.action==='cancel'?p._companionRequest:d?.requestId?s.players[d.playerId]?._companionRequest:null;
  const result=companionAction(s,p,d,now,uuid,rollInt,dm,live);if(result.error)return no(result.error);
  p._updatedAt=now;
  if(result.roll){const request=s.players[result.rollPlayer]?._companionRequest;appendEvent(s,'check-result',{...result.roll,id:result.rollPlayer,name:result.rollName,suspenseful:!!b.suspensefulDice,...(request?{companionRuling:{playerId:result.rollPlayer,requestId:request.id}}:{})},null,!!request)}
  if(oldRequest&&d.action==='dm-rule'){const entry=(s.rollRulings||[]).find(r=>r.companionRuling?.requestId===oldRequest.id);if(entry&&!entry.outcome)publishRollRuling(s,entry,d.outcome)}
  if(oldRequest&&['cancel','dm-dismiss'].includes(d.action))s.rollRulings=(s.rollRulings||[]).filter(r=>r.companionRuling?.requestId!==oldRequest.id);
  if(result.noticePlayer)appendEvent(s,'companion-notice',{message:result.message},result.noticePlayer);
  if(result.praise)for(const q of Object.values(s.players))if(live.has(q.id)&&!q.ghost&&q.zone===p.zone&&!b.explorers?.[q.id]&&!s.customWorld?.explorers?.[q.id]?.active&&!b.encounter?.members?.includes(q.id))appendEvent(s,'companion-praise',result.praise,q.id);
  return yes({message:result.message,profile:realmProfile(s,id),companions:companionView(s,p,live)});

 }
 if(event==='talk-npc'){const custom=(s.customNpcs||[]).find(n=>n.id===d?.id);if(custom){const r=customNpcInfo(p,{...custom,...livingNpcPosition(custom,s.npcMotions,now)},s.priceMultiplier||1,now);if(!r.error&&wildlifeEligible(s,p)){authorizeNpcEncounter(s,p,d?.id,now);return yes(r)}return {changed:false,ack:r}}const r=talkToNpc(p,d?.id,now,s.npcMotions);if(!r.error&&wildlifeEligible(s,p))authorizeNpcEncounter(s,p,d?.id,now);if(r.lesson){appendEvent(s,'progression-notice',{message:(p.ghost?'Dungeon Master':p.name)+' · +1 '+r.lesson.ability},p.ghost?id:null);p._updatedAt=now;for(const o of b.objects)syncTokenGear(o,p);b.revision++;return yes({...r,profile:privateProfile(p,s.maimTable)})}return {changed:!r.error&&wildlifeEligible(s,p),ack:r}}
 if(event==='custom-npc-action'){if(d?.action==='buy'&&(!quoteMatches(d?.priceMultiplier,s.priceMultiplier||1)||!taxQuoteMatches(d?.taxFactor,p,now)))return no('Prices changed. Review the new prices.');const n=(s.customNpcs||[]).find(n=>n.id===d?.id);if(!n)return no('NPC not found.');const r=customNpcAction(p,{...n,...livingNpcPosition(n,s.npcMotions,now)},d?.action,d?.key,s.priceMultiplier||1,now,d?.quotedUnitPrice);if(r.error)return no(r.error);p._updatedAt=now;return yes({...r,profile:privateProfile(p,s.maimTable)})}
 if(event==='gift-options')return {changed:false,ack:{items:giftItems(p,{includeUnavailable:true}),recipients:giftRecipients(s,id,live)}};
 if(event==='give-item'){
  if(typeof d?.giftId!=='string'||!/^[-a-zA-Z0-9]{12,80}$/.test(d.giftId))return no('Invalid gift identifier.');
  const fingerprint=JSON.stringify(d.items===undefined?[d.recipientId,d.key,d.quantity]:[d.recipientId,d.items]),previous=(p._giftReceipts||[]).find(r=>r.id===d.giftId);
  if(previous)return previous.fingerprint===fingerprint?{changed:false,ack:{message:previous.message,profile:privateProfile(p,s.maimTable)}}:no('Gift identifier already used.');
  const q=typeof d?.recipientId==='string'&&has(s.players,d.recipientId)?s.players[d.recipientId]:null;
  if(!q||q.id===id||q.ghost||!live.has(q.id))return no('Choose another online adventurer.');
  if(now-(p._lastGift||0)<500)return no('Wait a moment.');
  const gift=d.items===undefined?transferGift(p,q,d.key,d.quantity):transferGifts(p,q,d.items);if(gift.error)return no(gift.error);
  p._lastGift=now;p._updatedAt=q._updatedAt=now;
  appendEvent(s,'gift-received',{message:(p.ghost?'Dungeon Master':p.name)+' gave you '+gift.label+'.',key:gift.key||gift.items?.[0]?.key},q.id);
  const message='Gave '+gift.label+' to '+q.name+'.';p._giftReceipts=[...(p._giftReceipts||[]),{id:d.giftId,fingerprint,message}].slice(-50);return yes({message,profile:privateProfile(p,s.maimTable)})
 }
 if(event==='species-field'){
  const talent=speciesTalent(p,d?.index);
  if(!speciesFieldEligible(p,talent)||p.ghost||b.encounter?.phase==='active'||b.round&&b.active)return no('This talent is not available while exploring.');
  if(p.diceLocked)return no('The DM has locked your free dice rolls.');
  if(now-(p._lastDice||0)<1000)return no('Wait a moment before rolling again.');
  if(p.hp>=effectiveMaxHp(p)&&(!talent.fieldFood||p.rules?.hunger===false||p.hunger>=100))return no('You already have full health and nourishment.');
  const face=rollInt(talent.sides),bonus=modifier(p.abilities[talent.ability]),total=Math.max(0,face+bonus);
  p.hp=Math.min(effectiveMaxHp(p),p.hp+total);if(talent.fieldFood&&p.rules?.hunger!==false)p.hunger=Math.min(100,p.hunger+10);
  spendSpeciesTalent(p,talent.index);p._lastDice=p._updatedAt=now;
  appendEvent(s,'ability-dice-result',{name:talent.name,kind:'heal',damageType:'Healing',dice:[face],sides:talent.sides,bonus,total,suspenseful:!!b.suspensefulDice,character:p.name,id});
  return yes({profile:privateProfile(p,s.maimTable)});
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
  const rolled=generalDice(d.sides,1,d.mode??'normal',rollInt);if(!rolled)return no('Choose a valid roll mode.');p._lastDice=now;appendEvent(s,'world-dice-result',{suspenseful:!!b.suspensefulDice,id:p.ghost&&!privateRoll?null:id,name:privateRoll||p.ghost?'Dungeon Master':p.name,sides:d.sides,...rolled,private:privateRoll},privateRoll?id:null);return yes();
 }
 if(event==='quest-journal'||event==='dm-quest-journal'){if(event==='dm-quest-journal'&&!dm)return no('Dungeon Master permission required.');const target=event==='dm-quest-journal'?(has(s.players,d?.id)?s.players[d.id]:null):p;if(!target)return no('Character not found.');return {changed:false,ack:{quests:[...visibleObjectives(s.campaignObjectives,target,s.locationNames||{},s.customWorld),...regionalJournal(target,s.locationNames||{}),...questJournal(target,s.customNpcs||[],s.locationNames||{},s.customWorld)]}}}
 if(event==='choose-next-class'){
  if(!p||p.rules?.progression==='milestone'||p.level>=(p.rules?.maxLevel||20)||d?.className!==p.className&&!canMulticlass(p,d?.className))return no('Choose an eligible class for your next earned level.');
  p.nextLevelClass=d.className;p._updatedAt=now;return yes({message:'Next level: '+d.className+'.',profile:realmProfile(s,id)});
 }
 if(event==='choose-training'){const r=chooseStartingTraining(p,d?.training);if(r.error)return no(r.error);p._updatedAt=now;return yes({...r,profile:privateProfile(p,s.maimTable)})}
 if(event==='dm-request-check'||event==='dm-cancel-check'||event==='dm-fulfill-check'){
  if(!dm||!p)return no('Dungeon Master permission required.');const target=has(s.players,d?.id)?s.players[d.id]:null;if(!target||target.ghost&&target.id!==id)return no('Character not available in this campaign.');
  s.checkRequests??={};const pending=s.checkRequests[target.id],current=hostCheckRequest(pending,now);
  if(event==='dm-cancel-check'||event==='dm-fulfill-check'){
   if(!current||d.requestId!==undefined&&d.requestId!==current.id)return no('That check request expired or is no longer available.');
   if(event==='dm-cancel-check'){delete s.checkRequests[target.id];return yes({message:'Check request cancelled.'})}
   if(d.requestId!==current.id)return no('Choose the current pending check.');
   if(now-(p._lastDice||0)<1000)return no('Wait a moment before rolling again.');
   const r=resolveCheckRequest(pending,target,d.requestId,()=> (rollInt(20)-.5)/20,now,(who,check,random)=>combatCheck(b,who,check,random));if(r.error)return no(r.error);
   delete s.checkRequests[target.id];p._lastDice=now;target._lastDice=now;
   appendEvent(s,'check-result',{...r.roll,...r.publicContext,id:target.ghost?null:target.id,name:target.ghost?'Dungeon Master':'DM for '+target.name,suspenseful:!!b.suspensefulDice},null,true);
   appendEvent(s,'check-request-outcome',{...r.dmOutcome,delegated:true},session.host_id);
   return yes({message:'Rolled '+current.label+' for '+target.name+'.',roll:r.roll})
  }
  if(current)return no('A check is already pending for this character. Roll or cancel it first.');
  const r=createCheckRequest(target,d,uuid,now);if(r.error)return no(r.error);s.checkRequests[target.id]=r.request;return yes({message:'Requested '+r.request.label+' from '+target.name+'.',request:visibleCheckRequest(r.request,now)});
 }
 if(event==='accept-check-request'||event==='decline-check-request'){
  const pending=s.checkRequests?.[id];if(!pending||pending.id!==d?.id||pending.expiresAt<=now)return no('That check request expired or is no longer available.');
  if(event==='decline-check-request'){delete s.checkRequests[id];appendEvent(s,'check-request-outcome',{targetName:p.name,label:pending.label,declined:true},session.host_id);return yes({message:'Check request declined.'})}
  if(now-(p._lastDice||0)<1000)return no('Wait a moment before rolling again.');const r=resolveCheckRequest(pending,p,d?.id,()=> (rollInt(20)-.5)/20,now,(who,check,random)=>combatCheck(b,who,check,random));if(r.error)return no(r.error);
  delete s.checkRequests[id];p._lastDice=now;appendEvent(s,'check-result',{...r.roll,...r.publicContext,id:p.ghost?null:p.id,name:p.ghost?'Dungeon Master':p.name,suspenseful:!!b.suspensefulDice},null,true);appendEvent(s,'check-request-outcome',r.dmOutcome,session.host_id);return yes({roll:r.roll});
 }
 // A player at a real service desk may ask the DM to roll a locked regional check.
 // The request never rolls, spends or rewards. Approval rechecks location, cooldown,
 // inventory and combat server-side and consumes the exact request in the same transaction.
 if(['request-regional-check','cancel-regional-check','dm-fulfill-regional','dm-cancel-regional'].includes(event)){
  if(!p)return no('Create your character first.');
  const delegated=event.startsWith('dm-');if(delegated&&!dm)return no('Dungeon Master permission required.');
  const target=delegated?(has(s.players,d?.id)?s.players[d.id]:null):p;
  if(!target)return no('Character not found in this campaign.');
  const current=regionalRequestView(target,now);
  if(event==='cancel-regional-check'||event==='dm-cancel-regional'){
   if(!current||d?.requestId!==current.id)return no('That activity request has expired or was already resolved.');
   delete target._regionalRequest;target._updatedAt=now;
   if(delegated)appendEvent(s,'regional-activity-notice',{message:'Your Dungeon Master cancelled '+current.label+'.'},target.id);
   return yes({message:'Activity request cancelled.',...(delegated?{}:{profile:privateProfile(target,s.maimTable)})});
  }
  if(b.round||b.encounter||s.customWorld?.explorers?.[target.id]?.active)return no('Finish the current encounter or return to the original world first.');
  const z=zoneInfo(target.zone);
  if(z?.biome!=='interior'||!nearInteriorService(target.zone,target.x,target.y))return no('The character must be at the service desk.');
  if(event==='request-regional-check'){
   if(dm||!(b.dmOnlyRolls||p.diceLocked||p.checkLocked))return no('You can roll this activity yourself.');
   if(current)return no('An activity request is already pending.');
   const eligible=regionalActivityEligibility(p,p.zone,now,true);if(eligible.error)return no(eligible.error);
   const a=eligible.activity;p._regionalRequest={id:uuid(),zone:p.zone,label:a.name,skill:a.skill,dc:a.dc,expiresAt:now+REGIONAL_REQUEST_TTL};p._updatedAt=now;
   return yes({message:'Requested '+a.name+' from the Dungeon Master. Stay near the desk.',profile:privateProfile(p,s.maimTable)});
  }
  if(!current||d?.requestId!==current.id)return no('That activity request has expired or was already resolved.');
  if(target.zone!==current.zone||!live.has(target.id))return no('The character must be online at the original service desk.');
  if(now-(p._lastDice||0)<1000||now-(target._lastDice||0)<1000)return no('Wait a moment before rolling again.');
  const result=service(target,z.building.kind,'regional:activity',target.zone,now,s.priceMultiplier||1,()=> (rollInt(20)-.5)/20,1,{delegatedRegional:true});
  if(result.error)return no(result.error);
  delete target._regionalRequest;target._lastDice=p._lastDice=now;target._updatedAt=now;
  appendEvent(s,'check-result',{...result.regionalRoll,id:target.id,name:'DM for '+target.name,suspenseful:!!b.suspensefulDice});
  appendEvent(s,'regional-activity-notice',{message:result.message},target.id);
  return yes({message:result.message,regionalRoll:result.regionalRoll});
 }
 if(event==='roll-check'||event==='dm-roll-check'){
  const asDM=event==='dm-roll-check';if(asDM&&!dm)return no('Dungeon Master permission required.');const target=asDM?(has(s.players,d?.id)?s.players[d.id]:null):p;if(!target)return no('Character not found in this campaign.');
  if(target.ghost&&target.id!==p.id||p.ghost&&!dm)return no('Character is hidden.');if(!asDM&&p.diceLocked)return no('The DM has locked your free dice rolls.');if(!asDM&&p.checkLocked)return no('The DM has locked your character checks.');if(now-(p._lastDice||0)<1000)return no('Wait a moment before rolling again.');
  const r=combatCheck(b,target,d,()=> (rollInt(20)-.5)/20);if(!r)return no('Select an ability');p._lastDice=now;appendEvent(s,'check-result',{...r,id:target.ghost?null:target.id,name:target.ghost?'Dungeon Master':asDM?'DM for '+target.name:target.name,suspenseful:!!b.suspensefulDice},null,true);return yes({roll:r})
 }
 let r;
 if(event==='claim-loot'){
  if(p.ghost)return no('Ghosts cannot collect treasure.');
  if(b.explorers[id]||b.encounter?.members?.includes(id)||b.round&&b.objects.some(o=>o.ownerId===id))return no('Return to the original realm before opening a cache.');
  if(realmCacheClaims(s).includes(d?.id))return no('This cache has already been opened by the party.');
  r=claimLoot(p,d?.id);if(!r.error&&r.lootId)rememberRealmCache(s,r.lootId);
 }
 else if(event==='equip-gear'){if(b.round&&b.objects.some(o=>o.ownerId===id&&(b.encounter?.phase!=='active'||b.encounter.tokenIds.includes(o.id))))return no('Change equipment outside combat.');r=equipGear(p,d?.key,d?.slot,d?.remove===true);if(!r.error){for(const o of b.objects)syncTokenGear(o,p);b.revision++}}
 else if(event==='use-item'){if(b.encounter?.phase==='active'&&b.encounter.members.includes(id)&&Object.hasOwn(ITEMS,d?.id)&&ITEMS[d.id].dice)return no('Use a healing potion from the combat actions during your turn.');r=useItem(p,d?.id,()=> (rollInt(0x1000000)-1)/0x1000000);}
 else if(event==='level-up'){if(b.encounter?.phase==='active'&&b.encounter.members?.includes(p.id))return no('Earned levels settle automatically after the encounter.');r=levelUp(p,d?.className)}
 else if(event==='subclass')r=selectSubclass(p,d?.className);
 else if(event==='building-service'){if(!serviceSiteMatches(d?.expectedSite,p.zone))return no(MERCHANT_MOVED);if(!String(d?.id||'').startsWith('sell:')&&(!quoteMatches(d?.priceMultiplier,s.priceMultiplier||1)||!taxQuoteMatches(d?.taxFactor,p,now)))return no('Prices changed. Review the new prices.');const z=zoneInfo(p.zone);if(z?.biome!=='interior'||!nearInteriorService(p.zone,p.x,p.y))return no('Move closer to the service desk');if(typeof d?.id==='string'&&d.id.startsWith('forge:')&&(b.round||b.encounter))return no('Finish combat before upgrading equipment.');if(d?.id==='regional:activity'&&regionalRequestView(p,now))return no('Cancel the pending DM activity request first.');if(d?.id==='regional:activity'&&now-(p._lastDice||0)<1000)return no('Wait a moment before rolling again.');r=service(p,z.building.kind,d?.id,p.zone,now,s.priceMultiplier||1,()=> (rollInt(20)-.5)/20,d?.quantity??1,{marketSeed:s.marketSeed,marketClaims:s.marketClaims||[],quotedUnitPrice:d?.quotedUnitPrice});if(!r.error&&r.limitedMerchant)s.marketClaims=[...new Set([...(s.marketClaims||[]),r.limitedMerchant])]}
 else return no('Unknown action');
 if(r.error)return no(r.error);if(r.regionalRoll){p._lastDice=now;appendEvent(s,'check-result',{...r.regionalRoll,id:p.id,name:p.name,suspenseful:!!b.suspensefulDice})}if(event==='level-up'||event==='subclass')appendEvent(s,'progression-notice',{message:(p.ghost?'Dungeon Master':p.name)+' · '+r.message},p.ghost?id:null);p._updatedAt=now;return yes({...r,profile:realmProfile(s,id)});
}
