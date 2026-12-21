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
import { setupWorldDice } from './world-dice.js';
import { World } from './world.js';
import { RACES } from '/shared/races.js';
import { TILE,COLS,ROWS,interactions,zoneInfo,worldLocations } from '/shared/map.js';
import { drawCharacter,drawEquipment,paintMysticForest,paintZone,FRAME_W,FRAME_H } from './art.js';
import {gearInfo,equipmentFor,armorClass,armorEligible,RARITIES,weaponTrained} from '/shared/equipment.js';
import {CLASSES,ABILITIES,ITEMS,XP_THRESHOLDS,defaultScores,canMulticlass,levelForXP,SERVICES,servicesFor,merchantProfile,modifier,sellPrice,marketPrice,validPriceMultiplier,xpProgress,itemRestriction,activeBigotTax,conductDialogue} from '/shared/rules.js';
import {DEFAULT_ENVIRONMENT,environmentFor} from '/shared/environment.js';
import { applyLightPeriod,setEnvironment,getEnvironment } from './light-cycle.js';
import {abilityProfile,listAbilities} from '/shared/custom-abilities.js';
import {renderCharacterSheet} from './character-sheet.js';
import {setupTabletop} from './tabletop.js';
import {itemLabel,itemDisclosure,serviceDetails,serviceIcon} from './item-icons.js';
import {DEFAULT_KEYS,KEY_LABELS,ALLOWED_KEYS,labelKey,getBindings,setBindings,isBinding} from './keybindings.js';
import {createJumpHold} from './jump-hold.js';
import {setupGift} from './gift-ui.js';
import { installFeedback,sound,isMuted,toggleMuted,npcScaredVoices } from './audio.js';
const $=id=>document.getElementById(id), form=$('join'), status=$('status');
const socket=io(),players=new Map();let selfId=null, game=null,joining=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const tabletop=setupTabletop(socket,()=>selfId);
installFeedback();applyLightPeriod();setInterval(applyLightPeriod,60000);
function setSound(){const b=$('sound');b.setAttribute('aria-pressed',String(!isMuted()));b.innerHTML=isMuted()?'♪ <span>Muted</span>':'♫ <span>Sound</span>'}
$('sound').onclick=()=>{toggleMuted();setSound();sound()};setSound();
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
const log=(text,system=false)=>{const d=document.createElement('div');d.textContent=text;if(system)d.className='system';$('log').append(d);while($('log').children.length>50)$('log').firstChild.remove();$('log').scrollTop=$('log').scrollHeight};
setupWorldDice(socket,()=>selfId,log);
const scene=()=>game?.scene.getScene('world');
const show=text=>{status.textContent=text;status.hidden=false};
const online=()=>{};
let profile=null,priceMultiplier=1;window.realmPriceMultiplier=()=>priceMultiplier;window.realmTaxFactor=()=>activeBigotTax(profile);window.realmTaxNote=()=>activeBigotTax(profile)===2?'Bigot Tax · 2× · '+Math.max(1,Math.ceil((profile.bigotTaxUntil-Date.now())/60000))+' min remaining':'';
const createButton=(text,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;return b};
function refreshPlayer(p){
 if(!p)return;const previous=profile;profile={...profile,...p};p=profile;const max=Math.max(1,p.maxHp||10),hp=Math.max(0,Math.min(max,p.hp??10)),food=Math.max(0,Math.min(100,p.hunger??100));
 $('health-fill').style.width=(hp/max*100)+'%';$('health-num').textContent=hp+' / '+max;$('health-fill').parentElement.setAttribute('aria-valuemax',String(max));$('health-fill').parentElement.setAttribute('aria-valuenow',String(hp));$('player-level').textContent='Lv. '+(p.level||1);
 renderXP(p,previous);if(previous&&activeBigotTax(previous)!==activeBigotTax(p)){window.refreshCustomNpcPrices?.();tabletop.refreshPrices?.()}document.querySelector('.hunger-wrap').hidden=p.rules?.hunger===false;
 $('hunger-num').textContent=food+' / 100';$('hunger-fill').style.width=food+'%';$('hunger-fill').parentElement.setAttribute('aria-valuenow',String(food));
 const gear=equipmentFor(p);renderCustomMini(p);const w=scene();if(w?.me&&p.id===selfId){w.me.equipment=gear;w.me.ghost=!!p.ghost}
 for(const id of ['dm-ghost-toggle','dm-ghost-quick']){$(id).setAttribute('aria-pressed',String(!!p.ghost));$(id).textContent=p.ghost?'Disable ghost mode':'Enable ghost mode'}const coin=(p.gold||0)+' GP';$('hud-wallet').replaceChildren(itemLabel('gold',coin));$('merchant-gold').replaceChildren(itemLabel('gold','Your gold: '+coin));const boardGold=$('board-service-gold');if(boardGold)boardGold.replaceChildren(itemLabel('gold','Your gold: '+coin));
 if(p.race!==undefined){const ctx=$('portrait').getContext('2d');ctx.clearRect(0,0,FRAME_W,FRAME_H);drawCharacter(ctx,RACES[p.race],'down',0);drawEquipment(ctx,gear,'down',0)}
 if(!$('exploration-panel').hidden)renderMap();if(!$('inventory-panel').hidden)inventory();if(!$('sheet-panel').hidden&&!dmSheet)sheet();if(!$('service-panel').hidden)drawBuildingService();
}
let xpTimer=null;
function renderXP(p,previous){const x=xpProgress(p),bar=$('xp-hud');$('xp-hud-fill').style.width=(x.fraction*100)+'%';bar.classList.toggle('xp-ready',x.ready);$('xp-hud-label').textContent=x.milestone?'Milestone':x.level>=x.cap?'Max level':x.ready?'Level up available':'XP';$('xp-hud-count').textContent=x.milestone?x.xp+' XP':x.level>=x.cap?x.xp+' XP':x.xp+' / '+x.next;bar.title=x.milestone?'Your DM grants level ups':x.ready?'Open character sheet to level up':x.remaining+' XP until level '+(x.level+1);if(previous&&previous.id===p.id&&Number.isFinite(previous.xp)&&x.xp>previous.xp){const gain=$('xp-gain');gain.textContent='+'+(x.xp-previous.xp)+' XP'+(x.ready&&!xpProgress(previous).ready?' · Level up!':'');gain.hidden=false;gain.classList.remove('xp-gain-animation');void gain.offsetWidth;gain.classList.add('xp-gain-animation');clearTimeout(xpTimer);xpTimer=setTimeout(()=>gain.hidden=true,2800);if(x.ready&&!xpProgress(previous).ready)sound('discover')}}
$('xp-hud').onclick=()=>{dmSheet=null;modal('sheet-panel');if(!$('sheet-panel').hidden){sheet();$('sheet-progression')?.scrollIntoView({block:'nearest'})}};
setupCustomNpcs({socket,scene:()=>scene(),onProfile:refreshPlayer,getPosition:()=>scene()?.me,onClose:()=>{$('dm-advanced-panel').hidden=false}});
function request(event,data){
 if(event==='building-service'){data={...data,priceMultiplier,taxFactor:window.realmTaxFactor()};const me=scene()?.me;if(me)socket.emit('move',{x:me.x,y:me.y,zone:me.zone,facing:me.facing,moving:false})}
 if(event==='roll-check'||event==='dm-roll-check'){$('sheet-panel').hidden=true;$('action-dropdown').hidden=true;$('character-toggle').setAttribute('aria-expanded','false');document.activeElement?.blur?.()}
 socket.timeout(4000).emit(event,data,(err,r)=>{if(err||r?.error){show(r?.error||'Action timed out');sound('error');return}if(event==='ability-dice'){$('action-dropdown').hidden=true;$('character-toggle').setAttribute('aria-expanded','false');document.activeElement?.blur?.()}if(r?.profile)refreshPlayer(r.profile);if(r?.message){sound('join');show(r.message);setTimeout(()=>{if(status.textContent===r.message)status.hidden=true},2400)}});
}
function updateKeyLabels(){const bindings=getBindings();document.querySelectorAll('[data-binding]').forEach(e=>e.textContent=labelKey(bindings[e.dataset.binding]));document.querySelectorAll('.action-key').forEach((e,i)=>e.textContent=labelKey(bindings['ability'+(i+1)])+'.')}
function drawKeybinds(){const el=$('keybind-list');el.replaceChildren();const current=getBindings();for(const [key,label] of Object.entries(KEY_LABELS)){const row=document.createElement('label');row.className='keybind-row';row.textContent=label;const select=document.createElement('select');select.name=key;for(const item of ALLOWED_KEYS)select.add(new Option(labelKey(item),item));select.value=current[key];row.append(select);el.append(row)}}
$('settings-open').onclick=()=>{$('dm-dropdown').hidden=true;$('dm-menu').setAttribute('aria-expanded','false');drawKeybinds();$('settings-message').textContent='';$('settings-panel').hidden=false};
$('settings-close').onclick=()=>{$('settings-panel').hidden=true};
$('keybind-form').onsubmit=e=>{e.preventDefault();if(!setBindings(Object.fromEntries(new FormData(e.target)))){$('settings-message').textContent='Each action needs a different key.';sound('error');return}updateKeyLabels();$('settings-message').textContent='Keybinds saved on this device.';sound('join')};
$('keybind-reset').onclick=()=>{setBindings(DEFAULT_KEYS);drawKeybinds();updateKeyLabels();$('settings-message').textContent='Default controls restored.';sound('join')};updateKeyLabels();
let atlasKey="";

