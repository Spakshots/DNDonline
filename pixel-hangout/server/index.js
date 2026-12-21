import {createCheckRequest,visibleCheckRequest,resolveCheckRequest} from '../shared/check-requests.js';
import express from 'express';
import {compileCampaignWorld} from '../shared/campaign-world.js';
import {publishCampaignWorld,publicCustomWorld,customWorldLayout,customExplorerEvent,customWitnesses,applyCustomWorldConduct} from '../shared/campaign-world-session.js';
import {abusiveChat,profaneChat,applyConductTax} from './chat-moderation.js';
import {giftItems,transferGift,transferGifts} from '../shared/item-transfer.js';
import {createHash} from 'node:crypto';
import {saveWorldDraft,attachWorldDraftMap} from '../shared/world-draft.js';
import {controlNpc} from '../shared/possession.js';
import {randomInt} from 'node:crypto';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import {validateEnvironment} from '../shared/environment.js';
import {changeAbility,rollAbility} from '../shared/custom-abilities.js';
import {randomUUID} from 'node:crypto';
import {createAbilityRoll,validateAssignment} from '../shared/ability-rolls.js';
import {equipmentFor,equipGear} from '../shared/equipment.js';
import {attachTabletop} from './tabletop.js';
import {editNpc,publicNpc,customNpcInfo,customNpcAction} from '../shared/custom-npcs.js';
import {claimLoot,talkToNpc,populationFor,npcPosition,conductAvoidanceTargets,nearbyConductActors,applyNpcConductMotion,livingNpcPosition,normalizeCrowdedPatrols} from '../shared/population.js';
import { SPAWN, canStand, findInteraction, zoneInfo, worldLocations, teleportSpots, nearInteriorService } from '../shared/map.js';
import { RACES } from '../shared/races.js';
import {newCharacter,travel,explore,recordVisit,useItem,service,levelUp,levelDown,selectSubclass,characterCheck,setAbilities,setSkillTraining,validateCharacterTraining,chooseStartingTraining,validPriceMultiplier,quoteMatches,taxQuoteMatches,activeBigotTax} from '../shared/rules.js';

const dir = (p) => fileURLToPath(new URL(p, import.meta.url));
const app = express();
app.use(express.static(dir('../client')));
app.use('/shared', express.static(dir('../shared')));
app.use('/vendor', express.static(dir('../node_modules/phaser/dist')));

const http = createServer(app);
const io = new Server(http,{maxHttpBufferSize:2200000});
let worldDraft=null,customWorld=null;const draftMaps=new Map();
const players = new Map(),checkRequests=new Map();const locationNames={};const whispers=new Map();const customNpcs=[],npcMotions={};
const tabletop=attachTabletop(io,{getPlayer:id=>players.get(id),getPlayers:()=>[...players.values()],getWorld:()=>({locationNames:{...locationNames},customNpcs:customNpcs.map(n=>({...n}))}),applyWorld:(data)=>{if(data.locationNames){for(const k of Object.keys(locationNames))delete locationNames[k];Object.assign(locationNames,data.locationNames);io.to('world').emit('world-locations',locationNames)}if(data.customNpcs){customNpcs.splice(0,customNpcs.length,...data.customNpcs);broadcastNpcs()}}});
const customActive=id=>!!customWorld?.explorers?.[id]?.active;
const customLive=()=>new Set(players.keys());
function broadcastCustomWorld(){for(const p of players.values())io.to(p.id).emit('custom-world-state',publicCustomWorld(customWorld,p.id,customLive(),Object.fromEntries(players)))}
function pruneDraftMaps(){for(const id of draftMaps.keys())if(!worldDraft?.zones.some(z=>z.map?.mapId===id)&&!customWorld?.zones.some(z=>z.mapId===id))draftMaps.delete(id)}
const FACING = ['up', 'down', 'left', 'right'];
function broadcastNpcs(){for(const socket of io.of('/').sockets.values())socket.emit('custom-npcs',{public:customNpcs.map(publicNpc),...(socket.data.dm?{editor:customNpcs}:{})})}
function sendNpcMotion(p){io.to(p.id).emit("npc-motion",Object.values(npcMotions).filter(m=>m.zone===p.zone))}
function broadcastNpcMotion(zone){for(const q of players.values())if(q.zone===zone)sendNpcMotion(q)}
const publicPlayer=p=>({id:p.id,name:p.name,race:p.race,x:p.x,y:p.y,zone:p.zone,facing:p.facing,moving:p.moving,level:p.level,equipment:equipmentFor(p)});
const profilePlayer=p=>{const {studied,quests,travelDistance,lastRest,lastDice,lastWhisper,_lastConductReaction,_lastAvoidance,...pub}=p;return pub};
const roster=p=>[...players.values()].filter(q=>q.id===p.id||!q.ghost&&!customActive(q.id)).map(q=>q.id===p.id?profilePlayer(q):publicPlayer(q));


