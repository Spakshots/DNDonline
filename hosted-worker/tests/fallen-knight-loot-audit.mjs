import assert from 'node:assert/strict';
import {ENEMY_PRESETS,encounterRewards,rollEncounterGear} from '../shared/encounter.js';
import {MONSTER_LOOT,monsterLootFor} from '../shared/monster-loot.js';
import {gearInfo,shopGear} from '../shared/equipment.js';
import {freshRealm,realmEvent,snapshot} from '../worker/realm.js';
import {createEncounterFinishFlow} from '../client/src/encounter-finish-flow.js';
const names=monsterLootFor('knight');
assert.deepEqual(names,['Fallen Crown Longsword','Oathbreaker Shield','Blackened Knight Plate']);
assert.deepEqual(new Set(names.map(name=>gearInfo(name+':epic').slot)),new Set(['weapon','shield','armor']));
for(const name of names){
 for(const other of Object.keys(MONSTER_LOOT).filter(k=>k!=='knight'))assert(!monsterLootFor(other).includes(name));
 assert(!shopGear().some(row=>row.name===name));
}
function draft(name='Fallen knight',loot=true){return {name,terrain:'city',difficulty:5,partyScale:false,rewards:{xp:null,gold:null,loot},enemies:[{preset:'knight',...ENEMY_PRESETS.knight}]}}
const e=draft();
assert.equal(encounterRewards(e).dropChance,50);assert.equal(encounterRewards(e).legendaryChance,12.5);
let buckets={none:0,epic:0,mythic:0},items={};
for(let chance=1;chance<=100;chance++)for(let rarity=1;rarity<=4;rarity++)for(let selection=1;selection<=3;selection++){
 const p={inventory:{}},values=[chance,rarity,selection];
 const got=rollEncounterGear(e,p,sides=>{const v=values.shift();assert(v>=1&&v<=sides);return v});
 assert.equal(got.length,chance<=50?1:0);
 if(!got.length){buckets.none++;continue}
 const gear=gearInfo(got[0]);assert(gear&&gear.monsterPreset==='knight');assert.equal(p.inventory[got[0]],1);
 buckets[gear.rarity]++;items[got[0]]=(items[got[0]]||0)+1;
}
assert.deepEqual(buckets,{none:600,epic:450,mythic:150});assert.deepEqual(Object.values(items).sort((a,b)=>a-b),[50,50,50,150,150,150]);
// Real persisted realm state and player UI completion for repeated actual encounters.
const s=freshRealm(),live=new Set(['dm','p']),session=id=>({client_id:id,dm:id==='dm',host_id:'dm',campaign_id:'knight-audit'});
let now=Date.now();const ev=(id,event,data)=>realmEvent(s,session(id),event,data,null,live,now+=1000),view=id=>snapshot(s,session(id),live,0,10).board;
for(const id of live)assert(ev(id,'join',{name:id,race:0,className:'Fighter'}).changed);
const f=createEncounterFinishFlow({now:()=>now,knownItem:k=>!!gearInfo(k)});
const observe=()=>{const board=view('p');return f.observe({realmId:'audit',playerId:'p',encounter:board.encounter,completed:board.completedVictory})};
function begin(d){
 assert(ev('dm','encounter',{action:'save-queue',data:{draft:d,includeHost:false}}).changed);
 const queued=s.board.encounter;assert(queued.rally.required.includes('p'));assert(!queued.rally.required.includes('dm'));
 assert(ev('dm','encounter',{action:'begin',data:{id:queued.id,tuning:d}}).changed);
 assert.equal(observe(),null);for(const o of s.board.objects.filter(o=>o.enemyPreset))o.hp=0;
 assert.equal(view('p').encounter.report.name,'Fallen knight');
 return queued.id;
}
const original=crypto.getRandomValues;
function finish(id,choice,values=[]){
 crypto.getRandomValues=arr=>{assert(values.length,'Unexpected roll on completion');arr[0]=values.shift();return arr};
 try{const result=ev('dm','encounter',{action:'end',data:{id,finish:choice}});assert(result.changed,JSON.stringify(result.ack));assert.equal(values.length,0)}finally{crypto.getRandomValues=original}
 const receipt=view('p').completedVictory;assert.equal(receipt.id,id);assert.equal(observe().kind,'announce');
 const next=f.dismiss(id);assert.equal(next.kind,receipt.gear.length?'loot':'stats');
 if(receipt.gear.length){assert.equal(next.item,receipt.gear[0]);for(let i=0;i<receipt.gear.length;i++)f.advance(id,i)}
 assert.equal(f.view().kind,'stats');assert.equal(f.view().report.id,id);f.finish(id);
 const restored=JSON.parse(JSON.stringify(s));assert.deepEqual(snapshot(restored,session('p'),live,0,10).board.completedVictory,receipt);
 return receipt;
}
let missed=0,landed=0;
for(let i=0;i<20;i++){
 const id=begin(draft()),win=i%2===1,rarity=i%4===1?'epic':'mythic',index=i%3;
 const receipt=finish(id,'award',win?[49,rarity==='epic'?1:0,index]:[50]);
 assert.equal(receipt.report.claimed,true);
 if(win){landed++;assert.deepEqual(receipt.gear,[names[index]+':'+rarity]);assert(s.players.p.inventory[receipt.gear[0]]>0)}
 else{missed++;assert.deepEqual(receipt.gear,[])}
 const rewardEvents=snapshot(s,session('p'),live,0,10).events.filter(x=>x.event==='encounter-reward'&&x.data.encounterId===id);
 assert.equal(rewardEvents.length,1);assert.deepEqual(rewardEvents[0].data.gearItems||[],receipt.gear);
 assert.equal(view('dm').completedVictory.gear.length,0);assert(ev('dm','encounter',{action:'end',data:{id,finish:'award'}}).ack.error);
}
assert.equal(missed,10);assert.equal(landed,10);
const noLoot=begin(draft('Fallen knight',false));assert.equal(finish(noLoot,'award').gear.length,0);
const skip=begin(draft());assert.equal(finish(skip,'skip').report.claimed,false);
// Auto-loot remains enabled for reused prior normal wildlife/DM drafts.
const previousWildlife={...draft('Wildlife · Deer'),enemies:[{preset:'deer',...ENEMY_PRESETS.deer}]};
const reused={...previousWildlife,enemies:e.enemies};
const fromWild=begin(reused);assert.equal(finish(fromWild,'award',[0,0,2]).gear[0],names[2]+':mythic');
console.log('PASS 1,200 exhaustive drop outcomes: 50% nothing, 37.5% Epic, 12.5% Legendary; 3 exclusive valid knight items; 23 real repeated encounters prove correct inventory, reward events, own-item reveal, reload, skip/no-loot, reused wildlife draft.');
