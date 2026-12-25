import assert from 'node:assert/strict';
import {LAND_RIDES,journeyStamps,recordJourneyStamp,PASSPORT_STAMP_XP,PASSPORT_COMPLETE_XP} from '../shared/land-transport.js';
import {worldInteractions} from '../shared/map.js';
import {freshRealm,realmEvent,snapshot} from '../worker/realm.js';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {activityMapKey}=await import('../client/src/atlas-activities.js');
assert.deepEqual(journeyStamps({journeyStamps:['camel','camel','fake','sled']}),['camel','sled']);
assert.equal(recordJourneyStamp({hp:0},'sled',()=>assert.fail()),null);
assert.equal(recordJourneyStamp({hp:1,ghost:true},'sled',()=>assert.fail()),null);
assert.notDeepEqual(activityMapKey({}),activityMapKey({journeyStamps:['sled']}));
const s=freshRealm(),live=new Set(['a','b']),session=id=>({client_id:id,dm:id==='a',host_id:'a',campaign_id:'passport'});let now=1700000000000;
const ev=(id,name,data,dt=100)=>realmEvent(s,session(id),name,data,null,live,now+=dt);
assert(ev('a','join',{name:'Wayfarer',race:0}).changed);assert(ev('b','join',{name:'Other',race:1}).changed);
const p=s.players.a; let n=0; 
for(const ride of Object.values(LAND_RIDES)){
 const gate=worldInteractions(ride.origin.zone).find(q=>q.destination===ride.id);
 Object.assign(p,{zone:ride.origin.zone,x:gate.x,y:gate.y,hp:10,ghost:false});delete p.ferryTransit;
 p.visited=[...new Set([...p.visited,ride.dest.zone])];const xp=p.xp;
 assert(ev('a','interact',{id:gate.id}).changed);
 assert.equal(p.xp,xp);assert.equal(journeyStamps(p).length,n);
 assert(ev('a','interact',{id:'ride:disembark',now:now+ride.duration}).ack.error);
 assert.equal(p.xp,xp);
 // Real timed disembark using persisted state, both directions.
 now=p.ferryTransit.arriveAt;
 const r=ev('a','interact',{id:'ride:disembark'});
 if(ride.id.endsWith(':0')){
  n++;const reward=PASSPORT_STAMP_XP+(n===6?PASSPORT_COMPLETE_XP:0);
  assert.equal(r.ack.journeyStamp.reward,reward);assert.equal(r.ack.journeyStamp.complete,n===6);
  assert.equal(r.ack.journeyStamp.count,n);assert.equal(p.xp,xp+reward);
 }else{assert(!r.ack.journeyStamp);assert.equal(p.xp,xp);}
 assert.deepEqual(r.ack.player.journeyStamps,journeyStamps(p));assert.equal(journeyStamps(p).length,n);
 assert(ev('a','interact',{id:'ride:disembark'}).ack.error);
}
assert.equal(n,6);
assert.deepEqual(snapshot(s,session('a'),live,0,1).profile.journeyStamps,journeyStamps(p));
assert(!JSON.stringify(snapshot(s,session('b'),live,0,1)).includes('journeyStamps'));
const ride=LAND_RIDES['ride:sled:0'];p.journeyStamps=[];Object.assign(p,{zone:ride.id,x:320,y:244});delete p.ferryTransit;
const recovery=ev('a','interact',{id:'ride:disembark'});
assert.equal(recovery.ack.player.zone,ride.origin.zone);assert(!recovery.ack.journeyStamp);assert.deepEqual(journeyStamps(p),[]);
console.log('PASS: six unique signed travel seals, first passage and completion XP, no boarding/early/repeat/recovery rewards, private persisted progress, atlas refresh.');
