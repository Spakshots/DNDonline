import assert from 'node:assert/strict';
import {forcePlan,applyForcedMotion,forceCell,shoveDirection} from '../shared/forced-motion.js';
import {realmEvent,freshRealm,snapshot} from '../worker/realm.js';
import {remainingMovement} from '../shared/tabletop-tokens.js';
const o={id:'t',type:'token',ownerId:'p',label:'Target',hp:8,maxHp:10,x:.5,y:.5,speed:30,ac:12,moveRound:1,moveSpentFeet:10,moveSpent:2,condition:'Prone'},
 source={id:'source',type:'token',label:'Shifter',hp:20,maxHp:20,x:5/12,y:.5,speed:30,ac:10},
 occupied={id:'occup',type:'token',label:'Another',hp:12,maxHp:12,x:.5,y:2/12,speed:30,ac:10};
const board={active:true,grid:12,objects:[o,source,occupied],round:1,turnSequence:4,explorers:{},activeTurn:'source',turns:[{id:'source',initiative:20},{id:'t',initiative:10}],revision:0};
const args=(o,direction,distance)=>{const [fromX,fromY]=forceCell(o,board.grid);return {direction,distance,fromX,fromY,expectedX:o.x,expectedY:o.y,grid:board.grid,sequence:board.turnSequence}};
assert.equal(forcePlan({...board,encounter:{phase:'active',participants:['t']}},o,'N',5).moved,5);assert.equal(forcePlan({...board,encounter:{phase:'idle'}},o,'N',5).moved,5);assert(forcePlan({...board,encounter:{phase:'joining'}},o,'N',5).error);
assert.equal(shoveDirection(source,o,12),'E');assert.equal(shoveDirection(o,o,12),null);
assert.equal(forcePlan(board,o,'N',30).moved,15);assert.match(forcePlan(board,o,'N',30).reason,/occupies/);assert.equal(forcePlan(board,o,'W',5).moved,0);
assert(forcePlan(board,o,'__proto__',5).error);assert(forcePlan(board,o,'N',999).error);
const old={...o},req=args(o,'N',30);const result=applyForcedMotion(board,o,req);assert.equal(result.moved,15);assert.equal(o.y,3/12);assert.equal(o.hp,old.hp);assert.equal(o.moveSpentFeet,10);assert.equal(o.attackRound,old.attackRound);assert.equal(o.condition,'Prone');assert.equal(remainingMovement(o,1),10);
assert(applyForcedMotion(board,o,req).error.includes('position'));assert(applyForcedMotion(board,o,{...args(o,'E',5),sequence:3}).error);assert(applyForcedMotion(board,o,{...args(o,'E',5),grid:24}).error);
board.objects.push({id:'wall',type:'wall',x:.54,x2:.56,y:.20,y2:.31,hidden:false});
assert.equal(forcePlan(board,o,'E',10).moved,0);assert.match(forcePlan(board,o,'E',10).reason,/Wall/);
assert.equal(forcePlan(board,o,'NW',20).moved,15);assert.match(forcePlan(board,o,'NW',20+5).reason,/Edge/);
board.pendingDamage={base:{targetId:o.id}};assert(applyForcedMotion(board,o,args(o,'N',5)).error);delete board.pendingDamage;
// Host permission and private event routing in an isolated real realm.
const s=freshRealm(),live=new Set(['dm','p','q']),session=id=>({client_id:id,dm:id==='dm',host_id:'dm',campaign_id:'forced-test'});let now=Date.now();
for(const id of live)assert(realmEvent(s,session(id),'join',{name:id,className:'Fighter',race:0},null,live,now+=1000).changed);
o.x=.5;o.y=.5;delete o.condition;board.objects=[o,source,occupied];board.turnSequence=7;s.board=board;
const event=(id,d)=>realmEvent(s,session(id),'board-update',{action:'token-force-motion',id:o.id,...d},null,live,now+=1000);
assert(!event('p',args(o,'E',5)).changed);assert(event('dm',args(o,'E',5)).changed);
assert.equal(o.x,7/12);assert.equal(o.moveSpentFeet,10);assert(s.events.some(e=>e.event==='forced-motion-result'&&e.target===null));
o.hidden=true;assert(event('dm',args(o,'S',5)).changed);assert.equal(s.events.at(-1).target,'dm');
assert(!snapshot(s,session('p'),live,0,1).events.some(e=>e.event==='forced-motion-result'&&e.data.private));
console.log('PASS: DM-only forced movement, directional grid step, partial collision stop, occupied and map edges, no movement/action spending, stale turn/position/roll and private event.');
