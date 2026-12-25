// Deterministic, shared inhabitants and adventure caches. All coordinates are world pixels;
// only the server's authoritative character may claim rewards. NPC position is computed
// against wall-clock time so separate players see the same traveler on a shared trail.
import {TILE,COLS,ROWS,SPAWN,zoneInfo,interactions,canStand,interiorServicePoint,nearInteriorService,shapedRoomCacheAnchor} from './map.js';
import {gearInfo} from './equipment.js';
import {scaledCacheReward,ordinaryCacheSubset} from './loot-progression.js';
import {PRESERVED_INTERIORS} from './interior-preserved.js';
import {localNpcGreeting} from './local-dialogue.js';
import {ITEMS,addItem,awardXP,learnNpc,merchantProfile,conductDialogue,activeBigotTax} from './rules.js';

const memo=new Map(), WIDTH=COLS*TILE, HEIGHT=ROWS*TILE;
const names=['Mira','Alden','Tamsin','Neri','Ilyan','Bryn','Selene','Kellan','Vara','Fen','Nadia','Corin','Oren','Leona','Carys','Toren','Dara','Maris','Edda','Sable','Rook','Elin','Rowan','Iskra','Leto','Ansel','Vesper','Vela','Nox','Soren','Ash','Ione','Neris','Calla','Rhea','Seda','Tala','Perrin'];
const townJobs=['Traveler','Craftsperson','Porter','Herbalist','Scout','Resident','Merchant','Wanderer'];
const roles={inn:'Innkeeper',shop:'Merchant',temple:'Priest',hall:'Steward',study:'Archivist',home:'Resident'};
const greetings={
 coast:['The tide looks calm today. Safe travels.','The gulls always know when the fishermen return.','Looking for supplies? The market is worth a visit.'],
 jungle:['The ruins hide secrets beyond the canopy.','Stay on the marked crossing when the creek swells.','I hear the forest has more than one hidden cache.'],
 mediterranean:['The shade makes for a pleasant journey.','Watch for little paths branching off the road.','Olive trees make excellent landmarks.'],
 desert:['Carry water and rations before leaving town.','Travel in the cooler hours if you can.','Our markets sell provisions for the road.'],
 snow:['The pass is cold, but the snow remembers every step.','A warm bed is worth more than gold some nights.','The highland crossings can be treacherous.'],
 pine:['Listen carefully at the edge of the woods.','The highlands are quiet, apart from the travelers.','Look beyond the beaten path; there is much to find.'],
 swamp:['Lanterns and fireflies will guide you after sunset.','There are old crossings amongst these reeds.','Some moss-covered corners hide useful things.'],
 cave:['The lanterns show where the stone is safe.','The echoes travel much farther than you might expect.','Watch your step near the dark pools.'],
 default:['May the road be kind.','There is always more to discover.','The nearby homes hold their own stories.']
};
const racePools={coast:[0,1,7,8,11,14,28,30],jungle:[0,3,11,15,27,28,36,37],mediterranean:[0,1,3,8,9,11,12,45],desert:[0,17,18,26,28,33,34,45],snow:[0,8,9,10,22,32,36],pine:[0,1,3,8,10,15,36],swamp:[0,4,6,23,26,27,35,40],default:[0,1,3,8,11,14,28]};
const byRole={inn:[0,8,11,13],shop:[0,8,14,28],temple:[1,2,19,30],hall:[0,1,8,10],study:[2,6,14,16],home:[0,1,11,12]};
const seedOf=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const key=(x,y)=>y*COLS+x;
const tilePoint=(x,y)=>({tx:x,ty:y,x:x*TILE+TILE/2,y:y*TILE+TILE*.75});
const nearGate=(p,gates,margin=35)=>gates.some(g=>Math.hypot(g.x-p.x,g.y-p.y)<margin);
const pick=(list,r)=>list[Math.floor(r()*list.length)];
// Check traversability continuously along the short segment, not merely at endpoints.
function clearSegment(zone,a,b){
 const count=Math.max(1,Math.ceil(distance(a,b)/4));
 for(let i=0;i<=count;i++)if(!canStand(a.x+(b.x-a.x)*i/count,a.y+(b.y-a.y)*i/count,zone))return false;
 return true;
}
function navigation(zone){
 const nodes=new Map();
 for(let ty=1;ty<ROWS-1;ty++)for(let tx=1;tx<COLS-1;tx++){
  const p=tilePoint(tx,ty);if(canStand(p.x,p.y,zone))nodes.set(key(tx,ty),{...p,links:[]});
 }
 for(const p of nodes.values())for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const other=nodes.get(key(p.tx+dx,p.ty+dy));if(other&&clearSegment(zone,p,other))p.links.push(key(other.tx,other.ty));
 }
 // Only generate entities in a component accessible from a real doorway/gate.
 const info=zoneInfo(zone), gates=interactions(zone,{legacy:true}).filter(g=>!g.preservePopulation&&(!g.stair||info.story)&&(!g.expansion||info.settlement));
 const anchor=info?.biome==='interior'?{x:320,y:380}:zone==='emberhaven'?SPAWN:(gates[0]||{x:WIDTH/2,y:HEIGHT/2});
 let start=null;for(const p of nodes.values())if(start===null||distance(p,anchor)<distance(start,anchor))start=p;
 if(!start)return {nodes:new Map(),gates};
 const seen=new Set([key(start.tx,start.ty)]),queue=[key(start.tx,start.ty)];
 for(let i=0;i<queue.length;i++)for(const link of nodes.get(queue[i]).links)if(!seen.has(link)){seen.add(link);queue.push(link)}
 return {nodes:new Map([...nodes].filter(([k])=>seen.has(k))),gates};
}
function shortestPath(nodes,a,b){
 const ka=key(a.tx,a.ty),kb=key(b.tx,b.ty),from=new Map([[ka,null]]),queue=[ka];
 for(let i=0;i<queue.length;i++){const at=queue[i];if(at===kb)break;for(const next of nodes.get(at).links)if(!from.has(next)&&nodes.has(next)){from.set(next,at);queue.push(next)}}
 if(!from.has(kb))return [a];
 const route=[];for(let k=kb;k!==null;k=from.get(k))route.push(nodes.get(k));return route.reverse();
}
const direction=(a,b)=>Math.abs(b.x-a.x)>Math.abs(b.y-a.y)?(b.x>a.x?'right':'left'):(b.y>a.y?'down':'up');
function makeSegments(route,speed){
 // Walk to the destination and back with a short pause at each end.
 const points=route.map(({x,y})=>({x,y})),segments=[];
 const pause=(p,dir,ms)=>segments.push({a:p,b:p,dir,ms,moving:false});
 if(points.length===1){pause(points[0],'down',1000);return segments}
 pause(points[0],direction(points[0],points[1]),850);
 for(let i=1;i<points.length;i++)segments.push({a:points[i-1],b:points[i],dir:direction(points[i-1],points[i]),ms:distance(points[i-1],points[i])/speed*1000,moving:true});
 pause(points[points.length-1],direction(points[points.length-1],points[points.length-2]),1200);
 for(let i=points.length-2;i>=0;i--)segments.push({a:points[i+1],b:points[i],dir:direction(points[i+1],points[i]),ms:distance(points[i+1],points[i])/speed*1000,moving:true});
 return segments;
}
function inPath(info,p){return (info.legacyPaths||info.paths).some(([x,y,w,h])=>p.tx>=x&&p.ty>=y&&p.tx<x+w&&p.ty<y+h)}
function makeNpc(zone,info,id,anchor,other,nodes,r,role,stationary=false){
 const race=pick(stationary?(byRole[info.building.kind]||byRole.home):(racePools[info.biome]||racePools.default),r),
 name=names[(seedOf(zone)+id*11)%names.length],route=stationary?[anchor]:shortestPath(nodes,anchor,other),
 segments=makeSegments(route,24+Math.floor(r()*12)),duration=segments.reduce((n,s)=>n+s.ms,0);
 return {id:`npc:${zone}:${id}`,name,role,race,segments,duration,phase:Math.floor(r()*duration),resident:stationary,
  greeting:pick(greetings[info.biome]||greetings.default,r)};
}
function chestReward(info,r){
 const trail=Boolean(info.trail),kind=info.building?.kind;
 // Small but genuinely useful. A few secluded finds reward XP as well.
 const tables=trail?[
  {gold:3,ration:2,xp:15},{gold:2,potion:1,xp:15},{gold:5,ration:1,xp:20},{gold:1,potion:1,ration:1,xp:10}
 ]:kind==='home'?[
  {gold:2,ration:1,xp:5},{gold:1,ration:2,xp:10},{gold:3,potion:1,xp:5}
 ]:[
  {gold:1,ration:1,xp:5},{gold:2,ration:1,xp:5},{gold:1,potion:1,xp:5}
 ];
 return {...pick(tables,r)};
}
// Existing claims and owned items stay untouched; unclaimed ordinary caches never award Mythic.
export function ordinaryCacheReward(reward){const out={};for(const [key,n] of Object.entries(reward||{})){const g=gearInfo(key),k=g?.rarity==='mythic'?g.base+':epic':key;out[k]=(out[k]||0)+n}return out}
export function populationFor(zone){
 if(memo.has(zone))return memo.get(zone);
 if(Object.hasOwn(PRESERVED_INTERIORS,zone)){const old=PRESERVED_INTERIORS[zone],at=interiorServicePoint(zone);const value={caches:ordinaryCacheSubset(zone,old.caches.map(c=>({...c,reward:scaledCacheReward(c.reward,zone,c.id)}))),npcs:old.npcs.map(n=>({...n,role:merchantProfile(zone)?.role||n.role,segments:n.segments.map(seg=>({...seg,a:{...at},b:{...at}}))}))};memo.set(zone,value);return value}
 const info=zoneInfo(zone);if(!info||info.transport||info.noNpcs||info.storyStyle==='spiral')return {npcs:[],caches:[]};
 const r=rng(seedOf(zone)),{nodes,gates}=navigation(zone),all=[...nodes.values()];
 const npcs=[],caches=[];
 if(!all.length){const value={npcs,caches};memo.set(zone,value);return value}
 const indoor=info.biome==='interior';
 if(indoor&&info.service!==false){
  // Preserve established service centre (320,185). Keep the actual resident close to
  // it with a clear aisle, rather than standing in or behind inaccessible furniture.
  const target=interiorServicePoint(zone)||{x:320,y:173};
  const at=all.sort((a,b)=>distance(a,target)-distance(b,target))[0];
  npcs.push(makeNpc(zone,info,0,at,at,nodes,r,merchantProfile(zone)?.role||roles[info.building.kind]||'Resident',true));
 }else if(!indoor){
  const eligible=all.filter(p=>!nearGate(p,gates,45)&&p.links.length>=2&&inPath(info,p));
  const spots=eligible.length>=8?eligible:all.filter(p=>!nearGate(p,gates,40)&&p.links.length>=2);
  const count=info.trail?3:(info.population||7);
  for(let i=0;i<count&&spots.length;i++){
   const options=spots.filter(p=>!npcs.some(n=>distance(n.segments[0].a,p)<45));
   const start=pick(options.length?options:spots,r);
   const destinations=spots.filter(p=>distance(start,p)>65&&distance(start,p)<170);
   const end=pick(destinations.length?destinations:spots,r);
   npcs.push(makeNpc(zone,info,i,start,end,nodes,r,info.ruinStyle?info.npcRole:info.elevated?'Canopy Warden':info.cave?(info.npcRole||'Miner'):info.ferry?'Deckhand':info.trail?'Traveler':townJobs[i%townJobs.length]));
  }
 }
 // Caches are small, low-key objects to discover. Avoid the centre of an indoor aisle,
 // gate/entry triggers, deep water, walls and occupied stationary resident positions.
 const eligible=all.filter(p=>!nearGate(p,gates,50)&&!npcs.some(n=>n.resident&&distance(n.segments[0].a,p)<70)&&
  (indoor?(p.y>210&&Math.abs(p.x-320)>70):(!inPath(info,p)&&p.tx>2&&p.tx<COLS-3&&p.ty>2&&p.ty<ROWS-3)));
 const preferred=eligible.length?eligible:all.filter(p=>!nearGate(p,gates,45)&&!npcs.some(n=>n.resident&&distance(n.segments[0].a,p)<70));
 const count=info.ferry||info.storyCache===false&&!info.storyLoot?0:indoor?1:2;
 for(let i=0;i<count&&preferred.length;i++){
  const spaced=preferred.filter(p=>!caches.some(c=>distance(c,p)<85));
  if(!spaced.length)break;
  // Deterministic selection; no need to send caching coordinates over the network.
  const candidate=pick(spaced,r),anchor=shapedRoomCacheAnchor(zone,i),p=anchor&&canStand(anchor.x,anchor.y,zone)?anchor:candidate;
  caches.push({id:`cache:${zone}:${i}`,x:p.x,y:p.y,style:indoor?'chest':info.trail?'stash':'chest',reward:scaledCacheReward({...chestReward(info,r),...(()=>{const roll=rng(seedOf('supplies:'+zone+':'+i))(),supply=roll<.12?'greater-potion':roll<.3?'hearty-meal':roll<.52?'trail-bread':null;return supply?{[supply]:1}:{}})()},zone,'cache:'+zone+':'+i)});
 }
 // Keep generation order intact, including chest placement and rewards, so only
 // displayed traveler populations change. Interior service NPCs are preserved.
 const sparse=indoor?npcs:info.trail?(seedOf('traveler:'+zone)%3===0?npcs.slice(0,1):[]):npcs.slice(0,info.population||5);
 const value={npcs:sparse,caches:info.storyLoot?caches:ordinaryCacheSubset(zone,caches)};memo.set(zone,value);return value;
}
export function npcPosition(npc,now=Date.now()){
 if(!npc?.segments?.length)return null;
 let t=((now+npc.phase)%npc.duration+npc.duration)%npc.duration;
 for(const s of npc.segments){
  if(t<s.ms){const a=s.moving?t/s.ms:0;return {x:s.a.x+(s.b.x-s.a.x)*a,y:s.a.y+(s.b.y-s.a.y)*a,facing:s.dir,moving:s.moving}}
  t-=s.ms;
 }
 const s=npc.segments.at(-1);return {...s.b,facing:s.dir,moving:false};
}
// Roaming actors only; named shops and all interior service residents stay put.
export function conductAvoidanceTargets(p,custom=[],now=Date.now()){
 if(!p||p.ghost||activeBigotTax(p,now)===1)return [];
 return [...populationFor(p.zone).npcs.filter(n=>!n.resident&&n.role!=='Merchant').map(n=>({id:n.id,...npcPosition(n,now)})),...custom.filter(n=>n.zone===p.zone&&!['Merchant','Innkeeper','Priest','Craftsperson'].includes(n.role))].filter(n=>Math.hypot(n.x-p.x,n.y-p.y)<=72).map(n=>n.id)
}
export function avoidanceStep(zone,start,speaker,max=78){
 const a=Math.atan2(start.y-speaker.y,start.x-speaker.x),initial=Math.hypot(start.x-speaker.x,start.y-speaker.y);let best={x:0,y:0},gain=0;
 for(const off of [0,.45,-.45,.9,-.9,1.4,-1.4]){const angle=a+off;let safe=0;for(let d=3;d<=max;d+=3){if(!canStand(start.x+Math.cos(angle)*d,start.y+Math.sin(angle)*d,zone))break;safe=d}const dx=Math.cos(angle)*safe,dy=Math.sin(angle)*safe,value=Math.hypot(start.x+dx-speaker.x,start.y+dy-speaker.y)-initial;if(value>gain){gain=value;best={x:dx,y:dy}}}
 return best
}
// Obstacle-aware graph routing for frightened/avoidant NPCs. Motion plans are
// sampled on one shared timeline, not independently reset by clients.
const motionNav=new Map();
function navForMotion(zone){if(!motionNav.has(zone))motionNav.set(zone,navigation(zone));return motionNav.get(zone)}
const atPoint=p=>({x:p.x,y:p.y});
const walkSegments=(points,speed)=>points.slice(1).map((b,i)=>({a:atPoint(points[i]),b:atPoint(b),dir:direction(points[i],b),ms:distance(points[i],b)/(typeof speed==='function'?speed(points[i],b):speed)*1000,moving:true})).filter(s=>s.ms>0);
const totalTime=ss=>ss.reduce((n,s)=>n+s.ms,0);
const still=(p,ms)=>({a:atPoint(p),b:atPoint(p),dir:'down',ms,moving:false});
function sampleSegments(ss,t){for(const s of ss){if(t<s.ms){const f=s.moving?t/s.ms:0;return {x:s.a.x+(s.b.x-s.a.x)*f,y:s.a.y+(s.b.y-s.a.y)*f,facing:s.dir,moving:s.moving}}t-=s.ms}const s=ss.at(-1);return s?{...s.b,facing:s.dir,moving:false}:null}
export function motionPosition(m,now=Date.now()){
 if(!m)return null;const elapsed=Math.max(0,now-m.at);
 if(elapsed<m.duration||!m.loop?.length)return sampleSegments(m.segments,elapsed);
 const period=totalTime(m.loop);return sampleSegments(m.loop,period?(elapsed-m.duration)%period:0)
}
export function livingNpcPosition(n,motions,now=Date.now()){return motionPosition(motions?.[n.id],now)|| (n.segments?npcPosition(n,now):{x:n.x,y:n.y,facing:n.facing||'down',moving:false})}
function routesFrom(zone,start,maxSteps=12){
 const {nodes,gates}=navForMotion(zone),startNode=[...nodes.values()].filter(p=>distance(p,start)<37&&clearSegment(zone,start,p)).sort((a,b)=>distance(a,start)-distance(b,start))[0];
 if(!startNode)return null;const k=key(startNode.tx,startNode.ty),parent=new Map([[k,null]]),depth=new Map([[k,0]]),q=[k];
 for(let i=0;i<q.length;i++){const id=q[i],d=depth.get(id);if(d>=maxSteps)continue;for(const n of nodes.get(id).links)if(!parent.has(n)&&nodes.has(n)){parent.set(n,id);depth.set(n,d+1);q.push(n)}}
 const routeTo=id=>{const path=[];for(let k=id;k!==null;k=parent.get(k))path.push(atPoint(nodes.get(k)));return [atPoint(start),...path.reverse()].filter((p,i,a)=>!i||distance(p,a[i-1])>.5)};
 return {nodes,gates,q,depth,routeTo}
}
// Magnetic distance response: near contact is a sprint; distant NPCs slow to a walk.
export function conductFleeSpeed(distancePx,mode='avoid'){
 const radius=mode==='panic'?130:80,low=mode==='panic'?74:42;
 const pressure=Math.max(0,Math.min(1,1-distancePx/radius));
 return low+((mode==='panic'?100:200)-low)*Math.pow(pressure,1.18)
}
export const NPC_SPACING=20;
// A newly loaded scene may sample independent patrols at the exact moment
// they cross. Pick a nearby collision-free visual spawn before the first
// frame; subsequent crowdSafeStep keeps actors naturally separated.
export function crowdSpawnPoint(zone,desired,occupied,spacing=NPC_SPACING){
 const free=p=>canStand(p.x,p.y,zone)&&!occupied.some(o=>distance(p,o)<spacing-1e-5);
 if(free(desired))return atPoint(desired);
 for(let radius=4;radius<=48;radius+=2)for(let i=0;i<16;i++){
  const angle=i*Math.PI/8,q={x:desired.x+Math.cos(angle)*radius,y:desired.y+Math.sin(angle)*radius};
  if(free(q)&&clearSegment(zone,desired,q))return q;
 }
 // Dense/cornered groups may need a safe reachable lane around a wall.
 const route=routesFrom(zone,desired,8);
 if(route){const candidates=route.q.map(k=>route.nodes.get(k)).filter(free).sort((a,b)=>distance(desired,a)-distance(desired,b));if(candidates.length)return atPoint(candidates[0])}
 return atPoint(desired);
}
export function initialCrowdPositions(zone,actors,spacing=NPC_SPACING){
 const placed=[],out=new Map(),ordered=[...actors].sort((a,b)=>Number(!!b.fixed)-Number(!!a.fixed)||String(a.id).localeCompare(String(b.id)));
 for(const actor of ordered){const position=crowdSpawnPoint(zone,actor,placed,spacing);placed.push(position);out.set(actor.id,position)}
 return out;
}