function openMap(){if(customExplorer.isActive()){customExplorer.openAtlas();return}atlasKey="";modal('exploration-panel');if(!$('exploration-panel').hidden)renderMap()}
function renderMap(){const current=scene()?.me?.zone||profile?.zone,renamed=window.realmLocations||{},key=JSON.stringify([profile?.id,profile?.visited,profile?.seenLocations,current,renamed]);if(key===atlasKey)return;atlasKey=key;renderExploration($('exploration-map'),$('exploration-ledger'),$('exploration-detail'),profile,current,renamed)}
function modal(id){for(const m of ['inventory-panel','sheet-panel','service-panel','dm-party-panel','exploration-panel'])$(m).hidden=m!==id?true:!$(m).hidden;if($('inventory-panel').hidden&&gift.isOpen())gift.close()}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>{ $(b.dataset.close).hidden=true;if(b.dataset.close==='inventory-panel'&&gift.isOpen())gift.close();if(b.dataset.close==='dm-party-panel')$('dm-party-toggle').setAttribute('aria-expanded','false') });
$('inventory-toggle').onclick=()=>{modal('inventory-panel');inventory()};
$('sheet-toggle').onclick=()=>{dmSheet=null;modal('sheet-panel');sheet()};$('character-portrait-toggle').onclick=()=>{dmSheet=null;modal('sheet-panel');sheet()};
const gift=setupGift({socket,onProfile:refreshPlayer,onNotice:message=>window.worldNotice?.(message),onClose:()=>{inventoryKey='';inventory()}});
let inventoryKey='';
function inventory(){
 const p=profile;if(!p||gift.isOpen())return;const nextKey=JSON.stringify([p.id,p.inventory,p.gold,p.equipment,p.abilities,p.className,p.race,p.level,p.hp,p.maxHp,p.hunger,p.maxHunger]);if(nextKey===inventoryKey)return;inventoryKey=nextKey;const list=$('inventory-list');const savedScroll=list.scrollTop;list.replaceChildren();$('gold').replaceChildren(itemDisclosure('gold',(p.gold||0)+' GP','currency'));
 for(const [key,n] of Object.entries(p.inventory||{})){const row=document.createElement('div');row.className='item-row';const restriction=itemRestriction(p,key),info=itemDisclosure(key,(ITEMS[key]?.name||gearInfo(key)?.name||key)+' × '+n,'inventory',undefined,restriction);row.append(info);
 if(ITEMS[key]){const use=createButton('Use',()=>request('use-item',{id:key}));use.disabled=!!restriction;if(restriction)use.title=restriction;row.append(use)}const gear=gearInfo(key);if(gear){const eq=equipmentFor(p),equipped=eq[gear.slot]===key;const control=createButton(equipped?'Equipped':'Equip',()=>request('equip-gear',{key}));control.disabled=equipped||!!restriction;if(restriction)control.title=restriction;row.append(control)}list.append(row)}
 if(!list.children.length)list.textContent='Your pack is empty.';list.scrollTop=savedScroll;
 const eq=equipmentFor(p),slots=$('equipment-slots');slots.replaceChildren();$('equipment-ac').textContent='AC '+armorClass(p);
 const ctx=$('equipment-preview').getContext('2d');ctx.clearRect(0,0,FRAME_W,FRAME_H);drawCharacter(ctx,RACES[p.race||0],'down',0);drawEquipment(ctx,eq,'down',0);
 for(const [slot,label] of [['weapon','Weapon'],['armor','Armor'],['shield','Shield']]){const row=document.createElement('div');row.className='equip-slot';const title=document.createElement('strong');title.textContent=label;row.append(title);
  if(eq[slot]){row.append(itemDisclosure(eq[slot],gearInfo(eq[slot]).name,'equipped:'+slot),createButton('Unequip',()=>request('equip-gear',{slot,remove:true})))}
  else{const empty=document.createElement('small');empty.textContent='Empty';row.append(empty)}slots.append(row)}
}
window.realmDiceLocked=()=>!!profile?.diceLocked;window.realmChecksLocked=()=>!!profile?.checkLocked;window.realmGold=()=>profile?.gold||0;window.realmInventory=()=>({...profile?.inventory});
const revealedCustom=new Set();let miniKey='';
function renderCustomMini(p){const list=listAbilities(p),key=JSON.stringify([list,p.abilities,p.proficiency]);if(key===miniKey)return;miniKey=key;const actions=$('actions');actions.querySelectorAll('.mini-custom-ability').forEach(x=>x.remove());for(const a of list){const row=document.createElement('div');row.className='mini-custom-ability';const title=createButton(a.name,()=>{detail.hidden=!detail.hidden;if(!detail.hidden){revealedCustom.add(a.id);request('ability-dice',{abilityId:a.id})}else revealedCustom.delete(a.id)});title.className='mini-ability-title';const detail=document.createElement('div');detail.className='mini-ability-detail';detail.hidden=!revealedCustom.has(a.id);const prof=abilityProfile(p,a.id);const desc=document.createElement('p');desc.textContent=a.description;const meta=document.createElement('strong');meta.textContent=a.count+'d'+a.sides+(prof.damage>=0?'+':'')+prof.damage+' '+a.damageType+' · '+a.range+' ft';const note=document.createElement('small');note.textContent='Roll preview outside combat';const again=createButton('Roll again',()=>request('ability-dice',{abilityId:a.id}));detail.append(desc,meta,note,again);row.append(title,detail);actions.append(row)}}
let dmSheet=null;
function sheet(){
 const p=dmSheet||profile;if(!p)return;
 renderCharacterSheet($('sheet-content'),p,{dm:!!dmSheet,request,cast,loadQuests:done=>{socket.timeout(5000).emit(dmSheet?'dm-quest-journal':'quest-journal',dmSheet?{id:p.id}:{},(err,r)=>done(err?'Quest journal timed out.':r?.error||null,r?.quests))},skillChange:(skill,training)=>{socket.timeout(6000).emit('dm-character',{id:p.id,action:'skill-training',skill,training},(error,r)=>{if(error||r?.error){const line=$('sheet-skill-status');if(line)line.textContent=r?.error||'Unable to save training.';sound('error');return}dmSheet=r.character||p;sheet();const line=$('sheet-skill-status');if(line)line.textContent=r.message;sound('join')})},abilityChange:(action,ability,abilityId)=>{socket.timeout(6000).emit('dm-ability',{id:p.id,action,ability,abilityId},(error,r)=>{if(error||r?.error){const line=$('ability-edit-result');if(line)line.textContent=r?.error||'Unable to save.';sound('error');return}dmSheet=r.character||p;sheet();const line=$('ability-edit-result');if(line)line.textContent=r.message;sound('join')})},inventory:()=>{dmSheet=null;modal('inventory-panel');inventory()},save:scores=>{socket.timeout(6000).emit('dm-character',{id:p.id,action:'abilities',scores},(error,r)=>{if(error||r?.error){const line=$('sheet-dm-result');if(line)line.textContent=r?.error||'Could not save. Try again.';sound('error');return}dmSheet=r.character||p;sheet();const line=$('sheet-dm-result');if(line)line.textContent='Saved. Character scores and derived stats updated.';sound('join')})}});
}
function openDMCharacter(player){
 $('dm-party-status').textContent='Loading character…';socket.timeout(5000).emit('dm-character-sheet',{id:player.id},(error,r)=>{if(error||!r?.character){$('dm-party-status').textContent=r?.error||'Could not load character.';return}dmSheet=r.character;modal('sheet-panel');sheet();$('dm-party-toggle').setAttribute('aria-expanded','false')});
}
let dmRoster=[],dmRosterKey='',dmBusy=false;
const customExplorer=setupCustomExplorer({socket,getProfile:()=>profile,onProfile:refreshPlayer,onOpen:()=>{dismissGameMenus();$('dm-dropdown').hidden=true;$('dm-menu').setAttribute('aria-expanded','false');scene()?.input?.keyboard?.resetKeys?.()},onClose:()=>{scene()?.input?.keyboard?.resetKeys?.();if(scene())scene().lastSent=''},joined:()=>!!selfId,getHeld:()=>held,reduced});
const worldDraft=setupWorldDraft({socket,onOpen:()=>{$('dm-advanced-panel').hidden=true},onClose:()=>{$('dm-advanced-panel').hidden=false}});
const worldSnapshots=setupWorldSnapshots({socket,onOpen:()=>{$('dm-advanced-panel').hidden=true},onClose:()=>{fillEnvironment(getEnvironment());$('dm-advanced-panel').hidden=false}});
const possession=setupPossession({socket,self:()=>selfId,names:()=>renamedLocations||{},onOpen:()=>{$('dm-advanced-panel').hidden=true},onClose:()=>{fillEnvironment(getEnvironment());$('dm-advanced-panel').hidden=false}});
const spectator=setupSpectator({socket,self:()=>selfId,roster:()=>dmRoster,names:()=>renamedLocations||{},onOpen:()=>{$('dm-advanced-panel').hidden=true;$('dm-party-panel').hidden=true;$('dm-party-toggle').setAttribute('aria-expanded','false')},onClose:()=>{fillEnvironment(getEnvironment());$('dm-advanced-panel').hidden=false}});
setupTriggers({socket,self:()=>selfId,roster:()=>dmRoster,names:()=>renamedLocations||{},onOpen:()=>{$('dm-advanced-panel').hidden=true},onClose:()=>{fillEnvironment(getEnvironment());$('dm-advanced-panel').hidden=false}});
const whispers=setupWhispers({socket,self:()=>selfId,roster:()=>dmRoster,show:()=>{for(const id of ['dm-dropdown','dm-party-panel','inventory-panel','sheet-panel','service-panel','exploration-panel'])$(id).hidden=true;$('dm-menu').setAttribute('aria-expanded','false');$('dm-party-toggle').setAttribute('aria-expanded','false')}});
$('dm-roster-bar').onclick=()=>{const list=$('dm-party-list');list.hidden=!list.hidden;$('dm-roster-bar').setAttribute('aria-expanded',String(!list.hidden));if(!list.hidden)drawDMParty()};
function drawDMParty(){
 const list=$('dm-party-list'),values=new Map([...list.querySelectorAll('input')].map(e=>[e.dataset.target,e.value]));
 $('dm-roster-bar').textContent='Players ('+dmRoster.length+')';list.replaceChildren();
 if(!dmRoster.length){list.textContent='No characters have entered the realm yet.';return}
 for(const player of [...dmRoster].sort((a,b)=>Number(b.active)-Number(a.active)||a.name.localeCompare(b.name))){
  const row=document.createElement('div');row.className='dm-party-row';
  const header=document.createElement('div');header.className='dm-party-head';const name=createButton(player.name,()=>openDMCharacter(player));name.className='dm-character-link';name.title='Open character sheet';const active=document.createElement('small');active.textContent=player.active?'● Online':'○ Offline';header.append(name,active);if(player.id!==selfId){const whisper=createButton('Whisper',()=>whispers.open(player.id));whisper.className='whisper-inline';header.append(whisper);if(player.active){const watch=createButton('Watch',()=>spectator.open(player.id));watch.className='whisper-inline';header.append(watch)}}row.append(header);
  const stats=document.createElement('p');stats.textContent=player.className+' · Level '+player.level+' · ♥ '+player.hp+' / '+player.maxHp;row.append(stats);
  const controls=document.createElement('div');controls.className='dm-party-controls';
  const count=document.createElement('input');count.type='number';count.min='1';count.max='999';count.value=values.get(player.id)||'1';count.dataset.target=player.id;count.setAttribute('aria-label','HP adjustment for '+player.name);
  function adjust(sign){const n=Number(count.value);if(!Number.isInteger(n)||n<1||n>999){$('dm-party-status').textContent='Enter 1–999 HP.';return}dmAdjust({id:player.id,action:'health',delta:sign*n})}
  const damage=createButton('Damage',()=>adjust(-1));damage.className='damage';const heal=createButton('Heal',()=>adjust(1));heal.className='heal';const level=createButton('Level +1',()=>dmAdjust({id:player.id,action:'level'}));controls.append(damage,count,heal,level);row.append(controls);
  const levelRow=document.createElement('div');levelRow.className='dm-level-down';const choice=document.createElement('select');choice.setAttribute('aria-label','Class to lower for '+player.name);for(const [cls,lv] of Object.entries(player.classes||{[player.className]:player.level}))if(cls!==player.className||lv>1)choice.add(new Option(cls+' '+lv,cls));
  const lower=createButton('Level −1',()=>{if(lower.dataset.confirm==='yes'){lower.dataset.confirm='';dmAdjust({id:player.id,action:'level-down',className:choice.value});return}lower.dataset.confirm='yes';lower.textContent='Confirm −1';setTimeout(()=>{lower.dataset.confirm='';lower.textContent='Level −1'},3500)});lower.disabled=!choice.options.length||player.level<=1;choice.disabled=lower.disabled;levelRow.append(choice,lower);row.append(levelRow);const lock=createButton(player.diceLocked?'Unlock free dice':'Lock free dice',()=>dmAdjust({id:player.id,action:'dice-lock',enabled:!player.diceLocked}));lock.setAttribute('aria-pressed',String(!!player.diceLocked));lock.title='Controls free dice, ability previews and checks. Combat actions remain available.';const checks=createButton(player.checkLocked?'Unlock checks':'Lock checks',()=>dmAdjust({id:player.id,action:'check-lock',enabled:!player.checkLocked}));checks.setAttribute('aria-pressed',String(!!player.checkLocked));checks.title='Blocks only character-sheet checks, saving throws and skill rolls, not normal dice or combat.';const restrictions=document.createElement('div');restrictions.className='dm-roll-locks';restrictions.append(lock,checks);row.append(restrictions);
  if(activeBigotTax(player)!==1){const clear=createButton('Remove Bigot Tax',()=>dmAdjust({id:player.id,action:'clear-conduct-tax'}));clear.dataset.conductUntil=String(player.bigotTaxUntil);clear.className='secondary';clear.title='Remove remaining merchant surcharge and NPC avoidance';row.append(clear)}
  list.append(row);
 }
}
function dmAdjust(data){if(dmBusy)return;dmBusy=true;$('dm-party-status').textContent='Updating…';socket.timeout(5000).emit('dm-character',data,(err,r)=>{dmBusy=false;$('dm-party-status').textContent=err?'Adjustment timed out':r?.error||r?.message||'Updated';if(!err&&!r?.error&&data.action==='clear-conduct-tax'){const target=dmRoster.find(p=>p.id===data.id);if(target)delete target.bigotTaxUntil;drawDMParty()}sound(err||r?.error?'error':'join')})}
$('dm-party-toggle').onclick=()=>{modal('dm-party-panel');$('dm-party-toggle').setAttribute('aria-expanded',String(!$('dm-party-panel').hidden));if(!$('dm-party-panel').hidden){$('dm-price-controls').hidden=true;$('dm-price-toggle').setAttribute('aria-expanded','false');$('dm-party-list').hidden=true;$('dm-roster-bar').setAttribute('aria-expanded','false');drawDMParty()}};
let renamedLocations={};window.realmLocations=renamedLocations;
function populateLocationSelectors(){
 for(const id of ['dm-teleport-location','dm-rename-location']){const select=$(id),previous=select.value;select.replaceChildren();const groups=new Map();
  for(const loc of worldLocations()){if(!groups.has(loc.kind)){const group=document.createElement('optgroup');group.label=loc.kind;groups.set(loc.kind,group);select.append(group)}groups.get(loc.kind).append(new Option(renamedLocations[loc.id]||loc.name,loc.id))}
  if([...select.options].some(o=>o.value===previous))select.value=previous;
 }
 $('dm-rename-name').value=renamedLocations[$('dm-rename-location').value]||'';
}
socket.on('world-locations',names=>{renamedLocations=names||{};window.realmLocations=renamedLocations;populateLocationSelectors();scene()?.updateLocationNames?.(renamedLocations);if(!$('exploration-panel').hidden)renderMap()});
$('dm-rename-location').onchange=()=>{$('dm-rename-name').value=renamedLocations[$('dm-rename-location').value]||''};
function advancedRequest(event,data){socket.timeout(5000).emit(event,data,(err,r)=>{if(err||r?.error){$('dm-advanced-status').textContent=r?.error||'Connection timed out';sound('error');return}$('dm-advanced-status').textContent=r.message||'Updated';sound('join')})}
$('dm-rename-save').onclick=()=>advancedRequest('dm-location-name',{zone:$('dm-rename-location').value,name:$('dm-rename-name').value});
let teleportConfirm=null,teleportTimer=null;
function resetTeleport(){teleportConfirm=null;$('dm-teleport').textContent='Teleport party';clearTimeout(teleportTimer)}
$('dm-teleport-location').onchange=resetTeleport;$('dm-teleport-scope').onchange=resetTeleport;
$('dm-teleport').onclick=()=>{const zone=$('dm-teleport-location').value,scope=$('dm-teleport-scope').value,key=zone+':'+scope;if(teleportConfirm!==key){teleportConfirm=key;$('dm-teleport').textContent='Confirm teleport';$('dm-advanced-status').textContent='This moves the selected party to '+$('dm-teleport-location').selectedOptions[0].textContent+'. Click again to confirm.';teleportTimer=setTimeout(resetTeleport,4500);return}resetTeleport();advancedRequest('dm-teleport',{zone,scope})};
socket.on('world-teleport',data=>{if(!data?.zone||!zoneInfo(data.zone))return;if(tabletop.isOpen())tabletop.close();scene()?.remoteTeleport?.(data);if(!$('exploration-panel').hidden)renderMap();window.worldNotice?.('Party teleported to '+(renamedLocations[data.zone]||zoneInfo(data.zone).name));$('dm-advanced-panel').hidden=true});
populateLocationSelectors();
$('dm-price-toggle').onclick=()=>{const box=$('dm-price-controls');box.hidden=!box.hidden;$('dm-price-toggle').setAttribute('aria-expanded',String(!box.hidden))};
$('dm-price-apply').onclick=()=>{const value=Number($('dm-price-multiplier').value);if(!validPriceMultiplier(value)){$('dm-party-status').textContent='Enter a multiplier from 0.1 to 10.';sound('error');return}socket.timeout(5000).emit('dm-price-multiplier',{value},(err,r)=>{$('dm-party-status').textContent=err?'Price update timed out.':r?.error||(r?.message||'Prices updated.')+(value<.5?' Prices below 0.5× can make resale profitable.':'');sound(err||r?.error?'error':'join')})};
$('dm-simple-advanced').onclick=()=>{$('dm-party-panel').hidden=true;$('dm-party-toggle').setAttribute('aria-expanded','false');$('dm-advanced-open').click()};
$('dm-advanced-open').onclick=()=>{populateLocationSelectors();resetTeleport();fillEnvironment(getEnvironment());$('dm-dropdown').hidden=true;$('dm-menu').setAttribute('aria-expanded','false');$('dm-advanced-panel').hidden=false;$('dm-advanced-status').textContent=''};
$('dm-advanced-close').onclick=()=>{$('dm-advanced-panel').hidden=true};
const toggleGhost=()=>socket.timeout(5000).emit('dm-ghost',{enabled:!profile?.ghost},(err,r)=>{if(err||r?.error){$('dm-advanced-status').textContent=$('dm-party-status').textContent=r?.error||'Connection timed out';sound('error');return}if(r.profile)refreshPlayer(r.profile);$('dm-advanced-status').textContent=$('dm-party-status').textContent=r.message;sound('join')});$('dm-ghost-toggle').onclick=$('dm-ghost-quick').onclick=toggleGhost;
const envKeys=['time','weather','intensity','light','ambient','volume'],numbers=['intensity','light','volume'];
function fillEnvironment(value){for(const k of envKeys){$('dm-env-'+k).value=value[k];if(numbers.includes(k))$('dm-env-'+k+'-out').textContent=value[k]+'%'}}
for(const k of numbers)$('dm-env-'+k).oninput=()=>{$('dm-env-'+k+'-out').textContent=$('dm-env-'+k).value+'%'};
$('dm-env-reset').onclick=()=>fillEnvironment(DEFAULT_ENVIRONMENT);
$('dm-env-save').onclick=()=>{const payload=Object.fromEntries(envKeys.map(k=>[k,numbers.includes(k)?Number($('dm-env-'+k).value):$('dm-env-'+k).value]));socket.timeout(5000).emit('dm-environment',payload,(err,r)=>{if(err||r?.error){$('dm-advanced-status').textContent=r?.error||'Could not update environment.';sound('error');return}setEnvironment(r.environment);$('dm-advanced-status').textContent=r.message;sound('join')})};
let environmentKey='';
let suspensefulDice=false;function showSuspense(enabled){suspensefulDice=!!enabled;const btn=$('dm-suspense-quick');btn.textContent='Suspenseful Dice · '+(enabled?'On':'Off');btn.setAttribute('aria-pressed',String(!!enabled))}
$('dm-suspense-quick').onclick=()=>socket.timeout(5000).emit('dm-suspenseful-dice',{enabled:!suspensefulDice},(err,r)=>{if(err||r?.error){$('dm-party-status').textContent=r?.error||'Connection timed out';sound('error');return}showSuspense(r.enabled);$('dm-party-status').textContent=r.message;sound('join')});
socket.on('board-state',state=>{const nextPrice=validPriceMultiplier(state.priceMultiplier)?state.priceMultiplier:1;if(nextPrice!==priceMultiplier){priceMultiplier=nextPrice;if(!$('service-panel').hidden)drawBuildingService()}$('dm-price-toggle').textContent='Price multiplier · '+priceMultiplier+'×';if(document.activeElement!==$('dm-price-multiplier'))$('dm-price-multiplier').value=String(priceMultiplier);const keyEnv=JSON.stringify(environmentFor(state.environment));if(keyEnv!==environmentKey){environmentKey=keyEnv;setEnvironment(state.environment)}showSuspense(state.suspensefulDice);const host=state.dm===true&&(!state.campaign||state.campaign.role==='host');$('dm-party-toggle').hidden=!host;$('dm-advanced-open').hidden=!host;if(!host){$('dm-advanced-panel').hidden=true;if(dmSheet){dmSheet=null;$('sheet-panel').hidden=true}}if(!host){$('dm-party-panel').hidden=true;dmRoster=[];dmRosterKey='';return}const players=Array.isArray(state.partyRoster)?state.partyRoster:[];const key=JSON.stringify(players);if(key!==dmRosterKey){dmRoster=players;dmRosterKey=key;if(!$('dm-party-panel').hidden)drawDMParty()}});
socket.on('dm-character-notice',d=>{if(d?.message&&!['dice-lock','check-lock'].includes(d.action))log(d.message,true)});
socket.on('progression-notice',d=>{if(d?.message)log(d.message,true)});
function drawBuildingService(){
 const z=zoneInfo(scene()?.zone);if(z?.biome!=='interior')return;
 $('service-title').textContent=z.name;const list=$('service-content');list.replaceChildren();
 const taxNote=window.realmTaxNote();if(taxNote){const tax=document.createElement('p');tax.className='merchant-tax';tax.dataset.taxNote='';tax.textContent=taxNote;list.append(tax);const rebuke=document.createElement('p');rebuke.className='npc-dialogue';rebuke.dataset.conductDialogue='';rebuke.textContent=conductDialogue(profile,z.id);list.append(rebuke)}const merchant=merchantProfile(z.id);if(merchant){const subtitle=document.createElement('small');subtitle.className='merchant-specialty';subtitle.textContent=merchant.role+' · '+merchant.specialty;list.append(subtitle)}
 for(const option of servicesFor(z.building.kind,z.id)){const row=document.createElement('div');row.className='item-row';const label=itemDisclosure(serviceIcon(option.id),option.name,'service:'+option.id,serviceDetails(option));const price=marketPrice(option.price,priceMultiplier,window.realmTaxFactor()),purchase=createButton(price?'Buy · '+price+' GP':'Use · Free',()=>request('building-service',{id:option.id}));purchase.disabled=price>(profile?.gold||0);if(purchase.disabled)purchase.title='Not enough gold';row.append(label,purchase);list.append(row)}
 if(z.building.kind==='shop'){
  const heading=document.createElement('h3');heading.textContent='Sell items';list.append(heading);
  const inventory=profile?.inventory||{},equipped=equipmentFor(profile);
  for(const [key,n] of Object.entries(inventory)){const base=sellPrice(key);if(base===null)continue;const price=base;const row=document.createElement('div');row.className='item-row';row.append(itemDisclosure(key,(ITEMS[key]?.name||gearInfo(key)?.name||key)+' × '+n,'sell'));const b=createButton('Sell · '+price+' GP',()=>request('building-service',{id:'sell:'+key}));b.disabled=n===1&&Object.values(equipped).includes(key);if(b.disabled)b.title='Unequip before selling';row.append(b);list.append(row)}
 }
}
function buildingService(){drawBuildingService();modal('service-panel')}
window.openBuildingService=buildingService;window.refreshProfile=refreshPlayer;
window.worldLoot=(rewards,message,pivotal=false)=>{if(pivotal)log(message,true);status.replaceChildren(document.createTextNode('Found '));let highest='common';for(const [key,n] of Object.entries(rewards||{})){if(n>0){const gear=gearInfo(key);if(gear&&RARITIES[gear.rarity].bonus>RARITIES[highest].bonus)highest=gear.rarity;status.append(itemLabel(key,key==='gold'?n+' GP':key==='xp'?n+' XP':n+' × '+(ITEMS[key]?.name||gear?.name||key)))}}sound(highest==='common'?'join':'loot-'+highest);status.hidden=false;const value=status.textContent;setTimeout(()=>{if(status.textContent===value)status.hidden=true},4000)};
window.worldNotice=message=>{show(message);setTimeout(()=>{if(status.textContent===message)status.hidden=true},3000)};
socket.on('world-snapshot-restored',data=>{if(data?.board&&tabletop.isOpen())tabletop.close();window.worldNotice?.('Dungeon Master restored world settings. Character progress unchanged.');});
socket.on('npc-speech',data=>{if(data?.name&&data?.message)window.worldNotice?.(data.name+': '+data.message)});
socket.on('encounter-reward',r=>{if(!r)return;const rewards={xp:r.xp,gold:r.gold,...(r.gear?{[r.gear]:1}:{})};window.worldLoot?.(rewards,'Victory rewards: '+r.xp+' XP · '+r.gold+' GP'+(r.gear?' · '+(gearInfo(r.gear)?.name||r.gear):''),true)});
socket.on('encounter-notice',data=>{if(data?.message){log(data.message,true);window.worldNotice?.(data.message)}});
socket.on('profile',p=>{refreshPlayer(p);const w=scene();if(w?.me&&Array.isArray(p.claimedLoot)){w.me.claimedLoot=p.claimedLoot;w.population?.setClaims(p.claimedLoot)}});

