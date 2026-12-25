import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {TOWN_HERITAGE}=await import('../shared/town-heritage.js');const {monumentSites,monumentInteraction,recordMonument,monumentEntries}=await import('../shared/monument-lore.js');
const {worldInteractions,zoneInfo,canStand}=await import('../shared/map.js');const {knownActivityEntries}=await import('../client/src/atlas-activities.js');const {paintTownHeritage}=await import('../client/src/town-heritage-art.js');
const {freshRealm,realmEvent,snapshot}=await import('../worker/realm.js');
const state=freshRealm(),live=new Set(['a','b']),session=id=>({client_id:id,dm:false,host_id:'a',campaign_id:'heritage-fixture'});let now=1700000000000;
const event=(id,name,data)=>realmEvent(state,session(id),name,data,null,live,now+=1000);for(const id of live)assert(event(id,'join',{name:id,race:0,className:'Fighter'}).changed);
const p=state.players.a,art=new Set(),names=new Set(),notes=new Set();
for(const [zone,v] of Object.entries(TOWN_HERITAGE)){
 const start=worldInteractions(zone).find(q=>q.direction)||worldInteractions(zone)[0];assert(start,zone);const sites=monumentSites(zone);assert.equal(sites.length,1);assert(canStand(v.x,v.y,zone));assert(worldInteractions(zone).every(q=>Math.hypot(q.x-v.x,q.y-v.y)>48));
 const queue=[[start.x,start.y]],seen=new Set([start.x+','+start.y]);let found=null;
 for(let i=0;i<queue.length;i++){const [x,y]=queue[i];if(monumentInteraction({zone,x,y,hp:10})){found={x,y};break}for(const [dx,dy] of [[4,0],[-4,0],[0,4],[0,-4]]){const a=x+dx,b=y+dy,k=a+','+b;if(!seen.has(k)&&canStand(a,b,zone)&&canStand(x+dx/2,y+dy/2,zone)){seen.add(k);queue.push([a,b])}}}
 assert(found,zone+' physically walkable from a real gate');Object.assign(p,{zone,x:start.x,y:start.y,ghost:false,hp:10});assert(event('a','study-monument',{}).ack.error);
 Object.assign(p,found);assert(monumentInteraction(p).label.includes(v.name));const before=p.xp;
 const a=event('a','study-monument',{}).ack;assert.equal(a.kind,'town');assert.equal(a.name,v.name);assert.equal(p.xp,before+20);assert(event('a','study-monument',{}).ack.replay);assert.equal(p.xp,before+20);
 assert(knownActivityEntries(p,zone,[zone]).some(q=>q.name.includes(v.name)&&q.status==='Recorded'));assert(!knownActivityEntries({},'trail:0',['trail:0']).some(q=>q.name.includes(v.name)));
 const ops=[],g={fillStyle(c,a){this.color=c;assert(a===1)},fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite)&&w>0&&h>0&&x>=-12&&x+w<=12&&y>=-10&&y+h<=10);ops.push([this.color,x,y,w,h])}};
 assert(paintTownHeritage(g,{x:0,y:0},v.kind));art.add(JSON.stringify(ops));names.add(v.name);notes.add(v.note);
}
assert.equal(art.size,11);assert.equal(names.size,11);assert.equal(notes.size,11);assert.equal(monumentEntries(p).length,11);assert(!JSON.stringify(snapshot(state,session('b'),live,0,1)).includes('monumentJournal'));
console.log('PASS all 11 original town heritage medallions reachable, distinct art/lore, exact one-time 20XP, private journals and discovery-safe atlas help.');
