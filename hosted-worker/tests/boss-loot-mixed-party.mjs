import assert from 'node:assert/strict';
import {freshRealm,realmEvent,snapshot} from '../worker/realm.js';
import {gearInfo,RARITIES,gearKey} from '../shared/equipment.js';
import {MONSTER_LOOT} from '../shared/monster-loot.js';
import {createEncounterFinishFlow,shouldReturnFromEncounter} from '../client/src/encounter-finish-flow.js';
const state=freshRealm(),live=new Set(['dm','p','q','r','outsider']),session=id=>({client_id:id,dm:id==='dm',host_id:'dm',campaign_id:'mixed-loot-fixture'});
let now=Date.now();const ev=(id,event,data)=>realmEvent(state,session(id),event,data,null,live,now+=1000);const view=(id,realm=state)=>snapshot(realm,session(id),live,0,10).board;
for(const id of live)assert(ev(id,'join',{name:id,race:0,className:'Fighter'}).changed);
const members=['p','q','r'],before=Object.fromEntries(members.map(id=>[id,{inventory:{...state.players[id].inventory},xp:state.players[id].xp,gold:state.players[id].gold}]));
const characters=members.map((ownerId,i)=>({id:ownerId,ownerId,type:'token',label:ownerId,hp:state.players[ownerId].hp,maxHp:state.players[ownerId].maxHp,ac:12,speed:30,x:.25+i*.15,y:.7}));
const foe={id:'boss',label:'Crystal construct',type:'token',x:.5,y:.35,hp:0,maxHp:150,ac:17,enemyPreset:'crystal',boss:true};
Object.assign(state.board,{active:true,round:2,turnSequence:5,activeTurn:'p',objects:[...characters,foe],turns:characters.map((x,i)=>({id:x.id,initiative:20-i})),encounter:{phase:'active',id:'boss-mixed',name:'Crystal guardian',battleTerrain:'cave',difficulty:9,actualDifficulty:9,members,tokenIds:[...characters,foe].map(x=>x.id),enemies:[{name:foe.label,preset:'crystal',hp:150,ac:17,attack:6,damage:4,die:10,range:5,speed:25}]}});
const sessionsStorage=new Map();
function flow(id){const key='mixed:'+id;return createEncounterFinishFlow({now:()=>now,knownItem:k=>!!gearInfo(k),load:()=>JSON.parse(sessionsStorage.get(key)||'null'),save:(_,v)=>sessionsStorage.set(key,JSON.stringify(v))})}
for(const id of members){const f=flow(id),active={...view(id).encounter,joined:true};assert.equal(f.observe({realmId:'mixed',playerId:id,encounter:active}),null);assert.equal(f.announcement(active).kind,'announce');if(id!=='q')f.dismiss(active.id)}
// Exact roll sequence with actual production rollInt: p wins Epic item 1;
// q wins Legendary item 4; r rolls over 50 and gets nothing. No legacy
// extra Legendary roll may be performed, even for this very difficult boss.
const words=[0,1,0,0,0,3,50];let at=0;const orig=crypto.getRandomValues;
crypto.getRandomValues=arr=>{assert.equal(arr.length,1);assert(at<words.length,'unexpected extra loot roll');arr[0]=words[at++];return arr};
try{assert(ev('dm','encounter',{action:'end',data:{id:'boss-mixed',finish:'award'}}).changed);assert.equal(at,words.length);assert(ev('dm','encounter',{action:'end',data:{id:'boss-mixed',finish:'award'}}).ack.error);assert.equal(at,words.length)}finally{crypto.getRandomValues=orig}
const expected={p:[gearKey(MONSTER_LOOT.crystal[0],'epic')],q:[gearKey(MONSTER_LOOT.crystal[3],'mythic')],r:[]};
assert.equal(RARITIES[gearInfo(expected.q[0]).rarity].label,'Legendary');
const restored=JSON.parse(JSON.stringify(state));
for(const id of members){
 const b=view(id,restored),receipt=b.completedVictory;
 assert.deepEqual(receipt.gear,expected[id]);assert.equal(receipt.report.party.filter(row=>row.gear?.length).length,expected[id].length?1:0);assert(receipt.report.party.every(row=>row.id===id||row.gear===undefined));
 const newItems=Object.keys(state.players[id].inventory).filter(k=>(state.players[id].inventory[k]||0)>(before[id].inventory[k]||0));assert.deepEqual(newItems,expected[id]);for(const k of expected[id])assert.equal(state.players[id].inventory[k],1);
 const me=receipt.report.party.find(row=>row.id===id);assert.equal(state.players[id].xp,before[id].xp+me.xp);assert.equal(state.players[id].gold,before[id].gold+me.gold);
 const input={realmId:'mixed',playerId:id,encounter:b.encounter,completed:receipt};const f=flow(id);let phase=f.observe(input);
 if(id==='q'){assert.equal(phase.kind,'announce');phase=f.dismiss(receipt.id)}
 if(expected[id].length){assert.equal(phase.kind,'loot');assert.equal(phase.item,expected[id][0]);const reconnected=flow(id);assert.equal(reconnected.observe(input).item,expected[id][0]);phase=reconnected.advance(receipt.id,0);assert.equal(phase.kind,'stats');reconnected.finish(receipt.id);assert.equal(reconnected.observe(input),null)}
 else {assert.equal(phase.kind,'stats');f.finish(receipt.id);assert.equal(f.observe(input),null)}
 assert.equal(view(id,restored).completedVictory.playerId,id);
}
assert.equal(view('outsider',restored).completedVictory,null);assert.deepEqual(view('dm',restored).completedVictory.gear,[]);
assert(shouldReturnFromEncounter({open:true,previousPhase:'active',nextPhase:'idle',presentation:null}));
console.log('PASS exact mixed party Epic/Legendary/no drop, one award each, no legacy roll, private persisted receipt, reconnect before reveal, correct final return gate.');
