import express from 'express';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import {equipmentFor,equipGear} from '../shared/equipment.js';
import {attachTabletop} from './tabletop.js';
import {claimLoot,talkToNpc} from '../shared/population.js';
import { SPAWN, canStand, findInteraction, zoneInfo } from '../shared/map.js';
import { RACES } from '../shared/races.js';
import {newCharacter,travel,explore,useItem,service,levelUp,selectSubclass,d20} from '../shared/rules.js';

const dir = (p) => fileURLToPath(new URL(p, import.meta.url));
const app = express();
app.use(express.static(dir('../client')));
app.use('/shared', express.static(dir('../shared')));
app.use('/vendor', express.static(dir('../node_modules/phaser/dist')));

const http = createServer(app);
const io = new Server(http,{maxHttpBufferSize:2200000});
const players = new Map();
const tabletop=attachTabletop(io,{getPlayer:id=>players.get(id),getPlayers:()=>[...players.values()]});
const FACING = ['up', 'down', 'left', 'right'];
const publicPlayer=p=>({id:p.id,name:p.name,race:p.race,x:p.x,y:p.y,zone:p.zone,facing:p.facing,moving:p.moving,level:p.level,equipment:equipmentFor(p)});
const profilePlayer=p=>{const {visited,studied,quests,travelDistance,lastRest,...pub}=p;return pub};
const roster=p=>[...players.values()].map(q=>q.id===p.id?profilePlayer(q):publicPlayer(q));


io.on('connection', (socket) => {
  socket.on('join', (data, reply) => {
    if (typeof reply !== 'function') return;
    if(players.has(socket.id)){reply({id:socket.id,players:roster(players.get(socket.id))});return;}
    const name = String(data?.name ?? '').trim().slice(0, 12) || 'Player';
    const player = { ...newCharacter(data?.className,data?.abilities), id: socket.id, name, ...SPAWN, facing: 'down', moving: false,
      race: RACES[data?.race] ? Number(data.race) : 0 };
    players.set(socket.id, player);
    socket.join('world');
    reply({id:socket.id,players:roster(player)});
    socket.to('world').emit('player', publicPlayer(player));
  });

  socket.on('move', (data) => {
    const player = players.get(socket.id);
    const { x, y, facing, moving, zone } = data ?? {};
    if (!player || !Number.isFinite(x) || !Number.isFinite(y) || !canStand(x,y,player.zone)|| (zone && zone!==player.zone)) return;
    if (!FACING.includes(facing)) return;
    const hunger=player.hunger;travel(player,Math.hypot(x-player.x,y-player.y));Object.assign(player,{x,y,facing,moving:Boolean(moving)});if(hunger!==player.hunger)socket.emit('profile',profilePlayer(player));
    socket.to('world').emit('player', publicPlayer(player));
  });

  socket.on('interact',(data,reply)=>{
    if(typeof reply!=='function')return;
    const p=players.get(socket.id);if(!p)return reply({error:'Not joined'});
    const q=findInteraction(p.zone,data?.id,p.x,p.y);
    if(!q||!canStand(...q.arrival,q.destination))return reply({error:'Move closer'});
    Object.assign(p,{zone:q.destination,x:q.arrival[0],y:q.arrival[1],moving:false,facing:'down'});
    const notice=explore(p,p.zone);socket.to('world').emit('player',publicPlayer(p));reply({player:profilePlayer(p),notice});
  });
  const actionResult=(p,reply,result)=>{if(!result.error){socket.emit('profile',profilePlayer(p));socket.to('world').emit('player',publicPlayer(p));}reply({...result,profile:profilePlayer(p)});};
  socket.on('claim-loot',(d,reply)=>{const p=players.get(socket.id);if(p&&typeof reply==='function')actionResult(p,reply,claimLoot(p,d?.id))});
  socket.on('talk-npc',(d,reply)=>{const p=players.get(socket.id);if(p&&typeof reply==='function')reply(talkToNpc(p,d?.id))});
  socket.on('equip-gear',(d,reply)=>{const p=players.get(socket.id);if(!p||typeof reply!=='function')return;if(!tabletop.canEquip(p.id))return reply({error:'Change equipment outside combat.'});const r=equipGear(p,d?.key,d?.slot,d?.remove===true);if(!r.error)tabletop.refreshGear(p);actionResult(p,reply,r)});
  socket.on('use-item',(data,reply)=>{const p=players.get(socket.id);if(p&&typeof reply==='function')actionResult(p,reply,useItem(p,data?.id))});
  socket.on('building-service',(data,reply)=>{
    const p=players.get(socket.id);if(!p||typeof reply!=='function')return;
    const z=zoneInfo(p.zone);if(z?.biome!=='interior'||Math.hypot(p.x-320,p.y-185)>42)return reply({error:'Move closer to the service desk'});
    actionResult(p,reply,service(p,z.building.kind,data?.id,p.zone));
  });
  socket.on('level-up',(data,reply)=>{const p=players.get(socket.id);if(p&&typeof reply==='function')actionResult(p,reply,levelUp(p,data?.className))});
  socket.on('subclass',(data,reply)=>{const p=players.get(socket.id);if(p&&typeof reply==='function')actionResult(p,reply,selectSubclass(p,data?.className))});
  socket.on('roll-check',(data,reply)=>{const p=players.get(socket.id);if(p&&typeof reply==='function'){const r=d20(p,data?.ability,false);reply(r?{message:`${data.ability} check: ${r.face} + (${r.modifier}) = ${r.total}`,roll:r}:{error:'Select an ability'})}});
  let lastJump=0;
  socket.on('jump',()=>{if(!players.has(socket.id)||Date.now()-lastJump<500)return;lastJump=Date.now();io.to('world').emit('jump',{id:socket.id})});
  let lastSaid = 0;
  const tooSoon = () => Date.now() - lastSaid < 600 || !(lastSaid = Date.now());
  socket.on('chat', (raw) => {
    const player = players.get(socket.id), text = String(raw ?? '').trim().slice(0, 120);
    if (player && text && !tooSoon()) io.to('world').emit('chat', { id: socket.id, name: player.name, text });
  });
  socket.on('action', (n) => {
    const player = players.get(socket.id);
    if (player && (n === 0 || n === 1) && !tooSoon()) io.to('world').emit('action', { id: socket.id, name: player.name, race: player.race, n });
  });

  socket.on('disconnect', () => {
    if (players.delete(socket.id)) io.to('world').emit('left', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => console.log(`Open http://localhost:${PORT}`));
