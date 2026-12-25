import {revealPendingRulings} from './ruling-badge.js';
import {setRealmLocationTag} from './location-tag.js';
import {freshAtlasView,resetPanelScroll} from './fresh-panel.js';
import {openKnownServiceSearch} from './atlas-services.js';
import {localTownPlan} from './local-town-plan.js';
import {setupAtlasZoom} from './atlas-zoom.js';
import {resetAtlasSearch,atlasTypingTarget} from './atlas-search.js';
import {paintVistaPostcard} from './outdoor-vista-art.js';
import {VISTAS} from '/shared/vista-journal.js';
import {setupGlassMosaic} from './glass-mosaic-ui.js';
import {setupSkyLens} from './sky-lens-ui.js';
import {activityMapKey} from './atlas-activities.js';
import {teleportDestinationSelection} from './teleport-search.js';
import {levelPresentation} from './level-presentation.js';
import {merchantPurchaseRestriction,merchantSaleRestriction} from './merchant-restrictions.js';
import {merchantCatalog,merchantView} from './merchant-catalog.js';
import {equipmentComparison} from './gear-comparison.js';
import {appendTownLog} from './town-chat-log.js';
import {createChatDisclosure} from './chat-disclosure.js';
import {realmNow} from './realm-clock.js';
import {syncBattlePanelParents,syncBattleBackground} from './battle-panels.js';
import {outsideMenuPointer,battleMenuEscape} from './menu-dismissal.js';
import {speciesTalent,speciesTalents} from '/shared/species-talents.js';
import {equipmentCue} from './gear-audio.js';
import {setupCompanions} from './companion-ui.js';
import {renderPendingCheck} from './pending-check-ui.js';
import {createDMRoster} from './dm-roster.js';
import {createInventoryView} from './inventory-view.js';
import {bindJoystick} from './joystick.js';
import {setupDMToolFinder} from './dm-tool-finder.js';
import {setupPlacementCaches} from './world-placement-live.js';
import {setupMaim} from './maim-ui.js';
import {cookingOptions,nearCamp} from '/shared/camp-cooking.js';
import {setupPartyRest} from './party-rest-ui.js';
import {setupObjectiveHud} from './objective-hud.js';
import {setupCampaignObjectives} from './campaign-objectives-ui.js';
import {setupPartyRewards} from './party-reward-ui.js';
import * as Phaser from '/vendor/phaser.esm.js';
import { setupAbilityCreation } from './ability-creation.js';
import { setupCustomNpcs } from './custom-npc-ui.js';
import {setupWorldDraft} from './world-draft-ui.js';
import {setupCustomExplorer} from './custom-world-explorer.js';
import {setupWorldSnapshots} from './world-snapshots.js';
import {setupPossession} from './possession-ui.js';
import {setupSpectator} from './spectator.js';
import {setupTriggers} from './event-trigger-ui.js';
import {setupWhispers} from './whispers.js';
import {renderExploration} from './exploration-map.js';
import {setupAtlasContext,teleportBlockReason} from './atlas-context.js';
import {setupServiceWaypoint} from './atlas-waypoint.js';
import { setupWorldDice } from './world-dice.js';
import {rollControlLocks,rollControlReason} from './roll-control-lock.js';
import { World } from './world.js';
import { RACES } from '/shared/races.js';
import { TILE,COLS,ROWS,interactions,zoneInfo,worldLocations,nearInteriorService } from '/shared/map.js';
import { drawCharacter,drawEquipment,paintMysticForest,paintZone,FRAME_W,FRAME_H } from './art.js';
import {gearInfo,equipmentFor,armorClass,armorEligible,weaponTrained} from '/shared/equipment.js';
import {CLASSES,ABILITIES,ITEMS,XP_THRESHOLDS,defaultScores,canMulticlass,levelForXP,SERVICES,servicesFor,merchantProfile,modifier,sellPrice,marketQuote,validPriceMultiplier,xpProgress,itemRestriction,itemRarity,highestItemRarity,activeBigotTax,conductDialogue} from '/shared/rules.js';
import {DEFAULT_ENVIRONMENT,environmentFor} from '/shared/environment.js';
import { applyLightPeriod,setEnvironment,getEnvironment } from './light-cycle.js';
import {abilityProfile,listAbilities,abilityDamageLabel} from '/shared/custom-abilities.js';
import {renderCharacterSheet,refreshInspectedVitals,refreshInspectedProfile,hasInspectionDraft} from './character-sheet.js';
import {inspectionStructureKey} from '../../shared/inspection-revision.js';
import {createInspectionGuard} from './inspection-guard.js';
import {setupTabletop} from './tabletop.js';
import {itemLabel,itemDisclosure,serviceDetails,serviceIcon,stackLabel} from './item-icons.js';
import {DEFAULT_KEYS,KEY_LABELS,ALLOWED_KEYS,labelKey,getBindings,setBindings,isBinding} from './keybindings.js';
import {createJumpHold} from './jump-hold.js';
import {setupGift} from './gift-ui.js';
import { installFeedback,sound,isMuted,toggleMuted,getMasterVolume,setMasterVolume,MASTER_VOLUME_MAX,SOUND_CHANNELS,getSoundChannelVolume,setSoundChannelVolume,npcScaredVoices,companionSoundsEnabled,toggleCompanionSounds } from './audio.js';
const $=id=>document.getElementById(id), form=$('join'), status=$('status');
const socket=io(),players=new Map();let selfId=null, game=null,joining=false;
const objectiveHud=setupObjectiveHud(socket,{hud:$('hud'),button:$('objective-hud'),title:$('objective-hud-title'),progress:$('objective-hud-progress'),openJournal:()=>{clearInspection();if($('sheet-panel').hidden)modal('sheet-panel');sheet();const journal=document.querySelector('.sheet-quest-journal');if(journal){journal.open=true;journal.scrollIntoView({block:'nearest'})}}});
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const tabletop=setupTabletop(socket,()=>selfId,(id,label)=>{if(tabletop.isOpen())tabletop.close();showQuestLocation(id,label,'Encounter')});
// Keep the same character and inventory panels available above the battle map.
const persistentPanels=['sheet-panel','inventory-panel'].map(id=>({panel:$(id),home:$(id).parentElement}));
function syncBattlePanels(dismissOnReturn=false){const open=tabletop.isOpen();syncBattlePanelParents(open,document.body,persistentPanels,dismissOnReturn);syncBattleBackground(open,[$('hud'),$('masthead'),$('game')])}
new MutationObserver(()=>syncBattlePanels(true)).observe(document.body,{attributes:true,attributeFilter:['data-board']});
installFeedback();applyLightPeriod();setInterval(applyLightPeriod,60000);
function paintSoundLevel(id,value,max){$(id).value=String(value);$(id).style.setProperty('--volume-fill',value/max*100+'%');$(id+'-value').textContent=value+'%'}
function setSound(){const b=$('sound'),muted=isMuted();$('sound-label').textContent=muted?'Muted':'Sound';$('sound-waves').toggleAttribute('hidden',muted);$('sound-muted-cross').toggleAttribute('hidden',!muted);b.setAttribute('aria-label',muted?'Sound settings, muted':'Sound settings');$('sound-mute').setAttribute('aria-pressed',String(muted));$('sound-mute').textContent=muted?'Unmute sound':'Mute sound';paintSoundLevel('sound-volume',getMasterVolume(),MASTER_VOLUME_MAX);for(const {id} of SOUND_CHANNELS)paintSoundLevel('sound-'+id,getSoundChannelVolume(id),100);$('companion-sound-toggle').setAttribute('aria-checked',String(companionSoundsEnabled()))}
function closeSoundMenu(){$('sound-menu').hidden=true;$('sound').setAttribute('aria-expanded','false')}
$('sound').onclick=()=>{const open=$('sound-menu').hidden;$('sound-menu').hidden=!open;$('sound').setAttribute('aria-expanded',String(open));if(open){$('dm-dropdown').hidden=true;$('dm-menu').setAttribute('aria-expanded','false')}};
$('sound-volume').oninput=()=>paintSoundLevel('sound-volume',setMasterVolume(Number($('sound-volume').value)),MASTER_VOLUME_MAX);
for(const {id} of SOUND_CHANNELS){const key='sound-'+id;$(key).oninput=()=>paintSoundLevel(key,setSoundChannelVolume(id,Number($(key).value)),100);if(id==='ui')$(key).onchange=()=>sound('choose')}
$('sound-volume').onchange=()=>sound('choose');
$('sound-mute').onclick=()=>{toggleMuted();setSound();sound('choose')};$('companion-sound-toggle').onclick=()=>{toggleCompanionSounds();setSound();sound('choose')};setSound();
document.addEventListener('pointerdown',e=>{if(!$('sound-menu').hidden&&!e.target.closest?.('#sound-menu,#sound'))closeSoundMenu()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('sound-menu').hidden){closeSoundMenu();e.preventDefault();e.stopImmediatePropagation()}},true);
RACES.forEach((r,i)=>$('race').add(new Option(r.name,i)));Object.keys(CLASSES).forEach(n=>$('class').add(new Option(n,n)));$('class').value='Fighter';$('class').onchange=()=>sound('choose');
const preview=(step=0)=>{const c=$('preview').getContext('2d');c.clearRect(0,0,FRAME_W,FRAME_H);const r=RACES[$('race').value];drawCharacter(c,r,'down',step,0,true);$('race-title').textContent=r.name;$('race-actions').textContent=r.actions.join(' · ')};
$('race').addEventListener('change',()=>{preview();sound('choose')});
for(const [id,delta] of [['prev-race',-1],['next-race',1]])$(id).onclick=()=>{$('race').value=String((Number($('race').value)+delta+RACES.length)%RACES.length);preview()};
preview();if(!reduced)setInterval(()=>{if(!selfId)preview(Math.floor(performance.now()/500)%4)},500);
const ground=$('lobby-map');ground.width=640;ground.height=360;paintMysticForest(ground.getContext('2d'));
const lobbyMotes=$('motes'),moteCtx=lobbyMotes.getContext('2d');
const motes=Array.from({length:48},(_,i)=>({x:((i*139)%997)/997,y:((i*83)%509)/509,phase:i*1.7,speed:.01+(i%5)*.002}));
function air(t){if(selfId)return;const w=lobbyMotes.clientWidth,h=lobbyMotes.clientHeight;if(lobbyMotes.width!==w||lobbyMotes.height!==h){lobbyMotes.width=w;lobbyMotes.height=h}moteCtx.clearRect(0,0,w,h);
 for(const m of motes){const x=(m.x+Math.sin(t*.0003+m.phase)*.025+1)%1*w,y=((m.y-t*.000001*m.speed*15+1e3)%1)*h,a=.23+.40*(Math.sin(t*.0017+m.phase)+1)/2;moteCtx.fillStyle='rgba(255,222,149,'+a+')';moteCtx.fillRect(Math.round(x),Math.round(y),2+(m.phase%2|0),2);moteCtx.fillStyle='rgba(238,208,110,'+a*.13+')';moteCtx.fillRect(x-3,y-3,8,8)}
 if(!reduced)requestAnimationFrame(air)
}
requestAnimationFrame(air);
const chatDisclosure=createChatDisclosure({body:$('chat-body'),button:$('chat-toggle'),log:$('log'),badge:$('chat-unread'),initialOpen:!window.matchMedia('(max-width:600px)').matches});
const log=(text,system=false,key=null)=>appendTownLog($('log'),text,system,key);
const worldDiceUI=setupWorldDice(socket,()=>selfId,log,tabletop.revealCombatRoll);
const scene=()=>game?.scene.getScene('world');
const show=text=>{status.textContent=text;status.hidden=false};
const online=()=>{};
let profile=null,priceMultiplier=1,visibleCacheClaims=[];window.realmCacheClaims=()=>visibleCacheClaims;window.realmPriceMultiplier=()=>priceMultiplier;window.realmTaxFactor=()=>activeBigotTax(profile,realmNow(socket));window.realmTaxNote=()=>activeBigotTax(profile,realmNow(socket))===2?'Bigot Tax · 2× · '+Math.max(1,Math.ceil((profile.bigotTaxUntil-realmNow(socket))/60000))+' min remaining':'';
const companionUI=setupCompanions({socket,position:()=>scene()?.me,profile:()=>profile,refresh:refreshPlayer,notify:message=>window.worldNotice?.(message),findUpgradeVendors:openPackUpgradeAtlas});
const createButton=(text,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;return b};
function refreshPlayer(p){
 if(!p)return;const previous=profile;profile={...profile,...p};p=profile;worldDiceUI.refreshLocks();visibleCacheClaims=[...new Set([...(p.realmClaimedLoot||[]),...(p.claimedLoot||[])])];const max=Math.max(1,p.maxHp||10),hp=Math.max(0,Math.min(max,p.hp??10)),food=Math.max(0,Math.min(100,p.hunger??100));
 $('health-fill').style.width=(hp/max*100)+'%';const temp=$('temp-hp-hud');temp.hidden=!p.tempHp;temp.textContent=p.tempHp?'+'+p.tempHp+' THP':'';temp.title='Temporary hit points absorb damage before health';$('health-num').textContent=hp+' / '+max;$('health-fill').parentElement.setAttribute('aria-valuemax',String(max));$('health-fill').parentElement.setAttribute('aria-valuenow',String(hp));$('player-level').textContent='Lv. '+(p.level||1);
 maimUI.refresh(p);renderXP(p,previous);if(previous&&activeBigotTax(previous,realmNow(socket))!==activeBigotTax(p,realmNow(socket))){window.refreshCustomNpcPrices?.();tabletop.refreshPrices?.()}document.querySelector('.hunger-wrap').hidden=p.rules?.hunger===false;
 $('hunger-num').textContent=food+' / 100';$('hunger-fill').style.width=food+'%';$('hunger-fill').parentElement.setAttribute('aria-valuenow',String(food));
 const gear=equipmentFor(p);renderCustomMini(p);for(const t of speciesTalents(p)){const b=document.querySelector('[data-species-index="'+t.index+'"]');if(b){b.title=t.description+(t.spent?' (Rest to restore.)':'');b.setAttribute('aria-disabled',String(t.spent));b.classList.toggle('species-spent',t.spent)}}const w=scene();if(w?.me&&p.id===selfId){w.me.equipment=gear;w.me.hp=hp;w.me.maxHp=max;w.me.speedFactor=p.maim?.modifiers?.speedFactor||1;w.me.ghost=!!p.ghost;w.me.victoryAuraUntil=p.victoryAuraUntil||0;w.me.woodlandRunes=p.woodlandRunes||null;w.me.archeryContest=p.archeryContest||null;w.me.vistaJournal=p.vistaJournal||[];w.me.monumentJournal=p.monumentJournal||[];w.me.naturalistJournal=p.naturalistJournal||{};w.me.grottoSignals=p.grottoSignals||[];w.me.lanternWisp=p.lanternWisp||null;w.me.bellCourt=p.bellCourt||null;w.me.thermalSpring=p.thermalSpring||null;w.me.gatherCooldowns=p.gatherCooldowns||{};w.me.fishing=p.fishing||null;w.me.inventory=p.inventory||{};w.me.companion=p.companion||null;w.me.fishingNextAt=p.fishingNextAt||0;w.me.claimedLoot=visibleCacheClaims;w.population?.setClaims(visibleCacheClaims)}
 for(const id of ['dm-ghost-toggle','dm-ghost-quick']){$(id).setAttribute('aria-pressed',String(!!p.ghost));$(id).textContent=p.ghost?'Disable ghost mode':'Enable ghost mode'}const coin=(p.gold||0)+' GP';$('hud-wallet').replaceChildren(itemLabel('gold',coin));$('merchant-gold').replaceChildren(itemLabel('gold','Your gold: '+coin));const boardGold=$('board-service-gold');if(boardGold)boardGold.replaceChildren(itemLabel('gold','Your gold: '+coin));
 if(p.race!==undefined){const ctx=$('portrait').getContext('2d');ctx.clearRect(0,0,FRAME_W,FRAME_H);drawCharacter(ctx,RACES[p.race],'down',0);drawEquipment(ctx,gear,'down',0)}
 serviceWaypoint.refresh();if(!$('exploration-panel').hidden)renderMap();if(!$('inventory-panel').hidden)inventory();if(!$('sheet-panel').hidden&&!dmSheet)sheet(true);if(!$('service-panel').hidden)drawBuildingService();if(!$('camp-panel').hidden)drawCamp();companionUI?.refresh();
}
let xpTimer=null,levelTimer=null;
function celebrateLevel(from,to,name=''){const cue=levelPresentation(from,to,name);if(!cue)return;const box=$('level-celebration');$('level-celebration-title').textContent=cue.title;$('level-celebration-number').textContent=cue.number;const detail=$('level-celebration-detail');detail.textContent=cue.detail;detail.hidden=!cue.detail;box.hidden=false;box.classList.remove('celebrate');void box.offsetWidth;box.classList.add('celebrate');clearTimeout(levelTimer);levelTimer=setTimeout(()=>{box.hidden=true;box.classList.remove('celebrate')},3300);sound(cue.sound)}

