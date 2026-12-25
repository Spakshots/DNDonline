import assert from 'node:assert/strict';
import {TRAILS,canStand} from '../shared/map.js';
import {NATURALIST_SPECIES,NATURALIST_XP,NATURALIST_BONUS,naturalistEntries,ambientWildlife,visibleAmbientSighting,recordNaturalistSighting,encounterWildlife,woodlandSighting} from '../shared/wildlife.js';
import {freshRealm,realmEvent,snapshot} from '../worker/realm.js';
const found=new Map(),start=1700000000000;
for(const z of Object.values(TRAILS)){
 for(let t=start;t<start+18000000;t+=2000){
  const a=ambientWildlife(z.id,t);if(!a||found.has(a.kind)||a.alpha<.2||woodlandSighting(z.id,t)||encounterWildlife(z.id,t))continue;
  const p={zone:z.id,x:a.x,y:a.y,hp:10};if(visibleAmbientSighting(p,t)?.id===a.id)found.set(a.kind,{zone:z.id,x:a.x,y:a.y,t,id:a.id});
  if(found.size===Object.keys(NATURALIST_SPECIES).length)break;
 }
 if(found.size===Object.keys(NATURALIST_SPECIES).length)break;
}
assert.deepEqual([...found.keys()].sort(),Object.keys(NATURALIST_SPECIES).sort());
const s=freshRealm(),live=new Set(['a','b']),session=id=>({client_id:id,dm:false,host_id:'a',campaign_id:'wild-guide'});let now=start;
const ev=(id,name,data,t=now+=100)=>realmEvent(s,session(id),name,data,null,live,t);
assert(ev('a','join',{name:'Naturalist',race:0}).changed);assert(ev('b','join',{name:'Other',race:1}).changed);
const p=s.players.a;let i=0;
for(const [kind,q] of [...found].sort((a,b)=>a[1].t-b[1].t)){
 now=q.t;Object.assign(p,{zone:q.zone,x:q.x,y:q.y,hp:10,ghost:false});
 assert(canStand(q.x,q.y,q.zone));assert(ev('a','naturalist-sighting',{sightingId:'forged',kind},now).ack.error);
 p.ghost=true;assert(ev('a','naturalist-sighting',{sightingId:q.id},now).ack.error);p.ghost=false;
 const before=p.xp,r=ev('a','naturalist-sighting',{sightingId:q.id,kind:'fake'},now);i++;
 assert(r.changed,JSON.stringify(r.ack));assert.equal(r.ack.count,i);assert.equal(r.ack.name,NATURALIST_SPECIES[kind].name);assert.equal(r.ack.reward,NATURALIST_XP+(i===found.size?NATURALIST_BONUS:0));assert.equal(p.xp,before+r.ack.reward);
 assert(ev('a','naturalist-sighting',{sightingId:q.id},now).ack.replay);assert.equal(p.xp,before+r.ack.reward);
}
assert.equal(naturalistEntries(p).length,11);assert(!JSON.stringify(snapshot(s,session('b'),live,0,1)).includes('naturalistJournal'));
assert.equal(snapshot(s,session('a'),live,0,1).profile.naturalistJournal.toucan,found.get('toucan').zone);
assert(recordNaturalistSighting({zone:'emberhaven',x:320,y:220,hp:10},found.get('toucan').id,now,[],()=>assert.fail()).error);
console.log('PASS all eleven actual visible scenic species, deterministic server-only position/clock, private first-observation guide rewards, retry and forgery protection.');