// During continuous animation, a candidate step may never approach an already
// overlapping actor or enter its personal space. Sideways candidates let
// roamers pass one another in a corridor. Stationary service actors need not yield.
export function crowdSafeStep(zone,from,target,others,maxStep=5,spacing=NPC_SPACING,steering=null){
 const d=distance(from,target),near=others.filter(o=>distance(from,o)<spacing+maxStep+2),overlap=near.some(o=>distance(from,o)<spacing-1e-5);
 if(d<.01&&!overlap){if(steering)steering.side=0;return atPoint(from)}
 const aim=Math.atan2(target.y-from.y,target.x-from.x),legal=p=>clearSegment(zone,from,p)&&!near.some(o=>{const before=distance(from,o),after=distance(p,o);if(before<spacing)return after<before-1e-5;const dx=p.x-from.x,dy=p.y-from.y,t=Math.max(0,Math.min(1,((o.x-from.x)*dx+(o.y-from.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(from.x+t*dx-o.x,from.y+t*dy-o.y)<spacing-1e-5});
 const blockedTarget=near.some(o=>distance(target,o)<spacing-1);
 if(d>.001&&!overlap){
  const f=Math.min(maxStep/d,1),p={x:from.x+(target.x-from.x)*f,y:from.y+(target.y-from.y)*f};
  if(legal(p)){if(steering)steering.side=0;return p}
 }
 // If the desired point itself is occupied, approach its boundary and yield.
 // Orbiting around an occupied target creates a perpetual two-frame shimmy.
 // A moving route's clock is allowed to advance past that waypoint instead.
 if(blockedTarget&&!overlap){
  for(const f of [.5,.25,.125]){const step=Math.min(maxStep*f,d),p={x:from.x+Math.cos(aim)*step,y:from.y+Math.sin(aim)*step};if(step>.05&&legal(p))return p}
  return atPoint(from)
 }
 const step=Math.min(maxStep,Math.max(d,maxStep*.65));if(step<=0)return atPoint(from);
 const side=steering?.side||1,options=[0,side*Math.PI/6,side*Math.PI/3,side*Math.PI/2,side*Math.PI*.75,-side*Math.PI/6,-side*Math.PI/3,-side*Math.PI/2,-side*Math.PI*.75,Math.PI,...Array.from({length:16},(_,i)=>i*Math.PI/8-aim)];
 let best=null,score=-Infinity,bestSide=0;
 for(const off of options)for(const factor of [1,.5]){const p={x:from.x+Math.cos(aim+off)*step*factor,y:from.y+Math.sin(aim+off)*step*factor};if(!legal(p))continue;
  const gain=d-distance(p,target),clearance=near.length?Math.min(...near.map(o=>distance(p,o))):spacing+10,lateral=Math.sin(off)*step*factor,nextSide=Math.sign(lateral);
  // A stable right-hand passing direction prevents mutually mirrored choices.
  // Only switch when geometry genuinely prevents continuing on that side.
  const v=overlap?Math.min(clearance,spacing+3)*4+gain*.15:gain+Math.abs(lateral)*.8+(nextSide===side?step*.65:0);
  if(v>score){best=p;score=v;bestSide=nextSide}
 }
 if(steering&&best&&bestSide)steering.side=bestSide;
 return best||atPoint(from)
}
function crowdClear(plan,crowd,now){
 if(!crowd.length)return true;
 const start=motionPosition(plan,now),previous=crowd.map(o=>distance(start,livingNpcPosition(o.npc,o.motions,now)));
 // Sample the full escape and first seconds of the continuation; existing
 // close pairs may split naturally but cannot close distance further.
 const horizon=Math.min(12000,plan.duration+3500);
 for(let t=80;t<=horizon;t+=80){const p=motionPosition(plan,now+t);
  for(let i=0;i<crowd.length;i++){const o=crowd[i],d=distance(p,livingNpcPosition(o.npc,o.motions,now+t)),before=previous[i];if(before>=NPC_SPACING&&d<NPC_SPACING-1||before<NPC_SPACING&&d<before-.6)return false;previous[i]=d}
 }return true
}
export function planConductMotion(zone,n,start,speaker,now,mode='panic',crowd=[]){
 const r=routesFrom(zone,start,mode==='panic'?11:10);if(!r)return null;
 const currentDistance=distance(start,speaker),candidates=r.q.map(k=>({k,p:r.nodes.get(k),depth:r.depth.get(k)})).filter(v=>v.depth>=2&&!nearGate(v.p,r.gates,22));
 // Sideways nodes are allowed, and graph search can turn around a wall/corner.
 const crowdedEndpoint=v=>crowd.length?Math.min(...crowd.map(o=>distance(v.p,livingNpcPosition(o.npc,o.motions,now+1800)))):100;
 const scored=candidates.map(v=>({...v,score:Math.min(mode==='panic'?175:120,distance(v.p,speaker))-distance(v.p,speaker)*.025-v.depth*.72+Math.min(45,crowdedEndpoint(v))*.55-(crowdedEndpoint(v)<24?22:0)}));
 scored.sort((a,b)=>b.score-a.score||a.depth-b.depth||a.k-b.k);
 const viable=scored.filter(v=>distance(v.p,speaker)>=currentDistance+8||v.depth>=3&&distance(v.p,speaker)>=currentDistance-8);
 const stationary=n.resident||!n.segments&&['Merchant','Innkeeper','Priest','Craftsperson'].includes(n.role);
 let fallback=null;
 for(const winner of viable.slice(0,crowd.length?12:1)){
  const route=r.routeTo(winner.k),end=route.at(-1);
  let segments=walkSegments(route,(a,b)=>conductFleeSpeed(distance({x:(a.x+b.x)/2,y:(a.y+b.y)/2},speaker),mode)),loop=[];
  if(stationary){const home=n.segments?npcPosition(n,now):n;const returnRoute=[...route].reverse();if(distance(returnRoute.at(-1),home)>.5&&clearSegment(zone,returnRoute.at(-1),home))returnRoute.push(atPoint(home));segments.push(still(end,Math.max(400,4200-totalTime(segments))),...walkSegments(returnRoute,46));}
  else{
   const next=routesFrom(zone,end,7);
   if(next){const options=next.q.map(k=>({k,p:next.nodes.get(k),d:next.depth.get(k)})).filter(v=>v.d>=2&&v.d<=6&&!nearGate(v.p,next.gates,24)&&distance(v.p,start)>26);
    const patrolScore=v=>{const clearance=crowd.length?Math.min(...crowd.map(o=>distance(v.p,livingNpcPosition(o.npc,o.motions,now+3800)))):55;return Math.min(clearance,55)*.9-Math.hypot(v.p.x-COLS*TILE/2,v.p.y-ROWS*TILE/2)*.13+Math.min(distance(v.p,speaker),100)*.13+(v.k%17)*.1};options.sort((a,b)=>patrolScore(b)-patrolScore(a)||a.k-b.k);const goal=options[0];if(goal)loop=makeSegments(next.routeTo(goal.k),29)}
   if(!loop.length)loop=[still(end,1600)];
  }
  const plan={id:n.id,zone,at:now,segments,duration:totalTime(segments),loop,stationary,speaker:atPoint(speaker),mode,version:2};
  // Prefer a fully clear trajectory, including against actors already assigned a retreat path.
  if(crowdClear(plan,crowd,now))return plan;
  if(!fallback)fallback=plan;
 }
 // The renderer has the same continuous spacing constraint. If every alternate
 // route is temporarily shared, use the best escape intent and yield at crossings.
 return fallback
}
// Old escape loops may have clustered against a wall. Replace them with a
// new patrol that starts at the exact present position, not the original spawn.
export function normalizeCrowdedPatrols(zone,custom,motions,now=Date.now()){
 if(!motions||!Object.values(motions).some(m=>m.zone===zone&&!m.stationary&&m.version!==2&&now-m.at>=m.duration))return [];
 const all=[...populationFor(zone).npcs,...custom.filter(n=>n.zone===zone)],changed=[];
 for(const n of all){const old=motions[n.id];if(!old||old.stationary||old.version===2||now-old.at<old.duration)continue;
  const from=livingNpcPosition(n,motions,now),r=routesFrom(zone,from,8);if(!r)continue;
  const others=all.filter(o=>o.id!==n.id).map(o=>livingNpcPosition(o,motions,now));
  const options=r.q.map(k=>({k,p:r.nodes.get(k),d:r.depth.get(k)})).filter(v=>v.d>=3&&v.d<=8&&!nearGate(v.p,r.gates,24));
  const score=v=>(others.length?Math.min(70,...others.map(o=>distance(v.p,o))):70)-.18*Math.hypot(v.p.x-COLS*TILE/2,v.p.y-ROWS*TILE/2)+.1*(v.k%13);
  options.sort((a,b)=>score(b)-score(a)||a.k-b.k);const goal=options[0];if(!goal)continue;
  const route=r.routeTo(goal.k),segments=walkSegments(route,30),back=routesFrom(zone,goal.p,5),next=back?.q.map(k=>({k,p:back.nodes.get(k),d:back.depth.get(k)})).filter(v=>v.d>=2&&v.d<=5&&!nearGate(v.p,back.gates,24)).sort((a,b)=>score(b)-score(a)||a.k-b.k)[0];
  const loop=next?makeSegments(back.routeTo(next.k),27):[still(goal.p,1500)];
  motions[n.id]={id:n.id,zone,at:now,segments,duration:totalTime(segments),loop,stationary:false,mode:'patrol',version:2};changed.push(n.id)
 }return changed
}
export function nearbyConductActors(p,custom=[],motions={},now=Date.now(),radius=130,roamOnly=false){
 return [...populationFor(p.zone).npcs,...custom.filter(n=>n.zone===p.zone)].filter(n=>!roamOnly||!n.resident&&(n.segments||!['Merchant','Innkeeper','Priest','Craftsperson'].includes(n.role))).map(n=>({npc:n,pos:livingNpcPosition(n,motions,now)})).filter(o=>distance(o.pos,p)<=radius)
}
export function applyNpcConductMotion(p,custom,motions,now,mode){
 const isAvoid=mode==='avoid',heard=nearbyConductActors(p,custom,motions,now,isAvoid?80:130,isAvoid);
 const changed=[];
 for(const {npc,pos} of heard){const current=motions[npc.id];if(isAvoid&&current){
   const separation=distance(pos,p),elapsed=now-current.at;
   if(elapsed<(separation<24?300:550))continue;
   // Don't restart a good escape on every movement packet. Replan only when
   // the pursuer actually changes the approach or blocks the current path.
   if(elapsed<current.duration&&current.speaker){
    const moved=distance(current.speaker,p),future=motionPosition(current,now+400),gain=future?distance(future,p)-separation:0;
    if(moved<9&&gain>=-2||moved<22&&gain>4&&separation>26)continue;
   }
  }
  const crowd=[...populationFor(p.zone).npcs,...custom.filter(n=>n.zone===p.zone)].filter(n=>n.id!==npc.id).map(n=>({npc:n,motions}));const motion=planConductMotion(p.zone,npc,pos,p,now,mode,crowd);if(motion){motions[npc.id]=motion;changed.push(npc.id)}}
 return {heard:heard.map(o=>o.npc.id),changed}
}

const REACH=30, TALK_REACH=39;
export const TAX_DIALOGUE_REACH=120;
const claimed=(claims,id)=>Array.isArray(claims)?claims.includes(id):false;
export function nearbyPopulation(zone,x,y,claims=[],now=Date.now(),motions={},taxed=false){
 const {npcs,caches}=populationFor(zone),p={x,y};if(!Number.isFinite(x)||!Number.isFinite(y))return null;
 const loot=caches.filter(c=>!claimed(claims,c.id)&&distance(p,c)<=REACH&&clearSegment(zone,p,c))
   .map(c=>({id:c.id,x:c.x,y:c.y,kind:'loot',distance:distance(p,c),label:c.style==='stash'?'Search hidden cache':'Open chest'}));
 const people=npcs.map(n=>({...livingNpcPosition(n,motions,now),npc:n})).filter(o=>o.npc.resident&&nearInteriorService(zone,x,y)||(!o.npc.resident||taxed)&&distance(p,o)<=(taxed?TAX_DIALOGUE_REACH:TALK_REACH)&&clearSegment(zone,p,o))
  .map(o=>({id:o.npc.id,x:o.x,y:o.y,kind:o.npc.resident&&nearInteriorService(zone,x,y)?'resident':'npc',distance:distance(p,o),label:'Talk to '+o.npc.role}));
 return [...loot,...people].sort((a,b)=>a.distance-b.distance)[0]||null;
}
function closeEnough(p,obj,r){return distance(p,obj)<=r&&canStand(p.x,p.y,p.zone)&&clearSegment(p.zone,p,obj)}
// Claims are persisted in the character state (also in the owner's private profile).
// No client amount, zone, coordinates or prior claim state is trusted.
export function claimLoot(p,id){
 if(!p||typeof id!=='string'||id.length>100)return {error:'Unknown cache'};
 const item=populationFor(p.zone).caches.find(c=>c.id===id);
 if(!item)return {error:'No cache here'};
 if(!closeEnough(p,item,REACH))return {error:'Move closer to the cache'};
 if(claimed(p.claimedLoot,id))return {error:'This cache has already been opened'};
 if(!Array.isArray(p.claimedLoot))p.claimedLoot=[];
 p.claimedLoot.push(id);
 const {gold=0,ration=0,potion=0,xp=0}=item.reward;
 p.gold+=gold;if(ration)addItem(p,'ration',ration);if(potion)addItem(p,'potion',potion);if(xp)awardXP(p,xp);
 const parts=[];if(gold)parts.push(gold+' GP');if(ration)parts.push(ration+' ration'+(ration===1?'':'s'));if(potion)parts.push(potion+' potion'+(potion===1?'':'s'));if(xp)parts.push(xp+' XP');for(const [key,n] of Object.entries(item.reward)){const gear=gearInfo(key);if((gear||Object.hasOwn(ITEMS,key)&&!['ration','potion'].includes(key))&&Number.isInteger(n)&&n>0){addItem(p,key,n);parts.push(gear?.name||ITEMS[key].name)}}
 return {message:'Found '+parts.join(' · '),lootId:id,rewards:{...item.reward}};
}
export function talkToNpc(p,id,now=Date.now(),motions={}){
 if(!p||typeof id!=='string'||id.length>100)return {error:'Unknown person'};
 const npc=populationFor(p.zone).npcs.find(n=>n.id===id);
 if(!npc)return {error:'No such person here'};
 const rebuke=conductDialogue(p,npc.id,now),serviceNear=npc.resident&&nearInteriorService(p.zone,p.x,p.y),range=rebuke?TAX_DIALOGUE_REACH+7:TALK_REACH+7;
 if(!serviceNear&&(npc.resident&&!rebuke||!closeEnough(p,livingNpcPosition(npc,motions,now),range)))return {error:'Move closer to talk'};
 if(rebuke)return {message:npc.name+' · '+npc.role+': '+rebuke,resident:!!serviceNear,name:npc.name,role:npc.role,shunned:true};
 const lesson=learnNpc(p,npc.role);return {message:npc.name+' · '+npc.role+': '+localNpcGreeting(zoneInfo(p.zone),npc,now,p)+(lesson?' · '+lesson.label+': +1 '+lesson.ability:''),resident:npc.resident,name:npc.name,role:npc.role,...(lesson?{lesson}:{})};
}

// A small opt-in social Easter egg. Explicit affectionate phrases invite a
// nearby roaming actor to approach a fixed spot and offer a cartoon heart;
// no player position, inventory, or stats are altered.
export function affectionateChat(message){
 if(typeof message!=='string')return false;
 const s=message.toLowerCase().normalize('NFKC').replace(/[’']/g,'').replace(/[^a-z\s]/g,' ').replace(/\s+/g,' ').trim();
 if(/\b(?:not|dont|never|hate|no|stop|unless|except|pretend)\b/.test(s))return false;
 return /\b(?:love (?:you|u|ya|yall|everyone|all of you)|sending love|much love|you are loved)\b/.test(s)
}
export function planAffectionApproach(p,custom,motions,now=Date.now()){
 if(!p||p.ghost||p.hp<=0||activeBigotTax(p,now)!==1||zoneInfo(p.zone)?.biome==='interior')return null;
 const all=[...populationFor(p.zone).npcs,...custom.filter(n=>n.zone===p.zone)];
 const candidates=all.filter(n=>n.segments&&!n.resident&&(!motions[n.id]||now-motions[n.id].at>=motions[n.id].duration)).map(n=>({npc:n,pos:livingNpcPosition(n,motions,now)})).filter(v=>distance(p,v.pos)>=20&&distance(p,v.pos)<=106).sort((a,b)=>distance(p,a.pos)-distance(p,b.pos));
 for(const {npc,pos} of candidates){
  const r=routesFrom(p.zone,pos,8);if(!r)continue;
  const crowd=all.filter(n=>n.id!==npc.id).map(n=>({npc:n,motions}));
  const possible=r.q.map(k=>({k,p:r.nodes.get(k),depth:r.depth.get(k)})).filter(v=>v.depth>=1&&distance(v.p,p)>=20&&distance(v.p,p)<=36&&!nearGate(v.p,r.gates,28));
  possible.sort((a,b)=>Math.abs(distance(a.p,p)-25)-Math.abs(distance(b.p,p)-25)||a.depth-b.depth);
  for(const goal of possible.slice(0,12)){
   const route=r.routeTo(goal.k);if(route.some(pt=>distance(pt,p)<17))continue;
   const end=route.at(-1),segments=walkSegments(route,44),arrival=totalTime(segments);if(!segments.length||arrival>2900)continue;
   const hold={...still(end,2100),dir:direction(end,p)};segments.push(hold);
   // Continue naturally along a fresh patrol rather than snapping back or
   // chasing the player. Only a one-shot greeting is planned.
   const next=routesFrom(p.zone,end,6),options=next?.q.map(k=>({k,p:next.nodes.get(k),d:next.depth.get(k)})).filter(v=>v.d>=2&&v.d<=5&&distance(v.p,p)>45&&!nearGate(v.p,next.gates,26))||[];
   const goal2=options.sort((a,b)=>distance(b.p,p)-distance(a.p,p))[0];if(!goal2)continue;const loop=makeSegments(next.routeTo(goal2.k),29);
   const plan={id:npc.id,zone:p.zone,at:now,segments,duration:totalTime(segments),loop,stationary:false,mode:'affection',version:2};
   if(!crowdClear(plan,crowd,now))continue;
   return {plan,arrivalAt:now+arrival,until:now+arrival+2100,npcId:npc.id,x:p.x,y:p.y}
  }
 }
 return null
}
