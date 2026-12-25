import assert from 'node:assert/strict';
import {validateTrigger,sceneLocation,scenePresentation,triggerTransition} from '../shared/event-triggers.js';
const world={zones:[{id:'bay',name:'Bay',buildings:[{id:'inn',name:'Inn'}]}],explorers:{room:{active:true,zone:'bay',room:'inn'},outside:{active:true,zone:'bay',room:null},left:{active:false,zone:'bay',room:'inn'}}};
const players=Object.fromEntries(['dm','room','outside','left','ghost','offline','board'].map(id=>[id,{id,name:id,zone:'emberhaven',hp:10,...(id==='ghost'?{ghost:true}:{})}]));
const board={objects:[],explorers:{board:{}}},online=new Set(['dm','room','outside','left','ghost','board']);
const store={customWorld:world,triggers:[]},create=(kind,zone,extra={})=>({kind,name:'Scene',message:'A fog falls',scope:'location',zone,...extra});
let serial=0;
const run=(action,data,dm=true)=>triggerTransition(store,board,players,'dm',dm,online,action,data,()=>String(++serial),()=>10,10000);
assert.equal(sceneLocation(store,board,players.room),'custom:bay:inn');assert.equal(sceneLocation(store,board,players.outside),'custom:bay');assert.equal(sceneLocation(store,board,players.left),'emberhaven');assert.equal(sceneLocation(store,board,players.board),null);
assert(validateTrigger(create('dialogue','custom:bay:missing'),world).error);
assert(validateTrigger(create('dialogue','custom:bay',{tone:'unknown'}),world).error);
assert(validateTrigger(create('dialogue','custom:bay',{duration:1000}),world).error);
assert.deepEqual(scenePresentation({}),{tone:'auto',duration:6});
assert(run('save',{trigger:create('dialogue','custom:bay')},false).error);
for(const [zone,expected] of [['custom:bay:inn','room'],['custom:bay','outside'],['emberhaven','left']]){
 const saved=run('save',{trigger:create('dialogue',zone,{tone:'mystery',duration:10})}).triggers.at(-1);
 const r=run('fire',{id:saved.id,confirm:true});assert.deepEqual(r.effects,[{playerId:expected,damage:0,absorbed:0}]);assert.deepEqual(scenePresentation(r.cue),{tone:'mystery',duration:10});
}
const trap=run('save',{trigger:create('trap','custom:bay:inn',{damage:3,once:true,tone:'danger',duration:14})}).triggers.at(-1);
const fired=run('fire',{id:trap.id,confirm:true});assert.equal(fired.effects[0].damage,3);assert.equal(players.room.hp,7);assert.equal(players.outside.hp,10);assert(run('fire',{id:trap.id,confirm:true}).error);
players.room.tempHp=2;const wardedTrap=run('save',{trigger:create('trap','custom:bay:inn',{damage:3,once:true})}).triggers.at(-1);const warded=run('fire',{id:wardedTrap.id,confirm:true});assert.deepEqual(warded.effects,[{playerId:'room',damage:1,absorbed:2}]);assert.equal(players.room.tempHp,0);assert.equal(players.room.hp,6);
const stale=run('save',{trigger:create('dialogue','custom:bay:inn')}).triggers.at(-1);store.customWorld=null;assert(run('fire',{id:stale.id,confirm:true}).error);
console.log('PASS: exact custom room/zone, actual world location, ghost/offline filtering, board isolation, tone limits, old defaults, single trap and removed location.');