socket.on('connect',()=>{$('connection').textContent='Realm connected';$('connection').classList.add('online');if(!selfId)$('enter').disabled=false});
socket.on('realm-resume',data=>{if(!selfId&&data?.id){joining=false;enter(data)}});
socket.on('connect_error',()=>{$('connection').textContent='Waiting for realm…';$('connection').classList.remove('online')});
socket.on('disconnect',()=>{if(selfId){show('Connection lost. Reload to rejoin.');sound('error')}else{$('connection').textContent='Reconnecting…';$('connection').classList.remove('online')}});
socket.on('conduct-notice',d=>{if(d?.until&&profile){refreshPlayer({bigotTaxUntil:d.until});window.worldNotice?.(d.message);sound('error')}});
socket.on('conduct-cleared',d=>{if(profile){refreshPlayer({bigotTaxUntil:0});window.worldNotice?.(d?.message||'The Dungeon Master removed your Bigot Tax.');sound('join')}});
socket.on('npc-motion',list=>{window.realmNpcMotions=list||[];scene()?.population?.setMotions(window.realmNpcMotions)});
socket.on('board-state',s=>{if(Array.isArray(s.npcMotions)){window.realmNpcMotions=s.npcMotions;scene()?.population?.setMotions(s.npcMotions)}});
socket.on('npc-recoil',d=>{const w=scene();if(w?.zone===d?.zone&&w.me&&Math.hypot(w.me.x-d.x,w.me.y-d.y)<190){w.population?.recoil(d);npcScaredVoices(d.npcs?.length||1)}});
let lastTaxFactor=1;setInterval(()=>{for(const b of document.querySelectorAll('[data-conduct-until]'))if(Number(b.dataset.conductUntil)<=Date.now())b.remove();const factor=window.realmTaxFactor();if(factor!==lastTaxFactor){lastTaxFactor=factor;if(!$('service-panel').hidden)drawBuildingService();window.refreshCustomNpcPrices?.();tabletop.refreshPrices?.()}for(const line of document.querySelectorAll('[data-tax-note]')){const note=window.realmTaxNote();line.textContent=note;line.hidden=!note}},5000);
socket.on('chat',m=>{log(m.name+': '+m.text);scene()?.say?.(m.id,m.text);if(m.id===selfId)sound('chat')});
socket.on('action',m=>{const action=RACES[m.race]?.actions?.[m.n];if(!action)return;scene()?.act?.(m.id,action);sound('spell')});
let lastAction=0,lastChat=0,lastJump=0;
function jump(){if(customExplorer.isActive()){customExplorer.jump();return}if(spectator.isOpen()||possession.isOpen())return;if(!selfId||!socket.connected||Date.now()-lastJump<540)return;const w=scene();if(!w?.avatars?.get(selfId)||w.travelPending||w.avatars.get(selfId).jumpStart)return;lastJump=Date.now();w.hop(selfId);socket.emit('jump');}
function canHoldJump(){return !!selfId&&socket.connected&&!document.hidden&&!tabletop.isOpen()&&!spectator.isOpen()&&!possession.isOpen()&&!worldSnapshots.isOpen()&&!document.activeElement?.matches('input,select,textarea,[contenteditable=true]')&&!['trigger-panel','whisper-panel','npc-editor-panel','custom-npc-panel','dm-advanced-panel','encounter-editor','settings-panel','sheet-panel','service-panel','dm-party-panel','exploration-panel','world-draft-panel','custom-service-panel','custom-atlas-panel'].some(id=>$(id)&&!$(id).hidden)}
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
function cast(n){if(spectator.isOpen()||possession.isOpen())return;if(!selfId||Date.now()-lastAction<600)return;lastAction=Date.now();socket.emit('action',n)}
$('chat').addEventListener('submit',e=>{e.preventDefault();const s=$('message').value.trim();if(!s)return;if(Date.now()-lastChat<600){sound('error');return}lastChat=Date.now();socket.emit('chat',s);$('message').value='';$('message').blur()});
$('chat-toggle').onclick=()=>{const v=$('chat-body').hidden=!$('chat-body').hidden;$('chat-toggle').setAttribute('aria-expanded',String(!v))};
// E exits game menus without changing the current realm, combat state or text being typed.
function dismissGameMenus(){
 const ids=['inventory-panel','sheet-panel','service-panel','dm-party-panel','exploration-panel','settings-panel','dm-advanced-panel','encounter-editor','trigger-panel','whisper-panel','npc-editor-panel','custom-npc-panel','world-snapshot-panel','spectator-panel','possession-panel','world-draft-panel','custom-service-panel','custom-atlas-panel','world-dice-menu','dm-dropdown','dm-auth','action-dropdown'],shown=id=>$(id)&&!$(id).hidden;if(!ids.some(shown)&&!tabletop.isOpen())return false;
 jumpHold.stop();if(gift.isOpen())gift.close();if(worldDraft.isOpen())worldDraft.close();if(worldSnapshots.isOpen())worldSnapshots.close();if(possession.isOpen())possession.close();if(spectator.isOpen())spectator.close();if(tabletop.isOpen())tabletop.close();
 for(const id of ids)if($(id))$(id).hidden=true;for(const id of ['character-toggle','world-dice-toggle','dm-menu','dm-party-toggle'])$(id)?.setAttribute('aria-expanded','false');$('world-check-toggle')?.setAttribute('aria-expanded','false');if($('world-check-options'))$('world-check-options').hidden=true;document.activeElement?.blur?.();sound('click');return true
}
// An outside pointer press dismisses open menus; actual menu content and
// toggles retain their normal click behavior. Nothing here intercepts game controls.
document.addEventListener('pointerdown',e=>{
 if(!selfId||e.button!==0||!(e.target instanceof Element))return;
 const target=e.target;
 if(target.closest('#inventory-toggle,#sheet-toggle,#character-portrait-toggle,#character-toggle,#xp-hud,#dm-menu,#dm-party-toggle,#world-dice-toggle,#board-open,#board-explore,#dm-advanced-open,#dm-encounter-open,#settings-open,#dm-simple-advanced,#custom-world-enter,#custom-world-return,#sound'))return;
 const open=[...document.querySelectorAll('.realm-modal:not([hidden]),#action-dropdown:not([hidden]),#dm-dropdown:not([hidden]),#world-dice-menu:not([hidden]),#dm-auth:not([hidden])')].filter(el=>el.getClientRects().length>0);
 if(tabletop.isOpen()&&target.closest('#board-shell'))return;
 if(open.some(el=>el.contains(target)))return;
 if(open.length||tabletop.isOpen())dismissGameMenus()
},true);
document.addEventListener('keydown',e=>{if(selfId&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing&&!document.activeElement?.matches('input,select,textarea,[contenteditable=true]')&&(e.key.toLowerCase()==='e'||isBinding(e,'inventory'))&&dismissGameMenus()){e.preventDefault();e.stopImmediatePropagation()}},true);
document.addEventListener('keydown',e=>{
 if(e.repeat&&jumpHold.matches(e.code||e.key)){e.preventDefault();return}
 if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)jumpHold.stop();
 if(worldDraft.isOpen()){if(e.key==='Escape')worldDraft.close();return}if(worldSnapshots.isOpen()){if(e.key==='Escape')worldSnapshots.close();return}if(possession.isOpen()){possession.handleKey(e);return}if(spectator.isOpen()){if(e.key==='Escape')spectator.close();return}if(!$('trigger-panel').hidden){if(e.key==='Escape')$('trigger-close').click();return}if(!$('whisper-panel').hidden){if(e.key==='Escape')$('whisper-panel').hidden=true;return}if(!$('npc-editor-panel').hidden||!$('custom-npc-panel').hidden){if(e.key==='Escape'){$('npc-editor-panel').hidden=true;$('custom-npc-panel').hidden=true}return}if(!$('dm-advanced-panel').hidden){if(e.key==='Escape')$('dm-advanced-panel').hidden=true;return}if(!$('encounter-editor').hidden){if(e.key==='Escape')$('encounter-editor').hidden=true;return}if(!$('settings-panel').hidden){if(e.key==='Escape')$('settings-panel').hidden=true;return}if(!selfId||e.repeat||tabletop.isOpen()||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;if(isBinding(e,'jump')&&canHoldJump()){e.preventDefault();jumpHold.start(e.code||e.key);return}if(['inventory-panel','sheet-panel','service-panel','dm-party-panel','exploration-panel'].some(id=>!$(id).hidden)){if(e.key==='Escape'||(!$('inventory-panel').hidden&&isBinding(e,'inventory'))||(!$('exploration-panel').hidden&&isBinding(e,'map')))for(const id of ['inventory-panel','sheet-panel','service-panel','dm-party-panel','exploration-panel'])$(id).hidden=true;return;}if(document.activeElement?.matches('input,select,textarea')){if(e.key==='Escape')document.activeElement.blur();return}
 if(e.key==='Enter'||isBinding(e,'chat')){e.preventDefault();$('chat-body').hidden=false;$('chat-toggle').setAttribute('aria-expanded','true');$('message').focus()}
 if(isBinding(e,'map')){e.preventDefault();openMap();return}if(isBinding(e,'inventory')){e.preventDefault();modal('inventory-panel');inventory();return}if(isBinding(e,'ability1')||isBinding(e,'ability2')){e.preventDefault();cast(isBinding(e,'ability1')?0:1)}if(isBinding(e,'interact')){e.preventDefault();customExplorer.isActive()?customExplorer.interact():scene()?.interact()}if(isBinding(e,'jump')){e.preventDefault();jumpHold.start(e.code||e.key)}
});
socket.on('player',p=>{players.set(p.id,p);if(p.id===selfId)refreshPlayer(p);online()});
socket.on('left',id=>{players.delete(id);online()});
const held=new Set();document.querySelectorAll('[data-dir]').forEach(b=>{
 b.addEventListener('pointerdown',e=>{e.preventDefault();held.add(b.dataset.dir);b.setPointerCapture(e.pointerId);sound()});
 for(const t of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,()=>held.delete(b.dataset.dir))
});window.addEventListener('blur',()=>held.clear());
function enter(data){
 $('creation-roll-panel').hidden=true;
 selfId=data.id;tabletop.setJoined();data.players.forEach(p=>players.set(p.id,p));const me=players.get(selfId),race=RACES[me.race];
 $('lobby').hidden=true;document.body.classList.add('playing');$('hud').hidden=false;$('player-name').textContent=me.name;$('player-race').textContent=race.name;
 drawCharacter($('portrait').getContext('2d'),race,'down',0);
 race.actions.forEach((label,n)=>{const button=document.createElement('button');const key=document.createElement('span');key.className='action-key';key.textContent=labelKey(getBindings()['ability'+(n+1)])+'.';button.append(key,document.createTextNode(label));button.onclick=()=>{cast(n);button.blur()};$('actions').append(button)});
 refreshPlayer(me);online();status.hidden=true;sound('join');
 game=new Phaser.Game({type:Phaser.AUTO,parent:'game',pixelArt:true,backgroundColor:'#25544c',scale:{mode:Phaser.Scale.RESIZE}});
 game.scene.add('world',World,true,{socket,players,selfId,held,reduced});window.game=game;customExplorer.joined()
}
setupAbilityCreation({socket,form,sound,reduced,hasCharacter:()=>!!selfId,enter:data=>{joining=false;enter(data)}});
