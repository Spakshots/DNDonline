import assert from 'node:assert/strict';
import {archiveVictory,CHRONICLE_LIMIT} from '../shared/battle-chronicle.js';
import {freshRealm,realmEvent,snapshot,publicPlayer,privateProfile} from '../worker/realm.js';
import {inspectionRevision,inspectionStructureKey} from '../shared/inspection-revision.js';
import {sheetStaticKey} from '../client/src/sheet-view-state.js';
const s=freshRealm(),now=Date.now(),live=new Set(['dm','a','b']),session=id=>({client_id:id,dm:id==='dm',host_id:'dm',campaign_id:'chronicle-qa'});
const event=(id,n,d,at=now)=>realmEvent(s,session(id),n,d,null,live,at);
for(const id of ['dm','a','b','out']){assert(event(id,'join',{name:id,race:0,className:'Fighter'}).changed)}
const originalRevision=inspectionRevision(s.players.a),originalStructure=inspectionStructureKey(s.players.a);
const draft={name:'Ruin trial',siteId:'emberhaven',difficulty:5,partyScale:false,rewards:{xp:25,gold:7,loot:false},enemies:[{preset:'wolf',name:'Wolf',hp:10,ac:8,attack:1,die:4,damage:0,range:5,speed:30}]};
function start(){const queued=event('dm','encounter',{action:'save-queue',data:{draft,includeHost:false}});assert(queued.changed,queued.ack.error);const e=s.board.encounter;const begun=event('dm','encounter',{action:'begin',data:{id:e.id,tuning:{...e}}});assert(begun.changed,begun.ack.error);return e.id}
function defeat(){const o=s.board.objects.find(o=>s.board.encounter.tokenIds.includes(o.id)&&!o.ownerId);const r=event('dm','board-update',{action:'token-stats',id:o.id,hp:0,maxHp:o.maxHp,ac:o.ac,speed:o.speed,condition:'None'});assert(r.changed,r.ack.error)}
let id=start();assert(event('a','encounter',{action:'victory',data:{id}}).ack.error);assert(event('dm','encounter',{action:'victory',data:{id}}).ack.error);
defeat();assert(!s.players.a.battleChronicle);assert(event('dm','encounter',{action:'victory',data:{id}}).changed);const first=s.players.a.battleChronicle[0];
assert.equal(first.name,'Ruin trial');assert.equal(first.xp,25);assert.equal(first.gold,7);assert.equal(first.claimed,true);assert.equal(first.partySize,2);assert.equal(first.id,id);assert(!Object.hasOwn(first,'party'));assert(!s.players.out.battleChronicle);assert(!s.players.dm.battleChronicle);
assert.equal(publicPlayer(s.players.a).battleChronicle,undefined);assert.equal(snapshot(s,session('b'),live,0,1).profile.battleChronicle[0].id,id);
assert(event('dm','encounter',{action:'victory',data:{id}}).ack.error);assert(event('dm','encounter',{action:'end',data:{id}}).changed);assert.equal(s.players.a.battleChronicle.length,1);assert.equal(s.players.a.battleChronicle[0].xp,25);
id=start();defeat();assert(event('dm','encounter',{action:'end',data:{id}}).changed);assert.equal(s.players.a.battleChronicle.length,2);assert.equal(s.players.a.battleChronicle[0].claimed,false);assert.equal(s.players.a.battleChronicle[0].xp,undefined);
id=start();assert(event('dm','encounter',{action:'end',data:{id}}).changed);assert.equal(s.players.a.battleChronicle.length,2);
// The new finish dialog lets a host atomically award the configured reward and
// return to the realm. Explicit skip preserves the old DM-controlled behavior.
id=start();assert(event('dm','encounter',{action:'end',data:{id,finish:'award'}}).ack.error);assert.equal(s.board.encounter.id,id);
defeat();const before={xp:s.players.a.xp,gold:s.players.a.gold,events:s.seq,history:s.players.a.battleChronicle.length};
assert(event('a','encounter',{action:'end',data:{id,finish:'award'}}).ack.error);
assert(event('dm','encounter',{action:'end',data:{id,finish:'plain'}}).ack.error);
assert.equal(s.board.encounter.id,id);assert.equal(s.players.a.xp,before.xp);
assert(event('dm','encounter',{action:'end',data:{id,finish:'award'}}).changed);
assert.equal(s.board.encounter,undefined);assert.equal(s.players.a.xp,before.xp+25);assert.equal(s.players.a.gold,before.gold+7);
const entry=s.players.a.battleChronicle[0];assert.equal(entry.claimed,true);assert.equal(entry.xp,25);assert.equal(entry.gold,7);assert.equal(entry.id,id);
assert.equal(s.players.a.battleChronicle.length,before.history+1);
assert.equal(snapshot(s,session('a'),live,before.events,1).events.filter(x=>x.event==='encounter-reward').length,1);
assert.equal(snapshot(s,session('out'),live,before.events,1).events.filter(x=>x.event==='encounter-reward').length,0);
assert(event('dm','encounter',{action:'end',data:{id,finish:'award'}}).ack.error);assert.equal(s.players.a.xp,before.xp+25);
id=start();defeat();const beforeSkip=s.players.a.xp;assert(event('dm','encounter',{action:'end',data:{id,finish:'skip'}}).changed);assert.equal(s.players.a.xp,beforeSkip);assert.equal(s.players.a.battleChronicle[0].claimed,false);
id=start();defeat();assert(event('dm','encounter',{action:'victory',data:{id}}).changed);const afterClaim=s.players.a.xp;
assert(event('dm','encounter',{action:'end',data:{id,finish:'skip'}}).ack.error);
assert(event('dm','encounter',{action:'end',data:{id,finish:'award'}}).changed);assert.equal(s.players.a.xp,afterClaim);
console.log('PASS award-and-end atomically issues one private reward and claimed chronicle, explicit skip, stale plain end and duplicate requests guarded.');

const ghost={id:'g',ghost:true};assert.deepEqual(archiveVictory({id:'ghost',party:[{id:'g'}],name:'Ghost'},{g:ghost},now),[]);assert.equal(ghost.battleChronicle,undefined);
const p={id:'p'},base={name:'Trial',rating:5,rounds:1,party:[{id:'p',damage:9,healing:4,notes:'secret'},{id:'out',damage:3}],claimed:false};
for(let i=0;i<CHRONICLE_LIMIT+3;i++)archiveVictory({...base,id:'r'+i},{p},now+i);
assert.equal(p.battleChronicle.length,CHRONICLE_LIMIT);assert.equal(p.battleChronicle[0].damage,9);assert.equal(p.battleChronicle[0].healing,4);assert.equal(p.battleChronicle[0].notes,undefined);assert.deepEqual(archiveVictory({...base,id:p.battleChronicle[0].id},{p},now),[]);
const revised={...s.players.a,xp:0,gold:15};assert.notEqual(inspectionRevision(revised),originalRevision);assert.equal(inspectionStructureKey(revised),originalStructure);
// Compare the same profile before and after journal archive, regardless of reward changes.
const profile=privateProfile(s.players.a),without={...profile};delete without.battleChronicle;
assert.equal(sheetStaticKey(profile,{},false,false),sheetStaticKey(without,{},false,false));
console.log('PASS server-verified final victory chronicle, awarded and unclaimed exits, no defeat/abandon entry, no duplicate award, party/ghost privacy, bounded history and live sheet isolation.');
