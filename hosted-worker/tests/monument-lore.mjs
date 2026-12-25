import assert from 'node:assert/strict';
import {MONUMENT_LORE,monumentSites,monumentEntries,monumentInteraction,recordMonument,MONUMENT_XP} from '../shared/monument-lore.js';
import {zoneInfo,worldInteractions,canStand} from '../shared/map.js';
import {trailMonumentPlan} from '../client/src/trail-monuments.js';
import {selectWorldInteraction} from '../client/src/world-interaction.js';
import {freshRealm,realmEvent,snapshot} from '../worker/realm.js';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {activityMapKey}=await import('../client/src/atlas-activities.js');
assert.notDeepEqual(activityMapKey({}),activityMapKey({monumentJournal:['trail:0:2']}));
const s=freshRealm(),live=new Set(['a','b']),session=id=>({client_id:id,dm:false,host_id:'a',campaign_id:'antiquities'});let now=1700000000000;
const ev=(id,name,data,dt=100)=>realmEvent(s,session(id),name,data,null,live,now+=dt);
assert(ev('a','join',{name:'Wayfarer',race:0}).changed);assert(ev('b','join',{name:'Other',race:1}).changed);
const p=s.players.a,notes=new Set();
for(const [zone,v] of Object.entries(MONUMENT_LORE)){
 assert(!notes.has(v.note));notes.add(v.note);
 const z=zoneInfo(zone);assert(z.landmarks.some(l=>trailMonumentPlan(z,l)));
 const spots=monumentSites(zone);assert(spots.length);
 // Real path connectivity from an ordinary trail gate. BFS uses the same collision model.
 const start=worldInteractions(zone).find(q=>q.auto&&q.direction);
 const queue=[[start.x,start.y]],seen=new Set([start.x+','+start.y]);let reachable=null;
 for(let i=0;i<queue.length;i++){
  const [x,y]=queue[i];if(monumentInteraction({zone,x,y,hp:10})&&selectWorldInteraction({gate:worldInteractions(zone).find(q=>q.direction&&Math.hypot(q.x-x,q.y-y)<=29),monument:monumentInteraction({zone,x,y,hp:10})})?.kind==='monument'){reachable={x,y};break}
  for(const [dx,dy] of [[4,0],[-4,0],[0,4],[0,-4]]){const a=x+dx,b=y+dy,k=a+','+b;if(!seen.has(k)&&canStand(a,b,zone)&&canStand(x+dx/2,y+dy/2,zone)){seen.add(k);queue.push([a,b])}}
 }
 assert(reachable,zone+' physically approachable');Object.assign(p,{zone,x:start.x,y:start.y,hp:10,ghost:false});
 assert(ev('a','study-monument',{}).ack.error);Object.assign(p,reachable);assert.equal(monumentInteraction(p).name,v.name);
 p.ghost=true;assert(ev('a','study-monument',{}).ack.error);p.ghost=false;
 const xp=p.xp,r=ev('a','study-monument',{id:'bogus'});assert(r.changed);assert.equal(r.ack.reward,MONUMENT_XP);assert.equal(r.ack.note,v.note);assert.equal(p.xp,xp+MONUMENT_XP);
 const replay=ev('a','study-monument',{});assert(replay.ack.replay);assert.equal(p.xp,xp+MONUMENT_XP);
}
assert.equal(monumentEntries(p).length,15);assert.equal(monumentEntries({monumentJournal:['bogus','trail:0:2','trail:0:2']}).length,1);
assert.equal(snapshot(s,session('a'),live,0,1).profile.monumentJournal.length,15);assert(!JSON.stringify(snapshot(s,session('b'),live,0,1)).includes('monumentJournal'));
assert.equal(recordMonument({ghost:true},()=>assert.fail()).error,'Only a living adventurer can study the landmark.');
console.log('PASS: all 15 distinct landmark histories accessible by continuous real paths, server-owned precise interaction, once-only XP and private atlas entries.');
