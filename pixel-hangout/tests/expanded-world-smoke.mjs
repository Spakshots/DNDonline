// Exhaustive trail topology/bridge collision checks, raster art rendering, and real two-client
// traversal of every new road section. Uses the same server protocol as browsers.
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {io} from 'socket.io-client';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {ROUTES,TRAILS,TRAIL_SEGMENTS,REGIONS,TILE,COLS,ROWS,trailId,zoneInfo,interactions,canStand,zoneSolid,surfaceAt}=await import('../shared/map.js');
const {paintZone}=await import('../client/src/art.js');
const within=(a,x,y)=>a.some(([l,t,w,h])=>x>=l&&x<l+w&&y>=t&&y<t+h);
const zones=[...Object.keys(REGIONS),...Object.keys(TRAILS),...Object.values(REGIONS).flatMap(z=>z.buildings.map(b=>'interior:'+b.id))];
const ctx={fillRect(...args){assert(args.every(Number.isFinite));},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},arc(){},ellipse(){},save(){},restore(){},translate(){},scale(){},clearRect(){},strokeRect(){},createLinearGradient(){return {addColorStop(){}}}};
let portals=0,crossings=0;
for(const id of zones){
 paintZone(ctx,id);
 for(const p of interactions(id)){assert(zoneInfo(p.destination),id);assert(canStand(p.x,p.y,id),id+' portal '+p.id);assert(canStand(...p.arrival,p.destination),id+' arrival '+p.id);portals++}
}
function reachable(zone,x,y){
 const start=[Math.floor(x/TILE),Math.floor(y/TILE)],key=(a,b)=>a+','+b,seen=new Map([[key(...start),0]]),queue=[start];
 for(let i=0;i<queue.length;i++){const [a,b]=queue[i],d=seen.get(key(a,b));
  for(const [da,db] of [[0,1],[0,-1],[1,0],[-1,0]]){
   const xx=a+da,yy=b+db,k=key(xx,yy);
   if(xx<0||xx>=COLS||yy<0||yy>=ROWS||seen.has(k)||!canStand(xx*TILE+8,yy*TILE+12,zone))continue;
   seen.set(k,d+1);queue.push([xx,yy]);
  }
 }
 return seen;
}
const roadDistances=Array(ROUTES.length).fill(0);
for(const t of Object.values(TRAILS)){
 let seen=reachable(t.id,t.ends[0].x,t.ends[0].y);
 let exit=seen.get(Math.floor(t.ends[1].x/TILE)+','+Math.floor(t.ends[1].y/TILE));
 assert(Number.isInteger(exit),t.id+' impassable trail');
 roadDistances[t.route]+=exit*TILE;
 for(const l of t.landmarks){
  if(l.blocking)assert(zoneSolid(t.id,l.x,l.y),t.id+' landmark collision');
  // Every landmark has at least one reachable neighbor for exploration.
  assert([[0,1],[0,-1],[1,0],[-1,0]].some(([dx,dy])=>seen.has((l.x+dx)+','+(l.y+dy))),t.id+' inaccessible landmark')
 }
 if(t.water.length){crossings++;let bridge=0,water=0;
  for(let y=1;y<ROWS-1;y++)for(let x=1;x<COLS-1;x++){
   const wet=within(t.water,x,y),onBridge=within(t.bridges,x,y);
   if(onBridge){assert(!zoneSolid(t.id,x,y),t.id+' bridge collision');assert.equal(surfaceAt(t.id,x*TILE+8,y*TILE+12),'bridge');bridge++}
   if(wet&&!onBridge){assert(zoneSolid(t.id,x,y),t.id+' water traversable');water++}
  }
  assert(bridge>0&&water>0,t.id+' river incomplete');
 }
}
assert.equal(Object.keys(TRAILS).length,ROUTES.length*TRAIL_SEGMENTS);
for(const [i,[a,dir,b,back]] of ROUTES.entries()){
 assert.equal(interactions(a).find(q=>q.id==='gate:'+dir).destination,trailId(i));
 assert.equal(interactions(b).find(q=>q.id==='gate:'+back).destination,trailId(i,TRAIL_SEGMENTS-1));
}
console.log('PASS geometry/art:',zones.length,'zones,',portals,'valid travel endpoints,',crossings,'crossings; route walking distances',roadDistances.join(',')+' game pixels');
const port=3095,url='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['server/index.js'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});
const sockets=[];
const once=(s,event,when=()=>true)=>new Promise((res,rej)=>{
 const timer=setTimeout(()=>{s.off(event,fn);rej(Error('Timeout '+event))},4000);
 const fn=p=>{if(when(p)){clearTimeout(timer);s.off(event,fn);res(p)}};s.on(event,fn)
});
try{
 await new Promise((res,rej)=>{server.stdout.on('data',b=>{if(String(b).includes('Open http'))res()});server.on('exit',c=>rej(Error('server exit '+c)))});
 async function join(name){const s=io(url,{transports:['websocket'],forceNew:true});sockets.push(s);await once(s,'connect');return [s,await s.timeout(3000).emitWithAck('join',{name,race:0})]}
 const [a,A]=await join('RoadTester'),[b,B]=await join('Observer');
 let zone='emberhaven',trips=0;
 async function portal(q){const current=zone;
  assert(q&&q.auto,current+' missing automatic gate');
  const moved=once(b,'player',p=>p.id===A.id&&p.zone===current&&p.x===q.x&&p.y===q.y);
  a.emit('move',{x:q.x,y:q.y,zone:current,facing:'up',moving:false});await moved;
  const changed=once(b,'player',p=>p.id===A.id&&p.zone===q.destination);
  const reply=await a.timeout(3000).emitWithAck('interact',{id:q.id});
  assert.equal(reply.player.zone,q.destination);assert(canStand(reply.player.x,reply.player.y,reply.player.zone));
  await changed;zone=reply.player.zone;trips++;
 }
 async function trip(i,fromA=true){const [first,dir,last,back]=ROUTES[i],origin=fromA?first:last,dest=fromA?last:first,gate=fromA?dir:back;
  assert.equal(zone,origin);
  await portal(interactions(zone).find(q=>q.id==='gate:'+gate));
  for(let j=0;j<TRAIL_SEGMENTS;j++){
   const section=fromA?j:TRAIL_SEGMENTS-1-j;assert.equal(zone,trailId(i,section));
   const near=fromA?1:0;await portal(interactions(zone)[near]);
  }
  assert.equal(zone,dest)
 }
 // Cover each route in both directions with a real server/client pair.
 await trip(0);await trip(3);await trip(3,false);await trip(0,false);
 await trip(1);await trip(4);await trip(4,false);await trip(1,false);
 await trip(2);await trip(5);await trip(5,false);await trip(2,false);
 assert.equal(trips,ROUTES.length*2*(TRAIL_SEGMENTS+1));
 console.log('PASS multiplayer:',trips,'live gate traversals with synchronized peer state');
}finally{sockets.forEach(s=>s.disconnect());server.kill()}
