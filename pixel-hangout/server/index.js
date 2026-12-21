import express from 'express';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import { SPAWN, canStand, findInteraction } from '../shared/map.js';
import { RACES } from '../shared/races.js';

const dir = (p) => fileURLToPath(new URL(p, import.meta.url));
const app = express();
app.use(express.static(dir('../client')));
app.use('/shared', express.static(dir('../shared')));
app.use('/vendor', express.static(dir('../node_modules/phaser/dist')));

const http = createServer(app);
const io = new Server(http);
const players = new Map();
const FACING = ['up', 'down', 'left', 'right'];

io.on('connection', (socket) => {
  socket.on('join', (data, reply) => {
    if (typeof reply !== 'function') return;
    if(players.has(socket.id)){reply({id:socket.id,players:[...players.values()]});return;}
    const name = String(data?.name ?? '').trim().slice(0, 12) || 'Player';
    const player = { id: socket.id, name, ...SPAWN, facing: 'down', moving: false, level:1, hp:10, maxHp:10,
      race: RACES[data?.race] ? Number(data.race) : 0 };
    players.set(socket.id, player);
    socket.join('world');
    reply({ id: socket.id, players: [...players.values()] });
    socket.to('world').emit('player', player);
  });

  socket.on('move', (data) => {
    const player = players.get(socket.id);
    const { x, y, facing, moving, zone } = data ?? {};
    if (!player || !Number.isFinite(x) || !Number.isFinite(y) || !canStand(x,y,player.zone)|| (zone && zone!==player.zone)) return;
    if (!FACING.includes(facing)) return;
    Object.assign(player, { x, y, facing, moving: Boolean(moving) });
    socket.to('world').emit('player', player);
  });

  socket.on('interact',(data,reply)=>{
    if(typeof reply!=='function')return;
    const p=players.get(socket.id);if(!p)return reply({error:'Not joined'});
    const q=findInteraction(p.zone,data?.id,p.x,p.y);
    if(!q||!canStand(...q.arrival,q.destination))return reply({error:'Move closer'});
    Object.assign(p,{zone:q.destination,x:q.arrival[0],y:q.arrival[1],moving:false,facing:'down'});
    socket.to('world').emit('player',p);reply({player:{...p}});
  });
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