function renderXP(p,previous){const x=xpProgress(p),bar=$('xp-hud');$('xp-hud-fill').style.width=(x.fraction*100)+'%';bar.classList.toggle('xp-ready',x.ready);$('xp-hud-label').textContent=x.milestone?'Milestone':x.level>=x.cap?'Max level':x.ready?'Level pending':'XP';$('xp-hud-count').textContent=x.milestone?x.xp+' XP':x.level>=x.cap?x.xp+' XP':x.xp+' / '+x.next;bar.title=x.milestone?'Your DM grants level ups':x.ready?'Level settles automatically after the encounter':x.remaining+' XP until level '+(x.level+1);if(previous&&previous.id===p.id&&Number.isFinite(previous.xp)&&x.xp>previous.xp){const gain=$('xp-gain');gain.textContent='+'+(x.xp-previous.xp)+' XP'+(p.level>previous.level?' · Level up!':'');gain.hidden=false;gain.classList.remove('xp-gain-animation');void gain.offsetWidth;gain.classList.add('xp-gain-animation');clearTimeout(xpTimer);xpTimer=setTimeout(()=>gain.hidden=true,2800);}if(previous&&previous.id===p.id&&p.level>previous.level)celebrateLevel(previous.level,p.level)}
$('xp-hud').onclick=()=>{clearInspection();modal('sheet-panel');if(!$('sheet-panel').hidden){sheet();$('sheet-progression')?.scrollIntoView({block:'nearest'})}};
setupCustomNpcs({socket,scene:()=>scene(),onProfile:refreshPlayer,getPosition:()=>scene()?.me,onClose:()=>{$('dm-advanced-panel').hidden=false}});
let gearRequestPending=false,merchantRequestPending=false,merchantFeedback='',rollRequestPending=false;
function request(event,data){
 const managedRoll=['roll-check','dm-roll-check','ability-dice','dm-roll-for','species-field'].includes(event),checkRoll=event==='roll-check'||event==='dm-roll-check';
 const lock=managedRoll?rollControlReason(event,currentRollLocks()):'';
 if(lock){window.worldNotice?.(lock);sound('error');return}
 if(managedRoll&&rollRequestPending)return;
 const sheetTarget=checkRoll&&!$('sheet-panel').hidden?(dmSheet||profile)?.id:null;const checkViewEpoch=inspectionGuard.epoch();
 if(managedRoll)rollRequestPending=true;
 if(event==='equip-gear'){if(gearRequestPending)return;gearRequestPending=true}
 const baseGearCue=event==='equip-gear'?equipmentCue(gearInfo(data?.remove?equipmentFor(profile)[data.slot]:data?.key)):null;
 const gearCue=data?.remove&&baseGearCue?baseGearCue.replace('equip-','unequip-'):baseGearCue;
 if(event==='building-service'||event==='request-regional-check'){if(event==='building-service'){if(merchantRequestPending)return;merchantRequestPending=true;merchantFeedback='';data={priceMultiplier,taxFactor:window.realmTaxFactor(),...data};if(!$('service-panel').hidden)drawBuildingService()}const me=scene()?.me;if(me)socket.emit('move',{x:me.x,y:me.y,zone:me.zone,facing:me.facing,moving:false})}
 socket.timeout(4000).emit(event,data,(err,r)=>{if(managedRoll)rollRequestPending=false;if(event==='equip-gear')gearRequestPending=false;if(event==='building-service'){merchantRequestPending=false;if(!data?.expectedSite||data.expectedSite===merchantZone)merchantFeedback=err||r?.error?r?.error||'Request timed out. Check your balance before purchasing again.':r?.message||'';}if(err||r?.error){if(event==='building-service'&&!$('service-panel').hidden)drawBuildingService();show(r?.error||'Action timed out');sound('error');return}if(checkRoll&&sheetTarget&&inspectionGuard.epoch()===checkViewEpoch&&(dmSheet||profile)?.id===sheetTarget){clearInspection();$('sheet-panel').hidden=true;$('action-dropdown').hidden=true;$('character-toggle').setAttribute('aria-expanded','false');document.activeElement?.blur?.()}if(event==='ability-dice'){$('action-dropdown').hidden=true;$('character-toggle').setAttribute('aria-expanded','false');document.activeElement?.blur?.()}if(r?.profile)refreshPlayer(r.profile);else if(event==='building-service'&&!$('service-panel').hidden)drawBuildingService();if(r?.regionalRoll)$('service-panel').hidden=true;if(r?.message){const rarity=itemRarity(r?.gear||r?.item);sound(gearCue||(rarity&&rarity!=='common'?'loot-'+rarity:'join'));show(r.message);setTimeout(()=>{if(status.textContent===r.message)status.hidden=true},2400)}});
}
function updateKeyLabels(){const bindings=getBindings();$('character-portrait-toggle').title='Character sheet ('+labelKey(bindings.sheet)+')';document.querySelectorAll('[data-binding]').forEach(e=>e.textContent=labelKey(bindings[e.dataset.binding]));document.querySelectorAll('.action-key').forEach((e,i)=>e.textContent=labelKey(bindings['ability'+(i+1)])+'.')}
function drawKeybinds(){const el=$('keybind-list');el.replaceChildren();const current=getBindings();for(const [key,label] of Object.entries(KEY_LABELS)){const row=document.createElement('label');row.className='keybind-row';row.textContent=label;const select=document.createElement('select');select.name=key;for(const item of ALLOWED_KEYS)select.add(new Option(labelKey(item),item));select.value=current[key];row.append(select);el.append(row)}}
$('settings-open').onclick=()=>{$('dm-dropdown').hidden=true;$('dm-menu').setAttribute('aria-expanded','false');drawKeybinds();$('settings-message').textContent='';$('settings-panel').hidden=false};
$('settings-close').onclick=()=>{$('settings-panel').hidden=true};
$('keybind-form').onsubmit=e=>{e.preventDefault();if(!setBindings(Object.fromEntries(new FormData(e.target)))){$('settings-message').textContent='Each action needs a different key.';sound('error');return}updateKeyLabels();$('settings-message').textContent='Keybinds saved on this device.';sound('join')};
$('keybind-reset').onclick=()=>{setBindings(DEFAULT_KEYS);drawKeybinds();updateKeyLabels();$('settings-message').textContent='Default controls restored.';sound('join')};updateKeyLabels();
let atlasKey="",atlasQuest=null,atlasTown=null;
const canUseAtlasActions=()=>!!selfId&&campaignRollHost;
let teleportBoardState=null;
const atlasContext=setupAtlasContext({isDM:canUseAtlasActions,teleportReason:id=>teleportBlockReason(teleportBoardState,id),canQueue:id=>tabletop.canOpenEncounterAt(id),canEnvironment:id=>Array.from($('dm-env-scope').options).some(o=>o.value===id),canTownPlan:id=>!!zoneInfo(id)?.streetIdentity,canObjective:id=>!!zoneInfo(id)||id.startsWith('custom:'),perform:(action,location)=>openAtlasLocationTool(action,location)});
function openAtlasLocationTool(action,location){
 if(!canUseAtlasActions())return;
 const id=location.id;
 if(action==='town-plan'){showTownPlanAt(id);return}
 if(action==='objective'){if(!campaignObjectives.openAt(location)){window.worldNotice?.('This objective location is unavailable.');return}$('exploration-panel').hidden=true;$('custom-atlas-panel').hidden=true;return}
 if(action==='encounter'){
  if(!tabletop.openEncounterAt(id)){window.worldNotice?.('This encounter location is no longer available.');return}
  $('exploration-panel').hidden=true;$('custom-atlas-panel').hidden=true;return
 }
 $('exploration-panel').hidden=true;$('custom-atlas-panel').hidden=true;$('dm-advanced-open').click();let focus=null;
 if(action==='teleport'){
  const search=$('dm-teleport-search');if(id.startsWith('custom:')){search.value=id;renderTeleportDestinations()}else{$('dm-teleport-location').value=id;resetTeleport()}
  focus=$('dm-teleport-location');refreshTeleportAvailability();
 }else if(action==='rename'&&!id.startsWith('custom:')){
  focus=$('dm-rename-location');focus.value=id;focus.onchange();focus=$('dm-rename-name');
 }else if(action==='environment'){
  focus=$('dm-env-scope');if(Array.from(focus.options).some(o=>o.value===id)){focus.value=id;loadEnvironmentScope()}
 }
 if(focus){const control=focus;requestAnimationFrame(()=>{if($('dm-advanced-panel').hidden)return;control.closest('[data-tool-title]')?.scrollIntoView({block:'nearest',behavior:'instant'});if(!control.disabled)control.focus({preventScroll:true});else $('dm-teleport-search').focus({preventScroll:true})})}
}
const serviceWaypoint=setupServiceWaypoint({container:$('service-waypoint'),title:$('service-waypoint-title'),details:$('service-waypoint-direction'),close:$('service-waypoint-clear'),profile:()=>profile,current:()=>scene()?.me?.zone||profile?.zone,names:()=>window.realmLocations||{},active:()=>!!selfId&&!customExplorer.isActive(),position:()=>scene()?.me,scope:()=>socket.realm,storage:{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v),removeItem:k=>localStorage.removeItem(k)},notify:message=>window.worldNotice?.(message),onChange:()=>{atlasKey='';if(!$('exploration-panel').hidden)renderMap()}});
window.realmWaypointGate=()=>serviceWaypoint.getGate();
setInterval(()=>{if(serviceWaypoint.getTarget())serviceWaypoint.refresh()},300);
function pinService(id){if(serviceWaypoint.pin(id)){$('exploration-panel').hidden=true;sound('choose')}}
$('atlas-open').onclick=()=>{$('dm-dropdown').hidden=true;$('dm-menu').setAttribute('aria-expanded','false');openMap()};
$('realm-location-tag').onclick=e=>{if(!selfId||tabletop.isOpen())return;if($('exploration-panel').hidden&&$('custom-atlas-panel').hidden)dismissGameMenus();$('dm-dropdown').hidden=true;$('dm-menu').setAttribute('aria-expanded','false');openMap({keyboard:e?.detail===0})};

