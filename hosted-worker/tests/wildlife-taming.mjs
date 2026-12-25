import assert from 'node:assert/strict';
import {freshRealm,realmEvent,snapshot,privateProfile} from '../worker/realm.js';
import {TRAILS} from '../shared/map.js';
import {encounterWildlife,tameableWildlife} from '../shared/wildlife.js';
import {stableAnimals,SPECIES,companionView} from '../shared/companions.js';
import {paintCompanion} from '../client/src/companion-art.js';
let now=Date.now(),sight;
for(const z of Object.values(TRAILS)){for(let dt=0;dt<240000;dt+=1000){const w=encounterWildlife(z.id,now+dt);if(w&&tameableWildlife(w.kind)){sight=w;now+=dt;break}}if(sight)break}
assert(sight);
const s=freshRealm(),live=new Set(['dm','a','b','c']),session=id=>({client_id:id,dm:id==='dm',host_id:'dm',campaign_id:'wild-tame-test'});
const event=(id,n,d,at=now)=>realmEvent(s,session(id),n,d,null,live,at),act=(id,d,at=now)=>event(id,'companion-action',d,at);
for(const id of live){assert(event(id,'join',{name:id,race:0,className:'Fighter'}).changed);Object.assign(s.players[id],{zone:sight.zone,x:sight.x,y:sight.y})}
const p=s.players.a,b=s.players.b,c=s.players.c,view=id=>snapshot(s,session(id),live,0,1);
const tame={action:'tame',id:sight.id};
assert(act('a',{...tame,id:'forged'}).ack.error);
p.zone='emberhaven';assert(act('a',tame).ack.error);p.zone=sight.zone;
p.x=32;p.y=32; // menu open; no second position/radius gate.
p.checkLocked=true;
assert(act('a',tame).changed);
const r=p._companionRequest;assert.equal(r.skill,'Animal Handling');assert.equal(r.action,'tame');assert.equal(r.roll,null);assert(!p.companion);
assert(view('a').board.wildlife.claims.includes(sight.id));const held=companionView(s,p,live).find(a=>a.id===sight.id);assert(held.mine&&held.wild&&held.reserved);assert(!companionView(s,b,live).find(a=>a.id===sight.id).mine);assert(!JSON.stringify(companionView(s,b,live)).includes('requesterId'));
assert(act('b',tame).ack.error);
assert(event('b','wildlife-encounter',{action:'request',sightingId:sight.id}).ack.error);
assert(act('b',{action:'dm-rule',playerId:'a',requestId:r.id,outcome:'success'}).ack.error);
assert(act('dm',{action:'dm-rule',playerId:'a',requestId:r.id,outcome:'success'}).ack.error);
assert(act('dm',{action:'dm-roll',playerId:'a',requestId:r.id},now+50000).changed);
const roll=s.rollRulings.find(q=>q.companionRuling?.requestId===r.id);assert(roll);const publicRoll=s.events.find(e=>e.seq===roll.rollId);assert.equal(publicRoll.data.rollId,roll.rollId);assert.equal(publicRoll.data.companionRuling,undefined);assert(event('b','dm-roll-ruling',{rollId:roll.rollId,outcome:'success'},now+50500).ack.error);const gold=p.gold;p.zone='emberhaven';live.delete('a');assert(event('dm','dm-roll-ruling',{rollId:roll.rollId,outcome:'success'},now+51000).changed);assert.equal(roll.outcome,'success');assert(event('dm','dm-roll-ruling',{rollId:roll.rollId,outcome:'failure'},now+51500).ack.error);assert.equal(p.gold,gold);assert.equal(p.companion.species,sight.kind);assert.equal(p.companion.id,sight.id);assert(!p._companionRequest);assert(act('dm',{action:'dm-rule',playerId:'a',requestId:r.id,outcome:'success'},now+52000).ack.error);
assert(act('b',tame,now+52000).ack.error);live.add('a');assert(!companionView(s,p,live).some(a=>a.id===sight.id&&a.reserved));
assert(act('a',{action:'rename',id:sight.id,name:'Scout'},now+52000).changed);assert.equal(privateProfile(p).companion.name,'Scout');assert.equal(privateProfile(p).companionPack.capacity,SPECIES[sight.kind].capacity);
const saved=JSON.parse(JSON.stringify(s));assert.equal(saved.players.a.companion.name,'Scout');
// The same menu-based access works for a stable animal even when coordinates
// are lagged far away; Ghost mode gives its own error and cross-zone stock is invalid.
const mule=stableAnimals('highspire').find(a=>a.species==='mule');Object.assign(s.players.dm,{zone:mule.zone,x:0,y:0,ghost:true,gold:100});assert.match(act('dm',{action:'buy',id:mule.id,price:18},now+55000).ack.error,/ghost mode/);s.players.dm.ghost=false;assert(act('dm',{action:'buy',id:mule.id,price:18},now+55000).changed);assert.equal(s.players.dm.gold,82);assert.equal(s.players.dm.companion.id,mule.id);s.players.dm.ghost=true;assert(!companionView(s,b,live).some(a=>a.id===mule.id&&a.ownerId==='dm'));
Object.assign(c,{zone:'sunstone',x:0,y:0,gold:100});assert(act('c',{action:'buy',id:stableAnimals('emberhaven')[0].id,price:32},now+55000).ack.error);assert.equal(c.gold,100);
const horse=stableAnimals('emberhaven')[0];Object.assign(c,{zone:horse.zone,x:0,y:0,ghost:false});assert(act('c',{action:'adopt',id:horse.id},now+56000).changed);const claim=c._companionRequest,rolled=s.rollRulings.find(q=>q.companionRuling?.requestId===claim.id);assert(rolled);c.ghost=true;c.zone='sunstone';assert(event('dm','dm-roll-ruling',{rollId:rolled.rollId,outcome:'failure'},now+57000).changed);assert(!c._companionRequest);assert(!c.companion);assert.equal(rolled.outcome,'failure');
const g={fillStyle(){},fillRect(){},fillEllipse(){}};for(const kind of ['wolf','fox'])paintCompanion(g,kind,true,1,true);
console.log('PASS: wild canine tame request, one reserved sighting, DM-only and per-player lock, delayed DM ruling, exclusive ownership, free tame and rename/pack persistence, same-zone handler purchase without range restriction and clear ghost error.');
