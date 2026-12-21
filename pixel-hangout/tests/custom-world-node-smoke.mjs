import {spawn} from 'node:child_process';
import {io} from 'socket.io-client';
import assert from 'node:assert/strict';
const port=3098,server=spawn(process.execPath,['server/index.js'],{env:{...process.env,PORT:String(port),DM_PASSWORD:'fixture-dm-password'},stdio:['ignore','pipe','pipe']});
const sockets=[];
const rpc=(s,e,d={})=>s.timeout(5000).emitWithAck(e,d);
try{
 await new Promise((resolve,reject)=>{server.stdout.on('data',b=>{if(String(b).includes('Open http'))resolve()});server.on('exit',reject);setTimeout(()=>reject(Error('startup timeout')),6000).unref()});
 async function join(name){const s=io('http://127.0.0.1:'+port,{transports:['websocket'],forceNew:true});sockets.push(s);await new Promise(resolve=>s.on('connect',resolve));const r=await rpc(s,'join',{name,race:0});assert(r.id);return s}
 const a=await join('DM'),b=await join('Player');assert((await rpc(b,'dm-world-preview')).error);
 assert(!(await rpc(a,'dm-auth',{password:'fixture-dm-password'})).error);
 let r=await rpc(a,'dm-world-draft',{action:'save',source:'World: Test\nZone: Harbor | coast\nBuilding: Chapel | temple\nNPC: Aster | Guide\nPortal: Woods\nZone: Woods | jungle'});assert(!r.error,r.error);
 r=await rpc(a,'dm-world-preview');assert(r.revision,r.error);const rev=r.revision;assert((await rpc(b,'dm-world-publish',{confirm:'PUBLISH',revision:rev})).error);
 assert(!(await rpc(a,'dm-world-publish',{confirm:'PUBLISH',revision:rev})).error);
 r=await rpc(b,'custom-world-layout');assert.equal(r.world.zones.length,2);assert(!('dialogue' in r.world.zones[0].npcs[0]));
 r=await rpc(a,'custom-world',{action:'enter'});assert(r.explorer);const pose=r.explorer;
 r=await rpc(b,'custom-world',{action:'enter'});assert(r.explorer);
 assert((await rpc(b,'custom-world',{action:'portal',id:'invalid',revision:rev})).error);
 assert((await rpc(b,'interact',{id:'gate:north'})).error);
 assert(!(await rpc(a,'custom-world',{action:'leave'})).error);
 r=await rpc(a,'custom-world',{action:'enter'});assert.equal(r.explorer.x,pose.x);assert.equal(r.explorer.zone,pose.zone);
 console.log('PASS: real Node sockets, host-only publication, private dialogue, player entry, blocked old realm interactions and saved position.');
}finally{sockets.forEach(s=>s.disconnect());server.kill()}