function showQuestLocation(id,label,kind='Quest'){const isCustom=id.startsWith('custom:');if(isCustom!==customExplorer.isActive()){window.worldNotice?.(isCustom?'Enter your published campaign world to view this destination.':'Return to the original realm to view this destination.');return}
 $('sheet-panel').hidden=true;if(isCustom){customExplorer.openAtlas({id,label,kind});return}showAtlasWorld();atlasQuest={id,label,kind};atlasKey='';$('exploration-panel').hidden=false;freshAtlasView({panel:atlasPanel,viewport:$('exploration-map'),zoom:atlasZoom,input:$('atlas-place-search'),resetSearch:resetAtlasSearch,render:renderMap,focus:false})}
const townJump=$('atlas-town-jump'),atlasPanel=$('exploration-panel');
const atlasZoom=setupAtlasZoom({viewport:$('exploration-map'),button:$('atlas-zoom'),hint:$('atlas-zoom-hint')});
function syncTownPlanJump(){
 const plan=$('local-town-plan');townJump.hidden=!plan;
 if(!plan)delete atlasPanel.dataset.localPlan;
 const local=!!plan&&atlasPanel.dataset.localPlan==='true';
 townJump.textContent=local?'World map':'Town plan';
 townJump.setAttribute('aria-label',local?'Return to world map':'Open local town plan');
 if(local){plan.open=true;const summary=plan.querySelector('summary');summary?.setAttribute('tabindex','-1');summary?.setAttribute('aria-disabled','true')}else if(plan){const summary=plan.querySelector('summary');summary?.removeAttribute('tabindex');summary?.removeAttribute('aria-disabled')}
}
function showAtlasWorld(){
 const wasRemote=!!atlasTown;atlasTown=null;delete atlasPanel.dataset.localPlan;atlasPanel.scrollTop=0;
 if(wasRemote&&!atlasPanel.hidden){atlasKey='';renderMap()}else syncTownPlanJump()
}
function showTownPlanAt(id){
 const current=scene()?.me?.zone||profile?.zone;
 if(!localTownPlan(profile,current,window.realmLocations||{},scene()?.me,canUseAtlasActions(),id))return;
 atlasTown=id;atlasPanel.dataset.localPlan='true';atlasPanel.hidden=false;atlasKey='';renderMap();atlasPanel.scrollTop=0;
}
townJump.onclick=()=>{
 const plan=$('local-town-plan');if(!plan)return;
 if(atlasPanel.dataset.localPlan==='true'){showAtlasWorld();return}
 atlasPanel.dataset.localPlan='true';plan.open=true;atlasPanel.scrollTop=0;syncTownPlanJump();
};
function openMap({keyboard=false}={}){atlasQuest=null;showAtlasWorld();if(customExplorer.isActive()){customExplorer.openAtlas(null,{keyboard});return}atlasKey="";modal('exploration-panel');const input=$('atlas-place-search');if(!$('exploration-panel').hidden){freshAtlasView({panel:atlasPanel,viewport:$('exploration-map'),zoom:atlasZoom,input,resetSearch:resetAtlasSearch,render:renderMap,focus:keyboard})}else input?.blur()}
function openPackUpgradeAtlas(){if(customExplorer.isActive()){window.worldNotice?.('Return to the original realm to find stable handlers.');return false}if(atlasPanel.hidden)openMap();return openKnownServiceSearch($('atlas-services'),'pack upgrades available')}
function renderMap(){const current=scene()?.me?.zone||profile?.zone,renamed=window.realmLocations||{},key=JSON.stringify([profile?.id,profile?.visited,profile?.seenLocations,profile?.packUpgradeDirectory,activityMapKey(profile),current,renamed,atlasQuest,atlasTown,serviceWaypoint.getTarget(),canUseAtlasActions()]);if(key===atlasKey)return;atlasKey=key;atlasContext.close();renderExploration($('exploration-map'),$('exploration-ledger'),$('exploration-detail'),profile,current,renamed,atlasQuest,$('atlas-services'),$('atlas-service-actions'),pinService,serviceWaypoint.getTarget(),canUseAtlasActions()?atlasContext.open:null,$('atlas-dm-selection'),scene()?.me,$('atlas-search'),atlasTown,showTownPlanAt,$('atlas-experiences'));syncTownPlanJump()}
function modal(id){dmInventory=null;clearInspection();if(id==='sheet-panel'||id==='inventory-panel')syncBattlePanels();for(const m of ['inventory-panel','sheet-panel','service-panel','camp-panel','sky-lens-panel','glass-mosaic-panel','monument-lore-panel','dm-party-panel','exploration-panel'])$(m).hidden=m!==id?true:!$(m).hidden;if($('inventory-panel').hidden&&gift.isOpen())gift.close();if(id==='inventory-panel'&&!$('inventory-panel').hidden){inventoryUI.resetSession();resetPanelScroll($('inventory-panel'),$('inventory-list'),$('equipment-panel'),$('inventory-items-column'))}}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>{ $(b.dataset.close).hidden=true;if(b.dataset.close==='exploration-panel')$('atlas-place-search').blur();if(['sheet-panel','dm-party-panel'].includes(b.dataset.close))clearInspection();if(b.dataset.close==='inventory-panel'){dmInventory=null;if(gift.isOpen())gift.close()}if(b.dataset.close==='dm-party-panel')$('dm-party-toggle').setAttribute('aria-expanded','false') });
$('inventory-toggle').onclick=()=>{modal('inventory-panel');inventory()};
function toggleCompanionPack(){if(!profile?.companion||profile.ghost||tabletop.isOpen())return;const panel=$('companion-panel');if(!panel.hidden){panel.hidden=true;return}dismissGameMenus();window.openCompanion?.({id:profile.companion.id})}
$('companion-pack-open').onclick=toggleCompanionPack;
$('sheet-toggle').onclick=()=>{dmSheet=null;modal('sheet-panel');sheet()};$('character-portrait-toggle').onclick=()=>{dmSheet=null;modal('sheet-panel');sheet()};
const gift=setupGift({socket,onProfile:refreshPlayer,onNotice:message=>window.worldNotice?.(message),onClose:()=>inventory()});
const inventoryUI=createInventoryView({list:$('inventory-list'),gold:$('gold'),slots:$('equipment-slots'),ac:$('equipment-ac'),search:$('inventory-search'),category:$('inventory-category'),clearSearch:$('inventory-clear-search'),resultCount:$('inventory-match-count'),request,drawPreview:(p,eq)=>{const ctx=$('equipment-preview').getContext('2d');ctx.clearRect(0,0,FRAME_W,FRAME_H);drawCharacter(ctx,RACES[p.race||0],'down',0);drawEquipment(ctx,eq,'down',0)}});
let dmInventory=null,inventoryRead=null;
function inventory(){const target=dmInventory?.character||profile;if(!target||gift.isOpen())return;
 $('inventory-panel').querySelector('header h2').textContent=dmInventory?'Inventory · '+target.name+' (view only)':'Inventory';
 $('give-item-open').hidden=!!dmInventory;$('companion-pack-open').hidden=!!dmInventory||!profile?.companion||!!profile.ghost||tabletop.isOpen();inventoryUI.render(target,{inspect:!!dmInventory})
}
function syncDMInventory(live){
 const view=dmInventory;if(!view||$('inventory-panel').hidden||!live||live.id!==view.character.id||!live.inspectionRevision||view.revision===live.inspectionRevision||inventoryRead===view)return;
 inventoryRead=view;socket.timeout(5000).emit('dm-character-sheet',{id:live.id},(err,r)=>{
  if(inventoryRead===view)inventoryRead=null;
  if(dmInventory!==view||$('inventory-panel').hidden||err||r?.character?.id!==live.id)return;
  view.character=r.character;view.revision=r.revision||live.inspectionRevision;inventory();const latest=dmRoster.find(p=>p.id===live.id);if(latest&&latest.inspectionRevision!==live.inspectionRevision)syncDMInventory(latest)
 })
}
function openInspectedInventory(p){
 if(!p||!dmSheet||dmSheet.id!==p.id||!campaignRollHost)return;
 const revision=dmInspectionRevision;modal('inventory-panel');dmInventory={character:p,revision};inventory();
 const live=dmRoster.find(q=>q.id===p.id);if(live)syncDMInventory(live)
}
let campaignRollLock=false,campaignRollHost=false;window.realmPersonalDiceLocked=()=>!!profile?.diceLocked;window.realmDiceLocked=()=>window.realmPersonalDiceLocked()||(campaignRollLock&&!campaignRollHost);window.realmGlobalRollLock=()=>campaignRollLock&&!campaignRollHost;window.realmChecksLocked=()=>!!profile?.checkLocked;window.realmGold=()=>profile?.gold||0;window.realmInventory=()=>({...profile?.inventory});
function currentRollLocks(){return rollControlLocks({global:window.realmGlobalRollLock?.(),dice:profile?.diceLocked,checks:profile?.checkLocked})}
const revealedCustom=new Set();let miniKey='';
function renderCustomMini(p){const list=listAbilities(p),lock=currentRollLocks().free,key=JSON.stringify([list,p.abilities,p.proficiency,lock]);if(key===miniKey)return;miniKey=key;const actions=$('actions');actions.querySelectorAll('.mini-custom-ability').forEach(x=>x.remove());for(const a of list){const row=document.createElement('div');row.className='mini-custom-ability';const title=createButton(a.name,()=>{detail.hidden=!detail.hidden;if(!detail.hidden){revealedCustom.add(a.id);if(!currentRollLocks().free)request('ability-dice',{abilityId:a.id})}else revealedCustom.delete(a.id)});title.className='mini-ability-title';const detail=document.createElement('div');detail.className='mini-ability-detail';detail.hidden=!revealedCustom.has(a.id);const prof=abilityProfile(p,a.id);const desc=document.createElement('p');desc.textContent=a.description;const meta=document.createElement('strong');meta.textContent=abilityDamageLabel(a,prof)+' · '+a.range+' ft';const note=document.createElement('small');note.textContent=lock||'Roll preview outside combat';const again=createButton('Roll again',()=>request('ability-dice',{abilityId:a.id}));again.disabled=!!lock;again.title=lock;detail.append(desc,meta,note,again);row.append(title,detail);actions.append(row)}}
let dmSheet=null,dmInspectionTicket=null;const inspectionGuard=createInspectionGuard();
let dmInspectionRevision='',dmInspectionRead=null,dmInspectionPending=null;
const inspectionNote=$('inspection-refresh-note'),inspectionMessage=$('inspection-refresh-text'),inspectionRefresh=$('inspection-refresh-now');
function hideInspectionNotice(){inspectionNote.hidden=true;dmInspectionPending=null}
function clearInspection(){inspectionGuard.cancel();dmSheet=null;dmInspectionTicket=null;dmInspectionRevision='';dmInspectionRead=null;hideInspectionNotice()}
function showInspectionNotice(message,label){inspectionMessage.textContent=message;inspectionRefresh.textContent=label;inspectionNote.hidden=false}
for(const event of ['input','change'])$('sheet-content').addEventListener(event,e=>{if(dmSheet&&e.target?.matches('input,select,textarea'))$('sheet-content').dataset.inspectionDraft='true'});
inspectionRefresh.onclick=()=>{
 if(!dmSheet||$('sheet-panel').hidden)return;
 if(dmInspectionPending){dmSheet=dmInspectionPending;hideInspectionNotice();sheet();return}
 dmInspectionRevision='';const live=dmRoster.find(p=>p.id===dmSheet.id);if(live)syncDMInspection(live)
};
function syncDMInspection(live){
 if(!dmSheet||live.id!==dmSheet.id||$('sheet-panel').hidden)return;
 dmSheet={...dmSheet,hp:live.hp,maxHp:live.maxHp,tempHp:live.tempHp,restStatus:live.restStatus||dmSheet.restStatus};if(dmInspectionPending)dmInspectionPending={...dmInspectionPending,hp:live.hp,maxHp:live.maxHp,tempHp:live.tempHp,restStatus:live.restStatus||dmInspectionPending.restStatus};refreshInspectedVitals($('sheet-content'),dmSheet);
 const revision=live.inspectionRevision,ticket=dmInspectionTicket;
 if(!revision||revision===dmInspectionRevision||dmInspectionRead)return;
 const read={ticket,revision};dmInspectionRead=read;
 socket.timeout(5000).emit('dm-character-sheet',{id:live.id},(err,r)=>{
  if(dmInspectionRead!==read||!inspectionGuard.current(ticket,dmSheet?.id,!$('sheet-panel').hidden))return;
  dmInspectionRead=null;
  if(err||r?.error||r?.character?.id!==live.id){dmInspectionRevision=revision;showInspectionNotice('Could not refresh this character.','Try again');return}
  const latest=dmRoster.find(p=>p.id===live.id);
  if(latest?.inspectionRevision&&r.revision!==latest.inspectionRevision){syncDMInspection(latest);return}
  dmInspectionRevision=r.revision||revision;
  const char=r.character,box=$('sheet-content'),changed=inspectionStructureKey(dmSheet)!==inspectionStructureKey(char);
  if(changed&&hasInspectionDraft(box)){
   dmInspectionPending=char;
   // Health and inventory data are safe to patch without replacing a draft; do not
   // change the base ability values that an existing edit is compared against.
   dmSheet={...dmSheet,hp:char.hp,maxHp:char.maxHp,tempHp:char.tempHp,gold:char.gold,inventory:char.inventory,hunger:char.hunger,maxHunger:char.maxHunger,restStatus:char.restStatus||dmSheet.restStatus};
   refreshInspectedProfile(box,dmSheet);
   showInspectionNotice('Character stats changed. Your unsaved edits are still here.','Refresh (discard draft)');
   return
  }
  dmSheet=char;hideInspectionNotice();
  if(changed)sheet(true);else refreshInspectedProfile(box,char)
 })
}
function sheet(liveRefresh=false){
 const p=dmSheet||profile;if(!p)return;const isDM=!!dmSheet,ticket=dmInspectionTicket;
 const current=()=>isDM&&inspectionGuard.current(ticket,dmSheet?.id,!$('sheet-panel').hidden);
 function dmResponse(error,r,failure,success,statusId){
  if(!current())return;
  if(error||r?.error){const line=statusId&&$(statusId);if(line)line.textContent=r?.error||failure;if(!line||!line.getClientRects().length)window.worldNotice?.(r?.error||failure);sound('error');return}
  if(r?.character?.id!==p.id)return;dmSheet=r.character;dmInspectionRevision=r.revision||'';hideInspectionNotice();sheet();const line=statusId&&$(statusId);if(line)line.textContent=success||r.message||'Saved.';sound('join');const live=dmRoster.find(q=>q.id===p.id);if(live)syncDMInspection(live)
 }
 renderCharacterSheet($('sheet-content'),p,{
  liveRefresh,dm:isDM,request,cast,showQuestLocation:isDM?null:showQuestLocation,
  renderRest:(box,character,flag)=>partyRest.render(box,character,flag,result=>{if(current()&&result?.id===p.id){dmSheet={...dmSheet,...result};refreshInspectedProfile($('sheet-content'),dmSheet);const live=dmRoster.find(q=>q.id===p.id);if(live)syncDMInspection(live)}}),
  rollMaim:(pendingId,done)=>socket.timeout(6000).emit('maim-action',{action:'roll',id:p.id,pendingId},(error,r)=>{done();dmResponse(error,r,'Unable to roll Maim. Reopen the character sheet.')}),
  clearMaim:effectId=>socket.timeout(6000).emit('dm-maim',{action:'clear',id:p.id,effectId},(error,r)=>dmResponse(error,r,'Could not remove the lingering effect.')),
  loadQuests:done=>socket.timeout(5000).emit(isDM?'dm-quest-journal':'quest-journal',isDM?{id:p.id}:{},(err,r)=>done(err?'Quest journal timed out.':r?.error||null,r?.quests)),
  skillChange:(skill,training)=>socket.timeout(6000).emit('dm-character',{id:p.id,action:'skill-training',skill,training},(error,r)=>dmResponse(error,r,'Unable to save training.',null,'sheet-skill-status')),
  abilityChange:(action,ability,abilityId)=>socket.timeout(6000).emit('dm-ability',{id:p.id,action,ability,abilityId},(error,r)=>dmResponse(error,r,'Unable to save.',null,'ability-edit-result')),
  inventory:()=>{if(isDM){if(dmSheet)openInspectedInventory(dmSheet)}else{modal('inventory-panel');inventory()}},
  save:scores=>socket.timeout(6000).emit('dm-character',{id:p.id,action:'abilities',scores,expectedScores:p.abilities},(error,r)=>dmResponse(error,r,'Could not save. Try again.','Saved. Character scores and derived stats updated.','sheet-dm-result'))
 });
 if(isDM)renderSheetPendingCheck();
}
function openDMCharacter(player){
 const ticket=inspectionGuard.start(player.id);
 $('dm-party-status').textContent='Loading character…';
 socket.timeout(5000).emit('dm-character-sheet',{id:player.id},(error,r)=>{
  if(!inspectionGuard.current(ticket,player.id,!$('dm-party-panel').hidden&&!$('dm-party-list').hidden&&!$('dm-party-toggle').hidden))return;
  if(error||r?.character?.id!==player.id){$('dm-party-status').textContent=r?.error||'Could not load character.';return}
  modal('sheet-panel');dmSheet=r.character;dmInspectionTicket=inspectionGuard.start(player.id);dmInspectionRevision=r.revision||'';sheet();$('dm-party-toggle').setAttribute('aria-expanded','false');const live=dmRoster.find(p=>p.id===player.id);if(live)syncDMInspection(live)
 });
}
let dmRoster=[],dmRosterKey='',dmBusy=false;
window.playerSpeedFactor=()=>profile?.maim?.modifiers?.speedFactor||1;
const maimUI=setupMaim(socket,{onProfile:refreshPlayer,onOpen:()=>{$('dm-advanced-panel').hidden=true},onClose:()=>{$('dm-advanced-panel').hidden=false},log});
const customExplorer=setupCustomExplorer({socket,getProfile:()=>profile,onProfile:refreshPlayer,onOpen:()=>{serviceWaypoint.refresh();dismissGameMenus();$('dm-dropdown').hidden=true;$('dm-menu').setAttribute('aria-expanded','false');scene()?.input?.keyboard?.resetKeys?.()},onClose:()=>{serviceWaypoint.refresh();const current=scene()?.me?.zone||profile?.zone;setRealmLocationTag(window.realmLocations?.[current]||zoneInfo(current)?.name);scene()?.input?.keyboard?.resetKeys?.();if(scene())scene().lastSent=''},joined:()=>!!selfId,getHeld:()=>held,reduced,dmAtlasContext:atlasContext.open,isDM:canUseAtlasActions});
const campaignObjectives=setupCampaignObjectives({socket,onOpen:()=>{$('dm-advanced-panel').hidden=true},onClose:fromMap=>{if(!fromMap)$('dm-advanced-panel').hidden=false}});
const partyRest=setupPartyRest(socket,{onProfile:refreshPlayer,notice:message=>window.worldNotice?.(message),onRefreshSheet:()=>{if(!$('sheet-panel').hidden&&!dmSheet)sheet(true)}});
const partyRewards=setupPartyRewards({socket,onOpen:()=>{$('dm-advanced-panel').hidden=true},onClose:()=>{$('dm-advanced-panel').hidden=false}});
setupPlacementCaches(socket,refreshPlayer);
const worldDraft=setupWorldDraft({socket,onOpen:()=>{$('dm-advanced-panel').hidden=true},onClose:()=>{$('dm-advanced-panel').hidden=false}});
const worldSnapshots=setupWorldSnapshots({socket,onOpen:()=>{$('dm-advanced-panel').hidden=true},onClose:()=>{loadEnvironmentScope();$('dm-advanced-panel').hidden=false}});
const possession=setupPossession({socket,self:()=>selfId,names:()=>renamedLocations||{},onOpen:()=>{$('dm-advanced-panel').hidden=true},onClose:()=>{loadEnvironmentScope();$('dm-advanced-panel').hidden=false}});
const spectator=setupSpectator({socket,self:()=>selfId,roster:()=>dmRoster,names:()=>renamedLocations||{},onOpen:()=>{$('dm-advanced-panel').hidden=true;$('dm-party-panel').hidden=true;$('dm-party-toggle').setAttribute('aria-expanded','false')},onClose:()=>{loadEnvironmentScope();$('dm-advanced-panel').hidden=false}});
setupTriggers({socket,self:()=>selfId,roster:()=>dmRoster,names:()=>renamedLocations||{},onOpen:()=>{$('dm-advanced-panel').hidden=true},onClose:()=>{loadEnvironmentScope();$('dm-advanced-panel').hidden=false}});
const whispers=setupWhispers({socket,self:()=>selfId,roster:()=>dmRoster,show:()=>{for(const id of ['dm-dropdown','dm-party-panel','inventory-panel','sheet-panel','service-panel','exploration-panel'])$(id).hidden=true;$('dm-menu').setAttribute('aria-expanded','false');$('dm-party-toggle').setAttribute('aria-expanded','false')}});
$('dm-roster-bar').onclick=()=>{const list=$('dm-party-list');list.hidden=!list.hidden;$('dm-roster-bar').setAttribute('aria-expanded',String(!list.hidden));if(!list.hidden)drawDMParty()};
function sendPendingCheck(event,id,requestId,done){
 socket.timeout(5000).emit(event,{id,requestId},(err,r)=>{const error=err?'Connection timed out.':r?.error||null;done(error,r?.message);if(!error)sound('choose');else sound('error')});
}
function renderSheetPendingCheck(){
 const player=dmRoster.find(p=>p.id===dmSheet?.id),slot=$('sheet-pending-check');if(slot&&player)renderPendingCheck(slot,player,sendPendingCheck);
}
function locateDMPlayer(player){
 if(!canUseAtlasActions())return;
 const live=dmRoster.find(p=>p.id===player.id);
 if(!live?.locationId)return;
 const isCustom=live.locationId.startsWith('custom:');
 if(isCustom!==customExplorer.isActive()){window.worldNotice?.(isCustom?'Enter the published campaign world to view this player location.':'Return to the original realm to view this player location.');return}
 $('dm-party-panel').hidden=true;$('dm-party-toggle').setAttribute('aria-expanded','false');$('dm-dropdown').hidden=true;$('dm-menu').setAttribute('aria-expanded','false');
 showQuestLocation(live.locationId,live.name+' · '+live.location,live.active?'Player location':'Last known player location');
}
const dmPartyUI=createDMRoster({list:$('dm-party-list'),bar:$('dm-roster-bar'),status:$('dm-party-status'),getSelf:()=>selfId,openCharacter:openDMCharacter,whisper:id=>whispers.open(id),watch:id=>spectator.open(id),locate:locateDMPlayer,adjust:dmAdjust,pendingSend:sendPendingCheck,taxed:player=>activeBigotTax(player,realmNow(socket))!==1});
function drawDMParty(){dmPartyUI.render(dmRoster,dmBusy)}
function dmAdjust(data){if(dmBusy)return;const before=dmRoster.find(p=>p.id===data.id);dmBusy=true;drawDMParty();$('dm-party-status').textContent='Updating…';socket.timeout(5000).emit('dm-character',data,(err,r)=>{dmBusy=false;$('dm-party-status').textContent=err?'Adjustment timed out':r?.error||r?.message||'Updated';if(!err&&!r?.error&&data.action==='clear-conduct-tax'){const target=dmRoster.find(p=>p.id===data.id);if(target)delete target.bigotTaxUntil}drawDMParty();if(!err&&!r?.error&&data.action==='level'){if(before?.id!==selfId&&r.character)celebrateLevel(before?.level,r.character.level,r.character.name);return}sound(err||r?.error?'error':'join')})}
$('dm-party-toggle').onclick=()=>{modal('dm-party-panel');$('dm-party-toggle').setAttribute('aria-expanded',String(!$('dm-party-panel').hidden));if(!$('dm-party-panel').hidden){$('dm-price-controls').hidden=true;$('dm-price-toggle').setAttribute('aria-expanded','false');$('dm-party-list').hidden=true;$('dm-roster-bar').setAttribute('aria-expanded','false');drawDMParty();revealPendingRulings($('dm-party-toggle'),$('dm-roll-rulings'))}};
let renamedLocations={};window.realmLocations=renamedLocations;
let customTeleportLocations=[];
function renderTeleportDestinations(){
 const select=$('dm-teleport-location'),query=$('dm-teleport-search').value,previous=select.value;
 const destinations=worldLocations().map(loc=>({id:loc.id,label:renamedLocations[loc.id]||loc.name,original:loc.name,group:loc.kind})).concat(customTeleportLocations);
 const {matches,value}=teleportDestinationSelection(destinations,query,previous);select.replaceChildren();const groups=new Map();
 for(const loc of matches){if(!groups.has(loc.group)){const group=document.createElement('optgroup');group.label=loc.group;groups.set(loc.group,group);select.append(group)}groups.get(loc.group).append(new Option(loc.label,loc.id))}
 if(matches.length){select.value=value;select.disabled=false;}else{select.append(new Option('No matching destinations',''));select.disabled=true}
 $('dm-teleport-matches').dataset.count=query.trim()?matches.length+' / '+destinations.length+' destinations':'';
 refreshTeleportAvailability();
 if(previous!==select.value)resetTeleport();
}
function populateLocationSelectors(){
 const select=$('dm-rename-location'),previous=select.value;select.replaceChildren();const groups=new Map();
 for(const loc of worldLocations()){if(!groups.has(loc.kind)){const group=document.createElement('optgroup');group.label=loc.kind;groups.set(loc.kind,group);select.append(group)}groups.get(loc.kind).append(new Option(renamedLocations[loc.id]||loc.name,loc.id))}
 if([...select.options].some(o=>o.value===previous))select.value=previous;
 $('dm-rename-name').value=renamedLocations[select.value]||'';
 renderTeleportDestinations();
}
socket.on('world-locations',names=>{renamedLocations=names||{};window.realmLocations=renamedLocations;populateLocationSelectors();scene()?.updateLocationNames?.(renamedLocations);serviceWaypoint.refresh();if(!$('exploration-panel').hidden)renderMap()});
$('dm-rename-location').onchange=()=>{$('dm-rename-name').value=renamedLocations[$('dm-rename-location').value]||''};
function advancedRequest(event,data){socket.timeout(5000).emit(event,data,(err,r)=>{if(err||r?.error){$('dm-advanced-status').textContent=r?.error||'Connection timed out';sound('error');return}$('dm-advanced-status').textContent=r.message||'Updated';sound('join')})}
$('dm-rename-save').onclick=()=>advancedRequest('dm-location-name',{zone:$('dm-rename-location').value,name:$('dm-rename-name').value});
let teleportConfirm=null,teleportTimer=null,teleportRevision=null;
function fetchTeleportLocations(){socket.timeout(5000).emit('dm-teleport-locations',{},(err,r)=>{if(err||r?.error||$('dm-advanced-panel').hidden)return;teleportRevision=r.revision||null;customTeleportLocations=(r.locations||[]).map(loc=>({id:loc.id,label:loc.name.replace(/^Custom · /,''),original:loc.name,group:'Published campaign world'}));renderTeleportDestinations()})}
function refreshTeleportAvailability(){const select=$('dm-teleport-location'),button=$('dm-teleport'),reason=teleportBlockReason(teleportBoardState,select.value),help=$('dm-teleport-matches');button.disabled=select.disabled||!select.value||!!reason;button.title=reason;if(button.disabled&&teleportConfirm)resetTeleport();const hint=[help.dataset.count||'',reason].filter(Boolean).join(' · ');if(help.textContent!==hint)help.textContent=hint}
function resetTeleport(){teleportConfirm=null;$('dm-teleport').textContent='Teleport party';clearTimeout(teleportTimer);const status=$('dm-advanced-status');if(status.textContent.startsWith('This moves the selected party'))status.textContent=''}
$('dm-teleport-search').oninput=()=>{resetTeleport();renderTeleportDestinations();$('dm-advanced-status').textContent=''};
$('dm-teleport-location').onchange=()=>{resetTeleport();refreshTeleportAvailability()};$('dm-teleport-scope').onchange=resetTeleport;
$('dm-teleport').onclick=()=>{const zone=$('dm-teleport-location').value,scope=$('dm-teleport-scope').value,key=zone+':'+scope;if(!zone||$('dm-teleport-location').disabled||teleportBlockReason(teleportBoardState,zone))return;if(teleportConfirm!==key){teleportConfirm=key;$('dm-teleport').textContent='Confirm teleport';$('dm-advanced-status').textContent='This moves the selected party to '+$('dm-teleport-location').selectedOptions[0].textContent+'. Click again to confirm.';teleportTimer=setTimeout(resetTeleport,15000);return}resetTeleport();advancedRequest('dm-teleport',{zone,scope,...(zone.startsWith('custom:')?{revision:teleportRevision}:{})})};
socket.on('custom-world-teleport',data=>{if(tabletop.isOpen())tabletop.close();$('dm-advanced-panel').hidden=true;window.worldNotice?.('Party teleported to '+data.location)});
socket.on('world-teleport',data=>{if(!data?.zone||!zoneInfo(data.zone))return;if(tabletop.isOpen())tabletop.close();scene()?.remoteTeleport?.(data);resetAtlasSearch($('atlas-place-search'));serviceWaypoint.refresh();if(!$('exploration-panel').hidden)renderMap();window.worldNotice?.('Party teleported to '+(renamedLocations[data.zone]||zoneInfo(data.zone).name));$('dm-advanced-panel').hidden=true});
populateLocationSelectors();
$('dm-price-toggle').onclick=()=>{const box=$('dm-price-controls');box.hidden=!box.hidden;$('dm-price-toggle').setAttribute('aria-expanded',String(!box.hidden))};
$('dm-price-apply').onclick=()=>{const value=Number($('dm-price-multiplier').value);if(!validPriceMultiplier(value)){$('dm-party-status').textContent='Enter a multiplier from 0.1 to 10.';sound('error');return}socket.timeout(5000).emit('dm-price-multiplier',{value},(err,r)=>{$('dm-party-status').textContent=err?'Price update timed out.':r?.error||(r?.message||'Prices updated.')+(value<.5?' Prices below 0.5× can make resale profitable.':'');sound(err||r?.error?'error':'join')})};
$('dm-simple-advanced').onclick=()=>{$('dm-party-panel').hidden=true;$('dm-party-toggle').setAttribute('aria-expanded','false');$('dm-advanced-open').click()};
const dmToolFinder=setupDMToolFinder($('dm-advanced-panel'));
$('dm-advanced-open').onclick=()=>{$('dm-teleport-search').value='';populateLocationSelectors();resetTeleport();fetchTeleportLocations();$('dm-env-scope').value='';loadEnvironmentScope();$('dm-dropdown').hidden=true;$('dm-menu').setAttribute('aria-expanded','false');$('dm-advanced-panel').hidden=false;dmToolFinder.reset();$('dm-rest-tools').open=false;$('dm-advanced-status').textContent=''};
$('dm-advanced-close').onclick=()=>{$('dm-advanced-panel').hidden=true};
const toggleGhost=()=>socket.timeout(5000).emit('dm-ghost',{enabled:!profile?.ghost},(err,r)=>{if(err||r?.error){$('dm-advanced-status').textContent=$('dm-party-status').textContent=r?.error||'Connection timed out';sound('error');return}if(r.profile)refreshPlayer(r.profile);$('dm-advanced-status').textContent=$('dm-party-status').textContent=r.message;sound('join')});$('dm-ghost-toggle').onclick=$('dm-ghost-quick').onclick=toggleGhost;
const envKeys=['time','weather','intensity','light','ambient','volume'],numbers=['intensity','light','volume'];
function fillEnvironment(value){for(const k of envKeys){$('dm-env-'+k).value=value[k];if(numbers.includes(k))$('dm-env-'+k+'-out').textContent=value[k]+'%'}}
for(const k of numbers)$('dm-env-'+k).oninput=()=>{$('dm-env-'+k+'-out').textContent=$('dm-env-'+k).value+'%'};
let envEditor={global:DEFAULT_ENVIRONMENT,overrides:{},revision:null},envSitesKey='';
const envScope=$('dm-env-scope');
function describeEnvironmentScope(){
 const site=envScope.value,has=!!envEditor.overrides[site];
 $('dm-env-scope-detail').textContent=site?(has?'This location has its own weather, lighting and ambience.':'This location currently follows campaign defaults.'):'Specific locations may override these defaults.';
 $('dm-env-clear').hidden=!site||!has;$('dm-env-save').textContent=site?'Apply to location':'Apply to campaign';
}
function loadEnvironmentScope(){fillEnvironment(envEditor.overrides[envScope.value]||envEditor.global);describeEnvironmentScope()}
function receiveEnvironmentEditor(value,sites){
 if(!value)return;envEditor=value;const key=JSON.stringify(sites||[]);
 if(key!==envSitesKey){const selected=envScope.value;envSitesKey=key;envScope.replaceChildren(new Option('All locations (default)',''),...(sites||[]).map(v=>new Option(v.name,v.id)));envScope.value=(sites||[]).some(v=>v.id===selected)?selected:'';if(selected!==envScope.value)loadEnvironmentScope()}
 describeEnvironmentScope();
}
envScope.onchange=loadEnvironmentScope;
$('dm-env-reset').onclick=()=>fillEnvironment(DEFAULT_ENVIRONMENT);
function saveEnvironment(clear=false){
 const siteId=envScope.value||null,payload={...Object.fromEntries(envKeys.map(k=>[k,numbers.includes(k)?Number($('dm-env-'+k).value):$('dm-env-'+k).value])),siteId,worldRevision:envEditor.revision,...(clear?{action:'clear'}:{})};
 socket.timeout(5000).emit('dm-environment',payload,(err,r)=>{if(err||r?.error){$('dm-advanced-status').textContent=r?.error||'Could not update environment.';sound('error');return}if(r.environmentEditor)envEditor=r.environmentEditor;setEnvironment(r.environment);loadEnvironmentScope();$('dm-advanced-status').textContent=r.message;sound('join')})
}
$('dm-env-save').onclick=()=>saveEnvironment();$('dm-env-clear').onclick=()=>saveEnvironment(true);
let environmentKey='';
let suspensefulDice=false;function showSuspense(enabled){suspensefulDice=!!enabled;const btn=$('dm-suspense-quick');btn.textContent='Suspenseful Dice · '+(enabled?'On':'Off');btn.setAttribute('aria-pressed',String(!!enabled))}
$('dm-suspense-quick').onclick=()=>socket.timeout(5000).emit('dm-suspenseful-dice',{enabled:!suspensefulDice},(err,r)=>{if(err||r?.error){$('dm-party-status').textContent=r?.error||'Connection timed out';sound('error');return}showSuspense(r.enabled);$('dm-party-status').textContent=r.message;sound('join')});
function showRollLock(enabled,host){
 const was=campaignRollLock&&!campaignRollHost,wasHost=campaignRollHost;campaignRollLock=!!enabled;campaignRollHost=!!host;if(wasHost!==campaignRollHost){atlasContext.close();if(!$('exploration-panel').hidden)renderMap();customExplorer.refreshAtlasDM?.()}
 for(const id of ['dm-roll-lock-quick','dm-roll-lock-board']){const btn=$(id);btn.textContent='DM-only rolls · '+(enabled?'On':'Off');btn.setAttribute('aria-pressed',String(!!enabled))}
 if(was!==window.realmGlobalRollLock()){if(profile)renderCustomMini(profile);if(!$('service-panel').hidden)drawBuildingService();maimUI.refresh(profile);if(!$('sheet-panel').hidden&&!dmSheet)sheet()}
}
let rollLockPending=false;
for(const id of ['dm-roll-lock-quick','dm-roll-lock-board'])$(id).onclick=()=>{
 if(rollLockPending||!campaignRollHost)return;rollLockPending=true;
 for(const key of ['dm-roll-lock-quick','dm-roll-lock-board'])$(key).disabled=true;
 socket.timeout(5000).emit('dm-only-rolls',{enabled:!campaignRollLock},(err,r)=>{rollLockPending=false;
 for(const key of ['dm-roll-lock-quick','dm-roll-lock-board'])$(key).disabled=false;
 if(err||r?.error){$('dm-party-status').textContent=r?.error||'Could not update roll permissions.';window.worldNotice?.(r?.error||'Could not update roll permissions.');sound('error');return}
 showRollLock(r.enabled,true);$('dm-party-status').textContent=r.message;window.worldNotice?.(r.message);sound('join')})
};
socket.on('board-state',state=>{teleportBoardState=state;refreshTeleportAvailability();showRollLock(state.dmOnlyRolls,state.dm===true&&(!state.campaign||state.campaign.role==='host'));const nextPrice=validPriceMultiplier(state.priceMultiplier)?state.priceMultiplier:1;if(nextPrice!==priceMultiplier){priceMultiplier=nextPrice;if(!$('service-panel').hidden)drawBuildingService()}$('dm-price-toggle').textContent='Price multiplier · '+priceMultiplier+'×';if(document.activeElement!==$('dm-price-multiplier'))$('dm-price-multiplier').value=String(priceMultiplier);const keyEnv=JSON.stringify(environmentFor(state.environment));if(keyEnv!==environmentKey){environmentKey=keyEnv;setEnvironment(state.environment)}receiveEnvironmentEditor(state.environmentEditor,state.encounter?.rallySites);showSuspense(state.suspensefulDice);const host=state.dm===true&&(!state.campaign||state.campaign.role==='host');$('dm-party-toggle').hidden=!host;$('dm-advanced-open').hidden=!host;if(!host){$('dm-advanced-panel').hidden=true;if(dmSheet){clearInspection();$('sheet-panel').hidden=true}}if(!host){if(dmInventory){dmInventory=null;$('inventory-panel').hidden=true}$('dm-party-panel').hidden=true;dmRoster=[];dmRosterKey='';drawDMParty();return}const players=Array.isArray(state.partyRoster)?state.partyRoster:[];const key=JSON.stringify(players);if(key!==dmRosterKey){dmRoster=players;dmRosterKey=key;if(!$('dm-party-panel').hidden)drawDMParty();if(dmSheet&&!$('sheet-panel').hidden){const live=dmRoster.find(p=>p.id===dmSheet.id);if(live)syncDMInspection(live);renderSheetPendingCheck()}if(dmInventory&&!$('inventory-panel').hidden){const live=dmRoster.find(p=>p.id===dmInventory.character.id);if(live)syncDMInventory(live)}}});
socket.on('dm-character-notice',d=>{if(d?.message&&!['dice-lock','check-lock'].includes(d.action))log(d.message,true)});
socket.on('regional-activity-notice',d=>{if(d?.message){$('service-panel').hidden=true;window.worldNotice?.(d.message);sound('choose')}});
socket.on('progression-notice',d=>{if(d?.message)log(d.message,true)});
socket.on('campaign-objective-notice',d=>{if(d?.message){window.worldNotice?.(d.message);sound('join');if(!$('sheet-panel').hidden&&!dmSheet)sheet()}});
socket.on('dm-party-reward-notice',d=>{if(!d?.message)return;window.worldNotice?.(d.message);const highest=highestItemRarity(Object.entries(d.rewards||{}).filter(([,n])=>n>0).map(([key])=>key));sound(d.mode==='grant'&&highest!=='common'?'loot-'+highest:'join')});
function drawCamp(){
 const body=$('camp-recipes');body.replaceChildren();for(const r of cookingOptions(profile||{})){const row=document.createElement('div');row.className='item-row camp-recipe';const info=document.createElement('div');info.append(itemDisclosure(r.result,r.name,'camp:'+r.key));if(r.zone){const badge=document.createElement('small');badge.className='camp-local';badge.textContent='Local specialty';info.append(badge)}const ingredients=document.createElement('small');ingredients.textContent=Object.entries(r.ingredients).map(([key,n])=>n+' × '+(ITEMS[key]?.name||key)).join(' + ');info.append(ingredients);const cook=createButton(ITEMS[r.result]?.dice&&!ITEMS[r.result]?.food?'Brew':'Cook',()=>{cook.disabled=true;socket.timeout(5000).emit('camp-cook',{recipe:r.key},(err,result)=>{if(err||result?.error){$('camp-status').textContent=result?.error||'Try again.';sound('error');cook.disabled=false;return}refreshPlayer(result.profile);$('camp-status').textContent=result.message;sound(itemRarity(r.result)==='common'?'camp-cook':'loot-'+itemRarity(r.result))})});cook.disabled=!r.canCook;row.append(info,cook);body.append(row)}
}
window.openCamp=()=>{drawCamp();$('camp-status').textContent='';modal('camp-panel')};
window.closeCamp=()=>{$('camp-panel').hidden=true};
const skyLensUI=setupSkyLens({panel:$('sky-lens-panel'),targetCanvas:$('sky-lens-reference'),currentCanvas:$('sky-lens-current'),controls:$('sky-lens-controls'),status:$('sky-lens-status'),submit:$('sky-lens-submit'),profile:()=>profile,open:()=>modal('sky-lens-panel'),send:(rings,cb)=>socket.timeout(5000).emit('sky-lens',{rings},cb),sound,onProfile:refreshPlayer});
window.openSkyLens=()=>skyLensUI.open();window.closeSkyLens=()=>skyLensUI.close();window.skyLensRecorded=()=>!!profile?.skyLensSolved;
const glassUI=setupGlassMosaic({panel:$('glass-mosaic-panel'),reference:$('glass-reference'),board:$('glass-board'),status:$('glass-status'),submit:$('glass-submit'),profile:()=>profile,open:()=>modal('glass-mosaic-panel'),send:(tiles,cb)=>socket.timeout(5000).emit('glass-mosaic',{tiles},cb),sound,onProfile:refreshPlayer});
window.openGlassMosaic=()=>glassUI.open();window.closeGlassMosaic=()=>glassUI.close();window.glassMosaicRecorded=()=>!!profile?.glassMosaicSolved;

