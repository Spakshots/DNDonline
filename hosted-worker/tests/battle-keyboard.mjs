import assert from 'node:assert/strict';
import {movementKey,allowsMovementKey,battleKeyboardStep,blocksBattleMovement,battleAbilityShortcut} from '../client/src/battle-keyboard.js';
const state={open:true,controlsVisible:true},event=(key,extra={})=>({key,target:{closest:()=>null},...extra});
for(const [k,v] of Object.entries({w:'ArrowUp',A:'ArrowLeft',s:'ArrowDown',D:'ArrowRight',ArrowUp:'ArrowUp',ArrowLeft:'ArrowLeft',ArrowDown:'ArrowDown',ArrowRight:'ArrowRight'})){
 assert.equal(movementKey(k),v);assert.equal(battleKeyboardStep(event(k),state),v);
}
assert.equal(movementKey('r'),null);
for(const blocked of ['repeat','defaultPrevented','ctrlKey','metaKey','altKey','isComposing'])assert.equal(battleKeyboardStep(event('w',{[blocked]:true}),state),null);
assert.equal(allowsMovementKey(event('w',{target:{closest:()=>({})}})),false);
for(const [key,value] of [['open',false],['controlsVisible',false],['exploring',true],['preview',true],['modal',true]])assert.equal(battleKeyboardStep(event('w'),{...state,[key]:value}),null);
for(const id of ['inventory-panel','sheet-panel'])assert.equal(blocksBattleMovement({id,hidden:false}),false);
for(const id of ['settings-panel','quick-attack-panel','dm-advanced-panel']){assert.equal(blocksBattleMovement({id,hidden:false}),true);assert.equal(blocksBattleMovement({id,hidden:true}),false);}
assert.equal(blocksBattleMovement({id:'quick-attack-panel',hidden:false,getClientRects:()=>[]}),false);
console.log('PASS: WASD and arrows map to one tactical step from the canvas or mini menus; keyboard repeat, text fields, modal editors, player preview, and non-owned/inactive turns are blocked.');

assert.equal(battleAbilityShortcut(event('1'),{...state,index:0}),0);
assert.equal(battleAbilityShortcut(event('2'),{...state,index:1}),1);
for(const f of ['modal','preview','exploring'])assert.equal(battleAbilityShortcut(event('1'),{...state,index:0,[f]:true}),null);
assert.equal(battleAbilityShortcut(event('1',{repeat:true}),{...state,index:0}),null);
assert.equal(battleAbilityShortcut(event('1',{target:{closest:sel=>sel.includes('#board-roll-log')?{}:null}}),{...state,index:0}),null);
assert.equal(battleKeyboardStep(event('ArrowDown',{target:{closest:sel=>sel.includes('#board-roll-log')?{}:null}}),state),null);
console.log('PASS: ability selection respects modal, journal and preview focus; journal scroll keys never move a player.');
