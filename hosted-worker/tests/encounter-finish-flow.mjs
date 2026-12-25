import assert from 'node:assert/strict';
import {createEncounterFinishFlow,shouldReturnFromEncounter} from '../client/src/encounter-finish-flow.js';
import {victoryTheme} from '../client/src/victory-theme.js';
import {gearInfo} from '../shared/equipment.js';
import {freshRealm,realmEvent,snapshot} from '../worker/realm.js';
const saved=new Map(),time=Date.now(),make=()=>createEncounterFinishFlow({now:()=>time,load:k=>JSON.parse(saved.get(k)||'null'),save:(k,v)=>saved.set(k,JSON.stringify(v)),knownItem:k=>!!gearInfo(k)});
const own={realmId:'r',playerId:'p'},active={phase:'active',id:'enc',name:'Crystal',terrain:'cave',joined:true,won:true};
const receipt={id:'enc',playerId:'p',at:time,terrain:'cave',gear:['Dagger:rare','Dagger:rare','Longsword:epic','forged-garbage'],report:{id:'enc',name:'Crystal',terrain:'cave',party:[]}};
const finished={...own,encounter:{phase:'idle'},completed:receipt};
let f=make();
assert.equal(f.observe(finished),null,'fresh tab does not replay history');
assert.equal(f.observe({...own,encounter:active}),null);
assert.equal(f.announcement(active).kind,'announce');
assert.equal(f.observe(finished).kind,'announce','announcement precedes loot when DM ends before player dismisses');
let v=f.dismiss('enc');assert.equal(v.kind,'loot');assert.equal(v.item,'Dagger:rare');assert.equal(v.count,3);
v=f.advance('enc',0);assert.equal(v.index,1);assert.equal(v.item,'Dagger:rare','same key in two earned drops must appear twice, not be accidentally deduplicated');
assert.equal(f.advance('enc',0).index,1,'same click is not accepted twice');
f=make();v=f.observe(finished);assert.equal(v.index,1,'reconnect/reload resumes next unrevealed actual award');
v=f.advance('enc',1);assert.equal(v.item,'Longsword:epic');
v=f.advance('enc',2);assert.equal(v.kind,'stats');assert.equal(v.report.name,'Crystal');f.finish('enc');assert.equal(f.observe(finished),null);assert.equal(make().observe(finished),null);
const empty={...receipt,id:'zero',gear:[],report:{...receipt.report,id:'zero'}},emptyActive={...active,id:'zero'};
f.observe({...own,encounter:emptyActive});f.dismiss('zero');
assert.equal(f.observe({...own,encounter:{phase:'idle'},completed:empty}).kind,'stats','no loot skips directly to victory stats');f.finish('zero');
f.observe({...own,encounter:{...active,id:'stale'}});assert.equal(f.observe({...own,encounter:{phase:'idle'},completed:{...receipt,id:'stale',playerId:'other'}}),null);
assert.equal(f.observe({...own,encounter:{phase:'idle'},completed:{...receipt,id:'stale',at:time-31*60*1000}}),null);
assert.equal(f.observe({...own,encounter:{...active,id:'new'}}),null);assert.equal(f.observe(finished),null,'old completion cannot replace new encounter');
assert.equal(f.observe({...own,playerId:'other',encounter:{phase:'idle'},completed:receipt}),null);
const palettes=['cave','snow','desert','forest','jungle','swamp','coast','city','ruins','storm','map'].map(victoryTheme);assert.equal(new Set(palettes.map(x=>x.accent)).size,palettes.length);
const lum=h=>{const q=h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*q[0]+.7152*q[1]+.0722*q[2]};
for(const p of palettes)for(const bg of [p.top,p.bottom])assert((lum(p.accent)+.05)/(lum(bg)+.05)>=4.5);
console.log('PASS announcement → personal items (including identical drops) → stats → completion; no loot skips; same-tab reconnect, stale, other player and new arena safe; 11 distinct WCAG-contrast palettes.');
// Exercise the actual server receipt using both atomic award/end and a prior
// standalone award. Contents must come from the exact granted inventory rows.
const s=freshRealm(),live=new Set(['dm','p','q','outsider']),session=id=>({client_id:id,dm:id==='dm',host_id:'dm',campaign_id:'receipt-fixture'});let now=Date.now();
const ev=(id,n,d)=>realmEvent(s,session(id),n,d,null,live,now+=1000),view=id=>snapshot(s,session(id),live,0,10).board;
for(const id of live)assert(ev(id,'join',{name:id,race:0,className:'Fighter'}).changed);
function arena(id){
 const tokens=['p','q'].map(ownerId=>({id:ownerId,ownerId,type:'token',label:ownerId,hp:s.players[ownerId].hp,maxHp:s.players[ownerId].maxHp,ac:12,speed:30,x:.25,y:.6}));
 const enemies=['wolf','boar'].map((preset,i)=>({id:'foe'+i,label:preset,type:'token',x:.6,y:.3,hp:0,maxHp:20,ac:11,enemyPreset:preset}));
 Object.assign(s.board,{active:true,round:1,turnSequence:1,activeTurn:'p',objects:[...tokens,...enemies],turns:[{id:'p',initiative:20},{id:'q',initiative:10}],encounter:{phase:'active',id,name:'Crystal encounter',battleTerrain:'cave',difficulty:9,actualDifficulty:9,members:['p','q'],tokenIds:[...tokens,...enemies].map(x=>x.id),enemies:enemies.map(e=>({name:e.label,preset:e.enemyPreset,hp:20,ac:11,attack:4,damage:4,die:6,range:5,speed:30}))}});
}
const original=crypto.getRandomValues;crypto.getRandomValues=arr=>{arr.fill(0);return arr};
try{
 arena('one');assert.equal(view('p').encounter.report.terrain,'cave');assert.equal(view('p').completedVictory,null);
 assert(ev('dm','encounter',{action:'end',data:{id:'one',finish:'award'}}).changed);
 for(const id of ['p','q']){
  const receipt=view(id).completedVictory,events=snapshot(s,session(id),live,0,10).events.filter(e=>e.event==='encounter-reward');
  assert.equal(receipt.playerId,id);assert.equal(receipt.terrain,'cave');assert.equal(receipt.report.terrain,'cave');assert.deepEqual(receipt.gear,events.at(-1).data.gearItems);assert(receipt.gear.length>=1);
  assert.equal(receipt.report.party.find(x=>x.id!==id).gear,undefined);assert(receipt.gear.every(key=>s.players[id].inventory[key]>0));
  const savedRealm=JSON.parse(JSON.stringify(s));assert.deepEqual(snapshot(savedRealm,session(id),live,0,10).board.completedVictory,receipt);
 }
 assert.equal(view('outsider').completedVictory,null);const observer=view('dm').completedVictory;assert.equal(observer.playerId,'dm');assert.deepEqual(observer.gear,[]);assert(observer.report.party.every(x=>!x.gear));
 assert(ev('dm','encounter',{action:'end',data:{id:'one',finish:'award'}}).ack.error);
 arena('two');assert.equal(view('p').completedVictory,null);assert(ev('dm','encounter',{action:'victory',data:{id:'two'}}).changed);
 assert.equal(view('p').completedVictory,null);assert(ev('dm','encounter',{action:'end',data:{id:'two',finish:'plain'}}).changed);
 assert.deepEqual(view('p').completedVictory.gear,snapshot(s,session('p'),live,0,10).events.filter(e=>e.event==='encounter-reward').at(-1).data.gearItems);
 arena('three');assert(ev('dm','encounter',{action:'end',data:{id:'three',finish:'skip'}}).changed);assert.deepEqual(view('p').completedVictory.gear,[]);assert.equal(view('p').completedVictory.report.claimed,false);
}finally{crypto.getRandomValues=original}
console.log('PASS real realm award/end and earlier award receipt, only member-owned items, persisted reconnect, no repeat grant, skip yields empty receipt.');

