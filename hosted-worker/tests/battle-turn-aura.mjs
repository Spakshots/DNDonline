import assert from 'node:assert/strict';
import {activeTurnAura,paintTurnAura} from '../client/src/battle-turn-aura.js';
const actor={id:'a',type:'token',ownerId:'p',hp:12};
const enemy={id:'b',type:'token',hp:25};
const board={round:1,activeTurn:'a',encounter:{phase:'active',participants:['a','b']}};
assert(activeTurnAura(board,actor));assert(!activeTurnAura(board,enemy));assert(!activeTurnAura(board,{...actor,hidden:true}));assert(!activeTurnAura(board,{...actor,hp:0,deathStatus:'dead'}));assert(!activeTurnAura(board,actor,{exploring:true}));assert(!activeTurnAura({...board,encounter:{phase:'idle'}},actor));assert(activeTurnAura({...board,activeTurn:'b'},enemy));
function render(t,reduced,boss){const ops=[],stops=[];let depth=0;const c={save(){depth++},restore(){depth--},translate(...a){ops.push(a)},scale(...a){ops.push(a)},createRadialGradient(...a){ops.push(a);return{addColorStop:(...v)=>stops.push(v)}},fillRect(...a){ops.push(a)}};
paintTurnAura(c,100,200,boss?250:50,t,reduced,{boss});assert.equal(depth,0);assert.equal(stops.length,4);assert.match(stops.at(-1)[1],/,0\)$/);assert.equal(ops.at(-1).join(','),'-1,-1,2,2');return {ops,stops}}
assert.deepEqual(render(10,true,false),render(5000,true,false));assert.notDeepEqual(render(10,false,false),render(500,false,false));assert.notDeepEqual(render(10,true,false).ops,render(10,true,true).ops);
console.log('PASS one warm active-token aura only, correct boss scale, no border/ring, no hidden or defeated actors, reduced motion stable.');
