import assert from 'node:assert/strict';
import {freshRealm,realmEvent,snapshot} from '../worker/realm.js';
import {readFileSync} from 'node:fs';
const realm=freshRealm(),other=freshRealm(),DM={client_id:'dm',campaign_id:'campaign-one',host_id:'dm',dm:true},A={client_id:'alice',campaign_id:'campaign-one',host_id:'dm',dm:false},B={client_id:'bob',campaign_id:'campaign-one',host_id:'dm',dm:false},X={client_id:'x',campaign_id:'campaign-two',host_id:'x',dm:true};
const live=new Set(['dm','alice','bob']),otherLive=new Set(['x']);
const send=(session,event,data)=>realmEvent(realm,session,event,data,null,live).ack;
const poll=(session)=>snapshot(realm,session,live,0,1);
for(const [session,name] of [[DM,'Secret Host'],[A,'Alice'],[B,'Bob']])assert(send(session,'join',{name}).id);
assert(realmEvent(other,X,'join',{name:'Other'},null,otherLive).ack.id);
let cursor=0;
function drop(session){
 const char=realm.players[session.client_id];if(char.hp<1)assert(!send(DM,'dm-character',{id:char.id,action:'health',delta:999}).error);
 assert(!send(DM,'dm-character',{id:char.id,action:'health',delta:-999}).error);
 const pending=poll(session).profile.maim.pendingId;assert(pending);return pending;
}
function shared(name){
 const views=[DM,A,B].map(session=>snapshot(realm,session,live,cursor,1).events.filter(e=>e.event==='maim-result'));
 assert(views.every(view=>view.length===1));assert.deepEqual(views[0],views[1]);assert.deepEqual(views[1],views[2]);
 const {data,seq}=views[0][0];assert.equal(data.name,name);assert.equal(data.eventSeq,seq);assert.equal(data.sides,20);assert(data.face>=1&&data.face<=20);assert(data.outcome&&data.description);
 assert.deepEqual(Object.keys(data).sort(),['description','eventSeq','face','name','outcome','sides']);
 assert(!snapshot(other,X,otherLive,0,1).events.some(e=>e.event==='maim-result'));
 cursor=seq;
}
let pending=drop(A);assert(!send(A,'maim-action',{action:'roll',pendingId:pending}).error);shared('Alice');
assert(send(A,'maim-action',{action:'roll',pendingId:pending}).error);
pending=drop(A);assert(send(DM,'dm-only-rolls',{enabled:true}).enabled);
assert(send(A,'maim-action',{action:'roll',pendingId:pending}).error);
assert(send(B,'maim-action',{action:'roll',id:A.client_id,pendingId:pending}).error);
assert(!send(DM,'maim-action',{action:'roll',id:A.client_id,pendingId:pending}).error);shared('DM for Alice');
assert(send(DM,'maim-action',{action:'roll',id:A.client_id,pendingId:pending}).error);
assert(send(DM,'dm-ghost',{enabled:true}).profile.ghost);
pending=drop(DM);assert(!send(DM,'maim-action',{action:'roll',pendingId:pending}).error);shared('Dungeon Master');
assert(!poll(B).players.some(p=>p.id===DM.client_id));
assert(!poll(B).events.some(e=>e.event==='maim-result'&&e.data.name==='Secret Host'));
const css=readFileSync(new URL('../client/style.css',import.meta.url),'utf8');
const index=selector=>Number(css.match(new RegExp(selector.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&')+'\\{[^}]*?z-index:(\\d+)'))?.[1]);
assert(index('#maim-reveal')>index('#board-shell[data-victory-presentation=true]'));
assert(index('#maim-reveal')>index('#level-celebration'));
assert(index('#maim-reveal')>index('#encounter-loot-reveal'));
console.log('PASS: one public Maim event for DM, rolling player and observer, including anonymous ghost DM; private profile and unrelated campaigns remain isolated; cinematic overlays other presentations.');