assert(shouldReturnFromEncounter({open:true,previousPhase:'active',nextPhase:'idle'}));
assert(shouldReturnFromEncounter({open:true,previousPhase:'joining',nextPhase:'idle'}));
assert(!shouldReturnFromEncounter({open:true,previousPhase:'active',nextPhase:'idle',presentation:{kind:'stats'}}));
assert(!shouldReturnFromEncounter({open:true,previousPhase:'idle',nextPhase:'idle'}));
assert(!shouldReturnFromEncounter({open:false,previousPhase:'active',nextPhase:'idle'}));
console.log('PASS return closes restored board for cancelled/nonwinner exits, holds final victory stats and leaves explicitly opened idle planning table intact.');
const {victoryAnnouncementChoice}=await import('../client/src/encounter-finish-flow.js');
const confirmed={host:true,active:true,ready:true,id:'same',encounterId:'same'};
assert.equal(victoryAnnouncementChoice('award',confirmed),'award');
assert.equal(victoryAnnouncementChoice('review',confirmed),'review');
assert.equal(victoryAnnouncementChoice('continue',confirmed),'review');
assert.equal(victoryAnnouncementChoice('award',{...confirmed,id:'stale'}),'review');
assert.equal(victoryAnnouncementChoice('award',{...confirmed,ready:false}),'review');
assert.equal(victoryAnnouncementChoice('continue',{...confirmed,host:false}),'wait');
assert.equal(victoryAnnouncementChoice('award',{...confirmed,host:false}),'wait');
assert.equal(victoryAnnouncementChoice('award',{...confirmed,receipt:true}),'continue');
console.log('PASS direct host award requires explicit matching live victory; review, waiting and stale receipt cannot award.');
