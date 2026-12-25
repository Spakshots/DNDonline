import assert from 'node:assert/strict';
import {createCombatLog,combatAttackEquation} from '../client/src/combat-log.js';
class Row{constructor(){this.dataset={};this.parent=null}remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null}}}
const box={children:[],scrollTop:0,get lastChild(){return this.children.at(-1)},contains(x){return this.children.includes(x)},prepend(x){x.remove();x.parent=this;this.children.unshift(x)}};
const journal=createCombatLog(box,{limit:3,history:10,makeLine:()=>new Row()});
journal.write('Hit confirmed · Roll damage next','action',{id:'a',phase:'pending'});const pending=box.children[0];
journal.write('Check','action');journal.write('13 vs AC · 8 damage','hit',{id:'a',phase:'resolved'});
assert.equal(box.children[0],pending);assert.equal(box.children.length,2);assert.match(pending.textContent,/8 damage/);assert(!pending.textContent.includes('Roll damage next'));
assert(!journal.write('late hit','action',{id:'a',phase:'pending'}));assert(!journal.write('repeat result','hit',{id:'a',phase:'resolved'}));
journal.write('DM cancelled','action',{id:'b',phase:'cancelled'});assert(!journal.write('late pending','action',{id:'b',phase:'pending'}));
journal.write('new event','action');assert.equal(box.children.length,3);
assert.equal(combatAttackEquation({rolls:[8,17],natural:17,bonus:-2,total:15}),'d20 [8, 17] kept 17 − 2 = 15');
assert.equal(combatAttackEquation({rolls:[10],natural:10,bonus:3,total:13}),'d20 10 + 3 = 13');
console.log('PASS: one journal row per manual hit/damage roll, replaces stale prompts, handles cancellation before animation, suppresses duplicates, bounds history and formats kept die/modifier.');

// A wrapped row (e.g. advantage roll plus damage) can be more than twice as
// tall as another result. Preserve what is actually being read.
class SizedRow extends Row {
 get offsetHeight(){return this.textContent.startsWith('Long')?50:20}
 get offsetTop(){return this.parent?this.parent.children.slice(0,this.parent.children.indexOf(this)).reduce((n,e)=>n+e.offsetHeight,7):0}
}
const viewport={...box,children:[],clientHeight:63,scrollTop:0};
Object.defineProperty(viewport,'lastChild',{get(){return this.children.at(-1)}});
const anchored=createCombatLog(viewport,{limit:5,makeLine:()=>new SizedRow()});
anchored.write('Old D','action');anchored.write('Old C','action');anchored.write('Old B','action');anchored.write('Pending A','action',{id:'A',phase:'pending'});
const b=viewport.children[1];viewport.scrollTop=29;
const prior=b.offsetTop-viewport.scrollTop;
anchored.write('Long new event','action');assert.equal(b.offsetTop-viewport.scrollTop,prior);
anchored.write('Long resolved A','hit',{id:'A',phase:'resolved'});assert.equal(b.offsetTop-viewport.scrollTop,prior);assert.equal(viewport.children.filter(r=>r.dataset.damageRoll==='A').length,1);
viewport.scrollTop=0;anchored.write('Latest roll','action');assert.equal(viewport.scrollTop,0);
console.log('PASS: mixed-height combat journal preserves visible reading anchor on prepend and keyed updates, newest view remains at top.');

assert(anchored.beginEncounter('crystal-fight'));assert.equal(viewport.children.length,0);assert.equal(viewport.scrollTop,0);
anchored.write('Crystal hit','hit',{id:'A',phase:'resolved'});
assert(!anchored.beginEncounter('crystal-fight'),'same encounter replay/resume preserves journal');
assert(!anchored.beginEncounter(null),'ended battle retains victory journal');
assert.equal(viewport.children.length,1);
assert(anchored.beginEncounter('frost-fight'));assert.equal(viewport.children.length,0);
assert(anchored.write('New hit','action',{id:'A',phase:'pending'}),'fresh encounter also resets dedupe history');
assert.equal(viewport.children[0].textContent,'New hit');
console.log('PASS new active encounter clears previous results and dedupe history, repeated snapshots and completed battle preserve journal.');