io.on('connection', (socket) => {
  let creationRoll=null;
  socket.on('ability-roll',(_,reply)=>{if(typeof reply!=='function')return;if(players.has(socket.id))return reply({error:'Your character already exists.'});creationRoll??=createAbilityRoll(n=>randomInt(1,n+1));reply({roll:creationRoll,startLevel:1})});
  socket.on('ability-status',(_,reply)=>{if(typeof reply==='function')reply({roll:creationRoll,startLevel:1})});
  socket.on('join', (data, reply) => {
    if (typeof reply !== 'function') return;
    if(players.has(socket.id)){reply({id:socket.id,players:roster(players.get(socket.id))});return;}
    const name = String(data?.name ?? '').trim().slice(0, 12) || 'Player';
    if(creationRoll&&!validateAssignment(creationRoll.scores,data?.abilities))return reply({error:'Assign your six rolled scores exactly once.'});
    const player = { ...newCharacter(data?.className,data?.abilities,undefined,creationRoll?.scores||null), id: socket.id, name, ...SPAWN, facing: 'down', moving: false,
      race: RACES[data?.race] ? Number(data.race) : 0 };
    if(data?.training!==undefined){const r=validateCharacterTraining(player.className,data.training,player.level);if(r.error)return reply(r);Object.assign(player,r)}
    if(creationRoll){player.abilityRollLuck=creationRoll.luck;player.originalRolls=creationRoll.scores.slice();creationRoll=null}players.set(socket.id, player);
    socket.join('world');socket.emit('world-locations',locationNames);broadcastNpcs();
    reply({id:socket.id,players:roster(player)});
    sendNpcMotion(player);broadcastCustomWorld();
    if(normalizeCrowdedPatrols(player.zone,customNpcs,npcMotions,Date.now()).length)broadcastNpcMotion(player.zone);
    if(!player.ghost)socket.to('world').emit('player', publicPlayer(player));
  });

  socket.on('move', (data) => {
    const player = players.get(socket.id);
    const { x, y, facing, moving, zone } = data ?? {};
    if (!player || customActive(player.id) || !Number.isFinite(x) || !Number.isFinite(y) || !canStand(x,y,player.zone)|| (zone && zone!==player.zone)) return;
    if (!FACING.includes(facing)) return;
    const hunger=player.hunger;travel(player,Math.hypot(x-player.x,y-player.y));Object.assign(player,{x,y,facing,moving:Boolean(moving)});if(hunger!==player.hunger)socket.emit('profile',profilePlayer(player));
    const now=Date.now();if(!player.ghost&&activeBigotTax(player,now)!==1&&now-(player._lastAvoidance||0)>=350){player._lastAvoidance=now;const r=applyNpcConductMotion(player,customNpcs,npcMotions,now,'avoid');if(r.changed.length)broadcastNpcMotion(player.zone)}
    if(normalizeCrowdedPatrols(player.zone,customNpcs,npcMotions,Date.now()).length)broadcastNpcMotion(player.zone);
    if(!player.ghost)socket.to('world').emit('player', publicPlayer(player));
  });

  socket.on('interact',(data,reply)=>{
    if(typeof reply!=='function')return;
    const p=players.get(socket.id);if(!p||customActive(p.id))return reply({error:'Return to the original realm first.'});
    const q=findInteraction(p.zone,data?.id,p.x,p.y);
    if(!q||!canStand(...q.arrival,q.destination))return reply({error:'Move closer'});
    Object.assign(p,{zone:q.destination,x:q.arrival[0],y:q.arrival[1],moving:false,facing:'down'});
    const notice=explore(p,p.zone);sendNpcMotion(p);if(!p.ghost)socket.to('world').emit('player',publicPlayer(p));reply({player:profilePlayer(p),notice});
  });
  const actionResult=(p,reply,result)=>{if(!result.error){socket.emit('profile',profilePlayer(p));if(!p.ghost&&!customActive(p.id))socket.to('world').emit('player',publicPlayer(p));}reply({...result,profile:profilePlayer(p)});};
  socket.on('dm-npc',(d,reply)=>{if(typeof reply!=='function')return;if(!socket.data.dm)return reply({error:'Dungeon Master permission required'});const r=editNpc(customNpcs,d?.action,d?.npc,d?.id,randomUUID);if(!r.error){if(d?.id)delete npcMotions[d.id];broadcastNpcs();for(const q of players.values())sendNpcMotion(q)}reply(r)});
  socket.on('dm-npcs-list',(_,reply)=>{if(typeof reply==='function')reply(socket.data.dm?{editor:customNpcs}:{error:'Dungeon Master permission required'})});
  socket.on('custom-npc-action',(d,reply)=>{if(typeof reply!=='function')return;const p=players.get(socket.id),n=customNpcs.find(n=>n.id===d?.id);if(!p||!n||customActive(p.id))return reply({error:'NPC not found'});if(d?.action==='buy'&&(!quoteMatches(d?.priceMultiplier,tabletop.priceMultiplier())||!taxQuoteMatches(d?.taxFactor,p)))return reply({error:'Prices changed. Review the new prices.'});const r=customNpcAction(p,{...n,...livingNpcPosition(n,npcMotions)},d?.action,d?.key,tabletop.priceMultiplier(),Date.now());if(!r.error){broadcastNpcs();actionResult(p,reply,r)}else reply(r)});
  socket.on('dm-environment',(d,reply)=>{if(typeof reply!=='function')return;if(!socket.data.dm)return reply({error:'Dungeon Master permission required'});const value=validateEnvironment(d);if(!value)return reply({error:'Invalid environment setting.'});tabletop.setEnvironment(value);reply({message:'Campaign environment updated.',environment:value})});
  socket.on('dm-price-multiplier',(d,reply)=>{if(typeof reply!=='function')return;if(!socket.data.dm||!validPriceMultiplier(d?.value))return reply({error:'Dungeon Master permission or valid multiplier required.'});tabletop.setPriceMultiplier(d.value);reply({message:'Price multiplier set to '+d.value+'×.',priceMultiplier:d.value})});
  socket.on('dm-suspenseful-dice',(d,reply)=>{if(typeof reply!=='function')return;if(!socket.data.dm||typeof d?.enabled!=='boolean')return reply({error:'Dungeon Master permission required'});tabletop.setSuspensefulDice(d.enabled);reply({message:d.enabled?'Suspenseful Dice enabled for the realm.':'Suspenseful Dice disabled.',enabled:d.enabled})});
  socket.on('dm-roll-for',(d,reply)=>{if(typeof reply!=='function')return;const actor=players.get(socket.id),p=players.get(d?.id);if(!socket.data.dm||!actor||!p)return reply({error:'Dungeon Master permission required'});if(p.ghost&&p.id!==actor.id)return reply({error:'Character is hidden.'});if(Date.now()-(actor.lastDice||0)<1000)return reply({error:'Wait a moment before rolling again.'});if(d.abilityId){const r=rollAbility(p,d.abilityId,n=>randomInt(1,n+1));if(!r)return reply({error:'Ability not available.'});actor.lastDice=Date.now();io.to('world').emit('ability-dice-result',{...r,suspenseful:tabletop.suspensefulDice(),character:p.ghost?'Dungeon Master':'DM for '+p.name,id:p.ghost?null:p.id});return reply({ok:true})}if(!Number.isInteger(d.sides)||d.sides<2||d.sides>1000)return reply({error:'Choose 2–1000 sides.'});actor.lastDice=Date.now();io.to('world').emit('world-dice-result',{suspenseful:tabletop.suspensefulDice(),id:p.ghost?null:p.id,name:p.ghost?'Dungeon Master':'DM for '+p.name,sides:d.sides,result:randomInt(1,d.sides+1)});reply({ok:true})});
  socket.on('dm-ability',(d,reply)=>{if(typeof reply!=='function')return;if(!socket.data.dm)return reply({error:'Dungeon Master permission required'});const p=players.get(d?.id);if(!p)return reply({error:'Character not found'});if(!tabletop.canEquip(p.id))return reply({error:'Edit abilities outside active combat.'});const r=changeAbility(p,d.action,d.ability,d.abilityId,()=>randomUUID());if(r.error)return reply(r);io.to(p.id).emit('profile',profilePlayer(p));tabletop.refreshPresence();reply({...r,character:profilePlayer(p)})});
  socket.on('ability-dice',(d,reply)=>{if(typeof reply!=='function')return;const p=players.get(socket.id);if(!p||p.ghost&&!socket.data.dm)return reply({error:'Enter the realm first.'});if(p.diceLocked)return reply({error:'The DM has locked your free dice rolls.'});if(Date.now()-(p.lastDice||0)<1000)return reply({error:'Wait a moment before rolling again.'});const r=rollAbility(p,d?.abilityId,n=>randomInt(1,n+1));if(!r)return reply({error:'Ability not available.'});p.lastDice=Date.now();io.to('world').emit('ability-dice-result',{...r,suspenseful:tabletop.suspensefulDice(),character:p.ghost?'Dungeon Master':p.name,id:p.ghost?null:p.id});reply({ok:true})});
  socket.on('dm-character-sheet',(d,reply)=>{if(typeof reply!=='function')return;if(!socket.data.dm)return reply({error:'Dungeon Master permission required'});const p=players.get(d?.id);reply(p?{character:profilePlayer(p)}:{error:'Character not found'})});
  socket.on('dm-character',(d,reply)=>{if(typeof reply!=='function')return;if(!socket.data.dm)return reply({error:'Dungeon Master permission required'});const p=players.get(d?.id);if(!p)return reply({error:'Character not found'});let r;
   if(d.action==='level')r=levelUp(p,p.className,true);else if(d.action==='level-down')r=levelDown(p,d.className||p.className);else if(d.action==='abilities'){r=setAbilities(p,d.scores);if(!r.error)tabletop.refreshGear(p)}else if(d.action==='skill-training')r=setSkillTraining(p,d.skill,d.training);else if(d.action==='dice-lock'&&typeof d.enabled==='boolean'){p.diceLocked=d.enabled;r={message:d.enabled?'Free dice rolls locked.':'Free dice rolls unlocked.'}}else if(d.action==='check-lock'&&typeof d.enabled==='boolean'){p.checkLocked=d.enabled;r={message:d.enabled?'Character checks locked.':'Character checks unlocked.'}}else if(d.action==='clear-conduct-tax'){if(!(p.bigotTaxUntil>Date.now()))return reply({error:'This player has no active Bigot Tax.'});p.bigotTaxUntil=0;io.to(p.id).emit('profile',profilePlayer(p));io.to(p.id).emit('conduct-cleared',{message:'The Dungeon Master removed your Bigot Tax.'});tabletop.refreshPresence();return reply({message:p.name+' Bigot Tax removed.',character:profilePlayer(p)})}else if(d.action==='health'&&Number.isInteger(d.delta)&&Math.abs(d.delta)<=999&&d.delta!==0){p.hp=Math.min(p.maxHp,Math.max(0,p.hp+d.delta));r={message:p.name+' HP '+p.hp+'/'+p.maxHp}}else return reply({error:'Invalid adjustment'});
   if(r.error)return reply(r);io.to(p.id).emit('profile',profilePlayer(p));tabletop.refreshPresence();if(!p.ghost)io.to('world').emit('dm-character-notice',{message:p.name+' · '+r.message,action:d.action});reply({message:r.message,character:profilePlayer(p)})
  });
  socket.on('dm-ghost',(d,reply)=>{const p=players.get(socket.id);if(typeof reply!=='function')return;if(!socket.data.dm||!p)return reply({error:'Dungeon Master permission required'});if(typeof d?.enabled!=='boolean'||!tabletop.canGhost(p.id))return reply({error:'Finish combat first.'});p.ghost=d.enabled;if(p.ghost)socket.to('world').emit('left',p.id);else if(!customActive(p.id))socket.to('world').emit('player',publicPlayer(p));broadcastCustomWorld();tabletop.refreshPresence();socket.emit('profile',profilePlayer(p));reply({profile:profilePlayer(p),message:p.ghost?'Ghost mode enabled.':'Ghost mode disabled.'})});
  for(const kind of ['whisper-history','whisper-send'])socket.on(kind,(d,reply)=>{if(typeof reply!=='function')return;const actor=players.get(socket.id),dm=!!socket.data.dm;if(!actor)return reply({error:'Create your character first.'});const hosts=[...io.sockets.sockets.values()].filter(x=>x.data.dm&&players.has(x.id)),host=dm?socket:(hosts.length===1?hosts[0]:null);const playerId=dm?d?.playerId:socket.id;if(!host||playerId===host.id||!players.has(playerId)||(!dm&&d?.playerId&&d.playerId!==socket.id))return reply({error:'Choose a campaign player.'});const target=players.get(playerId),key=host.id+':'+playerId,history=whispers.get(key)||[];if(kind==='whisper-history')return reply({history,playerId,name:target.name});const message=typeof d?.message==='string'?d.message.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,400):'';if(!message)return reply({error:'Enter a message.'});const now=Date.now();if(now-(actor.lastWhisper||0)<750)return reply({error:'Wait a moment before sending again.'});actor.lastWhisper=now;const entry={key:randomUUID(),playerId,playerName:target.name,fromDM:dm,message,at:now};whispers.set(key,[...history,entry].slice(-40));io.to(playerId).emit('whisper-message',entry);io.to(host.id).emit('whisper-message',entry);reply({entry})});
  socket.on('dm-world-draft',(d,reply)=>{if(typeof reply!=='function')return;if(!socket.data.dm)return reply({error:'Dungeon Master permission required.'});if(d?.action==='load')return reply({draft:worldDraft});if(d?.action!=='save'||typeof d.source!=='string'||d.source.length>24000)return reply({error:'Enter a labeled outline.'});const r=saveWorldDraft(worldDraft,d.source);if(r.error)return reply(r);worldDraft=r.draft;pruneDraftMaps();reply({...r,message:'Private world draft saved.'})});
  socket.on('dm-world-draft-map',(d,reply)=>{if(typeof reply!=='function')return;if(!socket.data.dm)return reply({error:'Dungeon Master permission required.'});const image=d?.image;if(typeof image!=='string'||image.length>2000000||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(image))return reply({error:'Invalid bounded raster map.'});const id=createHash('sha256').update(image).digest('hex'),r=attachWorldDraftMap(worldDraft,d?.zoneId,id,d?.buildings,d?.blocks);if(r.error)return reply(r);worldDraft=r.draft;draftMaps.set(id,image);pruneDraftMaps();reply({...r,message:'Zone map attached to the private draft.'})});
  socket.on('dm-world-draft-image',(d,reply)=>{if(typeof reply!=='function')return;if(!socket.data.dm||!worldDraft?.zones.some(z=>z.map?.mapId===d?.id))return reply({error:'Draft map unavailable.'});reply({image:draftMaps.get(d.id)})});
  socket.on('dm-world-draft-geometry',(d,reply)=>{if(typeof reply!=='function')return;if(!socket.data.dm)return reply({error:'Dungeon Master permission required.'});const z=worldDraft?.zones.find(z=>z.id===d?.zoneId);if(!z?.map)return reply({error:'Attach a map first.'});const r=attachWorldDraftMap(worldDraft,z.id,z.map.mapId,d?.buildings,d?.blocks);if(r.error)return reply(r);worldDraft=r.draft;reply({...r,message:'Private map geometry saved.'})});
  socket.on('dm-world-preview',(_,reply)=>{if(typeof reply!=='function')return;if(!socket.data.dm)return reply({error:'Dungeon Master permission required.'});const r=compileCampaignWorld(worldDraft);if(r.error)return reply(r);reply({revision:r.world.revision,counts:r.counts,warnings:r.warnings,world:customWorldLayout(r.world),publishedRevision:customWorld?.revision||null})});
  socket.on('dm-world-publish',(d,reply)=>{if(typeof reply!=='function')return;if(!socket.data.dm)return reply({error:'Dungeon Master permission required.'});const r=publishCampaignWorld(customWorld,worldDraft,{confirm:d?.confirm,revision:d?.revision,live:customLive()});if(r.error)return reply(r);customWorld=r.world;pruneDraftMaps();broadcastCustomWorld();reply({ok:true,revision:customWorld.revision,counts:r.counts,warnings:r.warnings,message:'Campaign world published.'})});
  socket.on('custom-world-layout',(_,reply)=>{if(typeof reply==='function')reply(players.has(socket.id)?{world:customWorldLayout(customWorld)}:{error:'Join the realm first.'})});
  socket.on('custom-world-image',(d,reply)=>{if(typeof reply!=='function')return;if(!players.has(socket.id)||!customWorld?.zones.some(z=>z.mapId===d?.id))return reply({error:'Map unavailable.'});reply({image:draftMaps.get(d.id)})});
  for(const kind of ['custom-world','custom-world-walk'])socket.on(kind,(d,reply)=>{const p=players.get(socket.id),action=kind==='custom-world-walk'?'move':d?.action,respond=r=>{if(typeof reply==='function')reply(r)};if(!p)return respond({error:'Join the realm first.'});if(action==='enter'&&(!tabletop.canTeleport()||!tabletop.canEquip(p.id)))return respond({error:'Finish combat first.'});if(!['enter','leave'].includes(action)&&d?.revision!==customWorld?.revision)return respond({error:'World updated. Re-enter.'});const r=customExplorerEvent(customWorld,p,action,d,Date.now(),tabletop.priceMultiplier());if(r.error){if(r.customCorrection)socket.emit('custom-world-correction',r.customCorrection);return respond(r)}if(action==='enter'){tabletop.clearExplorers([p.id]);socket.to('world').emit('left',p.id)}if(action==='leave'&&!p.ghost)socket.to('world').emit('player',publicPlayer(p));if(r.lesson)tabletop.refreshGear(p);if(action==='service'||action==='loot'||r.discoveryXP||r.lesson||action==='move')socket.emit('profile',profilePlayer(p));broadcastCustomWorld();respond({...r,...(action==='service'||action==='loot'||r.discoveryXP||r.lesson?{profile:profilePlayer(p)}:{})})});
  socket.on('dm-npc-control',(d,reply)=>{if(typeof reply!=='function')return;const online=new Set(players.keys()),r=controlNpc(customNpcs,Object.fromEntries(players),online,!!socket.data.dm,d);if(r.error)return reply(r);if(r.speech)for(const recipient of r.recipients)io.to(recipient).emit('npc-speech',r.speech);broadcastNpcs();reply({npc:r.npc,message:r.message})});
  socket.on('dm-spectate',(d,reply)=>{if(typeof reply!=='function')return;if(!socket.data.dm)return reply({error:'Dungeon Master permission required.'});const target=players.get(d?.id);if(!target||target.id===socket.id||target.ghost)return reply({error:'Choose an online, visible campaign player.'});reply({view:{target:publicPlayer(target),peers:[...players.values()].filter(p=>p.zone===target.zone&&!p.ghost).map(publicPlayer),npcs:customNpcs.filter(n=>n.zone===target.zone).map(publicNpc),at:Date.now()}})});
  socket.on('dm-location-name',(d,reply)=>{if(typeof reply!=='function')return;if(!socket.data.dm)return reply({error:'Dungeon Master permission required'});const z=worldLocations().find(z=>z.id===d?.zone);if(!z||typeof d.name!=='string'||d.name.length>60)return reply({error:'Invalid name or location.'});const name=d.name.trim().replace(/[\u0000-\u001f\u007f]/g,'');if(!name||name===z.name)delete locationNames[z.id];else locationNames[z.id]=name;io.to('world').emit('world-locations',locationNames);reply({message:'Location name updated.'})});
  socket.on('dm-teleport',(d,reply)=>{if(typeof reply!=='function')return;if(!socket.data.dm||!tabletop.canTeleport())return reply({error:'Dungeon Master permission required; finish current combat first.'});const z=worldLocations().find(z=>z.id===d?.zone),party=[...players.values()],spots=z&&teleportSpots(z.id,party.length);if(!spots)return reply({error:'Choose a safe destination.'});party.forEach((p,i)=>{if(customWorld?.explorers?.[p.id])customWorld.explorers[p.id].active=false;Object.assign(p,{...spots[i],zone:z.id,facing:'down',moving:false});recordVisit(p,z.id);sendNpcMotion(p);io.to(p.id).emit('profile',profilePlayer(p));io.to(p.id).emit('world-teleport',{...spots[i],zone:z.id,location:locationNames[z.id]||z.name});if(!p.ghost)io.to('world').emit('player',publicPlayer(p))});tabletop.clearExplorers(party.map(p=>p.id));broadcastCustomWorld();reply({message:'Party teleported.'})});
  socket.on('claim-loot',(d,reply)=>{const p=players.get(socket.id);if(p&&!customActive(p.id)&&typeof reply==='function')actionResult(p,reply,claimLoot(p,d?.id))});
  socket.on('talk-npc',(d,reply)=>{const p=players.get(socket.id);if(p&&!customActive(p.id)&&typeof reply==='function'){const custom=customNpcs.find(n=>n.id===d?.id);if(custom)return reply(customNpcInfo(p,{...custom,...livingNpcPosition(custom,npcMotions)},tabletop.priceMultiplier(),Date.now()));const r=talkToNpc(p,d?.id,Date.now(),npcMotions);if(r.lesson){tabletop.refreshGear(p);if(!p.ghost)io.to('world').emit('progression-notice',{message:p.name+' · +1 '+r.lesson.ability});else socket.emit('progression-notice',{message:'Dungeon Master · +1 '+r.lesson.ability});actionResult(p,reply,r)}else reply(r)}});
  socket.on('equip-gear',(d,reply)=>{const p=players.get(socket.id);if(!p||typeof reply!=='function')return;if(!tabletop.canEquip(p.id))return reply({error:'Change equipment outside combat.'});const r=equipGear(p,d?.key,d?.slot,d?.remove===true);if(!r.error)tabletop.refreshGear(p);actionResult(p,reply,r)});
  let lastGift=0;const giftReceipts=new Map();
  socket.on('gift-options',(_,reply)=>{const p=players.get(socket.id);if(!p||typeof reply!=='function')return;reply({items:giftItems(p,{includeUnavailable:true}),recipients:[...players.values()].filter(q=>q.id!==p.id&&!q.ghost).map(q=>({id:q.id,name:q.name}))})});
  socket.on('give-item',(d,reply)=>{const p=players.get(socket.id);if(!p||typeof reply!=='function')return;if(typeof d?.giftId!=='string'||!/^[-a-zA-Z0-9]{12,80}$/.test(d.giftId))return reply({error:'Invalid transfer identifier.'});if(giftReceipts.has(d.giftId))return reply({...giftReceipts.get(d.giftId),profile:profilePlayer(p)});const q=players.get(d?.recipientId);if(!q||q.ghost||q.id===p.id)return reply({error:'Choose another online adventurer.'});if(Date.now()-lastGift<500)return reply({error:'Wait a moment.'});const r=d.items===undefined?transferGift(p,q,d.key,d.quantity):transferGifts(p,q,d.items);if(r.error)return reply(r);lastGift=Date.now();const message='Gave '+r.label+' to '+q.name+'.';giftReceipts.set(d.giftId,{message});if(giftReceipts.size>30)giftReceipts.delete(giftReceipts.keys().next().value);socket.emit('profile',profilePlayer(p));io.to(q.id).emit('profile',profilePlayer(q));io.to(q.id).emit('gift-received',{message:(p.ghost?'Dungeon Master':p.name)+' gave you '+r.label+'.',key:r.key||r.items?.[0]?.key});reply({message,profile:profilePlayer(p)})});
  socket.on('use-item',(data,reply)=>{const p=players.get(socket.id);if(p&&typeof reply==='function')actionResult(p,reply,useItem(p,data?.id))});
  socket.on('building-service',(data,reply)=>{
    const p=players.get(socket.id);if(!p||typeof reply!=='function')return;
    if(customActive(p.id))return reply({error:'Return to the original realm first.'});
    const z=zoneInfo(p.zone);if(z?.biome!=='interior'||!nearInteriorService(p.zone,p.x,p.y))return reply({error:'Move closer to the service desk'});
    if(!String(data?.id||'').startsWith('sell:')&&(!quoteMatches(data?.priceMultiplier,tabletop.priceMultiplier())||!taxQuoteMatches(data?.taxFactor,p)))return reply({error:'Prices changed. Review the new prices.'});actionResult(p,reply,service(p,z.building.kind,data?.id,p.zone,Date.now(),tabletop.priceMultiplier()));
  });
  socket.on('level-up',(data,reply)=>{const p=players.get(socket.id);if(p&&typeof reply==='function'){const r=levelUp(p,data?.className);if(!r.error)(p.ghost?socket:io.to('world')).emit('progression-notice',{message:p.name+' · '+r.message});actionResult(p,reply,r)}});
  socket.on('subclass',(data,reply)=>{const p=players.get(socket.id);if(p&&typeof reply==='function'){const r=selectSubclass(p,data?.className);if(!r.error)(p.ghost?socket:io.to('world')).emit('progression-notice',{message:p.name+' · '+r.message});actionResult(p,reply,r)}});
  socket.on('world-dice',(d,reply)=>{const p=players.get(socket.id);if(!p||typeof reply!=='function')return;const privateRoll=d?.private===true;if(privateRoll&&!socket.data.dm)return reply({error:'Dungeon Master permission required'});if(p.ghost&&!socket.data.dm)return reply({error:'Dungeon Master permission required.'});if(p.diceLocked)return reply({error:'The DM has locked your free dice rolls.'});if(!Number.isInteger(d?.sides)||d.sides<2||d.sides>1000)return reply({error:'Choose 2–1000 sides.'});if(Date.now()-(p.lastDice||0)<1200)return reply({error:'Wait a moment before rolling again.'});p.lastDice=Date.now();const r={suspenseful:tabletop.suspensefulDice(),id:p.ghost&&!privateRoll?null:p.id,name:privateRoll||p.ghost?'Dungeon Master':p.name,sides:d.sides,result:randomInt(1,d.sides+1),private:privateRoll};if(privateRoll)socket.emit('world-dice-result',r);else io.to('world').emit('world-dice-result',r);reply({ok:true})});
  function publicCheck(actor,target,data,reply,asDM=false){if(!actor||!target)return reply({error:'Character not found'});if(target.ghost&&target.id!==actor.id||actor.ghost&&!socket.data.dm)return reply({error:'Character is hidden.'});if(!asDM&&actor.diceLocked)return reply({error:'The DM has locked your free dice rolls.'});if(!asDM&&actor.checkLocked)return reply({error:'The DM has locked your character checks.'});if(Date.now()-(actor.lastDice||0)<1000)return reply({error:'Wait a moment before rolling again.'});const r=characterCheck(target,data,()=> (randomInt(1,21)-.5)/20);if(!r)return reply({error:'Select an ability'});actor.lastDice=Date.now();io.to('world').emit('check-result',{...r,id:target.ghost?null:target.id,name:target.ghost?'Dungeon Master':asDM?'DM for '+target.name:target.name,suspenseful:tabletop.suspensefulDice()});reply({roll:r})}
  socket.on('choose-training',(d,reply)=>{const p=players.get(socket.id);if(!p||typeof reply!=='function')return;actionResult(p,reply,chooseStartingTraining(p,d?.training))});
  for(const event of ['dm-request-check','dm-cancel-check'])socket.on(event,(d,reply)=>{if(typeof reply!=='function')return;if(!socket.data.dm)return reply({error:'Dungeon Master permission required.'});const target=players.get(d?.id);if(!target)return reply({error:'Character not found.'});if(event==='dm-cancel-check'){if(!checkRequests.has(target.id))return reply({error:'No pending request.'});checkRequests.delete(target.id);io.to(target.id).emit('check-request-state',null);return reply({message:'Check request cancelled.'})}const r=createCheckRequest(target,d,randomUUID);if(r.error)return reply(r);checkRequests.set(target.id,{...r.request,issuerId:socket.id});io.to(target.id).emit('check-request-state',visibleCheckRequest(r.request));reply({message:'Requested '+r.request.label+' from '+target.name+'.'})});
  for(const event of ['accept-check-request','decline-check-request'])socket.on(event,(d,reply)=>{if(typeof reply!=='function')return;const p=players.get(socket.id),r=checkRequests.get(socket.id),now=Date.now();if(!p||!r||r.id!==d?.id||r.expiresAt<=now)return reply({error:'That check request expired or is no longer available.'});if(event==='decline-check-request'){checkRequests.delete(socket.id);socket.emit('check-request-state',null);io.to(r.issuerId).emit('check-request-outcome',{targetName:p.name,label:r.label,declined:true});return reply({message:'Check request declined.'})}if(now-(p.lastDice||0)<1000)return reply({error:'Wait a moment before rolling again.'});const outcome=resolveCheckRequest(r,p,d?.id,()=> (randomInt(1,21)-.5)/20,now);if(outcome.error)return reply(outcome);p.lastDice=now;checkRequests.delete(socket.id);socket.emit('check-request-state',null);io.to('world').emit('check-result',{...outcome.roll,...outcome.publicContext,id:p.ghost?null:p.id,name:p.ghost?'Dungeon Master':p.name,suspenseful:tabletop.suspensefulDice()});io.to(r.issuerId).emit('check-request-outcome',outcome.dmOutcome);reply({roll:outcome.roll})});
  socket.on('roll-check',(d,reply)=>{if(typeof reply==='function'){const p=players.get(socket.id);publicCheck(p,p,d,reply)}});
  socket.on('dm-roll-check',(d,reply)=>{if(typeof reply!=='function')return;if(!socket.data.dm)return reply({error:'Dungeon Master permission required'});publicCheck(players.get(socket.id),players.get(d?.id),d,reply,true)});
  let lastJump=0;
  socket.on('jump',()=>{if(!players.has(socket.id)||Date.now()-lastJump<500)return;lastJump=Date.now();if(players.get(socket.id).ghost)socket.emit('jump',{id:socket.id});else io.to('world').emit('jump',{id:socket.id})});
  let lastSaid = 0;
  const tooSoon = () => Date.now() - lastSaid < 600 || !(lastSaid = Date.now());
  socket.on('chat', (raw) => {
    const player = players.get(socket.id), text = String(raw ?? '').trim().slice(0, 120);
    if(!player||player.ghost||!text||tooSoon())return;
    const slur=abusiveChat(text),profane=slur||profaneChat(text),now=Date.now();
    const customNearby=profane&&customActive(player.id)?customWitnesses(customWorld,player.id,now):[];
    const npcs=profane&&!customActive(player.id)?nearbyConductActors(player,customNpcs,npcMotions,now).map(o=>o.npc.id):[];
    if(npcs.length&&now-(player._lastConductReaction||0)>=8000){player._lastConductReaction=now;applyNpcConductMotion(player,customNpcs,npcMotions,now,'panic');broadcastNpcMotion(player.zone);for(const q of players.values())if(q.zone===player.zone&&Math.hypot(q.x-player.x,q.y-player.y)<=200)io.to(q.id).emit('npc-recoil',{zone:player.zone,x:player.x,y:player.y,npcs,at:now})}
    if(customNearby.length&&now-(player._lastConductReaction||0)>=8000){player._lastConductReaction=now;const e=customWorld.explorers[player.id];applyCustomWorldConduct(customWorld,e,'panic',now);for(const q of Object.values(customWorld.explorers))if(q.active&&q.zone===e.zone&&q.room===e.room&&Math.hypot(q.x-e.x,q.y-e.y)<=.3)io.to(q.id).emit('custom-world-recoil',{zone:e.zone,room:e.room,npcs:customNearby,at:now});broadcastCustomWorld()}
    if(slur&&(npcs.length||customNearby.length)){const until=applyConductTax(player,now);tabletop.refreshPresence();socket.emit('profile',profilePlayer(player));socket.emit('conduct-notice',{message:'Bigot Tax: double merchant purchase prices for 20 minutes.',until})}
    io.to('world').emit('chat', { id: socket.id, name: player.name, text });
  });
  socket.on('action', (n) => {
    const player = players.get(socket.id);
    if (player && (n === 0 || n === 1) && !tooSoon()) {const event={id:socket.id,name:player.name,race:player.race,n};if(player.ghost)socket.emit('action',event);else io.to('world').emit('action',event)}
  });

  socket.on('disconnect', () => {
    for(const [target,r] of checkRequests)if(target===socket.id||r.issuerId===socket.id){checkRequests.delete(target);io.to(target).emit('check-request-state',null)}
    for(const key of whispers.keys())if(key.split(':').includes(socket.id))whispers.delete(key);
    if(customWorld?.explorers?.[socket.id])delete customWorld.explorers[socket.id];
    if (players.delete(socket.id)) io.to('world').emit('left', socket.id);broadcastCustomWorld();
  });
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => console.log(`Open http://localhost:${PORT}`));
