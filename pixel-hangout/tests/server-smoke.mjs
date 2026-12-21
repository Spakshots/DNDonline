import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { io } from 'socket.io-client';
const port=3091,url='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['server/index.js'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});
const sockets=[];
const once=(s,event,expected=()=>true)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>{s.off(event,handler);reject(new Error('Timeout '+event))},5000);function handler(msg){if(expected(msg)){clearTimeout(timer);s.off(event,handler);resolve(msg)}}s.on(event,handler)});
try{
 await new Promise((res,rej)=>{server.stdout.on('data',b=>{if(String(b).includes('Open http'))res()});server.on('exit',c=>rej(new Error('Server exited '+c)));setTimeout(()=>rej(new Error('Server start timeout')),6000).unref()});
 const create=async(name,race)=>{const s=io(url,{transports:['websocket'],forceNew:true});sockets.push(s);await once(s,'connect');const data=await s.timeout(3000).emitWithAck('join',{name,race});return [s,data]};
 const [a,A]=await create('Aster',6),[b,B]=await create('Bela',17);
 assert.equal(B.players.length,2);assert.equal(A.players[0].race,6);
 const move=once(b,'player',p=>p.name==='Aster'&&p.x===330);a.emit('move',{x:330,y:248,facing:'right',moving:true});assert.equal((await move).moving,true);
 let invalid=false;const bad=p=>{if(p.x===-100)invalid=true};b.on('player',bad);a.emit('move',{x:-100,y:248,facing:'right'});await delay(150);assert.equal(invalid,false);b.off('player',bad);
 const chat=once(b,'chat');a.emit('chat','test');assert.equal((await chat).text,'test');await delay(650);
 const act=once(b,'action');a.emit('action',1);assert.equal((await act).n,1);
 const rejoin=await a.timeout(3000).emitWithAck('join',{name:'Changed',race:0});assert.equal(rejoin.id,A.id);assert.equal(rejoin.players.find(p=>p.id===A.id).name,'Aster');
 const {interactions,canStand,zoneInfo,REGIONS}=await import('../shared/map.js');
 let zone='emberhaven';
 async function portal(id){
  const q=interactions(zone).find(p=>p.id===id);assert(q,'Unknown portal '+id);
  const update=once(b,'player',p=>p.id===A.id&&p.x===q.x&&p.y===q.y);
  a.emit('move',{zone,x:q.x,y:q.y,facing:'up',moving:false});await update;
  const p=once(b,'player',p=>p.id===A.id&&p.zone===q.destination);
  const reply=await a.timeout(3000).emitWithAck('interact',{id});assert.equal(reply.player.zone,q.destination);assert(canStand(reply.player.x,reply.player.y,reply.player.zone));
  await p;zone=reply.player.zone;return reply.player;
 }
 await portal('door:emberhaven:0');assert.equal(zone,'interior:emberhaven:0');await portal('exit');assert.equal(zone,'emberhaven');
 await portal('gate:north');assert.equal(zone,'trail:0');for(let i=0;i<4;i++)await portal('gate:north');assert.equal(zone,'verdant');
 await portal('door:verdant:1');assert.equal(zone,'interior:verdant:1');await portal('exit');
 const invalidTravel=await a.timeout(3000).emitWithAck('interact',{id:'gate:east'});assert(invalidTravel.error);
 const jump=once(b,'jump');a.emit('jump');assert.equal((await jump).id,A.id);
 for(const id of [...Object.keys(REGIONS),...Array.from({length:6},(_,i)=>'trail:'+i),...Object.values(REGIONS).flatMap(z=>z.buildings.map(b=>'interior:'+b.id))]){
  for(const p of interactions(id)){assert(zoneInfo(p.destination));assert(canStand(p.x,p.y,id));assert(canStand(...p.arrival,p.destination));}
 }
 const left=once(a,'left');b.disconnect();assert.equal(await left,B.id);
 const home=await fetch(url);assert.equal(home.status,200);assert.match(await home.text(),/Dice roller/);
 console.log('PASS: real two-client join, movement/collision, chat, ability, idempotent retry, portal travel including interiors, jump, 51 zone geometry checks, disconnect and homepage.');
} finally{sockets.forEach(s=>s.disconnect());server.kill()}