let merchantQuantity=1,merchantZone='',merchantTab='',merchantQuery='',merchantTabKey='';
function resetMerchantBrowser(){merchantTab='';merchantQuery='';merchantTabKey='';$('merchant-search').value='';resetPanelScroll($('service-panel'),$('service-content'))}
$('merchant-search').oninput=()=>{merchantQuery=$('merchant-search').value;$('service-content').scrollTop=0;drawBuildingService()};
$('merchant-clear-search').onclick=()=>{$('merchant-search').value='';merchantQuery='';$('service-content').scrollTop=0;drawBuildingService();$('merchant-search').focus()};
function drawMerchantBrowser(catalog){
 const view=merchantView(catalog,merchantTab,merchantQuery);merchantTab=view.active;
 const key=JSON.stringify([view.active,catalog.tabs]);
 if(merchantTabKey!==key){merchantTabKey=key;$('merchant-tabs').replaceChildren();for(const tab of catalog.tabs){const b=createButton(tab.label+' · '+tab.count,()=>{merchantTab=tab.key;merchantQuery='';$('merchant-search').value='';$('service-content').scrollTop=0;drawBuildingService()});b.setAttribute('aria-pressed',String(tab.key===view.active));b.classList.toggle('active',tab.key===view.active);$('merchant-tabs').append(b)}}
 $('merchant-tabs').hidden=catalog.tabs.length<2;
 $('merchant-search').placeholder={buy:'Search stock…',craft:'Search crafts…',services:'Search services…',sell:'Search your items…'}[view.active]||'Search…';
 $('merchant-clear-search').hidden=!merchantQuery;
 $('merchant-matches').textContent=merchantQuery?view.matching+' of '+view.total+' results':view.total+' '+(view.active==='sell'?'sellable items':view.total===1?'option':'options');
 $('merchant-browser').hidden=catalog.tabs.length<2&&view.total<6&&!merchantQuery;
 return view;
}
function setMerchantQuantity(value){const n=Number(value);if(!Number.isInteger(n)||n<1||n>99)return;merchantQuantity=n;$('merchant-count').value=String(n);drawBuildingService()}
$('merchant-less').onclick=()=>setMerchantQuantity(Math.max(1,merchantQuantity-1));
$('merchant-more').onclick=()=>setMerchantQuantity(Math.min(99,merchantQuantity+1));
$('merchant-count').onchange=()=>{const n=Number($('merchant-count').value);setMerchantQuantity(Number.isInteger(n)?Math.max(1,Math.min(99,n)):1)};
function closeBuildingService(){if(!$('service-panel').hidden){$('service-panel').hidden=true;merchantFeedback='';merchantZone=''}}
function drawBuildingService(){
 const z=zoneInfo(scene()?.zone);if(z?.biome!=='interior'){closeBuildingService();return}
 if(!$('service-panel').hidden&&merchantZone&&merchantZone!==z.id){closeBuildingService();return}

 if(merchantZone!==z.id){merchantZone=z.id;merchantQuantity=1;merchantFeedback='';$('merchant-count').value='1';resetMerchantBrowser()}const options=servicesFor(z.building.kind,z.id,profile),catalog=merchantCatalog(z.building.kind,options,profile?.inventory),view=drawMerchantBrowser(catalog);$('merchant-quantity').hidden=z.building.kind!=='shop'||!view.quantity;$('merchant-less').disabled=merchantQuantity<=1;$('merchant-more').disabled=merchantQuantity>=99;
 $('service-title').textContent=z.name;const list=$('service-content'),notices=$('merchant-notices'),scroll=list.scrollTop;list.replaceChildren();notices.replaceChildren();
 if(merchantFeedback||merchantRequestPending){const feedback=document.createElement('p');feedback.className='merchant-specialty';feedback.setAttribute('role','status');feedback.textContent=merchantRequestPending?'Completing transaction…':merchantFeedback;notices.append(feedback)}
 const taxNote=window.realmTaxNote();if(taxNote){const tax=document.createElement('p');tax.className='merchant-tax';tax.dataset.taxNote='';tax.textContent=taxNote;notices.append(tax);const rebuke=document.createElement('p');rebuke.className='npc-dialogue';rebuke.dataset.conductDialogue='';rebuke.textContent=conductDialogue(profile,z.id);notices.append(rebuke)}const merchant=merchantProfile(z.id);if(merchant){const subtitle=document.createElement('small');subtitle.className='merchant-specialty';subtitle.textContent=merchant.role+' · '+merchant.specialty;notices.append(subtitle)}
 const pendingRegional=profile?.regionalRequest;
 if(pendingRegional){const note=document.createElement('p');note.className='merchant-specialty';note.textContent='Waiting for DM: '+pendingRegional.label+' (stay near the original desk).';const cancel=createButton('Cancel request',()=>request('cancel-regional-check',{requestId:pendingRegional.id}));notices.append(note,cancel)}
 if(!view.rows.length){const empty=document.createElement('p');empty.className='merchant-empty';empty.textContent=merchantQuery?'No matching items or services.':view.active==='sell'?'No sellable items in your inventory.':'No options available.';list.append(empty)}
 if(view.active!=='sell')for(const group of view.groups){const heading=document.createElement('h3');heading.className='merchant-group-title';heading.textContent=group.name;list.append(heading);
 for(const entry of group.rows){const option=entry.value;
  const row=document.createElement('div');row.className='item-row';
  const stock=option.gear||option.item||option.id==='buy-ration'||option.id==='buy-potion',quantity=stock&&z.building.kind==='shop'&&!option.limited?merchantQuantity:1,quote=marketQuote(option.price,priceMultiplier,window.realmTaxFactor()),price=quote.quotedUnitPrice*quantity,caption=(option.limited?'Buy last · ':option.forge?'Forge · ':price?'Buy'+(quantity>1?' ×'+quantity:'')+' · ':'Use · ')+(price?price+' GP':'Free');
  const regional=option.id==='regional:activity',askDM=regional&&(window.realmDiceLocked()||window.realmChecksLocked());
  const restriction=(regional&&pendingRegional?'An activity request is pending':merchantPurchaseRestriction(profile,option,price,quantity));const label=itemDisclosure(option.icon||serviceIcon(option.id),option.name,'service:'+option.id,serviceDetails(option),restriction);
  if(option.gear)label.updateComparison(equipmentComparison(profile,option.gear));
  if(option.signature){const materials=document.createElement('small');materials.className='signature-materials';materials.textContent=option.materialSummary;label.append(materials)}
  const purchase=createButton(askDM?'Ask DM to roll':caption,()=>{if(merchantRequestPending)return;if(askDM){purchase.disabled=true;request('request-regional-check',{});setTimeout(()=>{if(purchase.isConnected)purchase.disabled=false},4500);return}if(option.forge&&purchase.dataset.confirm!=='yes'){purchase.dataset.confirm='yes';purchase.textContent='Confirm · '+price+' GP';setTimeout(()=>{purchase.dataset.confirm='';purchase.textContent=caption},3500);return}purchase.disabled=true;request('building-service',{id:option.id,quantity,...quote,expectedSite:z.id})});
  purchase.disabled=merchantRequestPending||!!restriction;if(purchase.disabled)purchase.title=merchantRequestPending?'Transaction in progress':restriction;row.append(label,purchase);list.append(row);
 }}
 if(view.active==='sell'){
  for(const entry of view.rows){const {key,count:n}=entry;const base=sellPrice(key);if(base===null)continue;const quantity=merchantQuantity,price=base*quantity;const row=document.createElement('div');row.className='item-row';const restriction=merchantSaleRestriction(profile,key,quantity);row.append(itemDisclosure(key,stackLabel(ITEMS[key]?.name||gearInfo(key)?.name||key,n),'sell',undefined,restriction));const b=createButton('Sell'+(quantity>1?' ×'+quantity:'')+' · '+price+' GP',()=>{if(merchantRequestPending)return;request('building-service',{id:'sell:'+key,quantity,expectedSite:z.id})});b.disabled=merchantRequestPending||!!restriction;if(b.disabled)b.title=merchantRequestPending?'Transaction in progress':restriction;row.append(b);list.append(row)}
 }
 list.scrollTop=scroll;
}
function buildingService(){
 const w=scene(),me=w?.me;if(!w||!me||!nearInteriorService(w.zone,me.x,me.y)){closeBuildingService();window.worldNotice?.('Move closer to the service desk.');return}
 if($('service-panel').hidden){merchantFeedback='';merchantQuantity=1;$('merchant-count').value='1';resetMerchantBrowser()}
 drawBuildingService();modal('service-panel');if(!$('service-panel').hidden)resetPanelScroll($('service-panel'),$('service-content'))
}
window.openBuildingService=buildingService;window.closeBuildingService=closeBuildingService;window.refreshProfile=refreshPlayer;
window.worldLoot=(rewards,message,pivotal=false)=>{if(pivotal)log(message,true);status.replaceChildren(document.createTextNode('Found '));const highest=highestItemRarity(Object.entries(rewards||{}).filter(([,n])=>n>0).map(([key])=>key));for(const [key,n] of Object.entries(rewards||{})){if(n>0){const gear=gearInfo(key);status.append(itemLabel(key,key==='gold'?n+' GP':key==='xp'?n+' XP':n+' × '+(ITEMS[key]?.name||gear?.name||key)))}}sound(highest==='common'?'join':'loot-'+highest);status.hidden=false;const value=status.textContent;setTimeout(()=>{if(status.textContent===value)status.hidden=true},4000)};
window.showMonumentLore=result=>{
 if(!result?.name||!result?.note)return;
 const isVista=result.kind==='vista';$('monument-lore-panel').setAttribute('aria-label',isVista?'Scenic lookout':result.kind==='town'?'Town heritage':'Trail antiquity');$('monument-lore-panel').querySelector('.monument-lore-kicker').textContent=isVista?'WAYFARER VISTAS':result.kind==='town'?'TOWN HERITAGE':'TRAIL ANTIQUITIES';
 const postcard=$('vista-postcard'),view=isVista?VISTAS[scene()?.zone]:null;postcard.hidden=!view;
 if(view){postcard.setAttribute('aria-label','Illustrated panorama: '+result.name);paintVistaPostcard(postcard.getContext('2d'),view.kind,document.body.dataset.light||'day')}
 $('monument-lore-title').textContent=result.name;$('monument-lore-note').textContent=result.note;
 $('monument-lore-reward').textContent=result.reward?'Recorded in your atlas · +'+result.reward+' XP':'Already recorded in your atlas';
 if($('monument-lore-panel').hidden)modal('monument-lore-panel');
};
window.worldNotice=message=>{show(message);setTimeout(()=>{if(status.textContent===message)status.hidden=true},3000)};
socket.on('world-snapshot-restored',data=>{if(data?.board&&tabletop.isOpen())tabletop.close();window.worldNotice?.('Dungeon Master restored world settings. Character progress unchanged.');});
socket.on('npc-speech',data=>{if(data?.name&&data?.message)window.worldNotice?.(data.name+': '+data.message)});
socket.on('encounter-reward',r=>{if(!r||r.id!==selfId)return;window.worldLoot?.({xp:r.xp,gold:r.gold},'Victory rewards: '+r.xp+' XP · '+r.gold+' GP',true)});
socket.on('encounter-notice',data=>{if(data?.message){log(data.message,true);window.worldNotice?.(data.message)}});
socket.on('profile',refreshPlayer);

