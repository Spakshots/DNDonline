import assert from 'node:assert/strict';
import {freshRealm,realmEvent,snapshot} from '../worker/realm.js';
import {ENEMY_PRESETS,validateEncounter} from '../shared/encounter.js';
import {WILD_ANIMALS,wildlifeEncounterPreset} from '../shared/wildlife.js';
import {updatedSoloEncounterName} from '../client/src/encounter-title.js';
import {createEncounterFinishFlow} from '../client/src/encounter-finish-flow.js';
import {gearInfo} from '../shared/equipment.js';
const s=freshRealm(),live=new Set(['dm','p']),session=id=>({client_id:id,dm:id==='dm',host_id:'dm',campaign_id:'victory-consecutive-names'});
let now=Date.now();
const ev=(id,event,data)=>realmEvent(s,session(id),event,data,null,live,now+=1000),view=id=>snapshot(s,session(id),live,0,10).board;
for(const id of live)assert(ev(id,'join',{name:id,race:0,className:'Fighter'}).changed);
const draft=(preset,name,terrain)=>({name,terrain,difficulty:5,partyScale:false,enemies:[{preset,...ENEMY_PRESETS[preset]}]});
const deer=draft('deer','Wildlife · Deer','forest'),drake=draft('drake','Wildlife · Deer','storm');
assert.equal(updatedSoloEncounterName(deer.name,'Deer','Deer','Stormcliff drake','deer','drake'),'Stormcliff drake');
assert.equal(updatedSoloEncounterName('Battle of the Ridge','Deer','Deer','Stormcliff drake','deer','drake'),'Battle of the Ridge');
assert.equal(validateEncounter(deer).name,deer.name);
assert.equal(validateEncounter(drake).name,'Stormcliff drake','reused wildlife draft must not mislabel a different solo boss');
assert.equal(validateEncounter({...drake,name:'Battle of the Ridge'}).name,'Battle of the Ridge','authored titles preserved');
for(const animal of Object.values(WILD_ANIMALS)){
 const title='Wildlife · '+animal.name,preset=ENEMY_PRESETS[animal.preset];
 assert.equal(wildlifeEncounterPreset(title),animal.preset,title);
 assert.equal(validateEncounter(draft(animal.preset,title,'forest')).name,title,'keep generated title for '+animal.name);
 assert.equal(validateEncounter(draft('drake',title,'storm')).name,'Stormcliff drake','replace stale '+title);
 assert.equal(updatedSoloEncounterName(title,preset.name,preset.name,'Stormcliff drake',animal.preset,'drake'),'Stormcliff drake','client updates '+title);
 assert.equal(updatedSoloEncounterName(title,preset.name,preset.name,preset.name,animal.preset,animal.preset),title,'same preset preserves regional name '+title);
}
assert.equal(validateEncounter(draft('drake','Wildlife · Stormcliff drake','storm')).name,'Wildlife · Stormcliff drake','intentional custom heading preserved');
assert.equal(updatedSoloEncounterName('Wildlife · Forest Ambush','Deer','Deer','Stormcliff drake','deer','drake'),'Wildlife · Forest Ambush');
const saved=new Map(),make=()=>createEncounterFinishFlow({now:()=>now,load:k=>JSON.parse(saved.get(k)||'null'),save:(k,v)=>saved.set(k,JSON.stringify(v)),knownItem:k=>!!gearInfo(k)});
let f=make();
function observe(board=view('p')){return f.observe({realmId:'r',playerId:'p',encounter:board.encounter,completed:board.completedVictory})}
function queue(d){
 const result=ev('dm','encounter',{action:'save-queue',data:{draft:d,includeHost:true}});assert(result.changed,JSON.stringify(result.ack));
 const id=s.board.encounter.id;assert.equal(view('p').completedVictory,null);assert.equal(observe(),null);
 return id;
}
function begin(id,d){
 const result=ev('dm','encounter',{action:'begin',data:{id,tuning:d}});assert(result.changed,JSON.stringify(result.ack));assert.equal(observe(),null);
 for(const o of s.board.objects.filter(o=>o.enemyPreset))o.hp=0;
 return id;
}
function award(id){
 const result=ev('dm','encounter',{action:'end',data:{id,finish:'award'}});assert(result.changed,JSON.stringify(result.ack));return view('p').completedVictory;
}
const original=crypto.getRandomValues;crypto.getRandomValues=arr=>{arr.fill(0);return arr};
try{
 const first=begin(queue(deer),deer);assert.equal(f.announcement(view('p').encounter).name,'Wildlife · Deer');
 const receipt1=award(first);assert.equal(receipt1.id,first);assert.equal(receipt1.report.name,'Wildlife · Deer');assert.equal(observe().name,'Wildlife · Deer');assert(receipt1.gear.length>=1);
 const stage=f.dismiss(first);assert.equal(stage.kind,'loot');
 // Leave that reveal unfinished and start another fight: no stale popup survives.
 const second=queue(drake);assert.equal(f.view(),null);assert.equal(f.dismiss(first),null);
 begin(second,drake);assert.equal(f.announcement(view('p').encounter).name,'Stormcliff drake');
 const receipt2=award(second);assert.equal(receipt2.id,second);assert.equal(receipt2.report.name,'Stormcliff drake');assert.equal(observe().name,'Stormcliff drake');assert(receipt2.gear.length>=1);
 assert.equal(f.advance(first,0),null,'stale deer callback must not advance the drake reveal');
 f.dismiss(second);f=make();const stage2=observe();assert.equal(stage2.item,receipt2.gear[0]);assert.equal(stage2.id,second);
 for(let i=0;i<receipt2.gear.length;i++)f.advance(second,i);
 assert.equal(f.view().report.name,'Stormcliff drake');assert.equal(f.view().report.id,second);
 const restored=JSON.parse(JSON.stringify(s));assert.deepEqual(snapshot(restored,session('p'),live,0,10).board.completedVictory,receipt2);
 assert(receipt1.gear.every(key=>s.players.p.inventory[key]>0));assert(receipt2.gear.every(key=>s.players.p.inventory[key]>0));
 const third=queue({...deer,name:'Third encounter'});assert.equal(f.view(),null);
 assert(ev('dm','encounter',{action:'end',data:{id:third}}).changed);
 assert.equal(view('p').completedVictory,null,'cancelled queue does not resurrect previous receipt');assert.equal(observe(),null);
 // Inconsistent receipt identity must never render a different battle.
 const active={phase:'active',id:'new',joined:true,won:true};
 f.observe({realmId:'r',playerId:'p',encounter:active});
 assert.equal(f.observe({realmId:'r',playerId:'p',encounter:{phase:'idle'},completed:{...receipt2,id:'new'}}),null);
}finally{crypto.getRandomValues=original}
console.log('PASS consecutive real Deer/Stormcliff drake wins, generated title correction, distinct server receipts, stale report/callback isolation, reconnect, inventory, queued cancellation, authored names.');
