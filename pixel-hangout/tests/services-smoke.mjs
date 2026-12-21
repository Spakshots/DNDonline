import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {io} from 'socket.io-client';
import {interactions} from '../shared/map.js';
const port=3092,url='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['server/index.js'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});
const sockets=[];
const once=(s,event,when=()=>true)=>new Promise((resolve,reject)=>{let timeout=setTimeout(()=>{s.off(event,fn);reject(new Error('Timeout '+event))},4000);const fn=p=>{if(when(p)){clearTimeout(timeout);s.off(event,fn);resolve(p)}};s.on(event,fn)});
try{
 await new Promise((r,j)=>{server.stdout.on('data',b=>{if(String(b).includes('Open http'))r()});server.on('exit',c=>j(Error('server exit '+c)))});
 const mk=async(name,className)=>{const s=io(url,{transports:['websocket'],forceNew:true});sockets.push(s);await once(s,'connect');return [s,await s.timeout(3000).emitWithAck('join',{name,race:0,className})]};
 const [a,A]=await mk('Aster','Wizard'),[b,B]=await mk('Bela','Barbarian');
 const self=A.players.find(p=>p.id===A.id);assert.equal(self.className,'Wizard');assert(self.maxHp<12);assert(!B.players.find(p=>p.id===A.id).inventory);
 const req=(e,d)=>a.timeout(3000).emitWithAck(e,d);
 assert((await req('building-service',{id:'meal'})).error);
 assert((await req('use-item',{id:'ration'})).error);
 assert((await req('level-up',{className:'Fighter'})).error);
 assert((await req('subclass',{className:'Wizard'})).error);
 let zone='emberhaven';
 async function move(x,y){const seen=once(b,'player',p=>p.id===A.id&&p.x===x&&p.y===y);a.emit('move',{zone,x,y,facing:'up',moving:true});await seen}
 async function door(id){const q=interactions(zone).find(p=>p.id===id);await move(q.x,q.y);const r=await req('interact',{id});assert.equal(r.player.zone,q.destination);zone=r.player.zone;}
 await door('door:emberhaven:1');assert.equal(zone,'interior:emberhaven:1');
 for(const y of [350,320,290,260,230,200,185])await move(320,y);
 // A short walk no longer consumes hunger. A full character cannot buy a redundant meal.
 const meal=await req('building-service',{id:'meal'});assert.equal(meal.error,'Already full');
 await door('exit');await door('door:emberhaven:5');
 for(const y of [350,320,290,260,230,200,185])await move(320,y);
 const purchase=await req('building-service',{id:'buy-ration'});assert.equal(purchase.profile.inventory.ration,4);assert.equal(purchase.profile.gold,13);
 const consumed=await req('use-item',{id:'ration'});assert.equal(consumed.error,'Already full');assert.equal(consumed.profile.inventory.ration,4);assert.equal(consumed.profile.hunger,100);
 await door('exit');await door('door:emberhaven:2');assert.equal(zone,'interior:emberhaven:2');
 for(const y of [350,320,290,260,230,200,185])await move(320,y);
 const commission=await req('building-service',{id:'quest'});assert.equal(commission.profile.xp,100);assert.equal(commission.profile.gold,16);
 assert((await req('building-service',{id:'quest'})).error);
 await door('exit');await door('gate:north');await door('gate:north');
 const replay=await req('roll-check',{ability:'INT'});assert(replay.roll.face>=1&&replay.roll.face<=20);assert(replay.roll.total===replay.roll.face+replay.roll.modifier);
 console.log('PASS: two genuine multiplayer sessions with independent profiles; class HP, proximity, hunger, ration purchase/use, gold, level/subclass locks and d20 check');
}finally{sockets.forEach(s=>s.disconnect());server.kill()}
