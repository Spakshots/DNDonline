import assert from 'node:assert/strict';
import {freshRealm,realmEvent,snapshot} from '../worker/realm.js';
import {stableAnimals,pendingCompanion} from '../shared/companions.js';
const s=freshRealm(),live=new Set(['dm','a','b']);let now=Date.now();
const session=id=>({client_id:id,dm:id==='dm',host_id:'dm',campaign_id:'persistent-ruling'});
const event=(id,n,d)=>realmEvent(s,session(id),n,d,null,live,now);
for(const id of live)assert(event(id,'join',{name:id,race:0,className:'Fighter'}).changed);
const horse=stableAnimals('emberhaven')[0],a=s.players.a;a.zone=horse.zone;
assert(event('a','companion-action',{action:'adopt',id:horse.id}).changed);const request=a._companionRequest,r=s.rollRulings[0];assert(request.awaitingDecision);
now+=180001;live.delete('a');assert.equal(pendingCompanion(a,now).id,request.id);
for(let i=0;i<28;i++){now+=1201;assert(event('dm','world-dice',{sides:20,mode:'normal'}).changed)}
assert(s.rollRulings.some(q=>q.rollId===r.rollId));assert(snapshot(s,session('dm'),live,0,1).board.rollRulings.some(q=>q.rollId===r.rollId));
assert(event('dm','dm-roll-ruling',{rollId:r.rollId,outcome:'success'}).changed);assert.equal(a.companion.id,horse.id);assert(!a._companionRequest);
assert(event('dm','dm-roll-ruling',{rollId:r.rollId,outcome:'failure'}).ack.error);
const camel=stableAnimals('sunstone')[0];s.players.b.zone=camel.zone;assert(event('b','companion-action',{action:'adopt',id:camel.id}).changed);const legacy=s.players.b._companionRequest,entry=s.rollRulings[0];delete legacy.awaitingDecision;now+=180001;
assert(!pendingCompanion(s.players.b,now));assert.match(event('dm','dm-roll-ruling',{rollId:entry.rollId,outcome:'success'}).ack.error,/expired/);assert(event('dm','dm-roll-ruling',{rollId:entry.rollId,outcome:'failure'}).changed);assert.equal(entry.outcome,'failure');assert(!s.players.b.companion);
console.log('PASS rolled animal requests persist beyond old expiry and history window, offline DM resolution, terminal duplicate guard, legacy expiry dismissal.');
