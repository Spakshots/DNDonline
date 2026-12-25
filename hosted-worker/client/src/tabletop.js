import {revealPendingRulings} from './ruling-badge.js';
import {quickMoveUI,playerArenaMode} from './player-arena-mode.js';
import {createCombatHealthPresentation} from './combat-health-presentation.js';
import {paintBattleBuilding} from './battle-building-art.js';
import {createEncounterFinishFlow,shouldReturnFromEncounter,victoryAnnouncementChoice} from './encounter-finish-flow.js';
import {setupEncounterLootReveal} from './encounter-loot-reveal.js';
import {buildingDragBounds,translateRect,buildingArtBox,buildingLabel,mistVisibleObjects,paintBattleMist,paintBattleMistGroup} from './battle-scenery.js';
import {paintPlanningGrid} from './planning-grid.js';
import {createBoardMapLoader} from './board-map-loader.js';
import {victoryState} from './encounter-victory-state.js';
import {RECOVERY_ACTION,recoveryAvailable,recoveryTargets,recoveryTarget,recoveryMessage} from './combat-recovery.js';
import {battlePresentationScope,battleEventInScope} from '/shared/dice-presentation.js';
import {setupCombatRoster} from './combat-roster.js';
import {combatMoveSummary,actionBlockReason,combatSpentLabel,combatTurnCompletion,potionRecoveryPreview} from './combat-move-summary.js';
import {setupReinforcementUI} from './reinforcement-ui.js';
import {paintReinforcementDraft} from './reinforcement-overlay.js';
import {setupBattleSceneUI} from './battle-scene-ui.js';
import {createBattleSceneEffects} from './battle-scene-effects.js';
import {createCombatLog,combatAttackEquation} from './combat-log.js';
import {stampCombatIntent} from '../../shared/combat-intent.js';
import {realmNow} from './realm-clock.js';
import {bossHudPosition,battleDrawOrder} from './boss-hud.js';
import {shoveEligibility} from '/shared/shove.js';
import {createShoveUI,createShoveProfileUI} from './shove-ui.js';
import {createForcedMotionUI} from './forced-motion-ui.js';
import {createTurnCue} from './battle-turn-cue.js';
import {pendingTurnReason,revealActiveChip} from './initiative-bar-ui.js';
import {battleAudioSpec,battleFootstep} from './battle-audio.js';
import {createBattleMotion} from './battle-motion.js';
import {battleLabelOffsets,drawGrappleLinks} from './battle-labels.js';
import {initiativeDescription,initiativeEligible,initiativeStatus,canStepInitiative} from '/shared/initiative.js';
import {fitBattleCanvas} from './battle-viewport.js';
import {createGrappleUI} from './grapple-ui.js';
import {createBattlePostureTracker,proneSpriteGeometry} from './battle-posture.js';
import {createConcentrationUI} from './concentration-ui.js';
import {createConditionEditor} from './condition-editor.js';
import {setupConditionReference,conditionHelpRows} from './condition-reference.js';
import {paintConditionMotes} from './condition-motes.js';
import {conditionLabel,tokenConditions,hasCondition,hasAnyCondition,ACTION_BLOCKING_CONDITIONS} from '/shared/conditions.js';
import {createDamageTypeSelect,createAffinityEditor} from './damage-affinity-ui.js';
import {affinityText,presetDamageType} from '/shared/damage-affinities.js';
import {createCombatVfx} from './combat-vfx.js';
import {speciesSelfTarget,speciesSupport,speciesEffectTags,speciesEffectActive} from '/shared/species-talents.js';
import {setupPlayerPerspective} from './player-perspective-ui.js';
import {abilityDamageLabel,multipliedAmount,pendingDamageFormula,fixedDamageEquation} from '/shared/custom-abilities.js';
import {makeBattleCinematics} from './battle-cinematics.js';
import {renderInitiativeTies} from './initiative-ties-ui.js';
import {COVER,coverLabel,ATTACK_MODES} from '/shared/battle-cover.js';
import {bindJoystick,mapMovement} from './joystick.js';
import {syncMiniBattleStick} from './battle-panels.js';
import {movementKey,allowsMovementKey,battleKeyboardStep,blocksBattleMovement,battleAbilityShortcut} from './battle-keyboard.js';
import {combatTargetSelection,chooseCombatTarget,combatTargetLabel,combatTargetKey,combatAbilitySelection,quickMoveMatches,combatTargetOptions,describeCombatTarget,defaultCombatTarget,pendingCombatSelection} from './combat-targeting.js';
import {makeBossEffects,isBoss,bossTokenSize,bossTokenLayout} from './boss-effects.js';
import {makeBossPhases} from './boss-phases.js';
import {activeTurnAura,paintTurnAura} from './battle-turn-aura.js';
import {describeMoveChoices,renderMoveGuide,moveGuideAvailability,moveGuideOption,customMoveGuideCopy} from './combat-move-guide.js';
import {setupBattleHazardUI} from './battle-hazard-ui.js';
import {drawHazardDraft} from './battle-hazard-overlay.js';
import {createBattleHazardEffects,hazardSound} from './battle-hazard-effects.js';
import {createBattleTerrain} from './battle-terrain-art.js';
import {battleTerrainName} from '/shared/battle-terrain.js';
import {deathStatus} from '/shared/death-saves.js';
import {paintEnemy} from './enemy-art.js';
import {setupEncounters} from './encounter-ui.js';
import {prepareUpload} from './map-builder.js';
import {drawCharacter,drawEquipment,paintZone,FRAME_W,FRAME_H} from './art.js';
import {gearInfo} from '/shared/equipment.js';
import {ITEMS,sellPrice,marketQuote,validPriceMultiplier} from '/shared/rules.js';
import {RACES} from '/shared/races.js';
import {BUILDINGS,TILE,COLS,ROWS} from '/shared/map.js';
import {itemLabel,itemDisclosure,serviceDetails,serviceIcon,stackLabel} from './item-icons.js';
import {isBinding} from './keybindings.js';
import {combatantOptions,mergeTokenStatDraft,TOKEN_STAT_FIELDS,TOKEN_STAT_NAMES} from './token-stat-editor.js';
import {sound,bossSound,setBattleAmbience} from './audio.js';
import {attackRollMode,helpEligibility,attackHelpers,remainingMovement,movementBudgetRemaining,standCost,standEligibility,tokenCannotMove,tokenStepDestination,tokenDistance,tokenPathBlocked,grappleCarryPayload,planGrappleCarry,tokenStatsSnapshot} from '/shared/tabletop-tokens.js';
import {boardNpcPosition} from '/shared/board-npc.js';
const $=id=>document.getElementById(id),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const colors={gold:'#e0b96f',red:'#d8665a',blue:'#73b6d9',green:'#79c89c',white:'#fff0d6',purple:'#b799de',black:'#101c19'};
export function setupTabletop(socket,getSelf,onRoute){
 let dm=false,open=false,exploring=false,state={objects:[],active:false,grid:24,turns:[]},people=[],map=null,tool='select',selected=null,drag=null,zoom=1,measurement=null,frame=0,upload=null,lastSend=0,keys=new Set(),exploreHeld=new Set(),lastFrame=0,local=null,privateHint='',lastServiceOptions=[],lastServiceSite=null;
 const healthPresentation=createCombatHealthPresentation();let rawBoard=state;
 socket.on('combat-presentation-pending',events=>healthPresentation.capture(events,rawBoard));
 let canvas=$('board-canvas'),ctx=canvas.getContext('2d');const vp=$('board-viewport');let previewRendering=false,visualTokens=null,releasedDrag=null;
 const compactTable=matchMedia('(max-width:760px)');
 let toolsExpanded=!compactTable.matches,resumeBoard=null;
 const paintBattleGround=createBattleTerrain();
 const sprite=document.createElement('canvas');sprite.width=FRAME_W;sprite.height=FRAME_H;const spriteCtx=sprite.getContext('2d');
 const tokenEditor=$('token-editor'),conditionEditor=createConditionEditor();$('token-condition-tools').append(conditionEditor.wrap);const saveConditions=document.createElement('button');saveConditions.type='button';saveConditions.textContent='Save conditions';saveConditions.onclick=()=>{if(!selected)return;update({action:'token-conditions',id:selected,...conditionEditor.read()},r=>{if(r){sound('choose');tell('Conditions saved.')}})};conditionEditor.wrap.append(saveConditions);
 const tell=(s,error=false)=>{$('board-hint').textContent=s;if(error)sound('error')};
 const request=(event,data,done)=>{if(perspective.isActive()){done?.(null);return}socket.timeout(7000).emit(event,stampCombatIntent(state,event,data),(err,r)=>{if(err||r?.error){tell(r?.error||'Connection timeout',true);done?.(null);return}done?.(r)})};
 const update=(data,done)=>request('board-update',data,done);
 const focusUI=createConcentrationUI({request,getState:()=>state,getSelf,isDM:()=>dm,canInteract:()=>!perspective.isActive()});
 $('token-condition-tools').append(focusUI.editor);$('turn-tracker').after(focusUI.panel);
 const grappleUI=createGrappleUI({request,getState:()=>state,getSelf,isDM:()=>dm,canInteract:()=>!perspective.isActive(),onCarryChange:()=>combatControls()});$('token-condition-tools').append(grappleUI.editor);$('combat-dash').before(grappleUI.combat);

 const shoveProfile=createShoveProfileUI({request,getState:()=>state,isDM:()=>dm,canInteract:()=>!perspective.isActive()});$('token-condition-tools').append(shoveProfile.wrap);
 const shoveUI=createShoveUI({request,getState:()=>state,getSelf,isDM:()=>dm,canInteract:()=>!perspective.isActive()});$('combat-ability').parentElement.after(shoveUI.choose);$('turn-tracker').after(shoveUI.panel);shoveUI.effect.onchange=()=>combatControls();
 const forceUI=createForcedMotionUI({request,getState:()=>state,isDM:()=>dm,canInteract:()=>!perspective.isActive()});$('token-condition-tools').append(forceUI.wrap);
 const concentrationPending=()=>state.objects.some(o=>o.concentration?.pending);
 const concentrationWaiting=()=>!!state.pendingShove||concentrationPending()||healthPresentation.hasPending();

 const finishFlow=createEncounterFinishFlow({now:()=>realmNow(socket),knownItem:key=>!!gearInfo(key),load:key=>{try{return JSON.parse(sessionStorage.getItem('dnd-victory-finish:'+key)||'null')}catch{return null}},save:(key,value)=>{try{sessionStorage.setItem('dnd-victory-finish:'+key,JSON.stringify(value))}catch{}}});
 let finishHeld=false,finishStageKey='',announceTimer=null,completionTimer=null;
 const lootReveal=setupEncounterLootReveal({sound,onAdvance:(id,index,kind,choice)=>{
  lootReveal.hide();
  if(kind==='waiting')return;
  const v=kind==='announce'?finishFlow.dismiss(id):finishFlow.advance(id,index);
  if(v){presentCompletion(v);return}
  if(!finishHeld)$('board-shell').removeAttribute('data-victory-presentation');
  if(kind!=='announce')return;
  const current=state.encounter,decision=victoryAnnouncementChoice(choice,{host:dm,encounterId:current?.id,id,ready:current?.victoryReady,active:current?.phase==='active'});
  if(decision==='award'){lootReveal.display({kind:'waiting',id,name:current.name,terrain:current.terrain,distributing:true});encounters.finishVictoryNow(id,()=>{if(!finishHeld&&state.encounter?.id===id){lootReveal.hide();tell('Rewards not yet confirmed. Review Finish victory and retry if needed.',true)}})}
  else if(decision==='wait')lootReveal.display({kind:'waiting',id,name:current.name,terrain:current.terrain});
 }});
 const presentationEncounter=view=>({...view,joined:!!view?.joined||dm});
 function announce(delay=0){const id=state.encounter?.id;clearTimeout(announceTimer);announceTimer=setTimeout(()=>{announceTimer=null;if(state.encounter?.id!==id)return;const value=finishFlow.announcement(presentationEncounter(state.encounter));if(open&&!finishHeld&&value){perspective.close();lootReveal.display({...value,canFinish:dm&&!!state.encounter?.victoryReady})}},Math.max(0,Number(delay)||0))}
 function presentCompletion(v){
  if(!v)return;clearTimeout(announceTimer);finishHeld=true;perspective.close();if(!open)show();$('board-shell').dataset.victoryPresentation='true';
  const k=v.id+':'+v.kind+':'+v.index;if(finishStageKey===k)return;finishStageKey=k;
  // An XP award may automatically level the character in the same server
  // snapshot. Give that celebration its own clear stage before any item or
  // scorecard, even if this player received no loot. Polls must not restart it.
  clearTimeout(completionTimer);lootReveal.hide();encounters.clearFinalReport();
  const reveal=()=>{completionTimer=null;if(!finishHeld||finishStageKey!==k)return;
   const level=$('level-celebration');if(level&&!level.hidden){completionTimer=setTimeout(reveal,100);return}
   if(v.kind==='stats')encounters.showFinalReport(v.report);else lootReveal.display(v);
  };
  completionTimer=setTimeout(reveal,100)

 }
 const encounters=setupEncounters(socket,getSelf,show,onRoute,{onAnnounce:announce,onFinalDismiss:id=>{finishFlow.finish(id);finishHeld=false;finishStageKey='';$('board-shell').removeAttribute('data-victory-presentation');lootReveal.hide();encounters.clearFinalReport();hide()}});

 $('dm-encounter-open').onclick=()=>{$('dm-party-panel').hidden=true;$('dm-party-toggle').setAttribute('aria-expanded','false');encounters.openEditor()};$('board-encounter-open').onclick=()=>encounters.openEditor();
 function dropdown(){const p=$('dm-dropdown');p.hidden=!p.hidden;$('dm-menu').setAttribute('aria-expanded',String(!p.hidden))}
 function hideCampaignInvite(){ $('campaign-code').hidden=true;$('campaign-copy').hidden=true;$('campaign-invite').setAttribute('aria-expanded','false') }
 $('dm-menu').onclick=()=>{dropdown();hideCampaignInvite()};
 $('campaign-invite').onclick=()=>{const open=$('campaign-code').hidden;if(!state.campaign?.code||!dm)return;$('campaign-code').hidden=$('campaign-copy').hidden=!open;$('campaign-invite').setAttribute('aria-expanded',String(open))};
 async function copyCampaignCode(button){const value=state.campaign?.code;if(!dm||state.campaign?.role!=='host'||!value)return;try{await navigator.clipboard.writeText(value);button.textContent='Copied!';sound('join');setTimeout(()=>{button.textContent='Copy join code'},1500)}catch{const box=$('campaign-code');if(button.id==='board-copy-code'){tell('Join code: '+value+' (Menu → Campaign account to select it)');return}const selection=getSelection(),range=document.createRange();range.selectNodeContents(box);selection.removeAllRanges();selection.addRange(range);button.textContent='Select & copy';setTimeout(()=>{button.textContent='Copy join code'},2000)}}
 for(const id of ['campaign-copy','board-copy-code'])$(id).onclick=()=>copyCampaignCode($(id));
 document.addEventListener('click',e=>{if(!e.target.closest('#dm-dropdown,#dm-menu')){$('dm-dropdown').hidden=true;$('dm-menu').setAttribute('aria-expanded','false')}});
 $('dm-login').onclick=()=>{$('dm-dropdown').hidden=true;if(dm)show();else tell('Only the campaign host can open DM tools.',true)};
 $('dm-close').onclick=()=>{$('dm-auth').hidden=true;$('dm-password').value=''};
 $('dm-form').onsubmit=e=>{e.preventDefault();$('dm-message').textContent='Checking…';const password=$('dm-password').value;$('dm-password').value='';socket.timeout(6000).emit('dm-auth',{password},(err,r)=>{if(err||!r?.ok){$('dm-message').textContent=r?.error||'Unable to connect';sound('error');return}dm=true;$('dm-auth').hidden=true;$('dm-login').textContent='Dungeon Master tools';$('board-open').hidden=false;sound('join');show()})};
 $('board-open').onclick=()=>{$('dm-dropdown').hidden=true;show()};
 $('board-close').onclick=()=>hide();$('board-character-info').onclick=()=>$('character-portrait-toggle').click();
 const combatRoster=setupCombatRoster($('turn-tracker'),{id:'combat-roster-popover',before:$('turn-next-compact')});
 const ownConditionRef=setupConditionReference($('board-character-card'),{id:'own-condition-reference'}),actorConditionRef=setupConditionReference(document.querySelector('.combat-status-copy'),{position:'below',id:'actor-condition-reference'});
 const hazardUI=setupBattleHazardUI($('board-legacy-arena-tools'),request);
 const sceneUI=setupBattleSceneUI($('board-scene-tools'),request);
 const reinforcementUI=setupReinforcementUI($('board-legacy-arena-tools'),request);

 const toolToggle=$('board-tool-toggle'),toolPane=$('board-tools'),compactNext=$('turn-next-compact'),primaryNext=$('turn-next');
 let sidebarMode='',combatantKey='';
 function syncSidebar(){
  const mode=state.encounter?.phase||'idle',active=mode==='active',busy=active||mode==='joining';
  toolPane.dataset.encounter=busy?mode:'idle';
  $('board-tools-title').textContent=active?'DM combat tools':'Dungeon Master';
  $('board-combatant-inspector').hidden=!dm||!active;hazardUI.receive(state,false);sceneUI.receive(state,dm);reinforcementUI.receive(state,false);$('board-scene-tools').hidden=!dm||!active;
  if(sidebarMode!==mode){sidebarMode=mode;$('board-dice-tools').open=!active;$('board-private-notes').open=!busy;
   if(active&&Array.from(toolPane.querySelectorAll('[data-setup-only][data-tool]')).some(b=>b.dataset.tool===tool)){tool='select';toolPane.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===tool))}
  }
  const picker=$('board-combatant'),options=combatantOptions(state),key=JSON.stringify(options);
  if(key!==combatantKey){combatantKey=key;picker.replaceChildren(new Option('Choose a token',''),...options.map(o=>new Option(o.label,o.id)))}
  picker.value=options.some(o=>o.id===selected)?selected:'';
  const selection=state.objects.find(o=>o.id===selected);
  $('board-delete').disabled=mode==='joining'||!selection||active&&selection.type==='token';
  $('board-private').disabled=active&&selection?.type==='token';
  $('board-combatant-group').hidden=!dm||(!active&&selection?.type!=='token');
  const placing=['token','marker','text','npc','rect','line','fog','building','wall'].includes(tool);
  $('board-object-properties').hidden=!selection&&!placing;
  $('board-object-heading').textContent=selection?'Object properties':'New '+({building:'building',npc:'NPC',wall:'collision',rect:'box'}[tool]||tool);
  $('board-object-actions').hidden=!selection;
  $('board-save-object').disabled=!selection||mode==='joining';
  $('board-object-hint').hidden=!!selection||!placing;
  $('board-object-hint').textContent='Set these optional properties, then click or drag on the map.';
  toolPane.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tool===tool)));

 }
 function chooseObject(o){
  selected=o?.id||null;if(o){$('board-label').value=o.label||'';$('board-color').value=o.color||'gold';$('board-private').checked=!!o.hidden}else{$('board-label').value='';$('board-color').value='gold';$('board-private').checked=false}
  editToken();syncSidebar();
 }
 $('board-combatant').onchange=()=>{if(!dm)return;const o=state.objects.find(o=>o.id===$('board-combatant').value&&o.type==='token');chooseObject(o);if(o){tool='select';toolPane.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool==='select'));syncSidebar();tell('Inspecting '+(o.label||'Token')+'. The active turn is unchanged.')}};
 function refreshToolPane(){
  syncSidebar();
  const expanded=open&&dm&&toolsExpanded;
  toolToggle.hidden=!open||!dm;
  toolToggle.setAttribute('aria-expanded',String(expanded));toolToggle.textContent=expanded?'Hide DM tools':'Show DM tools';
  if(!expanded&&toolPane.contains(document.activeElement)&&!toolToggle.hidden)toolToggle.focus({preventScroll:true});
  if(expanded&&state.encounter?.phase!=='active'&&document.activeElement===compactNext)toolToggle.focus({preventScroll:true});
  toolPane.hidden=!expanded;
  const encounterActive=state.encounter?.phase==='active';primaryNext.hidden=encounterActive;compactNext.hidden=!open||!dm||(!encounterActive&&expanded)||$('turn-tracker').hidden;
  compactNext.textContent=primaryNext.textContent;
  compactNext.disabled=primaryNext.disabled;compactNext.title=primaryNext.title;
 }
 toolToggle.onclick=()=>{if(!open||!dm)return;toolsExpanded=!toolsExpanded;refreshToolPane();if(toolsExpanded)revealPendingRulings(toolToggle,$('board-roll-rulings'),$('board-dice-tools'));resize()};
 compactNext.onclick=()=>{if(open&&dm&&!compactNext.hidden&&!primaryNext.disabled)primaryNext.click()};
 compactTable.addEventListener('change',()=>{toolsExpanded=!compactTable.matches;if(open){refreshToolPane();resize()}});
 function refreshBattleAmbience(){const active=open&&!exploring&&state.encounter?.phase==='active';setBattleAmbience(active?battleAudioSpec(state.encounter.terrain,state.environment,state.encounter.settingBiome):null);if(active)vp.dataset.terrain=state.encounter.terrain||'map';else delete vp.dataset.terrain}
 function show(){if(open)return;open=true;refreshBattleAmbience();perspective.updateButton();toolsExpanded=state.encounter?.phase!=='active'&&!compactTable.matches;$('board-shell').hidden=false;refreshToolPane();$('board-explore').hidden=!state.active||!getSelf()||state.encounter?.phase==='active';$('board-title').textContent=dm?'Dungeon Master table':'The campaign table';$('board-explore').textContent='Explore map';document.body.dataset.board='true';$('board-title').focus({preventScroll:true});requestAnimationFrame(()=>revealActiveChip($('turn-list')));bossFx.watch(state.objects,state.encounter);bossPhases.sync(state.objects,state.encounter);cinematic.enter(state.encounter);cinematic.sync(state.objects,state.encounter);socket.timeout(4000).emit('board-open',{},(e,r)=>{if(!e&&r)receive(r)});resize();frame=requestAnimationFrame(render)}
 function hide(notify=true){if(notify&&finishHeld)return;clearTimeout(announceTimer);clearTimeout(completionTimer);completionTimer=null;lootReveal.hide();finishStageKey='';finishHeld=false;$('board-shell').removeAttribute('data-victory-presentation');combatRoster.hide();ownConditionRef.hide();actorConditionRef.hide();perspective.close();$('quick-attack-panel').hidden=true;quickTurn=null;battleStick.stop();boardWalkStick.stop();open=false;exploring=false;updateMiniStick();refreshBattleAmbience();effects=[];bossFx.clear();bossPhases.clear();hazardFX.clear();sceneFX.clear();cinematic.clear();combatVfx.clear();postureTracker.clear();previewPostureTracker.clear();motion.clear();previewMotion.clear();if(releasedDrag)stepPending=false;releasedDrag=null;encounters.closeReport();keys.clear();if(notify!==false)socket.emit('board-leave');$('board-shell').hidden=true;document.body.dataset.board='false';cancelAnimationFrame(frame)}
 $('board-explore').onclick=()=>{if(exploring){exploring=false;keys.clear();boardWalkStick.stop();updateMiniStick();refreshBattleAmbience();socket.emit('board-leave');$('board-explore').textContent='Explore map';tell('Map view');combatControls();return}request('board-enter',{},r=>{if(r){exploring=true;keys.clear();updateMiniStick();refreshBattleAmbience();bossFx.clear();tool='select';$('board-explore').textContent='Exit exploration';tell('Joystick, WASD or arrow keys move. Approach a door or resident to interact.');canvas.focus();combatControls()}})};
 let boardServicePending=false;
 let damageReadyTimer=null,attackPending=false,coverPending=false,stepPending=false,endPending=false,endedSequence=null,attackKey='',targetTurn='',suggestedTarget='',abilityKey='',abilityTurn='',quickTurn=null,quickChoice=null,priorAbility='',wasRecovery=false,targetChoices=[],effects=[];const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const turnCue=createTurnCue();let pulseTimer=null;
 const cinematic=makeBattleCinematics({reduced:()=>reduceMotion,sound,onVictory:delay=>encounters.victoryReveal(delay)});
 const combatVfx=createCombatVfx({reduced:()=>reduceMotion,sound});
 const postureTracker=createBattlePostureTracker(),previewPostureTracker=createBattlePostureTracker(),motion=createBattleMotion(),previewMotion=createBattleMotion();
 const bossFx=makeBossEffects({reduced:()=>matchMedia('(prefers-reduced-motion: reduce)').matches,active:()=>open&&!exploring,sound:bossSound,cinematicIntro:true});
 const hazardFX=createBattleHazardEffects({reduced:()=>reduceMotion});
 const sceneFX=createBattleSceneEffects({reduced:()=>reduceMotion,serverNow:()=>realmNow(socket),play:sound});
 const bossPhases=makeBossPhases({reduced:()=>reduceMotion,sound:bossSound,onPhase:p=>logCombat(p.name+' · '+(p.stage===2?'Critical phase':'Wounded phase')+' · '+p.caption,'action')});
 const previewBossFx=makeBossEffects({reduced:()=>matchMedia('(prefers-reduced-motion: reduce)').matches,active:()=>perspective.isActive(),sound:()=>{},cinematicIntro:true});
 const perspective=setupPlayerPerspective(socket,{isOpen:()=>open,isExploring:()=>exploring,projectBoard:b=>healthPresentation.project(b,{playerPreview:true}),rollPending:()=>healthPresentation.hasPending({playerPreview:true}),onReviewMove:(decision,id)=>reviewQuickMove(decision,id,true),onChange:(show,data)=>{drag=null;if(releasedDrag)stepPending=false;releasedDrag=null;keys.clear();battleStick.stop();updateMiniStick();if(show&&data)previewBossFx.watch(data.board.objects,data.board.encounter);else if(!show){previewBossFx.clear();previewPostureTracker.clear();previewMotion.clear();resize()}}});

 let quickReviewPendingId=null,quickReviewResolvedId=null,quickReviewError=null;
 function refreshQuickReview(){
  const q=state.quickMoveRequest,panel=$('quick-move-review'),view=quickMoveUI(state,getSelf(),dm);
  panel.hidden=!view.pending;
  $('quick-move-review-actions').hidden=!view.review;
  if(view.pending){
   $('quick-move-review-name').textContent=dm?q.playerName+' requests '+q.ability.name:'Awaiting DM approval: '+q.ability.name;
   $('quick-move-review-detail').textContent=abilityDamageLabel(q.ability)+' · '+q.ability.ability+' · '+q.ability.damageType+' · '+(q.ability.rollMode||'normal')+' · '+(q.permanent?'Permanent':'This turn only');
  }
  const disabled=!!q&&(q.id===quickReviewPendingId||q.id===quickReviewResolvedId);
  $('quick-move-approve').disabled=$('quick-move-reject').disabled=disabled;
  if(q){$('quick-move-approve').dataset.requestId=q.id;$('quick-move-reject').dataset.requestId=q.id}
  else{delete $('quick-move-approve').dataset.requestId;delete $('quick-move-reject').dataset.requestId}
  perspective.setMoveReviewState(state,quickReviewPendingId,quickReviewResolvedId,quickReviewError);
 }
 function reviewQuickMove(decision,expectedId,fromPreview=false){
  const q=state.quickMoveRequest;
  if(!dm||!q||q.id!==expectedId||quickReviewPendingId||quickReviewResolvedId===q.id||!['approve','dismiss'].includes(decision)||!quickMoveUI(state,getSelf(),dm).review||perspective.isActive()!==fromPreview)return;
  const ticket=q.id;quickReviewPendingId=ticket;quickReviewError=null;refreshQuickReview();
  // Unlike generic underlying DM controls, only this exact authenticated
  // request review is explicitly available from the player perspective.
  const event='board-quick-move-review',data=stampCombatIntent(state,event,{tokenId:q.tokenId,sequence:q.sequence,encounterId:q.encounterId,requestId:ticket,decision});
  socket.timeout(7000).emit(event,data,(err,r)=>{
   if(quickReviewPendingId===ticket)quickReviewPendingId=null;
   if(err||r?.error){quickReviewError={id:ticket,text:r?.error||'Connection timeout. Try again.'};tell(quickReviewError.text,true)}
   else{quickReviewResolvedId=ticket;quickReviewError=null;if(r?.message)tell(r.message);if(fromPreview)perspective.refresh(true)}
   refreshQuickReview();
  });
 }
 $('quick-move-approve').onclick=()=>reviewQuickMove('approve',$('quick-move-approve').dataset.requestId);
 $('quick-move-reject').onclick=()=>reviewQuickMove('dismiss',$('quick-move-reject').dataset.requestId);
 socket.on('quick-move-reviewed',r=>{if(r?.message)tell(r.message)});
 function combatControls(){
  shoveUI.sync();refreshQuickReview();
  $('board-shell').dataset.playerArena=String(playerArenaMode(state,dm,exploring));

  const a=state.objects.find(o=>o.type==='token'&&o.id===state.activeTurn&&(dm||o.ownerId===getSelf()));
  const all=state.characterActions?.[a?.ownerId]||[],action=$('combat-ability'),canRecover=recoveryAvailable(state,a),canAdd=quickMoveUI(state,getSelf(),dm).canCreate;
  const turnForAbility=JSON.stringify([a?.id,state.round,state.turnSequence]),newTurn=abilityTurn!==turnForAbility;const weapon=state.activeWeapon?.tokenId===a?.id?state.activeWeapon:null,abilityListKey=JSON.stringify([turnForAbility,weapon,all,canAdd,canRecover,dm,a?.hp===a?.maxHp]);
  if(newTurn){$('combat-rulings').open=false;$('combat-move-guide').open=false;shoveUI.reset();priorAbility='';quickChoice=null;if(quickTurn&&!quickMoveMatches(quickTurn,a?.id,state.turnSequence)){$('quick-attack-panel').hidden=true;quickTurn=null}}
  if(abilityListKey!==abilityKey){const previous=canRecover&&(newTurn||!wasRecovery||action.value===RECOVERY_ACTION)?RECOVERY_ACTION:combatAbilitySelection(action.value,abilityTurn,turnForAbility,all.filter(q=>!moveGuideAvailability(q,a).disabled));action.replaceChildren(new Option(weapon?.name||'Equipped weapon',''),new Option('Shove · unarmed control','__shove__'),new Option('Grapple · unarmed control','__grapple__'));if(canRecover)action.insertBefore(new Option('Recovery · First aid',RECOVERY_ACTION),action.firstChild);for(const q of all){const item=moveGuideOption(q,a);const option=new Option(item.label,item.id);option.disabled=item.disabled;action.add(option)};if(canAdd)action.add(new Option('+ '+customMoveGuideCopy(dm).name,'__quick__'));action.value=previous;abilityKey=abilityListKey;abilityTurn=turnForAbility;wasRecovery=canRecover}
  if(quickChoice&&quickMoveMatches(quickChoice,a?.id,state.turnSequence)&&all.some(q=>q.id===quickChoice.abilityId&&!q.spent)){action.value=quickChoice.abilityId;quickChoice=null}if(action.value!=='__quick__')priorAbility=action.value;
  const recovering=canRecover&&action.value===RECOVERY_ACTION,isGrapple=action.value==='__grapple__',isShove=action.value==='__shove__'||isGrapple,effect=isGrapple?'grapple':shoveUI.effect.value;shoveUI.choose.hidden=!isShove||isGrapple;const chosen=all.find(q=>q.id===action.value),healing=chosen?.type==='heal',talentEffect=chosen?.type==='talent',selfOnly=chosen?.consumable||speciesSelfTarget(chosen),support=speciesSupport(chosen),range=chosen?.range??weapon?.range??null,strictRange=state.encounter?.phase!=='active'||state.encounter.strictRange===true;

  const section=$('combat-action'),hidden=!open||exploring||!state.active||!state.round||!a;
  if(section.hidden!==hidden){if(hidden&&open&&$('combat-step').contains(document.activeElement))canvas.focus({preventScroll:true});section.hidden=hidden;if(open)requestAnimationFrame(resize)}
  if(hidden){actorConditionRef.render(null,0);shoveUI.choose.hidden=true;grappleUI.render(null);$('quick-attack-panel').hidden=true;targetChoices=[];targetTurn='';suggestedTarget='';attackKey='';clearTimeout(damageReadyTimer);return;}
  const life=deathStatus(a),spent=(a.attackRound||0)>=state.round,unavailable=a.hp===0||hasAnyCondition(a,ACTION_BLOCKING_CONDITIONS);
  grappleUI.render(a,!!state.pendingDamage||!!state.pendingShove||concentrationWaiting()||attackPending||stepPending||endPending||unavailable);
  const carrying=grappleUI.carryTargets(a),move=$('combat-step'),showStep=a.ownerId===getSelf()&&!a.hidden&&Number.isSafeInteger(state.turnSequence);
  if(!showStep)battleStick.stop();
  if(!showStep&&move.contains(document.activeElement))canvas.focus({preventScroll:true});
  move.hidden=!showStep;
  for(const button of move.querySelectorAll('[data-step]')){
   const dest=tokenStepDestination(a,state.grid||24,button.dataset.step),wallBlocked=!!dest&&tokenPathBlocked(state.objects,a,dest),carryError=carrying.length&&dest?planGrappleCarry(state,a,dest,grappleCarryPayload(carrying)).error:null;
   button.setAttribute('aria-disabled',String(attackPending||stepPending||endPending||!!state.pendingShove||tokenCannotMove(a)||remainingMovement(a,state.round,carrying)<5||!dest||wallBlocked||!!carryError));
   button.title=carryError||(wallBlocked?'Wall blocks this direction':'');
  }
  const end=$('combat-end-turn');end.hidden=a.ownerId!==getSelf()||a.hidden||!Number.isSafeInteger(state.turnSequence);end.disabled=!!state.pendingDamage||attackPending||stepPending||endPending||endedSequence===state.turnSequence||concentrationWaiting();
  const diceBlocked=!!state.dmOnlyRolls&&!dm;
  $('combat-lock-note').hidden=!diceBlocked;
  $('combat-actor').textContent=(a.label||'Token')+(life==='dying'?' · Death saves '+(a.deathSuccesses||0)+'✓ / '+(a.deathFailures||0)+'✕':life==='stable'?' · Stable at 0 HP':life==='dead'?' · Dead on battle map':spent?' · '+combatSpentLabel(a.lastAction):unavailable?' · Cannot act':' · Action ready');
  if(!unavailable)$('combat-actor').textContent+=hasCondition(a,'Prone')||carrying.length?' · '+remainingMovement(a,state.round,carrying)+' ft '+(hasCondition(a,'Prone')?'crawl':'drag')+' · '+movementBudgetRemaining(a,state.round)+' ft budget':' · '+remainingMovement(a,state.round)+' ft left';if(conditionLabel(a))$('combat-actor').textContent+=' · '+conditionLabel(a);
  actorConditionRef.render(a.ownerId===getSelf()&&!$('board-character-card').hidden?null:a,state.round);
  const resolving=pendingCombatSelection(state,a);
  targetChoices=resolving?resolving.targets:recovering?recoveryTargets(state,a,{dm}):combatTargetOptions(state,a,chosen,{dm});
  const labelFor=describeCombatTarget;
  const turn=JSON.stringify([a.id,state.round,state.turnSequence]),key=combatTargetKey(turn,resolving?'pending:'+resolving.id:action.value||chosen?.id,targetChoices,labelFor)+'|'+(state.bossDefaultTarget||'');
  const select=$('combat-target');
  if(key!==attackKey){
   const wasSuggested=targetTurn===turn&&suggestedTarget&&select.value===suggestedTarget;
   const previous=wasSuggested&&state.bossDefaultTarget!==suggestedTarget?'':combatTargetSelection(select.value,targetTurn,turn,targetChoices);
   select.replaceChildren(new Option(!isShove&&state.bossDefaultTarget?'Random eligible target':'Choose a target',''));for(const {o,feet} of targetChoices)select.append(new Option(labelFor(o,feet),o.id));
   select.value=resolving?resolving.targetId:recovering?recoveryTarget(targetChoices,previous):defaultCombatTarget(state,a,chosen,targetChoices,{previous,isShove,effect});
   suggestedTarget=!resolving&&!recovering&&!isShove&&(!previous||wasSuggested)&&select.value===state.bossDefaultTarget?select.value:'';
   attackKey=key;targetTurn=turn;
  }
  const target=targetChoices.find(({o})=>o.id===select.value),shoveError=isShove?shoveEligibility(state,a,target?.o,effect):null,out=!isShove&&strictRange&&!!target&&range!==null&&target.feet>range;
  const degree=selfOnly?'none':state.attackCover?.find(c=>c.id===target?.o.id)?.degree||'none',totalCover=degree==='total';
  const coverEditor=$('combat-cover-editor'),coverSelect=$('combat-cover');
  coverEditor.hidden=recovering||isShove||!dm||!target||target.o.id===a.id||spent||unavailable;
  coverSelect.disabled=attackPending||coverPending;
  if(!coverPending)coverSelect.value=degree;
  const coverNote=$('combat-cover-note');coverNote.hidden=degree==='none';coverNote.textContent=degree==='none'?'':coverLabel(degree)+(totalCover?' · Direct targeting blocked':' · Effective AC '+((target?.o.ac??10)+COVER[degree]+(speciesEffectActive(target?.o,'speciesWardUntil',state.round)?2:0)));
  const ruling=state.attackModes?.find(c=>c.id===target?.o.id)?.mode||'normal';
  const modeEditor=$('combat-mode-editor'),modeSelect=$('combat-mode'),modeNote=$('combat-mode-note');
  modeEditor.hidden=isShove||coverEditor.hidden||healing||talentEffect;modeSelect.disabled=attackPending||coverPending;
  if(!coverPending)modeSelect.value=ruling;
  const effectiveMode=!isShove&&target&&!healing&&!talentEffect?attackRollMode(state,a,target.o,target.feet,ruling,chosen?.rollMode||'normal'):'normal';
  modeNote.hidden=isShove||!target||healing||talentEffect||(ruling==='normal'&&effectiveMode==='normal'&&!chosen?.rollMode&&!attackHelpers(state,a,target.o).length);
  modeNote.textContent=(target&&!healing&&attackHelpers(state,a,target.o).length?'Ally Help · ':'')+(effectiveMode==='normal'?'Advantage and disadvantage cancel':effectiveMode==='advantage'?'Advantage · keep higher d20':'Disadvantage · keep lower d20');
  const handError=!isShove&&!chosen&&gearInfo(a.equipment?.weapon)?.twoHanded&&state.objects.some(o=>o.grapple?.sourceId===a.id&&hasCondition(o,'Grappled'))?'Release your grapple before attacking with a two-handed weapon.':'';const rangeLabel=handError|| (chosen?.consumable?'Self only · uses one action':isShove?(shoveError||'Adjacent target · defender rolls a STR or DEX save'):!strictRange?(target?target.feet+' ft away':'No attack range restriction'):range===null?'':target?target.feet+' ft away · '+(out?'Out of range':'In range'):'Range '+range+' ft');
  const moveNote=$('combat-move-note'),moveText=combatMoveSummary({chosen,weapon,actor:a,isShove,isGrapple});if(moveNote.textContent!==moveText)moveNote.textContent=moveText;moveNote.title=chosen?.description||'';
  const cue=$('combat-range');if(cue.textContent!==rangeLabel)cue.textContent=rangeLabel;cue.classList.toggle('out-of-range',out);
  action.disabled=diceBlocked||spent||unavailable||attackPending;action.title=chosen?chosen.description+' · '+(talentEffect?chosen.effectLabel:abilityDamageLabel(chosen,chosen.combatProfile))+' · '+chosen.range+' ft':weapon?weapon.name+' · '+weapon.range+' ft':'Attack using equipped weapon';$('combat-attack').textContent=chosen?.consumable?'Drink potion':talentEffect?'Use talent':healing?'Roll healing':'Roll attack';if(isShove)$('combat-attack').textContent=isGrapple?'Attempt grapple':'Attempt shove';$('combat-attack').title=isShove?(shoveError||'Uses your action; target rolls a separate saving throw.'):'';shoveUI.effect.disabled=spent||unavailable||!!state.pendingShove||attackPending;
  select.disabled=!!resolving||spent||unavailable||attackPending;
  $('combat-choice-title').textContent=resolving?(resolving.kind==='damage'?'Resolve damage':'Resolve contest'):'Choose an action';
  const actionResolved=$('combat-resolving-action');actionResolved.hidden=!resolving;actionResolved.textContent=resolving?.action||'';action.hidden=!!resolving;
  if(resolving){moveNote.textContent='';cue.textContent='';cue.classList.remove('out-of-range');coverNote.hidden=true;modeNote.hidden=true;coverEditor.hidden=true;modeEditor.hidden=true;shoveUI.choose.hidden=true;}
  const pending=state.pendingDamage?.attackerId===a.id?state.pendingDamage:null,damageButton=$('combat-damage'),cancelDamage=$('combat-cancel-damage'),pendingNote=$('combat-pending-damage');
  $('combat-attack').hidden=!!pending||recovering;
  const attackReason=actionBlockReason({concentration:concentrationPending(),pendingDamage:!!state.pendingDamage,pendingShove:!!state.pendingShove,locked:diceBlocked,life:a.hp===0&&life!=='dead'&&life!=='dying'&&life!=='stable'?'stable':life,conditions:tokenConditions(a).filter(c=>ACTION_BLOCKING_CONDITIONS.includes(c)),spent,busy:attackPending||coverPending||stepPending||endPending||healthPresentation.hasPending(),hasTarget:!!target,talentSpent:!!chosen?.spent,fullHealth:!!potionRecoveryPreview(a,chosen)?.full,out,totalCover:!isShove&&totalCover,shoveError,handError});
  $('combat-attack').disabled=recovering||!!attackReason||select.disabled;
  const dmRulings=$('combat-rulings');dmRulings.hidden=coverEditor.hidden&&modeEditor.hidden;
  if(dmRulings.hidden)dmRulings.open=false;
  $('combat-move-guide').hidden=!!resolving;
  renderMoveGuide($('combat-move-guide-list'),describeMoveChoices(all,weapon?.name||'Attack',{canAdd,recovering:canRecover,actor:a,dm}),action,{disabled:action.disabled||!!resolving});
  const attackRestriction=$('combat-attack-restriction'),visibleReason=pending||recovering?'':attackReason;
  attackRestriction.hidden=!visibleReason;if(attackRestriction.textContent!==visibleReason)attackRestriction.textContent=visibleReason;
  if(visibleReason){$('combat-attack').title=visibleReason;if(visibleReason===rangeLabel)cue.textContent='';if(totalCover&&visibleReason==='Total cover blocks this attack.')coverNote.hidden=true;}
  damageButton.hidden=!pending;cancelDamage.hidden=!pending||!dm;pendingNote.hidden=!pending;
  clearTimeout(damageReadyTimer);
  if(pending){const wait=Math.max(0,pending.availableAt-realmNow(socket));damageButton.textContent='Roll damage · '+pendingDamageFormula(pending);damageButton.disabled=!!wait||diceBlocked||attackPending||stepPending||healthPresentation.hasPending();cancelDamage.disabled=attackPending;pendingNote.textContent=(healthPresentation.hasPending()?'Attack rolling… ':pending.critical?'Critical hit! ':'Hit confirmed. ')+(resolving?.action?resolving.action+' → '+pending.target+' · ':'')+(wait||healthPresentation.hasPending()?'Wait for the attack roll to finish.':diceBlocked?'The DM will roll damage.':attackPending?'Waiting for damage roll…':'Roll damage when ready.');if(wait)damageReadyTimer=setTimeout(combatControls,Math.min(wait+30,2700));}

  const stand=$('combat-stand'),standError=standEligibility(state,a);stand.hidden=!hasCondition(a,'Prone');stand.disabled=!!standError||!!state.pendingDamage||attackPending||stepPending||endPending||concentrationWaiting();stand.textContent='Stand up · '+standCost(a)+' ft';stand.title=standError||'Spend movement without using your action.';
  $('combat-dash').disabled=$('combat-dodge').disabled=!!resolving||concentrationWaiting()||spent||unavailable||attackPending||stepPending;
  const help=$('combat-help'),helpError=helpEligibility(state,a,target?.o);
  help.hidden=!a.ownerId;
  help.disabled=!!resolving||concentrationWaiting()||spent||unavailable||attackPending||stepPending||endPending||!!helpError;
  help.title=helpError||'Distract this enemy to give the next allied attack advantage.';
  const save=$('combat-death-save'),aid=$('combat-first-aid'),dying=life==='dying';
  save.hidden=!dying;save.disabled=concentrationWaiting()||diceBlocked||attackPending||stepPending||(a.deathSaveRound||0)>=state.round;save.textContent=(a.deathSaveRound||0)>=state.round?'Death save rolled':'Roll death save';
  aid.hidden=deathStatus(target?.o)!=='dying'||unavailable;aid.disabled=concentrationWaiting()||diceBlocked||spent||attackPending||stepPending||unavailable||!target||target.feet>5;
  if(recovering&&document.activeElement===$('combat-attack'))action.focus({preventScroll:true});
  if(recovering){moveNote.textContent=recoveryMessage({life,targets:targetChoices,target,spent,locked:diceBlocked});cue.textContent='';cue.classList.remove('out-of-range');coverNote.hidden=modeNote.hidden=true;}
  $('combat-target').closest('.combat-target-field').hidden=recovering&&!targetChoices.length;
  const completion=combatTurnCompletion({spent,resolving:!!resolving,unavailable,remaining:remainingMovement(a,state.round,carrying),canMove:!tokenCannotMove(a),busy:attackPending||stepPending||endPending,block:pendingTurnReason(state),turnControl:dm&&a.ownerId!==getSelf()?'Next turn':'End turn'});
  const attackRow=$('combat-attack-row'),hint=$('combat-finish-hint'),focus=document.activeElement;
  if(completion.compact&&!attackRow.hidden&&(attackRow.contains(focus)||['combat-dash','combat-dodge','combat-help'].includes(focus?.id)))$('combat-actor').focus({preventScroll:true});
  attackRow.hidden=completion.compact;hint.hidden=!completion.compact;if(hint.textContent!==completion.hint)hint.textContent=completion.hint;
  $('combat-dash').hidden=$('combat-dodge').hidden=completion.compact||!!resolving;help.hidden=completion.compact||!!resolving||recovering||!a.ownerId;
  if(completion.compact){moveNote.textContent='';cue.textContent='';cue.classList.remove('out-of-range');coverNote.hidden=modeNote.hidden=attackRestriction.hidden=true;}


 }
 function stepOwnToken(key){
  const button=Array.from($('combat-step').querySelectorAll('[data-step]')).find(b=>b.dataset.step===key);
  if(!open||exploring||perspective.isActive()||$('combat-action').hidden||$('combat-step').hidden||!button||button.getAttribute('aria-disabled')==='true')return;
  const token=state.objects.find(o=>o.id===state.activeTurn),destination=token&&tokenStepDestination(token,state.grid||24,key);if(!destination)return;
  const carrying=grappleUI.carryTargets(token);
  stepPending=true;combatControls();
  request('board-token-move',{id:token.id,sequence:state.turnSequence,step:key,...destination,...(carrying.length?{carry:grappleCarryPayload(carrying),expectedX:token.x,expectedY:token.y,grid:state.grid||24}:{})},r=>{stepPending=false;if(r)sound(battleFootstep(state.encounter?.terrain));combatControls()});
 }
 const stickStep=dirs=>{if(dirs.length)stepOwnToken('Arrow'+dirs[0][0].toUpperCase()+dirs[0].slice(1))};
 const stickRoot=$('combat-stick'),stickHome=stickRoot.parentElement,phonePointer=matchMedia('(pointer: coarse), (max-width: 760px)');
 const battleStick=bindJoystick(stickRoot,{cardinal:true,onChange:stickStep,onRepeat:stickStep,enabled:()=>open&&!exploring&&!perspective.isActive()&&!$('combat-step').hidden&&!$('combat-action').hidden&&socket.connected&&stickRoot.getClientRects().length>0});
 const walkRoot=stickRoot.cloneNode(true),walkHome=$('board-stage');
 walkRoot.id='board-walk-stick';walkRoot.setAttribute('aria-label','Map exploration joystick');walkRoot.hidden=true;walkHome.append(walkRoot);
 const walkAllowed=()=>open&&exploring&&!!local&&!perspective.isActive()&&socket.connected&&!document.activeElement?.matches('input,select,textarea,[contenteditable=true]')&&![...document.querySelectorAll('.realm-modal:not([hidden])')].some(blocksBattleMovement);
 const boardWalkStick=bindJoystick(walkRoot,{onChange:dirs=>{exploreHeld.clear();for(const d of dirs)exploreHeld.add(d)},enabled:()=>walkAllowed()&&walkRoot.getClientRects().length>0});
 const updateMiniStick=()=>{
  const mini=['sheet-panel','inventory-panel'].some(id=>!$(id).hidden),mobile=phonePointer.matches;
  syncMiniBattleStick(stickRoot,stickHome,document.body,mobile&&open&&!exploring&&!perspective.isActive()&&mini&&!$('combat-step').hidden&&!$('combat-action').hidden,battleStick.stop);
  const walking=mobile&&open&&exploring&&!!local&&!perspective.isActive();
  if(walkRoot.hidden!==!walking){walkRoot.hidden=!walking;if(!walking)boardWalkStick.stop()}
  syncMiniBattleStick(walkRoot,walkHome,document.body,walking&&mini,boardWalkStick.stop);
 };
 document.addEventListener('focusin',e=>{if(e.target.matches?.('input,textarea,select,[contenteditable=true]')){keys.clear();boardWalkStick.stop()}});

 const stickLayoutObserver=new MutationObserver(updateMiniStick);
 for(const id of ['sheet-panel','inventory-panel','combat-action','combat-step','board-shell'])stickLayoutObserver.observe($(id),{attributes:true,attributeFilter:['hidden']});
 phonePointer.addEventListener('change',updateMiniStick);

 socket.on('disconnect',()=>{battleStick.stop();boardWalkStick.stop();keys.clear()});
 for(const button of $('combat-step').querySelectorAll('[data-step]'))button.onclick=()=>stepOwnToken(button.dataset.step);
 // The document handler below routes keyboard movement from the canvas and nonblocking mini panels.
 $('combat-end-turn').onclick=()=>{
  const button=$('combat-end-turn'),id=state.activeTurn,sequence=state.turnSequence;
  if(button.hidden||button.disabled)return;
  endPending=true;combatControls();
  request('board-end-turn',{id,sequence},r=>{endPending=false;if(r){endedSequence=sequence;sound('choose')}combatControls()});
 };
 $('combat-death-save').onclick=()=>{if(attackPending)return;attackPending=true;combatControls();request('board-death-save',{id:state.activeTurn},()=>{attackPending=false;combatControls()})};
 $('combat-first-aid').onclick=()=>{if(attackPending||!$('combat-target').value)return;attackPending=true;combatControls();request('board-first-aid',{id:state.activeTurn,targetId:$('combat-target').value},()=>{attackPending=false;combatControls()})};
 for(const action of ['dash','dodge','help','stand'])$('combat-'+action).onclick=()=>{if(attackPending)return;attackPending=true;combatControls();request('board-action',{id:state.activeTurn,action,...(action==='help'?{targetId:$('combat-target').value}:{})},()=>{attackPending=false;combatControls()})};
 function addEffect(id,kind,amount){if(!open||exploring)return;effects.push({id,kind,amount,at:performance.now()});if(effects.length>24)effects.shift()}
 const combatJournal=createCombatLog($('board-roll-log'));
 function logCombat(text,cls,tracking){combatJournal.write(text,cls,tracking)}
 socket.on('board-damage-cancelled',r=>{if(r?.damageRollId)logCombat((r.private?'Private · ':'')+r.attack+' → '+r.target+' · '+r.reason+' · No damage rolled','action',{id:r.damageRollId,phase:'cancelled'})});
 socket.on('board-enemy-defeated',r=>{if(!r||r.encounterId!==state.encounter?.id||r.cause==='unseen'&&dm)return;if(open&&!exploring&&cinematic.defeat({targetId:r.targetId,hit:true,remaining:0,damage:r.hpLost},state.objects,state.encounter))logCombat((r.private?'Private · ':'')+r.name+(r.cause==='ruling'?' · Defeated by DM ruling':' · Defeated'),'hit')});
 socket.on('board-reinforcements-result',r=>{if(!r||r.encounterId!==state.encounter?.id)return;logCombat('Reinforcements · '+(r.tokens||[]).map(o=>o.label).join(' / ')+' · '+r.side,'action');if(open&&!exploring){for(const row of r.tokens||[])addEffect(row.id,'arrival',0);sound('arena-cue-quake')}});
 socket.on('board-scene-cue-result',r=>{if(!open||exploring||!sceneFX.add(r,state.encounter?.id))return;logCombat('Scene · '+r.title+' · '+r.message,'action')});
 socket.on('board-hazard-result',r=>{if(!r||r.encounterId!==state.encounter?.id)return;const targets=(r.rows||[]).filter(row=>state.objects.some(o=>o.id===row.id&&!o.hidden));if(!targets.length)return;logCombat(r.name+' · '+targets.map(row=>row.name+': '+(row.saveResult?'save '+row.saveResult+' · ':'')+(row.damage===0?(row.affinity==='immune'?'immune':'0 HP'):row.hpLost+' HP'+(row.absorbed?' · '+row.absorbed+' THP':''))).join(' | '),'action');if(open&&!exploring){hazardFX.add({...r,rows:targets});sound(hazardSound(r.type));for(const row of targets){addEffect(row.id,row.damage===0?(row.affinity==='immune'?'immune':row.saveResult==='passed'?'saved':'miss'):row.absorbed&&!row.hpLost?'shield':'hit',row.hpLost||row.absorbed);if(!perspective.isActive()&&row.remaining>0)bossPhases.reveal({encounterId:r.encounterId,targetId:row.id,hit:true,hpLost:row.hpLost,remaining:row.remaining},state.objects,state.encounter)}}});
 socket.on('forced-motion-result',r=>{if(!r?.distance)return;logCombat((r.private?'Private · ':'')+r.name+' · Forced movement '+r.distance+' ft','action');addEffect(r.id,'forced',r.distance);if(open&&!exploring)sound('knockdown')});
 socket.on('board-action-result',r=>{logCombat(r.name+' · '+(r.action==='stand'?'Stood up · '+r.cost+' ft used':r.action==='dash'?'Dash: extra movement':r.action==='help'?'Help: distracted '+r.target+' for the next allied attack':'Dodge: incoming attacks have disadvantage'),'action');addEffect(r.action==='help'?r.targetId:r.id,r.action);sound(r.action==='stand'?'stand-up':r.action==='dash'?'dash':r.action==='help'?'choose':'dodge')});
 socket.on('board-species-result',r=>{logCombat(r.attack+' · '+r.name+' → '+r.target+' · '+r.effect,'action');if(open&&!exploring)combatVfx.add('talent',r,state.objects,{encounterId:state.encounter?.id||null});addEffect(r.targetId,'talent',r.effect)});
 $('combat-target').onchange=()=>{suggestedTarget='';if(!$('combat-target').value&&state.bossDefaultTarget)attackKey='';combatControls()};
  $('combat-ability').onchange=()=>{
  if($('combat-ability').value!=='__quick__'){priorAbility=$('combat-ability').value;combatControls();return}
  $('combat-ability').value=priorAbility;const actor=state.objects.find(o=>o.id===state.activeTurn);
  if(!quickMoveUI(state,getSelf(),dm).canCreate||!actor?.ownerId||!state.round)return;quickTurn={tokenId:actor.id,sequence:state.turnSequence};$('quick-attack-form').reset();
  $('quick-attack-title').textContent=dm?'New attack':'Request a new move';$('quick-attack-save').textContent=dm?'Add attack':'Request DM approval';$('quick-attack-explanation').textContent=dm?'Otherwise this move is available only for the current turn. Adding a move does not roll or consume the action.':'Your DM must approve the requested move before use. If not permanent, it lasts only this turn. Requesting does not spend your action.';$('quick-attack-actor').textContent=(dm?'Create an attack for ':'Propose an attack for ')+actor.label+'.';$('quick-attack-status').textContent='';$('quick-attack-panel').hidden=false;showQuickMode();$('quick-attack-name').focus();
 };
 function showQuickMode(){const fixed=$('quick-attack-damage-mode').value==='fixed';$('quick-attack-fixed-label').hidden=!fixed;$('quick-attack-die-label').hidden=fixed;
  const multiplier=Number($('quick-attack-multiplier').value),amount=fixed?$('quick-attack-fixed').value||'0':'1d'+$('quick-attack-die').value;
  $('quick-attack-formula').textContent='Damage on hit: '+multipliedAmount(amount,multiplier)+(multiplier%1?' · Round down.':'')+(fixed?' · Fixed damage.':' · Critical hits double dice first.');
 }
 for(const id of ['quick-attack-damage-mode','quick-attack-multiplier','quick-attack-die','quick-attack-fixed'])$(id).addEventListener('input',showQuickMode);
 $('quick-attack-close').onclick=()=>{$('quick-attack-panel').hidden=true;quickTurn=null};
 $('quick-attack-form').onsubmit=e=>{e.preventDefault();if(!quickMoveMatches(quickTurn,state.activeTurn,state.turnSequence)){$('quick-attack-status').textContent='The turn changed. Open a new move.';return}
  const button=$('quick-attack-save');if(button.disabled)return;button.disabled=true;const ticket=quickTurn;
  request(dm?'board-quick-move':'board-quick-move-request',{...ticket,name:$('quick-attack-name').value,ability:$('quick-attack-ability').value,damageType:$('quick-attack-type').value,damageMode:$('quick-attack-damage-mode').value,sides:Number($('quick-attack-die').value),fixedDamage:Number($('quick-attack-fixed').value),damageMultiplier:Number($('quick-attack-multiplier').value),rollMode:$('quick-attack-roll').value,permanent:$('quick-attack-permanent').checked},r=>{button.disabled=false;if(quickTurn!==ticket||!quickMoveMatches(ticket,state.activeTurn,state.turnSequence)){if(r)tell(r.message);return}if(!r){$('quick-attack-status').textContent='Unable to add attack. Check the active turn.';return}
   $('quick-attack-panel').hidden=true;quickTurn=null;if(r.ability)quickChoice={...ticket,abilityId:r.ability.id};abilityKey='';combatControls();tell(r.message);sound('choose')})
 };
 document.addEventListener('pointerdown',e=>{if(!$('quick-attack-panel').hidden&&e.target instanceof Element&&e.target.closest('#board-shell')&&!e.target.closest('#combat-ability, #quick-attack-panel')){$('quick-attack-panel').hidden=true;quickTurn=null}},true);
 $('combat-cover').onchange=()=>{
  if(!dm||coverPending||$('combat-cover-editor').hidden)return;
  const targetId=$('combat-target').value,degree=$('combat-cover').value;
  if(!targetId||!Object.hasOwn(COVER,degree))return;
  coverPending=true;combatControls();
  request('board-cover',{targetId,degree,sequence:state.turnSequence},()=>{coverPending=false;combatControls()});
 };
 $('combat-mode').onchange=()=>{
  if(!dm||coverPending||$('combat-mode-editor').hidden)return;
  const targetId=$('combat-target').value,mode=$('combat-mode').value;
  if(!targetId||!ATTACK_MODES.includes(mode))return;
  coverPending=true;combatControls();
  request('board-attack-mode',{targetId,mode,sequence:state.turnSequence},()=>{coverPending=false;combatControls()});
 };
 $('combat-damage').onclick=()=>{const p=state.pendingDamage;if(!p||$('combat-damage').disabled)return;attackPending=true;combatControls();request('board-damage',{id:p.id},()=>{attackPending=false;combatControls()})};
 $('combat-cancel-damage').onclick=()=>{const p=state.pendingDamage;if(!dm||!p||$('combat-cancel-damage').disabled)return;attackPending=true;combatControls();request('board-damage-cancel',{id:p.id},()=>{attackPending=false;combatControls()})};
 $('combat-attack').onclick=()=>{if($('combat-attack').disabled)return;attackPending=true;combatControls();const value=$('combat-ability').value;if(['__shove__','__grapple__'].includes(value))request('board-shove-begin',{attackerId:state.activeTurn,targetId:$('combat-target').value,effect:value==='__grapple__'?'grapple':shoveUI.effect.value,sequence:state.turnSequence},()=>{attackPending=false;combatControls()});else request('board-attack',{attackerId:state.activeTurn,targetId:$('combat-target').value,abilityId:value||null},()=>{attackPending=false;combatControls()})};
 function revealCombatRoll(event,r){
  if(!battleEventInScope(r,battlePresentationScope(state)))return;
  if(healthPresentation.release(r)){receive(rawBoard);perspective.refreshPresentation()}
  const privacy=r.private?'Private · ':'';
  if(event==='board-roll'){
   if(Array.isArray(r.dice))logCombat(privacy+(r.mode&&r.mode!=='normal'?r.mode+' · 2d'+r.sides+' ['+r.rolls.join(', ')+'] kept '+r.dice[0]+' ':r.dice.length+'d'+r.sides+' ['+r.dice.join(', ')+'] ')+(r.modifier>=0?'+':'')+r.modifier+' = '+r.total,'action');
   return;
  }
  if(event==='death-save-result'){logCombat(privacy+r.name+' · Death save · '+r.face+' · '+r.outcome,r.status==='dead'?'miss':'action');return}
  if(event==='grapple-escape-result'){logCombat(privacy+r.name+' · '+r.skill+' · '+r.total+' vs DC '+r.dc+' · '+(r.passed?'Escaped':'Still grappled'),r.passed?'action':'miss');if(r.passed)addEffect(r.id,'escape');return}
  if(event==='shove-save-result'){logCombat(r.name+' · '+r.ability+' save · '+(r.automatic?'Automatic failure':r.total+' vs DC '+r.dc)+' · '+r.outcome,r.passed?'action':'hit');if(!r.passed&&r.moved)addEffect(r.targetId,'forced',r.moved);if(!r.passed&&r.effect==='grapple')addEffect(r.targetId,'grapple');return}
  if(event==='concentration-save-result'){logCombat(privacy+r.name+' · '+r.effect+' · '+r.total+' vs DC '+r.dc+' · '+(r.passed?'Concentration held':'Concentration broken'),r.passed?'action':'miss');return}
  if(event==='first-aid-result'){logCombat(privacy+r.name+' → '+r.target+' · First aid · '+r.total+' · '+(r.passed?'Stable':'Failed'),r.passed?'action':'miss');if(r.passed)addEffect(r.targetId,'heal',0);return}
  if(!['board-attack-result','board-damage-result'].includes(event))return;
  if(r.awaitingDamage){logCombat(privacy+r.attack+' → '+r.target+' · '+(r.critical?'CRITICAL HIT':'Hit')+' · '+combatAttackEquation(r)+' · Roll damage next','action',{id:r.damageRollId,phase:'pending'});if(open&&!exploring)combatVfx.add(event,r,state.objects,{boss:isBoss(state.objects.find(o=>o.id===r.attackerId),state.encounter),silent:r.private&&perspective.isActive(),encounterId:state.encounter?.id||null});return;}
  if(r.kind==='heal'){logCombat(privacy+r.attack+' → '+r.target+' · '+r.weapon+' · ['+(r.damageDice||[]).join(', ')+'] · +'+r.healing+' HP · '+r.remaining+' HP','action');if(open&&!exploring)combatVfx.add(event,r,state.objects,{silent:r.private&&perspective.isActive(),encounterId:state.encounter?.id||null});addEffect(r.targetId,'heal',r.healing);return}
  logCombat(privacy+r.attack+' → '+r.target+' · '+r.weapon+' · '+(r.critical?'CRITICAL':r.hit?'Hit':'Miss')+' · '+combatAttackEquation(r)+' vs AC '+r.ac+(r.hit?' · '+r.damage+' '+(r.damageType||'damage')+(r.damageMultiplier?' · '+(r.damageDice?.length?multipliedAmount(r.damageDice.join('+')+(r.damageBonus?r.damageBonus>0?'+'+r.damageBonus:String(r.damageBonus):''),r.damageMultiplier)+' → '+r.rawDamage+' raw':fixedDamageEquation(r.damageBonus,r.damageMultiplier)+' raw'):'')+(r.affinity?' · '+affinityText(r):'')+(r.absorbed?' · '+r.absorbed+' THP absorbed':'')+' · '+r.remaining+' HP':''),r.critical?'critical':r.hit?'hit':'miss',{id:r.damageRollId,phase:'resolved'});
  // Special boss windups own their own target FX. Ordinary combat still uses
  // the default damage float at the same instant the shared dice lands.
  const bossHit=bossFx.attack(r,state.objects,state.encounter);
  if(open&&!exploring)combatVfx.add(event,r,state.objects,{boss:bossHit,silent:r.private&&perspective.isActive(),encounterId:state.encounter?.id||null});
  if(open&&!exploring){cinematic.defeat(r,state.objects,state.encounter);if(!perspective.isActive())bossPhases.reveal(r,state.objects,state.encounter)}
  const impact=()=>{const shield=r.hit&&r.absorbed&&!r.hpLost;addEffect(r.targetId,r.affinity==='immune'?'immune':shield?'shield':r.critical?'critical':r.hit?'hit':'miss',shield?r.absorbed:r.hpLost??r.damage)};if(!bossHit)impact();else{const encounterId=state.encounter?.id;setTimeout(()=>{if(state.encounter?.id===encounterId)impact()},395)};
 }
 function receive(s){rawBoard=s;healthPresentation.reconcile(s);s=healthPresentation.project(s);const oldEncounterId=state.encounter?.id;const turnChanged=state.activeTurn!==s.activeTurn||state.encounter?.id!==s.encounter?.id;if(state.turnSequence!==s.turnSequence){battleStick.stop();if(releasedDrag)stepPending=false;releasedDrag=null}const oldPrice=state.priceMultiplier||1;const was=state.active,wasEncounter=state.encounter?.phase,oldArena=state.encounter?.phase==='active'?state.encounter.id:null,newArena=s.encounter?.phase==='active'?s.encounter.id:null;if(oldArena!==newArena){combatJournal.beginEncounter(newArena);drag=null;selected=null;measurement=null;lastServiceSite=null;lastServiceOptions=[];$('board-services').hidden=true;releasedDrag=null;stepPending=false;}state=s;refreshBattleAmbience();if(open&&wasEncounter!==s.encounter?.phase)requestAnimationFrame(resize);postureTracker.prune((s.objects||[]).map(o=>o.id));previewPostureTracker.prune((s.objects||[]).map(o=>o.id));if(oldArena!==newArena&&s.encounter?.phase==='active'){toolsExpanded=false;tool='select';selected=null;drag=null;$('board-label').value='';$('board-color').value='gold';$('board-private').checked=false;toolPane.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool==='select'));if(dm||s.dm)tell('Fresh arena · Use Show DM tools to add scenery or NPCs.')}
 if(typeof s.dm==='boolean'){dm=s.dm;$('dm-login').hidden=!dm;$('dm-login').textContent='Dungeon Master tools'}
 if(s.campaign){$('campaign-badge').hidden=false;$('campaign-label').textContent=s.campaign.name||'Your campaign';const host=s.dm&&s.campaign.role==='host'&&/^[A-Z2-9]{8}$/.test(s.campaign.code||'');const text=host?'Join code: '+s.campaign.code:'';if($('campaign-code').textContent!==text||!host)hideCampaignInvite();$('campaign-code').textContent=text;$('campaign-invite').hidden=!host;$('board-copy-code').hidden=!host||s.encounter?.phase==='active';}if(oldPrice!==(state.priceMultiplier||1)&&lastServiceOptions.length&&!$('board-services').hidden)showServices(lastServiceOptions);if(!state.objects)state.objects=[];$('board-open').hidden=!(dm||s.active);$('board-explore').hidden=!s.active||!getSelf()||s.encounter?.phase==='active';if(s.encounter?.phase==='active'&&exploring){exploring=false;refreshBattleAmbience();socket.emit('board-leave');$('board-explore').textContent='Explore map';}$('board-share').textContent=s.active?'Close map to players':'Open map to players';$('board-grid').value=s.grid||24;if(dm&&typeof s.notes==='string'&&document.activeElement!==$('map-notes'))$('map-notes').value=s.notes;
 const completion=finishFlow.observe({realmId:socket.realm||socket.latestSnapshot?.realmId,playerId:getSelf()||socket.id,encounter:presentationEncounter(s.encounter),completed:s.completedVictory});
 if(!completion&&['joining','active'].includes(s.encounter?.phase)&&s.encounter.id!==oldEncounterId){clearTimeout(announceTimer);announceTimer=null;if(lootReveal.isOpen())lootReveal.hide();}
 if(!completion&&['joining','active'].includes(s.encounter?.phase)&&finishHeld){clearTimeout(completionTimer);completionTimer=null;finishHeld=false;finishStageKey='';lootReveal.hide();encounters.clearFinalReport();$('board-shell').removeAttribute('data-victory-presentation')}
 encounters.receive(s.encounter,typeof s.dm==='boolean'?s.dm:dm,s.objects);bossFx.watch(s.objects,s.encounter);if(open&&!exploring){bossPhases.sync(s.objects,s.encounter);cinematic.enter(s.encounter);cinematic.sync(s.objects,s.encounter)}
 if(completion)presentCompletion(completion);else if(open&&s.encounter?.won&&(s.encounter.joined||dm)&&!announceTimer&&!lootReveal.isOpen()&&finishFlow.announcement(presentationEncounter(s.encounter)))announce(1800);
 if(shouldReturnFromEncounter({open,previousPhase:wasEncounter,nextPhase:s.encounter?.phase,presentation:completion}))hide(false);
 const encounterBusy=['joining','active'].includes(s.encounter?.phase);
 for(const id of ['board-clear','board-share','board-generate','board-init','assign-token'])$(id).disabled=encounterBusy;

 if(!s.active&&!dm&&open&&!finishHeld)hide();if(s.active&&!was&&!dm&&getSelf())tell('The DM opened a battle map. Use Menu → Open battle map.');if(selected&&!s.objects.some(o=>o.id===selected))selected=null;
 const active=s.activeTurn,round=s.round||0,order=s.turns||[];
 const victory=victoryState(s.encounter),acting=s.objects.find(o=>o.id===active),cue=$('turn-now'),myTurn=acting?.type==='token'&&acting.ownerId===getSelf()&&initiativeEligible(acting),nowLabel=round?(myTurn?'Your turn':acting?(initiativeEligible(acting)?(acting.label||'Token')+' is acting':(acting.label||'Token')+' · '+initiativeStatus(acting)+' · Advance turn'):'Waiting for the DM'):'Combat has not started';
 const displayTurn=victory?(myTurn?'Your recovery turn':acting&&initiativeEligible(acting)?(acting.label||'Adventurer')+' · Recovery turn':victory.detail):nowLabel;if(cue.textContent!==displayTurn)cue.textContent=displayTurn;
 cue.classList.toggle('your-turn',myTurn);
 const ground=$('battle-ground-name');ground.hidden=s.encounter?.phase!=='active';ground.textContent=ground.hidden?'':battleTerrainName(s.encounter.terrain);
 combatRoster.render(s,getSelf());
 const tracker=$('turn-tracker'),nextHidden=!order.length&&!round;
 if(tracker.hidden!==nextHidden){tracker.hidden=nextHidden;if(open)requestAnimationFrame(resize)}
 tracker.classList.toggle('encounter-won',!!victory);$('turn-round').textContent=victory?victory.roundLabel:round?'Round '+round:'Initiative';
 const autoInit=$('board-auto-init'),unlisted=s.initiativeMissingCount||0;
 autoInit.disabled=!dm||!!round||encounterBusy||!unlisted;
 autoInit.textContent=unlisted?'Roll missing initiative ('+unlisted+')':'Roll missing initiative';
 renderInitiativeTies($('initiative-ties'),$('initiative-tie-list'),order,s.objects,dm&&!round&&!encounterBusy,(data,done)=>update({action:'initiative-tie',...data},r=>{done(!!r);if(r){sound('choose');tell(r.message||'Tie order updated.')}}));

 const turnBlock=healthPresentation.hasPending()?'Waiting for the roll result.':pendingTurnReason(s),blockNotice=$('turn-block-reason');
 blockNotice.hidden=!turnBlock;if(blockNotice.textContent!==turnBlock)blockNotice.textContent=turnBlock;
 $('turn-next').title=turnBlock; $('turn-prev').title=turnBlock; $('combat-end-turn').title=turnBlock;
 $('turn-next').textContent=round?'Next turn':'Start combat';
 $('turn-next').disabled=concentrationWaiting()||!!s.pendingDamage||!canStepInitiative(s,'next')||s.encounter?.phase==='joining';$('turn-reset').disabled=!round||s.encounter?.phase==='active';
 $('turn-prev').disabled=concentrationWaiting()||!!s.pendingDamage||!round||!canStepInitiative(s,'previous');
 if(open)refreshToolPane();
 const clickable=dm&&s.encounter?.phase==='active'&&!!round,turnKey=JSON.stringify([clickable,active,!!s.pendingDamage,concentrationWaiting(),s.turnSequence,order.map(t=>{const o=s.objects.find(o=>o.id===t.id);return[t.id,t.initiative,t.initiativeDetail,o?.label,initiativeStatus(o)]})]);
 if($('turn-list').dataset.key!==turnKey){$('turn-list').dataset.key=turnKey;$('turn-list').replaceChildren();for(const t of order){
  const o=state.objects.find(o=>o.id===t.id),defeated=initiativeStatus(o),row=document.createElement(clickable?'button':'div');row.className='initiative-chip';row.classList.toggle('current',t.id===active&&!defeated);row.classList.toggle('initiative-defeated',!!defeated);if(t.id===active&&!defeated)row.setAttribute('aria-current','step');row.textContent=(o?.label||'Token')+' · '+t.initiative+(defeated?' · '+defeated:'');const math=initiativeDescription(t);row.title=math+(defeated?' · Skipped by turn order until revived':'');row.setAttribute('aria-description',row.title);
  if(clickable){row.type='button';row.disabled=concentrationWaiting()||!!s.pendingDamage||t.id===active||!!defeated;row.title=math+(defeated?' · Skipped until revived':' · Select this turn without resetting the round');row.onclick=()=>update({action:'turn-select',id:t.id,sequence:state.turnSequence},r=>{if(r)sound('choose')});}
  $('turn-list').append(row);
 }if(open&&turnChanged)requestAnimationFrame(()=>revealActiveChip($('turn-list')));}
 const own=state.objects.find(o=>o.type==='token'&&!o.hidden&&o.ownerId===getSelf());
 const participant=s.encounter?.phase==='active'&&s.encounter.participants?.includes(own?.id),ownTurn=!!participant&&active===own?.id&&initiativeEligible(own);
 const card=$('board-character-card'),original=$('character-toggle').closest('.action-panel');card.hidden=!participant;card.classList.toggle('own-turn',ownTurn);original?.classList.toggle('own-turn',ownTurn);$('board-your-turn').hidden=$('hud-your-turn').hidden=!ownTurn;$('board-your-turn').textContent=$('hud-your-turn').textContent=victory?'Recovery turn':'Your turn';
 if(turnCue.observe(s,getSelf())){clearTimeout(pulseTimer);card.classList.remove('turn-arrived');original?.classList.remove('turn-arrived');if(!reduceMotion){void card.offsetWidth;card.classList.add('turn-arrived');original?.classList.add('turn-arrived');pulseTimer=setTimeout(()=>{card.classList.remove('turn-arrived');original?.classList.remove('turn-arrived')},1050)}sound('turn-ready')}else if(!ownTurn){clearTimeout(pulseTimer);card.classList.remove('turn-arrived');original?.classList.remove('turn-arrived')}
 ownConditionRef.render(participant?own:null,round);
 if(participant){$('board-character-name').textContent=own.label||'Character';$('board-character-hp').textContent=(own.hp??0)+' / '+(own.maxHp??0)+' HP'+(own.tempHp?' +'+own.tempHp+' THP':'');const conditions=$('board-character-conditions');conditions.hidden=!conditionLabel(own);conditions.textContent=conditionLabel(own);conditions.title=conditionHelpRows(own,round).map(r=>r.name+': '+r.description+' '+r.duration).join('\n');const portrait=$('board-character-portrait').getContext('2d');portrait.clearRect(0,0,32,36);portrait.drawImage($('portrait'),0,0);}
 if(!dm&&own&&open&&!exploring&&s.active){const turn=round?(active===own.id?(initiativeEligible(own)?'Your turn · '+remainingMovement(own,round,grappleUI.carryTargets(own))+' ft remaining':'Your character is dead · End turn'):'Waiting for your turn'):'Drag your token to move';tell(victory?(ownTurn?'Your recovery turn · Aid or heal your companions':victory.caption):turn)}
 if(dm&&selected&&!s.objects.some(o=>o.id===selected))selected=null;if(!selected)tokenEditor.hidden=true;syncSidebar();syncTokenStatInputs();
 focusUI.select(selected);focusUI.render();grappleUI.select(selected);forceUI.select(selected);shoveProfile.select(selected);combatControls();perspective.receive(s);

 }
 socket.on('board-state',receive);socket.on('board-explorers',p=>{people=p;local=people.find(v=>v.id===getSelf())||null;updateMiniStick()});const mapLoader=createBoardMapLoader({onChange:image=>{map=image;resize()}});socket.on('board-map',url=>mapLoader.load(url));
 socket.on('disconnect',reason=>{healthPresentation.reset();resumeBoard=reason==='transport close'&&open?{exploring,encounterId:state.encounter?.phase==='active'?state.encounter.id:null}:null;dm=false;hide(false);$('dm-login').hidden=true;hideCampaignInvite();$('campaign-invite').hidden=$('board-copy-code').hidden=true;$('campaign-code').textContent='';$('campaign-badge').hidden=true;$('dm-login').textContent='Dungeon Master';$('board-open').hidden=true});
 socket.on('realm-resume',()=>{const previous=resumeBoard;resumeBoard=null;if(!previous||!(dm||state.active)||previous.encounterId&&(state.encounter?.phase!=='active'||state.encounter.id!==previous.encounterId))return;show();if(previous.exploring&&state.active&&state.encounter?.phase!=='active'&&!socket.resumeCustom?.me?.active)$('board-explore').onclick();else tell('Reconnected. Your current battle and turn are synchronized.')});
 async function analyze(f,known=false){if(!f)return;$('map-analysis').textContent='Analyzing terrain…';try{upload=await prepareUpload(f);if(known)upload.buildings=BUILDINGS.map(b=>({label:b.name,x:b.x/COLS,y:b.y/ROWS,x2:(b.x+b.w)/COLS,y2:(b.y+b.h)/ROWS}));$('map-analysis').textContent=upload.buildings.length+' candidate buildings detected. Generate the interactive map, then refine missed buildings if needed.';sound('choose')}catch(e){upload=null;$('map-analysis').textContent=e.message;sound('error')}}
 $('board-upload').onchange=()=>analyze($('board-upload').files?.[0]);
 $('board-sample').onclick=()=>{const c=document.createElement('canvas');c.width=640;c.height=480;paintZone(c.getContext('2d'),'emberhaven');c.toBlob(blob=>{if(blob)analyze(new File([blob],'emberhaven.jpg',{type:'image/jpeg'}),true)},'image/jpeg',.95)};
 $('board-generate').onclick=()=>{if(!upload)return tell('Choose a map image first.',true);const names=$('map-names').value.split(/[,\n]+/).map(x=>x.trim()).filter(Boolean).slice(0,30);if(!names.length)names.push('Rowan','Mara','Aldric');update({action:'build-map',image:upload.image,buildings:upload.buildings,blocks:upload.blocks,names,notes:$('map-notes').value},r=>{if(r){sound('travel');tell('Interactive terrain generated: '+upload.buildings.length+' proposed buildings, '+names.length+' residents. Review the marked entrances.')}})};
 $('map-notes').onchange=()=>{if(dm)update({action:'notes',notes:$('map-notes').value})};
 $('board-share').onclick=()=>update({action:'active',value:!state.active});
 $('board-grid').onchange=()=>update({action:'grid',value:Number($('board-grid').value)});
 $('board-clear').onclick=()=>{if(!state.objects.length)return;const b=$('board-clear');if(b.dataset.confirm==='yes'){update({action:'clear'});b.textContent='Clear objects';b.dataset.confirm='';return}b.dataset.confirm='yes';b.textContent='Click again to clear';setTimeout(()=>{b.dataset.confirm='';b.textContent='Clear objects'},3000)};
 const tokenAffinityEditor=createAffinityEditor();const saveAffinities=document.createElement('button');saveAffinities.type='button';saveAffinities.textContent='Save damage defenses';saveAffinities.onclick=()=>{if(selected)update({action:'token-affinities',id:selected,damageAffinities:tokenAffinityEditor.read()},r=>{if(r){sound('choose');tell('Damage defenses saved.')}})};tokenAffinityEditor.wrap.append(saveAffinities);$('save-token-stats').after(tokenAffinityEditor.wrap);
 const npcDamageType=createDamageTypeSelect(),npcTypeLabel=document.createElement('label');npcTypeLabel.textContent='Damage type';npcTypeLabel.append(npcDamageType);$('save-token-attack').before(npcTypeLabel);
 let statBase=null,statConflicts=[],statsBusy=false;
 const statInputs=()=>Object.fromEntries(Object.entries(TOKEN_STAT_FIELDS).map(([k,id])=>[k,$(id).value]));
 function updateStatButton(){
  const draft=statInputs(),notice=$('token-stat-conflict'),reload=$('reload-token-stats');
  if(statBase)statConflicts=statConflicts.filter(k=>String(draft[k])!==String(statBase.values[k]));
  notice.hidden=!statConflicts.length;reload.hidden=notice.hidden;reload.disabled=statsBusy;
  notice.textContent=statConflicts.length?'Changed during your edit: '+statConflicts.map(k=>TOKEN_STAT_NAMES[k]+' is now '+statBase.values[k]).join(', ')+'. Use the latest values or match them manually.':'';
  const invalid=Object.values(TOKEN_STAT_FIELDS).some(id=>$(id).value===''||!$(id).checkValidity())||Number(draft.hp)>Number(draft.maxHp);
  $('save-token-stats').disabled=statsBusy||!statBase||!!statConflicts.length||invalid;
 }
 function resetTokenStats(o){statConflicts=[];statBase=o?{id:o.id,values:tokenStatsSnapshot(o)}:null;if(o)for(const [k,id] of Object.entries(TOKEN_STAT_FIELDS))$(id).value=statBase.values[k];updateStatButton()}
 function syncTokenStatInputs(){
  const o=dm&&state.objects.find(o=>o.id===selected&&o.type==='token');
  if(!o){if(statBase)resetTokenStats(null);return}
  if(!statBase||statBase.id!==o.id){resetTokenStats(o);return}
  const latest=tokenStatsSnapshot(o),merged=mergeTokenStatDraft(statBase.values,statInputs(),latest,statConflicts);
  for(const [k,id] of Object.entries(TOKEN_STAT_FIELDS))if($(id).value!==merged.values[k])$(id).value=merged.values[k];
  statBase={id:o.id,values:latest};statConflicts=merged.conflicts;updateStatButton()
 }
 for(const id of Object.values(TOKEN_STAT_FIELDS))$(id).addEventListener('input',updateStatButton);
 $('reload-token-stats').onclick=()=>{if(statsBusy||!statBase)return;syncTokenStatInputs();if(!statBase)return;for(const k of statConflicts)$(TOKEN_STAT_FIELDS[k]).value=statBase.values[k];statConflicts=[];updateStatButton()};
 function editToken(){
  const o=state.objects.find(o=>o.id===selected&&o.type==='token');tokenEditor.hidden=!dm||!o;focusUI.select(o?.id||null);grappleUI.select(o?.id||null);forceUI.select(o?.id||null);shoveProfile.select(o?.id||null);resetTokenStats(!dm?null:o);if(!o||!dm)return;
  const select=$('token-owner');select.replaceChildren(new Option('DM only',''));
  for(const p of state.roster||[])select.append(new Option(p.name+' · Lv. '+p.level+' '+p.className,p.id));
  if(o.ownerId&&!Array.from(select.options).some(p=>p.value===o.ownerId))select.append(new Option('Assigned character (offline)',o.ownerId));
  select.value=o.ownerId||'';
  conditionEditor.set(o,state.round||0);conditionEditor.wrap.open=false;$('npc-attack-editor').hidden=!!o.ownerId;$('attack-bonus').value=o.attackBonus??3;$('attack-die').value=o.attackDie??6;$('attack-damage').value=o.attackDamage??1;$('attack-range').value=o.attackRange??5;npcDamageType.value=o.attackDamageType||presetDamageType(o.enemyPreset);tokenAffinityEditor.set(o.damageAffinities||{});tokenAffinityEditor.wrap.open=false;
 }
 $('refresh-roster').onclick=()=>request('board-open',{},r=>{if(r){receive(r);editToken()}});
 $('assign-token').onclick=()=>{if(selected)update({action:'assign-token',id:selected,ownerId:$('token-owner').value||null},r=>{if(r){sound('join');const updated=state.objects.find(o=>o.id===selected);if(updated)$('board-label').value=updated.label;tell('Token controller updated.')}})};
 $('save-token-attack').onclick=()=>{if(selected)update({action:'token-attack-config',id:selected,bonus:Number($('attack-bonus').value),die:Number($('attack-die').value),damage:Number($('attack-damage').value),range:Number($('attack-range').value),damageType:npcDamageType.value},r=>{if(r){sound('choose');tell('Attack saved.')}})};
 $('save-token-stats').onclick=()=>{if(!selected||statBase?.id!==selected||$('save-token-stats').disabled)return;const id=selected,values=Object.fromEntries(Object.entries(statInputs()).map(([k,v])=>[k,Number(v)])),expectedStats={...statBase.values};statsBusy=true;updateStatButton();update({action:'token-stats',id,...values,expectedStats},r=>{statsBusy=false;if(r){sound('choose');tell('Token statistics saved.')}syncTokenStatInputs()})};
 $('board-delete').onclick=()=>{if(selected&&!$('board-delete').disabled){update({action:'delete',id:selected});selected=null;editToken();syncSidebar()}};
 $('board-save-object').onclick=()=>{const o=state.objects.find(o=>o.id===selected);if(o)update({action:'upsert',object:{...o,label:$('board-label').value,color:$('board-color').value,hidden:$('board-private').checked}})};
 for(const [id,step] of [['turn-prev','previous'],['turn-next','next'],['turn-reset','reset']])$(id).onclick=()=>update({action:'turn-step',step,sequence:state.turnSequence},r=>{if(r)sound('choose')});
 $('board-auto-init').onclick=()=>{if($('board-auto-init').disabled)return;$('board-auto-init').disabled=true;update({action:'roll-initiative'},r=>{if(r){sound('choose');tell('Initiative rolled for '+r.count+' token'+(r.count===1?'':'s')+'.')}else $('board-auto-init').disabled=false})};
 $('board-init').onclick=()=>{if(selected&&state.objects.some(o=>o.id===selected&&['npc','token'].includes(o.type)))update({action:'turns',turns:[...(state.turns||[]).filter(t=>t.id!==selected),{id:selected,initiative:Number($('initiative').value)}]})};
 $('board-dice-mode').onchange=()=>{const single=$('board-dice-mode').value!=='normal';if(single)$('dice-count').value='1';$('dice-count').disabled=single};
 $('dice-roll').onclick=()=>request('board-roll',{sides:Number($('dice-sides').value),count:Number($('dice-count').value),modifier:Number($('dice-mod').value),mode:$('board-dice-mode').value,private:$('dice-private').checked});
 document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{const next=b.dataset.tool;if(next!==tool&&selected)chooseObject(null);tool=next;document.querySelectorAll('[data-tool]').forEach(x=>x.classList.toggle('active',x===b));syncSidebar();measurement=null;canvas.focus();tell(tool==='building'?'Drag to size a building. Its proportions stay locked on generated battle maps.':tool==='npc'?'Click a spot to spawn a resident NPC.':tool==='wall'?'Drag a rectangle over impassable terrain.':tool==='select'?'Click and drag an object to reposition it.': 'Click or drag on the map.')});
 const resize=()=>{const generated=state.encounter?.phase==='active'&&state.encounter.terrain!=='map',w=(!generated&&map?.naturalWidth)||1000,h=(!generated&&map?.naturalHeight)||700;if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;const fit=fitBattleCanvas(w,h,vp.clientWidth,vp.clientHeight,zoom);canvas.style.width=fit.width+'px';canvas.style.height=fit.height+'px'};
 let viewportFrame=null;const queueViewportResize=()=>{if(viewportFrame!==null||!open)return;viewportFrame=requestAnimationFrame(()=>{viewportFrame=null;if(open)resize()})};
 if(typeof ResizeObserver==='function')new ResizeObserver(queueViewportResize).observe(vp);

 $('board-zoom-out').onclick=()=>{zoom=Math.max(.5,zoom/1.25);resize()};$('board-zoom-in').onclick=()=>{zoom=Math.min(4,zoom*1.25);resize()};window.addEventListener('resize',()=>{if(open)resize()});
 const pos=e=>{const b=canvas.getBoundingClientRect();return{x:clamp((e.clientX-b.left)/b.width),y:clamp((e.clientY-b.top)/b.height)}};
 const snap=p=>{const n=state.grid||24;return{x:clamp(Math.round(p.x*n)/n),y:clamp(Math.round(p.y*n)/n)}};
 const rectTypes=['rect','line','fog','building','wall'];
 const tokenHit=(p,o)=>((Math.abs(p.x-o.x)<.044&&p.y>=o.y-.09&&p.y<=o.y+.035)||(!exploring&&isBoss(o,state.encounter)&&bossHitRegion(p,o)));
 const hit=(p,o)=>o.type==='token'?(tokenHit(p,o)||(!exploring&&!perspective.isActive()&&!!visualTokens?.some(v=>v.id===o.id&&tokenHit(p,v)))):rectTypes.includes(o.type)?p.x>=Math.min(o.x,o.x2)-.012&&p.x<=Math.max(o.x,o.x2)+.012&&p.y>=Math.min(o.y,o.y2)-.012&&p.y<=Math.max(o.y,o.y2)+.012:Math.hypot(p.x-o.x,p.y-o.y)<Math.max(.022,o.size||.05);
 function bossHitRegion(p,o){const w=canvas.width,h=canvas.height,{size,x,footY}=bossTokenLayout(o,w,h);return Math.abs(p.x*w-x)<size*.49&&p.y*h<=footY+size*.11&&p.y*h>=footY-size*.86}
 const generatedBuilding=()=>state.encounter?.phase==='active'&&state.encounter.terrain!=='map';
 const placement=(p,q)=>tool==='building'&&generatedBuilding()?buildingDragBounds(p,q,canvas.width,canvas.height):{x:Math.min(p.x,q.x),y:Math.min(p.y,q.y),x2:Math.max(p.x,q.x),y2:Math.max(p.y,q.y)};
 const object=(p,q)=>({id:crypto.randomUUID().replaceAll('-',''),type:tool,...p,label:$('board-label').value||({token:'Adventurer',marker:'Pin',building:'Building',npc:'Resident',text:'Note'}[tool]||''),color:$('board-color').value,hidden:$('board-private').checked,size:tool==='npc'?.036:.05,...(rectTypes.includes(tool)?{x2:q.x,y2:q.y}:{})});
 canvas.addEventListener('pointerdown',e=>{if(!open)return;const p=pos(e);canvas.setPointerCapture(e.pointerId);canvas.focus();if(perspective.isActive())return;if(dm&&!exploring&&hazardUI.placeAt(p)){drag=null;tell('Hazard area selected. Review affected combatants before confirming.');return}if(exploring){const b=state.objects.find(o=>o.type==='building'&&hit(p,o));if(b){request('board-door',{id:b.id},r=>{if(r)sound('travel')});return}const n=state.objects.find(o=>o.type==='npc'&&hit(p,o));if(n){request('board-npc',{id:n.id},r=>{if(r)tell(r.message)});return}return}
 if(!dm){const own=[...state.objects].reverse().find(o=>o.type==='token'&&!o.hidden&&o.ownerId===getSelf()&&hit(p,o));if(own){if(stepPending||releasedDrag?.id===own.id){tell('Waiting for movement to confirm.');return}if(state.round&&state.activeTurn!==own.id){tell('Wait for your turn.',true);return}drag={start:p,end:p,o:{...own},owned:true,sequence:state.round?state.turnSequence:null,grid:state.grid||24,carry:grappleCarryPayload(grappleUI.carryTargets(own))};return}}
 if(tool==='pan'||!dm){drag={pan:true,x:e.clientX,y:e.clientY,left:vp.scrollLeft,top:vp.scrollTop};return}
 if(tool==='select'){const pick=[...state.objects].reverse(),o=pick.find(o=>o.type==='token'&&!isBoss(o,state.encounter)&&hit(p,o))||pick.find(o=>hit(p,o));chooseObject(o);if(o)drag={start:p,end:p,o:{...o}};return}
 drag={start:p,end:p};});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;if(drag.pan){vp.scrollLeft=drag.left-(e.clientX-drag.x);vp.scrollTop=drag.top-(e.clientY-drag.y);return}drag.end=pos(e);drag.shift=!!e.shiftKey});
 function aimAt(p){
 const select=$('combat-target');if($('combat-action').hidden||select.disabled)return;
 const choice=chooseCombatTarget(p,targetChoices,hit,o=>isBoss(o,state.encounter),{dm,blocked:state.objects.some(o=>o.type==='fog'&&hit(p,o))});if(choice){suggestedTarget='';select.value=choice.o.id;combatControls()}
 }
 canvas.addEventListener('pointerup',e=>{if(!drag)return;const d=drag;drag=null;if(d.pan){if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<5)aimAt(pos(e));return}const p=d.start,q=pos(e);if(tool==='measure'){measurement={p,q};tell('Distance: '+Math.round(Math.hypot(q.x-p.x,q.y-p.y)*(state.grid||24)*5)+' ft');return}
 if(d.o){const dx=q.x-p.x,dy=q.y-p.y;if(Math.hypot(dx,dy)<.004){if((d.owned||dm)&&targetChoices.some(({o})=>o.id===d.o.id))aimAt(q);return}if(d.owned){if(d.sequence!==null&&(state.turnSequence!==d.sequence||d.grid!==(state.grid||24))){tell('The turn or map changed. Drag again.',true);return}const dest=snap({x:clamp(d.o.x+dx),y:clamp(d.o.y+dy)}),pending={id:d.o.id,...dest,fromX:d.o.x,fromY:d.o.y,at:performance.now()};releasedDrag=pending;stepPending=true;combatControls();request('board-token-move',{id:d.o.id,...dest,...(d.sequence!==null?{sequence:d.sequence,expectedX:d.o.x,expectedY:d.o.y,grid:d.grid}:{}),...(d.carry?.length?{carry:d.carry}:{})},r=>{if(r){sound(battleFootstep(state.encounter?.terrain))}else if(releasedDrag===pending){releasedDrag=null;stepPending=false;combatControls()}});return}const o=d.o.type==='building'?translateRect(d.o,dx,dy):{...d.o,x:clamp(d.o.x+dx),y:clamp(d.o.y+dy)};if(rectTypes.includes(o.type)&&o.type!=='building'){o.x2=clamp(d.o.x2+dx);o.y2=clamp(d.o.y2+dy)}update({action:'upsert',object:o});return}
 let a=e.shiftKey?snap(p):p,b=e.shiftKey?snap(q):q;if(rectTypes.includes(tool)&&tool!=='line'){const r=placement(a,b);[a,b]=[{x:r.x,y:r.y},{x:r.x2,y:r.y2}];if(b.x-a.x<.012||b.y-a.y<.012)return}
 if(dm&&['token','marker','text','npc',...rectTypes].includes(tool)){const o=object(a,b);selected=o.id;update({action:'upsert',object:o},r=>{if(r)editToken()})}});
 canvas.addEventListener('pointercancel',()=>{drag=null});
 document.addEventListener('keydown',e=>{if(!open||finishHeld||lootReveal.isOpen()||encounters.isOpen()||!$('settings-panel').hidden||!allowsMovementKey(e))return;if(e.key==='Escape'){hide();return}const modal=[...document.querySelectorAll('.realm-modal:not([hidden])')].some(blocksBattleMovement),preview=perspective.isActive(),index=battleAbilityShortcut(e,{open,exploring,preview,modal,controlsVisible:!$('combat-action').hidden,index:isBinding(e,'ability1')?0:isBinding(e,'ability2')?1:null});if(index!==null){const option=Array.from($('combat-ability').options).find(o=>o.value==='species-'+index);if(option&&!option.disabled&&!$('combat-ability').disabled){e.preventDefault();e.stopPropagation();$('combat-ability').value=option.value;combatControls();tell('Choose a target and use '+option.textContent.split(' · ')[0]+'.');return}}if(movementKey(e.key)){if(modal||preview)return;if(exploring){e.preventDefault();keys.add(e.key.toLowerCase())}else if(!$('combat-action').hidden&&!$('combat-step').hidden){const key=battleKeyboardStep(e,{open,exploring,preview:perspective.isActive(),modal,controlsVisible:true});e.preventDefault();if(key)stepOwnToken(key)}}if(!e.repeat&&isBinding(e,'interact')&&exploring&&!modal&&!preview){e.preventDefault();if(local?.inside){request('board-door',{},r=>{if(r)sound('travel')})}else{const b=nearestDoor();if(b)request('board-door',{id:b.id},r=>{if(r)sound('travel')})}}});
 document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
 function showServices(options){lastServiceOptions=options||[];const multiplier=validPriceMultiplier(state.priceMultiplier)?state.priceMultiplier:1,taxFactor=window.realmTaxFactor?.()||1;const box=$('board-services');box.replaceChildren();if(!options?.length||!lastServiceSite||local?.inside!==lastServiceSite){box.hidden=true;return}box.hidden=false;const taxNote=window.realmTaxNote?.();if(taxNote){const tax=document.createElement('p');tax.className='merchant-tax';tax.dataset.taxNote='';tax.textContent=taxNote;box.append(tax)}const balance=document.createElement('div');balance.id='board-service-gold';balance.className='merchant-wallet';balance.append(itemLabel('gold','Your gold: '+(window.realmGold?.()||0)+' GP'));box.append(balance);for(const o of options){const row=document.createElement('div');row.className='item-row board-service-row';row.append(itemDisclosure(o.gear||o.item||o.icon||serviceIcon(o.id),o.name,'board-service:'+o.id,serviceDetails(o)));const b=document.createElement('button');const quote=marketQuote(o.price,multiplier,taxFactor),price=quote.quotedUnitPrice;b.textContent=price?price+' GP':'Use';b.disabled=boardServicePending||price>(window.realmGold?.()||0);b.onclick=()=>performBoardService({id:o.id,...quote});row.append(b);box.append(row)}
 if(options.some(o=>o.id==='buy-ration')){
  for(const [key,n] of Object.entries(window.realmInventory?.()||{})){const base=sellPrice(key);if(base===null)continue;const price=base;const row=document.createElement('div');row.className='item-row board-service-row';row.append(itemDisclosure(key,stackLabel(ITEMS[key]?.name||gearInfo(key)?.name||key,n),'board-sell'));const b=document.createElement('button');b.textContent='Sell · '+price+' GP';b.disabled=boardServicePending;b.onclick=()=>performBoardService({id:'sell:'+key});row.append(b);box.append(row)}
 }}
 function performBoardService(payload){
  if(boardServicePending||$('board-services').hidden||!lastServiceSite||local?.inside!==lastServiceSite)return;
  boardServicePending=true;showServices(lastServiceOptions);
  request('board-service',{...payload,expectedSite:lastServiceSite},r=>{boardServicePending=false;if(r){tell(r.message);if(r.profile)window.refreshProfile?.(r.profile);sound('join')}if(!$('board-services').hidden)showServices(lastServiceOptions)});
 }
 function nearestDoor(){return local&&state.objects.filter(o=>o.type==='building'&&!o.hidden).find(b=>Math.hypot(local.x-(b.x+b.x2)/2,local.y-Math.max(b.y,b.y2))<.07)}
 $('board-door').onclick=()=>{const b=nearestDoor();if(local?.inside||b)request('board-door',{id:b?.id},r=>{if(r)sound('travel')})};
 $('board-talk').onclick=()=>{const site=local?.inside,n=local&&state.objects.find(o=>o.type==='npc'&&!o.hidden&&Math.hypot(local.x-o.x,local.y-o.y)<.12);request('board-npc',{id:n?.id},r=>{if(r){tell(r.message);if(site===local?.inside){lastServiceSite=site;showServices(r.options)}}})};
 let mainLabels={objects:null},previewLabels={objects:null};
 function labelOffsets(w,h){
  let cache=previewRendering?previewLabels:mainLabels;
  if(cache.objects===state.objects&&cache.w===w&&cache.h===h&&cache.round===state.round)return cache.offsets;
  const font=Math.max(12,w*.014),stats=Math.max(11,w*.011),sprite=Math.min(w,h)*.075;
  ctx.save();const offsets=battleLabelOffsets(state.objects,w,h,o=>{
   const boss=isBoss(o,state.encounter),x=o.x*w,y=o.y*h,r=(o.size||.05)*Math.min(w,h)/2,nameLimit=Math.min(w-12,w*.31),statLimit=Math.min(w-12,w*.39);
   ctx.font='bold '+(boss?Math.max(12,w*.013):font)+'px monospace';const nameWidth=Math.min(nameLimit,ctx.measureText((boss?'BOSS · ':'')+(o.label||'Token')).width)+8;
   ctx.font='bold '+stats+'px monospace';const hp=(o.hp??0)+'/'+(o.maxHp??0)+(o.tempHp?' +'+o.tempHp+' THP':'')+' · AC '+(Number(o.ac||10)+(speciesEffectActive(o,'speciesWardUntil',state.round)?2:0)),status=deathStatus(o)?'✓ 3 · ✕ 3':conditionLabel(o),tags=speciesEffectTags(o,state.round).join(' · ');
   let statsWidth=Math.min(statLimit,Math.max(ctx.measureText(hp).width,ctx.measureText(status).width,ctx.measureText(tags).width))+8;
   const height=o.maxHp?stats+6+(status?13:0)+(tags?(status?12:13):0):0;
   const half=Math.max(sprite/2,r)+2,bottom=y+Math.max(5,sprite*(FRAME_H/FRAME_W-1))+2;
   const info={nameWidth,nameHeight:font,nameAscent:font+2,nameBoxHeight:font+6,spriteHeight:sprite,statsWidth,statsHeight:height,statsAscent:stats+2,spriteBox:{left:x-half,right:x+half,top:y-sprite-1,bottom}};
   if(!boss&&o.maxHp){const bw=Math.max(30,r*2.3);info.barBox={left:x-bw/2-2,right:x+bw/2+2,top:y+9,bottom:y+18}}
   if(boss){const l=bossTokenLayout(o,w,h),bw=Math.max(62,l.size*.58);statsWidth=Math.max(statsWidth,bw+6);const pos=bossHudPosition(o,state.objects,w,h,l,bw,statsWidth,height+15);Object.assign(info,{nameWidth:Math.max(nameWidth,Math.min(w,150)),nameBaseX:l.x,nameBaseY:l.footY-l.size*.86-6,statsBaseX:pos.x,statsBaseY:pos.y,statsWidth,statsHeight:height+15,statsAscent:23,spriteBox:{left:l.x-l.size*.54,right:l.x+l.size*.54,top:l.footY-l.size*.865,bottom:l.footY+l.size*.165}})}

   return info
  });ctx.restore();cache={objects:state.objects,w,h,round:state.round,offsets};if(previewRendering)previewLabels=cache;else mainLabels=cache;return offsets
 }
 function character(p,label=true,t=0,posture=0,offset=null){const w=canvas.width,h=canvas.height,x=p.x*w,y=p.y*h,sz=Math.min(w,h)*.075,height=sz*FRAME_H/FRAME_W;const r=RACES[p.race]||RACES[0];spriteCtx.clearRect(0,0,FRAME_W,FRAME_H);const dir=p.facing==='left'||p.facing==='right'?'side':p.facing||'down';const step=posture>.65?0:Math.floor(t/(p.moving&&(!p.at||Date.now()-p.at<350)?120:550))%4,idle=posture>.65||!p.moving||!!p.at&&Date.now()-p.at>=350;if(!(p.enemyPreset&&!p.ownerId&&paintEnemy(spriteCtx,p.enemyPreset,posture>.65?0:t))){drawCharacter(spriteCtx,r,dir,step,0,idle);drawEquipment(spriteCtx,p.equipment,dir,step,0,idle)}const geometry=proneSpriteGeometry(sz,height,y,posture);ctx.fillStyle='#10221f80';const shadow=sz*(.44+.4*posture);ctx.fillRect(x-shadow/2,y-2,shadow,sz*.13);ctx.imageSmoothingEnabled=false;if(posture>0){ctx.save();ctx.translate(x,geometry.centerY);ctx.rotate(geometry.angle);ctx.drawImage(sprite,-sz/2,-height/2,sz,height);ctx.restore()}else ctx.drawImage(sprite,x-sz/2,y-sz,sz,height);if(label){ctx.fillStyle='#fff0c8';ctx.font='bold '+Math.max(12,w*.014)+'px monospace';ctx.textAlign='center';ctx.strokeStyle='#152820';ctx.lineWidth=3;const labelY=geometry.top-5+(offset?.nameY||0),labelX=x+(offset?.nameX||0);ctx.strokeText(p.name||p.label||'',labelX,labelY);ctx.fillText(p.name||p.label||'',labelX,labelY)}}
 function drawTokenHUD(o,dim=false){
  const w=canvas.width,h=canvas.height,x=o.x*w,y=o.y*h,boss=!exploring&&isBoss(o,state.encounter),r=(o.size||.05)*Math.min(w,h)/2,offset=exploring?null:labelOffsets(w,h).get(o.id),sprite=Math.min(w,h)*.075;
  ctx.save();ctx.globalAlpha=dim?.55:o.hidden?.55:1;
  const name=boss?(previewRendering?previewBossFx:bossFx).labelText(o,performance.now()):o.label||'Token';
  ctx.fillStyle=boss?'#ffe4ad':'#fff0c8';ctx.font='bold '+Math.max(12,w*(boss?.013:.014))+'px monospace';ctx.textAlign='center';ctx.strokeStyle='#101c19';ctx.lineWidth=4;
  const labelX=x+(offset?.nameX||0),labelY=y-sprite-5+(offset?.nameY||0);const nameLimit=Math.min(w-12,w*.31);
  if(!boss&&(Math.abs(labelX-x)>20||Math.abs(labelY-(y-sprite-5))>24)){ctx.save();ctx.strokeStyle='#cbca9d77';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y-sprite-3);ctx.lineTo(labelX,labelY+4);ctx.stroke();ctx.restore()}
  ctx.strokeText(name,labelX,labelY,nameLimit);ctx.fillText(name,labelX,labelY,nameLimit);
 if(o.maxHp){const bw=boss?Math.max(62,bossTokenSize(o,w,h)*.58):Math.max(30,r*2.3),bh=boss?8:6,tx=x+(offset?.statsX||0),ty=y+12+(offset?.statsY||0),bx=boss?tx:x,by=boss?ty:y+12;ctx.fillStyle=boss?'#281925':'#162820';ctx.fillRect(bx-bw/2,by,bw,bh);ctx.fillStyle=o.hp===0?'#8d9b96':boss?'#ea8066':'#76ca86';ctx.fillRect(bx-bw/2,by,bw*o.hp/o.maxHp,bh);if(o.tempHp){ctx.fillStyle='#a2d8d0';ctx.fillRect(bx-bw/2,by-3,Math.min(bw,bw*o.tempHp/o.maxHp),2)}if(boss&&state.encounter?.phase!=='active'&&(Math.abs(bx-x)>12||Math.abs(by-y-12)>12)){ctx.save();ctx.strokeStyle='#e8b57788';ctx.setLineDash([3,5]);ctx.beginPath();ctx.moveTo(x,y+3);ctx.lineTo(bx,by+bh/2);ctx.stroke();ctx.restore()}ctx.fillStyle=boss?'#ffd9ae':'#fff0d6';ctx.font='bold '+Math.max(11,w*.011)+'px monospace';ctx.textAlign='center';const stat=o.hp+'/'+o.maxHp+(o.tempHp?' +'+o.tempHp+' THP':'')+' · AC '+(Number(o.ac||10)+(speciesEffectActive(o,'speciesWardUntil',state.round)?2:0));ctx.strokeStyle='#101c19';ctx.lineWidth=3;const statLimit=Math.min(w-12,w*.39);
  if(!boss&&(Math.abs(tx-x)>20||Math.abs(ty-y-12)>24)){ctx.save();ctx.strokeStyle='#a8c7a47a';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,by+bh);ctx.lineTo(tx,ty+19-Math.max(11,w*.011));ctx.stroke();ctx.restore()}
  ctx.strokeText(stat,tx,ty+19,statLimit);ctx.fillText(stat,tx,ty+19,statLimit);if(deathStatus(o)){const status=deathStatus(o);ctx.fillStyle=status==='dying'?'#f3b2a3':status==='stable'?'#e6d5a2':'#b1b1af';ctx.fillText(status==='dying'?'✓ '+(o.deathSuccesses||0)+' · ✕ '+(o.deathFailures||0):status.toUpperCase(),tx,ty+32,statLimit)}else if(conditionLabel(o))ctx.fillText(conditionLabel(o),tx,ty+32,statLimit);const tags=speciesEffectTags(o,state.round);if(tags.length){ctx.fillStyle='#e5b5ff';ctx.fillText(tags.join(' · '),tx,ty+(deathStatus(o)||conditionLabel(o)?44:32),statLimit)}}
  ctx.restore();
 }
 function draw(o,dim=false){if(o.type==='wall'&&(!dm||exploring))return;const w=canvas.width,h=canvas.height,x=o.x*w,y=o.y*h,col=colors[o.color]||colors.gold;ctx.save();ctx.globalAlpha=dim?.55:o.hidden?.55:1;ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=Math.max(2,w*.0025);
 if(o.type==='token'){const boss=!exploring&&isBoss(o,state.encounter),r=(o.size||.05)*Math.min(w,h)/2,offset=null,cleanEncounter=!exploring&&state.encounter?.phase==='active';if(!cleanEncounter){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=boss?'#463226':'#243b30';ctx.fill();if(boss)ctx.strokeStyle='#e8a46d';ctx.stroke()}if(!cleanEncounter&&o.moving&&!reduceMotion&&!exploring&&!boss&&!o.hidden){const phase=(performance.now()%290)/290;ctx.fillStyle='#ead4a3';for(let i=0;i<3;i++){ctx.globalAlpha=(1-phase)*.23*(dim?.55:1);ctx.fillRect(x+(i-1)*r*.5,y+2+phase*6,2,2)}ctx.globalAlpha=dim?.55:o.hidden?.55:1}ctx.save();const now=performance.now(),deathAnimating=o.hp===0&&!previewRendering&&cinematic.transform(ctx,o.id,now,x,y);if(o.hp===0&&!deathAnimating){ctx.globalAlpha*=.40;ctx.filter='grayscale(1)'}const down=hasCondition(o,'Prone')||hasCondition(o,'Unconscious')||o.hp===0,posture=(previewRendering?previewPostureTracker:postureTracker).sample(o.id,down,now,reduceMotion);if(posture.changed&&down&&o.hp>0&&!previewRendering&&!exploring&&!o.hidden)sound('knockdown');const post=deathAnimating?0:posture.progress;if(boss){if(activeTurnAura(state,o,{exploring})){const l=bossTokenLayout(o,w,h);paintTurnAura(ctx,l.x,l.footY,l.size,now,reduceMotion,{boss:true})}(previewRendering?previewBossFx:bossFx).drawToken(ctx,o,w,h,now,post,false);if(!exploring&&state.round){const layout=bossTokenLayout(o,w,h);paintConditionMotes(ctx,o,{x:layout.x,y:layout.footY,size:layout.size,t:now,reduced:reduceMotion,posture:post})}}else {const pose=combatVfx.pose(o.id,visualTokens||state.objects,now,w,h,{preview:previewRendering,encounterId:state.encounter?.id||null});ctx.translate(pose.x,pose.y);if(activeTurnAura(state,o,{exploring}))paintTurnAura(ctx,x,y,Math.min(w,h)*.075,now,reduceMotion);character({...o,name:o.label,facing:o.moving?o.facing:'down',race:o.race??2},false,now,post,offset);if(!exploring&&state.round)paintConditionMotes(ctx,o,{x,y,size:Math.min(w,h)*.075,t:now,reduced:reduceMotion,posture:post})}ctx.restore();
 if(!cleanEncounter&&((previewRendering&&o.id===perspective.getTarget())||(!previewRendering&&!exploring&&!$('combat-action').hidden&&(!$('combat-target').disabled||state.pendingDamage?.attackerId===state.activeTurn||state.pendingShove?.attackerId===state.activeTurn)&&o.id===$('combat-target').value))){ctx.strokeStyle=(previewRendering?perspective.getTargetWarning():$('combat-range').classList.contains('out-of-range')||state.attackCover?.some(c=>c.id===o.id&&c.degree==='total'))?'#f3a894':'#fff0bb';ctx.lineWidth=3;ctx.setLineDash([4,3]);ctx.beginPath();ctx.arc(x,y,r+15,0,Math.PI*2);ctx.stroke();ctx.setLineDash([])}
 if(!cleanEncounter&&o.ownerId===(previewRendering?perspective.getProjection()?.playerId:getSelf())){ctx.strokeStyle='#85e8bb';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,r+5,0,Math.PI*2);ctx.stroke()}
 if(!cleanEncounter&&state.activeTurn===o.id){ctx.strokeStyle='#ffe19b';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,r+9,0,Math.PI*2);ctx.stroke()}
 if(!cleanEncounter&&state.round&&o.dashRound===state.round){ctx.strokeStyle='#8cdcc5';ctx.lineWidth=2;ctx.setLineDash([3,4]);ctx.beginPath();ctx.arc(x,y,r+13,0,Math.PI*2);ctx.stroke();ctx.setLineDash([])}
 if(!cleanEncounter&&state.round&&o.dodgeRound===state.round){ctx.strokeStyle='#b7e5ec';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r+13,0,Math.PI*2);ctx.stroke()}
 if(exploring)drawTokenHUD(o,dim);
 }
 else if(o.type==='npc'){character({...boardNpcPosition(o,state.objects,realmNow(socket)),name:o.label,race:6},false,performance.now());}
 else if(o.type==='marker'){ctx.beginPath();ctx.moveTo(x,y-12);ctx.lineTo(x+10,y);ctx.lineTo(x,y+12);ctx.lineTo(x-10,y);ctx.closePath();ctx.fill();ctx.strokeStyle='#1b3027';ctx.stroke()}
 else if(o.type==='text'){ctx.font='bold '+Math.max(13,w*.018)+'px monospace';ctx.textAlign='left';ctx.lineWidth=4;ctx.strokeStyle='#172a25';ctx.strokeText(o.label,x,y);ctx.fillText(o.label,x,y)}
 else if(o.type==='line'){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(o.x2*w,o.y2*h);ctx.stroke()}
 else if(o.type==='fog'){paintBattleMist(ctx,o,w,h,{dm,terrain:state.encounter?.terrain,time:performance.now(),reduced:reduceMotion,draft:dim});if(dm&&dim){ctx.save();ctx.strokeStyle='#a2bab17a';ctx.setLineDash([4,6]);ctx.strokeRect(x,y,(o.x2-o.x)*w,(o.y2-o.y)*h);ctx.restore()}}
 else if(rectTypes.includes(o.type)){const xx=o.x2*w,yy=o.y2*h;ctx.fillStyle=o.type==='wall'?'#9e504a33':o.type==='building'?'#d6b36a26':col+'35';if(o.type==='building'&&state.encounter?.phase==='active'&&state.encounter.terrain!=='map'){
   const terrain=state.encounter.terrain;
   const fitted=buildingArtBox(o,w,h);ctx.save();ctx.translate(fitted.x,fitted.y);ctx.scale(fitted.width/96,fitted.height/64);paintBattleBuilding(ctx,terrain,o);ctx.restore()
  }else ctx.fillRect(x,y,xx-x,yy-y);if(dm||o.type==='rect'){ctx.strokeRect(x,y,xx-x,yy-y)}if(o.type==='building'){const bx=(x+xx)/2,by=yy;if(dm||state.encounter?.phase!=='active'){ctx.fillStyle='#e8bb71';ctx.fillRect(bx-6,by-4,12,8)}ctx.fillStyle='#fff1cc';ctx.font='bold '+Math.max(10,w*.012)+'px monospace';ctx.textAlign='center';ctx.strokeStyle='#233a2d';const label=buildingLabel(o.label,{dm,encounter:state.encounter?.phase==='active'});if(label){ctx.strokeText(label,bx,by+15);ctx.fillText(label,bx,by+15)}}}
 if(selected===o.id&&dm&&o.type!=='fog'&&(o.type!=='token'||state.encounter?.phase!=='active')){ctx.strokeStyle='#fff0c8';ctx.setLineDash([5,5]);ctx.strokeRect(x-11,y-11,rectTypes.includes(o.type)?(o.x2-o.x)*w+22:22,rectTypes.includes(o.type)?(o.y2-o.y)*h+22:22)}ctx.restore()}
 function room(b){const w=canvas.width,h=canvas.height;ctx.fillStyle='#1b3029';ctx.fillRect(0,0,w,h);ctx.fillStyle='#a88a62';ctx.fillRect(w*.08,h*.08,w*.84,h*.84);for(let y=h*.08;y<h*.92;y+=h*.028){ctx.fillStyle='#776547';ctx.fillRect(w*.08,y,w*.84,2)}ctx.fillStyle='#724c37';ctx.fillRect(w*.1,h*.1,w*.8,h*.11);ctx.fillStyle='#a95d49';ctx.fillRect(w*.42,h*.23,w*.16,h*.58);for(const x of [.17,.72])for(const y of [.33,.63]){ctx.fillStyle='#604b38';ctx.fillRect(x*w,y*h,.11*w,.13*h);ctx.fillStyle='#c9a66c';ctx.fillRect(x*w+4,y*h+4,.11*w-8,8)}ctx.fillStyle='#e2bb77';ctx.fillRect(.44*w,.90*h,.12*w,5);ctx.font='bold '+Math.max(14,w*.02)+'px monospace';ctx.textAlign='center';ctx.fillText(b?.label||'Interior',w*.5,h*.16);character({x:.5,y:.28,race:5,facing:'down'},false,performance.now())}
 function drawCombatEffects(t){
  effects=effects.filter(e=>t-e.at<1200);
  for(const e of effects){const o=(visualTokens||state.objects).find(x=>x.id===e.id);if(!o)continue;const w=canvas.width,h=canvas.height,x=o.x*w,y=o.y*h-Math.min(w,h)*.055,age=Math.max(0,t-e.at),p=age/1200,kind=e.kind;
   const color={critical:'#ffe18e',hit:'#ff937c',miss:'#c5d8cb',dash:'#8ddfc6',dodge:'#a6e8ff',help:'#ffe18e',heal:'#b4f3ad',escape:'#b4f3ad',talent:'#e7c7ff',immune:'#9cd9ec',arrival:'#e9c099',saved:'#b4f3ad',shield:'#a2d8d0',forced:'#e9c99a',grapple:'#e9c99a'}[kind]||'#fff0c8';
   const label=kind==='critical'?'CRIT −'+e.amount:kind==='hit'?'−'+e.amount:kind==='miss'?'MISS':kind==='heal'?'+'+e.amount+' HP':kind==='talent'?String(e.amount||'Talent'):kind==='escape'?'ESCAPED':kind==='shield'?'−'+e.amount+' THP':kind==='forced'?e.amount+' FT SHIFT':kind==='grapple'?'GRAPPLED':kind.toUpperCase();
   ctx.save();ctx.globalAlpha=1-p;ctx.fillStyle=color;ctx.strokeStyle='#10221f';ctx.lineWidth=3;ctx.font='bold '+Math.max(16,w*.019)+'px monospace';ctx.textAlign='center';const yy=y-(reduceMotion?18:18+p*42);if(kind!=='arrival'){ctx.strokeText(label,x,yy);ctx.fillText(label,x,yy)}
   if(kind==='arrival'){const r=10+(reduceMotion?0:p*34);ctx.globalAlpha=(1-p)*.85;ctx.strokeStyle='#ebc993';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y+Math.min(w,h)*.055,r,r*.42,0,0,Math.PI*2);ctx.stroke()}
   if(!reduceMotion&&age<650){const q=age/650,n=kind==='critical'?14:8;ctx.globalAlpha=(1-q)*.9;for(let i=0;i<n;i++){const angle=i*Math.PI*2/n+0.2;const radius=12+q*(kind==='critical'?55:36);ctx.fillRect(x+Math.cos(angle)*radius,y+Math.sin(angle)*radius,kind==='critical'?5:3,kind==='critical'?5:3)}}
   ctx.restore()
  }
 }
 function drawPlayerPerspective(t){
  const preview=perspective.getProjection();if(!preview)return;
  const real={canvas,ctx,state,dm,visualTokens};previewRendering=true;
  try{
   canvas=$('player-preview-canvas');const generated=preview.board.encounter?.phase==='active'&&preview.board.encounter.terrain!=='map',pw=(!generated&&map?.naturalWidth)||1000,ph=(!generated&&map?.naturalHeight)||700;if(canvas.width!==pw)canvas.width=pw;if(canvas.height!==ph)canvas.height=ph;ctx=canvas.getContext('2d');state=healthPresentation.project(preview.board,{playerPreview:true});dm=false;visualTokens=mistVisibleObjects(visualBoard(previewMotion,state,t),{authoritative:state.objects});
   const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);
   const theme=state.encounter?.phase==='active'?state.encounter.terrain:null;
   previewBossFx.beginFrame(ctx,t,w,h);const tremor=sceneFX.shake(state.encounter?.id);ctx.translate(tremor.x,tremor.y);
   if(map&&(!theme||theme==='map')){ctx.imageSmoothingEnabled=false;ctx.drawImage(map,0,0,w,h)}
   else paintBattleGround(ctx,w,h,theme||'forest',state.encounter?.id||'campaign-table',t,reduceMotion);
   previewBossFx.floor(ctx,t,w,h);
   paintPlanningGrid(ctx,w,h,state.grid,{dm:false,preview:true})
   const aim=visualTokens.find(o=>o.id===perspective.getTarget()),actor=visualTokens.find(o=>o.id===state.activeTurn);
   if(state.encounter?.phase!=='active'&&aim&&actor&&actor.id!==aim.id){ctx.save();ctx.globalAlpha=.62;ctx.strokeStyle=perspective.getTargetWarning()?'#f3a894':'#fff0bb';ctx.lineWidth=2;ctx.setLineDash([6,7]);ctx.beginPath();ctx.moveTo(actor.x*w,actor.y*h);ctx.lineTo(aim.x*w,aim.y*h);ctx.stroke();ctx.restore()}
   drawGrappleLinks(ctx,visualTokens,w,h,t,reduceMotion);
   for(const o of battleDrawOrder(visualTokens,q=>isBoss(q,state.encounter)))draw(o);for(const o of visualTokens)if(o.type==='token')drawTokenHUD(o);
   previewBossFx.overlay(ctx,t,w,h);hazardFX.draw(ctx,w,h,state.objects,state.encounter?.id,t);combatVfx.draw(ctx,visualTokens,t,w,h,{preview:true,encounterId:state.encounter?.id||null});paintBattleMistGroup(ctx,state.objects,w,h,{dm,terrain:state.encounter?.terrain,time:t,reduced:reduceMotion});sceneFX.draw(ctx,w,h,state.encounter?.id);
   ctx.restore();
  }finally{canvas=real.canvas;ctx=real.ctx;state=real.state;dm=real.dm;visualTokens=real.visualTokens;previewRendering=false}
 }
 function visualBoard(tracker,board,t){const key=(board.encounter?.phase==='active'?board.encounter.id:'table')+':'+(board.grid||24);return tracker.visual(board.objects,t,{grid:board.grid||24,key,reduced:reduceMotion,blocked:(a,b)=>tokenPathBlocked(board.objects,a,b)})}
 function render(t){if(!open)return;if(perspective.isActive()){drawPlayerPerspective(t);lastFrame=t;frame=requestAnimationFrame(render);return}const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);const inside=exploring&&local?.inside;
 if(exploring){motion.clear();visualTokens=null;if(releasedDrag)stepPending=false;releasedDrag=null}else{if(releasedDrag){const p=releasedDrag,o=state.objects.find(q=>q.id===p.id);if(!o||o.hidden||t-p.at>7000){releasedDrag=null}else if(Math.abs(o.x-p.x)<1e-8&&Math.abs(o.y-p.y)<1e-8){motion.settle(o.id,{x:o.x,y:o.y},t);releasedDrag=null}else if(o.x!==p.fromX||o.y!==p.fromY){releasedDrag=null}if(!releasedDrag){stepPending=false;combatControls()}}visualTokens=mistVisibleObjects(visualBoard(motion,state,t),{dm,authoritative:state.objects});if(releasedDrag){const p=releasedDrag;visualTokens=mistVisibleObjects(visualTokens.map(o=>o.id===p.id?{...o,x:p.x,y:p.y}:o),{dm,authoritative:state.objects})}}
 if(!exploring){bossFx.beginFrame(ctx,t,w,h);const shake=cinematic.shake(t,w,h),tremor=sceneFX.shake(state.encounter?.id);ctx.translate(shake.x+tremor.x,shake.y+tremor.y)}
 if(inside)room(state.objects.find(o=>o.id===inside));else{ctx.fillStyle='#29473b';ctx.fillRect(0,0,w,h);const activeTheme=state.encounter?.phase==='active'?state.encounter.terrain:null;
 if(map&&(exploring||!activeTheme||activeTheme==='map')){ctx.imageSmoothingEnabled=false;ctx.drawImage(map,0,0,w,h)}
 else if(!exploring)paintBattleGround(ctx,w,h,activeTheme||'forest',state.encounter?.id||'campaign-table',t,reduceMotion);
 if(!exploring){bossFx.floor(ctx,t,w,h);bossPhases.floor(ctx,t,w,h,state.objects);cinematic.ambient(ctx,t,w,h,state.encounter);}
 paintPlanningGrid(ctx,w,h,state.grid,{dm,exploring})
 if(state.encounter?.phase!=='active'&&!exploring&&!$('combat-action').hidden&&(!$('combat-target').disabled||state.pendingDamage?.attackerId===state.activeTurn||state.pendingShove?.attackerId===state.activeTurn)){
  const actor=visualTokens.find(o=>o.id===state.activeTurn),target=visualTokens.find(o=>o.id===$('combat-target').value);
  if(actor&&target&&actor.id!==target.id){ctx.save();ctx.globalAlpha=.62;ctx.strokeStyle=$('combat-range').classList.contains('out-of-range')||state.attackCover?.some(c=>c.id===target.id&&c.degree==='total')?'#f3a894':'#fff0bb';ctx.lineWidth=2;ctx.setLineDash([6,7]);ctx.beginPath();ctx.moveTo(actor.x*w,actor.y*h);ctx.lineTo(target.x*w,target.y*h);ctx.stroke();ctx.restore()}
 }
 if(!exploring){if(dm){drawHazardDraft(ctx,w,h,hazardUI.draft(),state.objects);paintReinforcementDraft(ctx,w,h,reinforcementUI.draft())}drawGrappleLinks(ctx,visualTokens,w,h,t,reduceMotion)}
 const shown=(visualTokens||state.objects).map(o=>drag?.owned&&drag.o?.id===o.id?{...o,...snap({x:clamp(drag.o.x+drag.end.x-drag.start.x),y:clamp(drag.o.y+drag.end.y-drag.start.y)}),dragPreview:true}:dm&&drag?.o?.type==='building'&&drag.o.id===o.id?{...translateRect(drag.o,drag.end.x-drag.start.x,drag.end.y-drag.start.y),dragPreview:true}:o);const visible=exploring?shown.filter(q=>q.type!=='fog'):mistVisibleObjects(shown,{dm,authoritative:state.objects});for(const o of (exploring?visible:battleDrawOrder(visible,q=>isBoss(q,state.encounter))))draw(o,!!o.dragPreview);if(!exploring)for(const o of visible)if(o.type==='token')drawTokenHUD(o,!!o.dragPreview);if(drag&&!drag.pan&&dm&&!exploring&&!drag.o&&rectTypes.includes(tool)){const a=drag.shift?snap(drag.start):drag.start,b=drag.shift?snap(drag.end):drag.end,r=tool==='line'?{x:a.x,y:a.y,x2:b.x,y2:b.y}:placement(a,b);draw({...object(a,b),...r,id:'draft'},true);}
 }
 if(exploring||state.encounter?.phase!=='active')for(const p of people)if((p.inside||null)===(inside||null))character(p,true,t);
 if(!inside){if(!exploring){bossFx.overlay(ctx,t,w,h);combatVfx.draw(ctx,visualTokens,t,w,h,{encounterId:state.encounter?.id||null});drawCombatEffects(t);hazardFX.draw(ctx,w,h,state.objects,state.encounter?.id,t);bossPhases.overlay(ctx,t,w,h);cinematic.overlay(ctx,t,w,h,state.encounter)}paintBattleMistGroup(ctx,state.objects,w,h,{dm,terrain:state.encounter?.terrain,time:t,reduced:reduceMotion});if(measurement){ctx.strokeStyle='#f3d8a0';ctx.beginPath();ctx.moveTo(measurement.p.x*w,measurement.p.y*h);ctx.lineTo(measurement.q.x*w,measurement.q.y*h);ctx.stroke()}}
 if(!inside&&!reduceMotion){const weather=document.body.dataset.weather,intensity=Number(document.body.dataset.weatherIntensity||0)/100;if(weather&&weather!=='clear'&&intensity>0){
 const count=Math.round((weather==='mist'?14:weather==='snow'?45:100)*intensity),speed=weather==='storm'?.18:weather==='rain'?.12:weather==='snow'?.023:.006;
 for(let i=0;i<count;i++){const x=(i*137+t*speed*.36+Math.sin(t*.001+i)*4+w)%w,y=(i*73+t*speed)%h;ctx.fillStyle=weather==='mist'?'rgba(220,225,207,.06)':weather==='snow'?'rgba(246,245,220,.7)':'rgba(198,219,200,.44)';ctx.fillRect(x,y,weather==='mist'?40:weather==='snow'?3:1.5,weather==='mist'?6:weather==='snow'?3:weather==='storm'?10:6)}
 }}
 // Imported maps keep their classic ambient particles; generated terrain owns its effects.
 if(map&&!reduceMotion&&(!state.encounter?.terrain||state.encounter.terrain==='map'||exploring))for(let i=0;i<38;i++){const x=((i*137+t*.013)%w),y=((i*211+Math.sin(i+t*.001)*18)%h+h)%h;ctx.fillStyle='rgba(255,225,142,'+(.14+.35*(1+Math.sin(t*.002+i))/2)+')';ctx.fillRect(x,y,2,2)}
 if(!exploring){sceneFX.draw(ctx,w,h,state.encounter?.id);ctx.restore()}
 if(exploring&&local){const dt=Math.min(45,t-(lastFrame||t));const {dx,dy}=(keys.size||exploreHeld.size)&&walkAllowed()?mapMovement(keys,exploreHeld):{dx:0,dy:0};if((dx||dy)&&t-lastSend>175){const d=.00014*(window.playerSpeedFactor?.()||1)*Math.max(150,Math.min(220,t-lastSend))/(Math.hypot(dx,dy)||1);socket.emit('board-walk',{x:clamp(local.x+dx*d),y:clamp(local.y+dy*d),facing:dx?dx>0?'right':'left':dy>0?'down':'up'});lastSend=t}$('board-door').hidden=!(inside||nearestDoor());$('board-door').textContent=inside?'Leave building':'Enter building';$('board-talk').hidden=inside?Math.hypot(local.x-.5,local.y-.28)>.18:!state.objects.some(o=>o.type==='npc'&&Math.hypot(local.x-o.x,local.y-o.y)<.12)}
 else {$('board-door').hidden=true;$('board-talk').hidden=true}if($('board-talk').hidden||local?.inside!==lastServiceSite)$('board-services').hidden=true;lastFrame=t;frame=requestAnimationFrame(render);
 }
 return {revealCombatRoll,canOpenEncounterAt:id=>encounters.canOpenAt(id),openEncounterAt:id=>encounters.openEditor(id),selectSpecies(index){const sel=$('combat-ability'),opt=Array.from(sel.options).find(o=>o.value==='species-'+index);if(!open||exploring||$('combat-action').hidden||sel.disabled||!opt||opt.disabled){tell('Wait for your turn or rest to restore the talent.');return false}sel.value=opt.value;combatControls();tell('Choose a target and use '+opt.textContent.split(' · ')[0]+'.');return true},refreshPrices(){if(lastServiceOptions.length&&!$('board-services').hidden)showServices(lastServiceOptions)},setJoined(){encounters.refresh();if(state.active)$('board-open').hidden=false;if(open)$('board-explore').hidden=!state.active||state.encounter?.phase==='active'},isOpen:()=>open,close(){if(open)hide()}};
}
