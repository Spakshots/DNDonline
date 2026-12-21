import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {io} from 'socket.io-client';
import {interactions} from '../shared/map.js';
import {npcPosition,populationFor} from '../shared/population.js';
const port=3097,url='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['server/index.js'],{env:{...process.env,PORT:String(port),DM_PASSWORD:'test-only-not-production'},stdio:['ignore','pipe','pipe']});
const sockets=[];
const once=(s,event,when=()=>true)=>new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>{s.off(event,fn);reject(new Error('Timeout '+event))},4000);
 const fn=p=>{if(when(p)){clearTimeout(timer);s.off(event,fn);resolve(p)}};
 s.on(event,fn);
});
try{
 await new Promise((r,j)=>{server.stdout.on('data',b=>{if(String(b).includes('Open http'))r()});server.on('exit',c=>j(Error('server exit '+c)));setTimeout(()=>j(Error('Server start timeout')),6000).unref()});
 async function create(name){
  const s=io(url,{transports:['websocket'],forceNew:true});sockets.push(s);await once(s,'connect');
  const join=await s.timeout(3000).emitWithAck('join',{name,race:0,className:'Fighter'});
  return {s,id:join.id,zone:join.players.find(p=>p.id===join.id).zone,profile:join.players.find(p=>p.id===join.id)};
 }
 const a=await create('Aster'),b=await create('Bela');
 const req=(p,e,data)=>p.s.timeout(3000).emitWithAck(e,data);
 async function move(p,x,y){
  const peer=p===a?b:a,seen=once(peer.s,'player',q=>q.id===p.id&&q.x===x&&q.y===y);
  p.s.emit('move',{zone:p.zone,x,y,facing:'up',moving:true});return await seen;
 }
 async function door(p,id){
  const q=interactions(p.zone).find(p=>p.id===id);assert(q);
  await move(p,q.x,q.y);const t=await req(p,'interact',{id});assert.equal(t.player.zone,q.destination);
  p.zone=t.player.zone;p.profile=t.player;
 }
 const zone='interior:emberhaven:4',cache=populationFor(zone).caches[0],resident=populationFor(zone).npcs[0];
 assert((await req(a,'claim-loot',{id:cache.id})).error,'wrong zone cannot claim');
 assert((await req(a,'talk-npc',{id:resident.id})).error,'wrong zone cannot talk');
 await door(a,'door:emberhaven:4');await door(b,'door:emberhaven:4');
 assert.equal(a.zone,zone);assert.equal(b.zone,zone);
 if(Math.hypot(a.profile.x-cache.x,a.profile.y-cache.y)>30)assert((await req(a,'claim-loot',{id:cache.id})).error,'too far');
 const npcAt=npcPosition(resident,Date.now());await move(a,npcAt.x,npcAt.y);
 assert((await req(a,'talk-npc',{id:resident.id})).message.includes(resident.name));
 const seen=await move(a,cache.x,cache.y);assert(!('claimedLoot' in seen),'loot history private');
 const expectedGold=a.profile.gold+(cache.reward.gold||0);
 // Clients cannot alter rewards or submit spoofed coordinates.
 const claimed=await req(a,'claim-loot',{id:cache.id,gold:100000,x:0,y:0,zone:'other'});
 assert.equal(claimed.lootId,cache.id);assert.equal(claimed.profile.gold,expectedGold);assert(claimed.profile.claimedLoot.includes(cache.id));
 const duplicate=await req(a,'claim-loot',{id:cache.id});assert(duplicate.error);
 await door(a,'exit');await door(a,'door:emberhaven:4');assert(a.profile.claimedLoot.includes(cache.id));
 await move(a,cache.x,cache.y);assert((await req(a,'claim-loot',{id:cache.id})).error,'leaving and re-entering does not reset claims');
 await move(b,cache.x,cache.y);const other=await req(b,'claim-loot',{id:cache.id});assert(other.profile.claimedLoot.includes(cache.id));assert.equal(other.profile.gold,15+(cache.reward.gold||0));
 console.log('PASS: real two-player NPC dialogue, wrong-zone/proximity rejection, private loot state, server-authoritative rewards, duplicate claim rejected after re-entry and independent player claims.');
}finally{sockets.forEach(s=>s.disconnect());server.kill()}