socket.on('connect',()=>{$('connection').textContent='Realm connected';$('connection').classList.add('online');if(!selfId)$('enter').disabled=false});
socket.on('realm-resume',data=>{if(!selfId&&data?.id){joining=false;enter(data)}else if(selfId&&data?.id===selfId){const p=data.players?.find(v=>v.id===selfId);if(p)scene()?.resumePosition?.(p);objectiveHud.refresh();if(status.textContent==='Connection lost. Reconnecting…')window.worldNotice?.('Reconnected.')}});
socket.on('connect_error',()=>{$('connection').textContent='Waiting for realm…';$('connection').classList.remove('online')});
socket.on('disconnect',()=>{if(selfId){show('Connection lost. Reconnecting…');sound('error')}else{$('connection').textContent='Reconnecting…';$('connection').classList.remove('online')}});
socket.on('conduct-notice',d=>{if(d?.until&&profile){refreshPlayer({bigotTaxUntil:d.until});window.worldNotice?.(d.message);sound('error')}});
socket.on('conduct-cleared',d=>{if(profile){refreshPlayer({bigotTaxUntil:0});window.worldNotice?.(d?.message||'The Dungeon Master removed your Bigot Tax.');sound('join')}});
socket.on('npc-motion',list=>{window.realmNpcMotions=list||[];scene()?.population?.setMotions(window.realmNpcMotions)});
socket.on('board-state',s=>{if(Array.isArray(s.npcMotions)){window.realmNpcMotions=s.npcMotions;scene()?.population?.setMotions(s.npcMotions)}});
socket.on('companion-praise',d=>scene()?.praiseCompanion?.(d));
socket.on('npc-affection',d=>{const w=scene();if(w?.zone===d?.zone&&w.me&&Math.hypot(w.me.x-d.x,w.me.y-d.y)<190)w.population?.affection(d)});
socket.on('npc-recoil',d=>{const w=scene();if(w?.zone===d?.zone&&w.me&&Math.hypot(w.me.x-d.x,w.me.y-d.y)<190){w.population?.recoil(d);npcScaredVoices(d.npcs?.length||1)}});
let lastTaxFactor=1;setInterval(()=>{for(const b of document.querySelectorAll('[data-conduct-until]'))if(Number(b.dataset.conductUntil)<=realmNow(socket))b.remove();const factor=window.realmTaxFactor();if(factor!==lastTaxFactor){lastTaxFactor=factor;if(!$('service-panel').hidden)drawBuildingService();window.refreshCustomNpcPrices?.();tabletop.refreshPrices?.()}for(const line of document.querySelectorAll('[data-tax-note]')){const note=window.realmTaxNote();line.textContent=note;line.hidden=!note}},5000);
socket.on('chat',m=>{log(m.name+': '+m.text);scene()?.say?.(m.id,m.text);if(m.id===selfId)sound('chat');chatDisclosure.receive({self:m.id===selfId})});
socket.on('action',m=>{const action=RACES[m.race]?.actions?.[m.n];if(!action)return;scene()?.act?.(m.id,action);sound('spell')});
let lastAction=0,lastChat=0,lastJump=0;
function jump(){if(customExplorer.isActive()){customExplorer.jump();return}if(spectator.isOpen()||possession.isOpen())return;if(!selfId||!socket.connected||Date.now()-lastJump<540)return;const w=scene();if(!w?.avatars?.get(selfId)||w.travelPending||w.avatars.get(selfId).jumpStart)return;lastJump=Date.now();w.hop(selfId);socket.emit('jump');}
function canHoldJump(){return !!selfId&&socket.connected&&!document.hidden&&!tabletop.isOpen()&&!spectator.isOpen()&&!possession.isOpen()&&!worldSnapshots.isOpen()&&!document.activeElement?.matches('input,select,textarea,[contenteditable=true]')&&!['trigger-panel','whisper-panel','npc-editor-panel','custom-npc-panel','dm-advanced-panel','encounter-editor','settings-panel','service-panel','camp-panel','sky-lens-panel','glass-mosaic-panel','monument-lore-panel','dm-party-panel','exploration-panel','world-draft-panel','dm-reward-panel','dm-objectives-panel','custom-service-panel','custom-atlas-panel'].some(id=>$(id)&&!$(id).hidden)}
const jumpHold=createJumpHold({jump,canJump:canHoldJump});
document.addEventListener('keyup',e=>jumpHold.release(e.code||e.key));
window.addEventListener('blur',jumpHold.stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)jumpHold.stop()});
document.addEventListener('focusin',()=>{if(!canHoldJump())jumpHold.stop()});
socket.on('disconnect',jumpHold.stop);
$('jump').onclick=jump;
socket.on('jump',m=>{if(m.id!==selfId)scene()?.hop(m.id)});
$('character-toggle').onclick=e=>{const panel=$('action-dropdown');panel.hidden=!panel.hidden;$('character-toggle').setAttribute('aria-expanded',String(!panel.hidden));$('character-toggle').blur();};
$('interact').onclick=()=>customExplorer.isActive()?customExplorer.interact():scene()?.interact();
$('fish-interact').onclick=()=>customExplorer.isActive()?customExplorer.fish():scene()?.fish();
for(const b of document.querySelectorAll('[data-bell-note]'))b.onclick=()=>scene()?.playBellNote(Number(b.dataset.bellNote));
function cast(n){if(spectator.isOpen()||possession.isOpen()||!selfId||Date.now()-lastAction<600)return;const t=speciesTalent(profile,n);if(!t)return;lastAction=Date.now();if(t.spent){window.worldNotice?.(t.name+' · Rest to restore.');return}if(t.type==='heal'&&!tabletop.isOpen()){request('species-field',{index:n});return}if(tabletop.isOpen()){tabletop.selectSpecies?.(n);return}window.worldNotice?.(t.name+' · '+t.description+' Use on your turn in an encounter.');}
$('chat').addEventListener('submit',e=>{e.preventDefault();const s=$('message').value.trim();if(!s)return;if(Date.now()-lastChat<600){sound('error');return}lastChat=Date.now();socket.emit('chat',s);$('message').value='';$('message').blur()});
// On a phone the scenery is valuable; start chat compact, but preserve every
// message and provide an obvious unread count. Explicit opens stay open.
$('chat-toggle').onclick=()=>chatDisclosure.toggle();
// E exits game menus without changing the current realm, combat state or text being typed.
const DISMISSIBLE_MENU_IDS=['atlas-dm-menu','encounter-finish-panel','quick-attack-panel','companion-panel','inventory-panel','sheet-panel','service-panel','camp-panel','sky-lens-panel','glass-mosaic-panel','monument-lore-panel','dm-party-panel','exploration-panel','settings-panel','dm-advanced-panel','encounter-editor','dm-maim-panel','trigger-panel','whisper-panel','npc-editor-panel','custom-npc-panel','world-snapshot-panel','spectator-panel','possession-panel','world-draft-panel','dm-reward-panel','dm-objectives-panel','custom-service-panel','custom-atlas-panel','world-dice-menu','dm-dropdown','dm-auth','action-dropdown','sound-menu'];
function anyGameMenuOpen(){return DISMISSIBLE_MENU_IDS.some(id=>$(id)&&!$(id).hidden&&$(id).getClientRects().length>0)}
function dismissGameMenus(){
 if(!anyGameMenuOpen())return false;
 dmInventory=null;clearInspection();jumpHold.stop();if(!$('quick-attack-panel').hidden)$('quick-attack-close').click();if(maimUI.isOpen())maimUI.close();if(gift.isOpen())gift.close();if(campaignObjectives.isOpen())campaignObjectives.close();if(partyRewards.isOpen())partyRewards.close();if(worldDraft.isOpen())worldDraft.close();if(worldSnapshots.isOpen())worldSnapshots.close();if(possession.isOpen())possession.close();if(spectator.isOpen())spectator.close();
 for(const id of DISMISSIBLE_MENU_IDS)if($(id))$(id).hidden=true;for(const id of ['character-toggle','world-dice-toggle','dm-menu','dm-party-toggle','sound'])$(id)?.setAttribute('aria-expanded','false');$('world-check-toggle')?.setAttribute('aria-expanded','false');if($('world-check-options'))$('world-check-options').hidden=true;document.activeElement?.blur?.();sound('click');return true
}
// An outside pointer press dismisses open menus; actual menu content and
// toggles retain their normal click behavior. Nothing here intercepts game controls.
document.addEventListener('pointerdown',e=>{
 if(!selfId||e.button!==0||!(e.target instanceof Element))return;
 const target=e.target;
 const open=[...document.querySelectorAll('.realm-modal:not([hidden]),#atlas-dm-menu:not([hidden]),#action-dropdown:not([hidden]),#dm-dropdown:not([hidden]),#world-dice-menu:not([hidden]),#dm-auth:not([hidden])')].filter(el=>el.getClientRects().length>0);
 if(outsideMenuPointer(target,open))dismissGameMenus()
},true);
document.addEventListener('keydown',e=>{if(selfId&&battleMenuEscape(e,tabletop.isOpen(),anyGameMenuOpen())&&dismissGameMenus()){e.preventDefault();e.stopImmediatePropagation()}},true);
document.addEventListener('keydown',e=>{
 if(!selfId||!tabletop.isOpen()||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||document.activeElement?.matches('input,select,textarea,[contenteditable=true]'))return;
 if(['settings-panel','encounter-editor','encounter-wait','dm-maim-panel','dm-advanced-panel','world-draft-panel','trigger-panel','spectator-panel','possession-panel'].some(id=>$(id)&&!$(id).hidden))return;
 if(e.key==='Escape'&&(!$('sheet-panel').hidden||!$('inventory-panel').hidden)){ dmInventory=null;clearInspection();$('sheet-panel').hidden=true;$('inventory-panel').hidden=true;if(gift.isOpen())gift.close();e.preventDefault();e.stopImmediatePropagation();return}
 if(isBinding(e,'sheet')){syncBattlePanels();$('character-portrait-toggle').click();e.preventDefault();e.stopImmediatePropagation()}
 else if(isBinding(e,'inventory')){if(!dismissGameMenus()){modal('inventory-panel');inventory()}e.preventDefault();e.stopImmediatePropagation()}
},true);
document.addEventListener('keydown',e=>{
 if(!selfId||e.repeat||!isBinding(e,'companion')||document.activeElement?.matches('input,select,textarea,[contenteditable=true]')||tabletop.isOpen()||!profile?.companion||profile.ghost||spectator.isOpen()||possession.isOpen())return;
 if(['settings-panel','encounter-editor','encounter-wait','dm-maim-panel','dm-advanced-panel','world-draft-panel','trigger-panel'].some(id=>$(id)&&!$(id).hidden))return;
 toggleCompanionPack();e.preventDefault();e.stopImmediatePropagation()
},true);
document.addEventListener('keydown',e=>{if(selfId&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing&&!document.activeElement?.matches('input,select,textarea,[contenteditable=true]')&&(e.key.toLowerCase()==='e'||isBinding(e,'inventory'))&&dismissGameMenus()){e.preventDefault();e.stopImmediatePropagation()}},true);
document.addEventListener('keydown',e=>{
 if(e.repeat&&jumpHold.matches(e.code||e.key)){e.preventDefault();return}
 if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)jumpHold.stop();
 if(maimUI.isOpen()){if(e.key==='Escape')maimUI.close();return}if(campaignObjectives.isOpen()){if(e.key==='Escape')campaignObjectives.close();return}if(partyRewards.isOpen()){if(e.key==='Escape')partyRewards.close();return}if(worldDraft.isOpen()){if(e.key==='Escape')worldDraft.close();return}if(worldSnapshots.isOpen()){if(e.key==='Escape')worldSnapshots.close();return}if(possession.isOpen()){possession.handleKey(e);return}if(spectator.isOpen()){if(e.key==='Escape')spectator.close();return}if(!$('trigger-panel').hidden){if(e.key==='Escape')$('trigger-close').click();return}if(!$('whisper-panel').hidden){if(e.key==='Escape')$('whisper-panel').hidden=true;return}if(!$('npc-editor-panel').hidden||!$('custom-npc-panel').hidden){if(e.key==='Escape'){$('npc-editor-panel').hidden=true;$('custom-npc-panel').hidden=true}return}if(!$('dm-advanced-panel').hidden){if(e.key==='Escape')$('dm-advanced-panel').hidden=true;return}if(!$('encounter-editor').hidden){if(e.key==='Escape')$('encounter-editor').hidden=true;return}if(!$('settings-panel').hidden){if(e.key==='Escape')$('settings-panel').hidden=true;return}if(!selfId||e.repeat||tabletop.isOpen()||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;if(isBinding(e,'jump')&&canHoldJump()){e.preventDefault();jumpHold.start(e.code||e.key);return}if(isBinding(e,'sheet')&&!document.activeElement?.matches('input,select,textarea,[contenteditable=true]')){e.preventDefault();$('character-portrait-toggle').click();return}if(['inventory-panel','sheet-panel','service-panel','camp-panel','sky-lens-panel','glass-mosaic-panel','monument-lore-panel','dm-party-panel','exploration-panel','custom-atlas-panel'].some(id=>!$(id).hidden)){if(e.key!=='Escape'&&atlasTypingTarget(document.activeElement))return;if(e.key==='Escape'||(!$('inventory-panel').hidden&&isBinding(e,'inventory'))||((!$('exploration-panel').hidden||!$('custom-atlas-panel').hidden)&&isBinding(e,'map')))for(const id of ['inventory-panel','sheet-panel','service-panel','camp-panel','sky-lens-panel','glass-mosaic-panel','monument-lore-panel','dm-party-panel','exploration-panel','custom-atlas-panel']){$(id).hidden=true;if(id==='exploration-panel')$('atlas-place-search').blur();if(id==='custom-atlas-panel')$('custom-atlas-search-input').blur()}return;}if(document.activeElement?.matches('input,select,textarea')){if(e.key==='Escape')document.activeElement.blur();return}
 if(e.key==='Enter'||isBinding(e,'chat')){e.preventDefault();chatDisclosure.setOpen(true);$('message').focus()}
 if(isBinding(e,'map')){e.preventDefault();openMap({keyboard:true});return}if(isBinding(e,'inventory')){e.preventDefault();modal('inventory-panel');inventory();return}if(isBinding(e,'ability1')||isBinding(e,'ability2')){e.preventDefault();cast(isBinding(e,'ability1')?0:1)}if(isBinding(e,'interact')){e.preventDefault();customExplorer.isActive()?customExplorer.interact():scene()?.interact()}if(isBinding(e,'jump')){e.preventDefault();jumpHold.start(e.code||e.key)}
});
socket.on('player',p=>{players.set(p.id,p);if(p.id===selfId)refreshPlayer(p);online()});
socket.on('left',id=>{players.delete(id);online()});
const held=new Set();
const walkingStick=bindJoystick($('touch-controls'),{onChange:dirs=>{held.clear();for(const dir of dirs)held.add(dir)},enabled:()=>!!selfId&&socket.connected&&!document.hidden&&!tabletop.isOpen()});
window.stopWorldStick=walkingStick.stop;
socket.on('disconnect',walkingStick.stop);
document.addEventListener('focusin',e=>{if(e.target.matches?.('input,select,textarea,[contenteditable=true]'))walkingStick.stop()});
const stickGuard=new MutationObserver(()=>{if(document.body.dataset.board==='true'||$('hud').hidden)walkingStick.stop()});
stickGuard.observe(document.body,{attributes:true,attributeFilter:['data-board']});stickGuard.observe($('hud'),{attributes:true,attributeFilter:['hidden']});
function enter(data){
 $('creation-roll-panel').hidden=true;
 selfId=data.id;tabletop.setJoined();data.players.forEach(p=>players.set(p.id,p));const me=players.get(selfId),race=RACES[me.race];
 $('lobby').hidden=true;document.body.classList.add('playing');$('hud').hidden=false;$('player-name').textContent=me.name;$('player-race').textContent=race.name;
 drawCharacter($('portrait').getContext('2d'),race,'down',0);
 race.actions.forEach((label,n)=>{const button=document.createElement('button');button.dataset.speciesIndex=String(n);const key=document.createElement('span');key.className='action-key';key.textContent=labelKey(getBindings()['ability'+(n+1)])+'.';button.append(key,document.createTextNode(label));button.onclick=()=>{cast(n);button.blur()};$('actions').append(button)});
 refreshPlayer(me);objectiveHud.refresh();online();status.hidden=true;sound('join');
 game=new Phaser.Game({type:Phaser.AUTO,parent:'game',pixelArt:true,backgroundColor:'#25544c',scale:{mode:Phaser.Scale.RESIZE}});
 game.scene.add('world',World,true,{socket,players,selfId,held,reduced});window.game=game;customExplorer.joined()
}
setupAbilityCreation({socket,form,sound,reduced,hasCharacter:()=>!!selfId,enter:data=>{joining=false;enter(data)}});
