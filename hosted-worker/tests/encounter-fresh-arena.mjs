import assert from 'node:assert/strict';
import {freshRealm,realmEvent,snapshot} from '../worker/realm.js';
const s=freshRealm(),live=new Set(['dm','p']),session=id=>({client_id:id,dm:id==='dm',host_id:'dm',campaign_id:'arena-reset-test'});let now=Date.now();
const ev=(id,event,data)=>realmEvent(s,session(id),event,data,null,live,now+=1000);
const up=o=>ev('dm','board-update',{action:'upsert',object:o});
for(const id of live)assert(ev(id,'join',{name:id,className:'Fighter',race:0}).changed);
const base=[{type:'npc',id:'permanent-npc',label:'Town guardian',x:.2,y:.2},{type:'building',id:'permanent-house',label:'Town home',x:.3,y:.2,x2:.4,y2:.3},{type:'marker',id:'private-note',label:'private world clue',hidden:true,x:.3,y:.7}];
for(const o of base)assert(up(o).changed);
const before=JSON.parse(JSON.stringify(s.board.objects));
const draft=(terrain,name)=>({name,terrain,difficulty:4,partyScale:false,enemies:[{preset:'guardian',name:'Trial foe',hp:30,ac:12,attack:2,damage:1,die:6,range:5,speed:30}]});
function begin(terrain,name){
 const d=draft(terrain,name);assert(ev('dm','encounter',{action:'save-queue',data:{draft:d,includeHost:true}}).changed);
 const id=s.board.encounter.id;assert(ev('dm','encounter',{action:'begin',data:{id,tuning:d}}).changed);return id;
}
const first=begin('cave','Crystal fight');
assert(s.board.objects.every(o=>o.type==='token'));
const player=s.board.objects.find(o=>o.ownerId==='p'),enemy=s.board.objects.find(o=>!o.ownerId);assert(player&&enemy);
assert(up({id:'arena-npc',type:'npc',label:'Arena helper',x:.15,y:.3}).changed);
assert(up({id:'arena-building',type:'building',label:'Arena ruin',x:.25,y:.3,x2:.4,y2:.4}).changed);
assert(ev('p','board-update',{action:'upsert',object:{id:'bad',type:'npc',x:.3,y:.3}}).ack.error);
assert(ev('dm','board-update',{action:'delete',id:player.id}).ack.error);assert(up({...player,type:'npc'}).ack.error);
assert(ev('dm','board-update',{action:'delete',id:'arena-npc'}).changed);
assert(up({id:'arena-npc',type:'npc',x:.15,y:.3}).changed);
assert(ev('dm','board-update',{action:'token-stats',id:player.id,hp:3,maxHp:player.maxHp,ac:player.ac,speed:player.speed}).changed);
assert.equal(s.players.p.hp,3);
const playerView=snapshot(s,session('p'),live,0,1);assert(!JSON.stringify(playerView.board).includes('private world clue'));assert(!Object.hasOwn(playerView.board.encounter,'priorBoard'));assert(playerView.board.objects.some(o=>o.id==='arena-building'));
assert(ev('dm','encounter',{action:'end',data:{id:first}}).changed);assert.deepEqual(s.board.objects,before);assert.equal(s.players.p.hp,3);
const second=begin('snow','Snow fight');assert.equal(s.board.encounter.battleTerrain,'snow');assert(s.board.objects.every(o=>o.type==='token'));assert(!s.board.objects.some(o=>o.id===enemy.id));assert.equal(s.board.objects.find(o=>o.ownerId==='p').hp,3);
assert(ev('dm','encounter',{action:'end',data:{id:second}}).changed);assert.deepEqual(s.board.objects,before);
console.log('PASS fresh generated arena, actual DM NPC/building spawn/delete, new encounter no leftovers, private authored map restored and HP persists.');
// Delayed scenery edit from the completed crystal arena must not mutate the
// persistent campaign tabletop or a subsequent battle.
assert(ev('dm','board-update',{action:'upsert',encounterId:first,object:{id:'stale',type:'npc',x:.2,y:.2}}).ack.error);assert(!s.board.objects.some(o=>o.id==='stale'));
// Explicitly chosen imported map clones the authored terrain, but its stored
// character HP/position and scenery must not be overwritten by battle edits.
s.board.mapId='qa-upload';s.board.objects.push({type:'token',id:'authored-pal',label:'Pal',ownerId:'p',x:.15,y:.8,hp:1,maxHp:20,ac:19,speed:30,hidden:false,size:.05});
assert.equal(snapshot(s,session('dm'),live,0,1).map,'/api/map/qa-upload');
const authored=JSON.parse(JSON.stringify(s.board.objects)),manualDraft=draft('map','Authored layout');
assert(ev('dm','encounter',{action:'save-queue',data:{draft:manualDraft,includeHost:true}}).changed);
let projected=snapshot(s,session('dm'),live,0,1).board.encounter;
assert.notDeepEqual(projected.party,projected.mapParty);
assert(projected.mapParty.some(p=>p.ac===19));assert(!projected.party.some(p=>p.ac===19));assert.equal(snapshot(s,session('p'),live,0,1).board.encounter.mapParty,undefined);
const mapFight=s.board.encounter.id;assert(ev('dm','encounter',{action:'begin',data:{id:mapFight,tuning:manualDraft}}).changed);
assert.equal(s.board.encounter.battleTerrain,'map');assert.equal(snapshot(s,session('p'),live,0,1).map,'/api/map/qa-upload');assert(s.board.objects.some(o=>o.id==='permanent-house'));
assert.equal(s.board.objects.find(o=>o.id==='authored-pal').hp,3);
assert(ev('dm','board-update',{action:'token-stats',id:'authored-pal',hp:2,maxHp:11,ac:19,speed:30}).changed);assert.equal(s.players.p.hp,2);
assert(ev('dm','encounter',{action:'end',data:{id:mapFight}}).changed);
assert.deepEqual(s.board.objects,authored);assert.equal(s.players.p.hp,2);
console.log('PASS explicit uploaded-map copy preserves prior authored scenery/token data, correct preview AC, and current campaign character wounds on restore.');
// A delayed combat token edit from an imported arena must not change the
// identically named permanent token when an encounter ends.
const afterMap=JSON.parse(JSON.stringify(s.board.objects));
assert(ev('dm','board-update',{action:'token-stats',encounterId:mapFight,id:'authored-pal',hp:0,maxHp:20,ac:19,speed:30}).ack.error);
assert(ev('dm','board-update',{action:'token-conditions',encounterId:mapFight,id:'authored-pal',conditions:['Poisoned'],conditionExpiries:{}}).ack.error);
assert.deepEqual(s.board.objects,afterMap);
// Existing non-participant exploration is paused, not altered by arena
// scenery edits. A legacy client cannot enter, walk or interact in the arena.
s.board.active=true;
const visitor={id:'offline-visitor',name:'Visitor',race:0,x:.5,y:.28,inside:'permanent-house',at:now,moving:false,facing:'up'};
s.board.explorers[visitor.id]=structuredClone(visitor);
const third=begin('desert','Third trial');assert.equal(snapshot(s,session('dm'),live,0,1).map,null);assert.equal(snapshot(s,session('p'),live,0,1).map,null);assert.equal(s.board.mapId,'qa-upload');
assert(up({id:'desert-pavilion',type:'building',x:.2,y:.2,x2:.3,y2:.3}).changed);
assert.deepEqual(s.board.explorers[visitor.id],visitor);
for(const event of ['board-enter','board-walk','board-door','board-npc','board-service'])assert.match(ev('p',event,{x:.5,y:.5,id:'desert-pavilion'}).ack.error,/Finish the encounter before exploring/,event);
assert(ev('dm','encounter',{action:'end',data:{id:third}}).changed);
assert.deepEqual(s.board.explorers[visitor.id],visitor);assert.equal(snapshot(s,session('dm'),live,0,1).map,'/api/map/qa-upload');
console.log('PASS delayed edits to reused authored tokens rejected, permanent tabletop visitors preserved across fresh arena, legacy exploration blocked during combat.');
