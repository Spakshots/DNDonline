import assert from 'node:assert/strict';
import {createBattleMotion} from '../client/src/battle-motion.js';
const m=createBattleMotion(),token=(x,y=.5,extra={})=>({id:'a',type:'token',x,y,...extra}),meta={grid:24,key:'battle-1'};
const at=(x,t,opts=meta,y=.5,extra={})=>m.visual([token(x,y,extra)],t,opts)[0];
assert.equal(at(.5,0).x,.5);
const goal=.5+1/24;
assert.equal(at(goal,100).x,.5);const partial=at(goal,175);
assert(partial.x>.5&&partial.x<goal);assert.equal(partial.facing,'right');assert(partial.moving);
assert(at(goal,200).x>partial.x);assert.equal(at(goal,400).x,goal);
const second=.5+2/24;assert.equal(at(second,410).x,goal);const before=at(second,450);const reverse=at(.5,450);assert.equal(reverse.x,before.x);assert.equal(reverse.facing,'left');assert(at(.5,510).x<before.x);assert.equal(at(.5,900).x,.5);
// A large relocation or blocked path is immediate, not a visible walk through a wall.
assert.equal(at(.95,910).x,.95);assert.equal(at(.91,920,{...meta,blocked:()=>true}).x,.91);
// Reduced motion, new encounters and hidden/revealed tokens clear stale positions.
assert.equal(at(.87,930,{...meta,reduced:true}).x,.87);
assert.equal(at(.5,940,{...meta,key:'battle-2'}).x,.5);
assert.equal(at(.6,950,{...meta,key:'battle-2'},.5,{hidden:true}).x,.6);
assert.equal(at(.5,960,{...meta,key:'battle-2'},.5,{hidden:false}).x,.5);
m.visual([],970,{...meta,key:'battle-2'});assert.equal(at(.7,980,{...meta,key:'battle-2'}).x,.7);
const other=createBattleMotion();const o=token(.2),copy={...o};assert.deepEqual(other.visual([o],0,meta)[0],o);other.visual([token(.24)],100,meta);assert.deepEqual(o,copy);assert.equal(other.visual([token(.24)],350,meta)[0].x,.24);
// A local drag acknowledged by the server holds its destination and never animates backwards.
m.clear();at(.3,0);m.settle('a',{x:.34,y:.5},50);assert.equal(at(.34,60).x,.34);
console.log('PASS: server-confirmed battle movement interpolation, stable polls, uninterrupted reversals, wall/teleport snap, reduced motion, visibility/scope reset and drag settlement.');
