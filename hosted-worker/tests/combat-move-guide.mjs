import assert from 'node:assert/strict';
import {describeMoveChoices,renderMoveGuide,moveGuideAvailability,moveGuideOption,moveGuideDetail,customMoveGuideCopy} from '../client/src/combat-move-guide.js';
const rows=describeMoveChoices([{id:'strike',name:'Power strike',description:'A strong strike'},{id:'heal',name:'Heal',spent:true,description:'Restore health'}],'Longsword',{canAdd:true});
assert.deepEqual(rows.map(r=>r.id),['','__shove__','__grapple__','strike','heal','__quick__']);assert.equal(rows[4].disabled,true);assert.equal(describeMoveChoices([],null,{recovering:true})[0].id,'__recovery__');
const mock=()=>({children:[],dataset:{},attributes:{},append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this.attributes[k]=v},closest(){return{removeAttribute(){}}}});
globalThis.document={createElement:()=>mock()};let change=0;const select={value:'',dispatchEvent(e){assert.equal(e.type,'change');change++},focus(){}},container=mock();
renderMoveGuide(container,rows,select);assert.equal(container.children.length,6);assert.equal(container.children[0].attributes['aria-pressed'],'true');assert(container.children[4].disabled);container.children[3].onclick();assert.equal(select.value,'strike');assert.equal(change,1);renderMoveGuide(container,rows,select);assert.equal(container.children[3].attributes['aria-pressed'],'true');
renderMoveGuide(container,rows,select,{disabled:true});assert(container.children.every(c=>c.disabled));
console.log('PASS action guide lists weapon, shove, grapple, abilities and custom moves, selection only, spent and pending entries disabled.');

const potion={id:'potion',name:'Healing potion',description:'Drink a potion.',consumable:true,count:2,sides:4,flat:2};
const atFull=describeMoveChoices([potion],'Mace',{actor:{hp:12,maxHp:12}}),wounded=describeMoveChoices([potion],'Mace',{actor:{hp:5,maxHp:12}});
assert(atFull.find(r=>r.id==='potion').disabled);assert.match(atFull.find(r=>r.id==='potion').detail,/Already at full health/);
assert(!wounded.find(r=>r.id==='potion').disabled);assert.match(wounded.find(r=>r.id==='potion').detail,/Restores 4–7 HP/);
renderMoveGuide(container,atFull,select);const card=container.children.find(c=>c.children[0]?.textContent==='Healing potion');assert(card.disabled);assert(!card.children[1].textContent.includes('Rest to restore'));
renderMoveGuide(container,wounded,select);assert(!container.children.find(c=>c.children[0]?.textContent==='Healing potion').disabled);
console.log('PASS full-health consumable shows the correct unavailable reason, and becomes selectable when HP is missing, without false rest guidance.');

assert.equal(rows.at(-1).name,'Request a new move');assert.match(rows.at(-1).detail,/DM approval/);
assert.equal(describeMoveChoices([],undefined,{canAdd:true,dm:true}).at(-1).name,'Add new attack');
assert.equal(customMoveGuideCopy(false).name,'Request a new move');assert.equal(customMoveGuideCopy(true).name,'Add new attack');
assert.equal(moveGuideAvailability(potion,{hp:12,maxHp:12}).reason,'Already at full health.');
assert.equal(moveGuideAvailability(potion,{hp:5,maxHp:12}).disabled,false);
assert.equal(moveGuideAvailability({spent:true},{hp:5,maxHp:12}).reason,'Rest to restore.');
console.log('PASS player requests explicitly require DM approval, DM creation copy remains distinct, and shared move availability supports native picker and guide.');

assert.match(moveGuideOption(potion,{hp:12,maxHp:12}).label,/full HP/);assert(moveGuideOption(potion,{hp:12,maxHp:12}).disabled);
assert(!moveGuideOption(potion,{hp:6,maxHp:12}).disabled);assert(!moveGuideDetail(atFull.find(r=>r.id==='potion')).includes('Rest to restore'));
assert.match(moveGuideDetail(rows.find(r=>r.id==='heal')),/Rest to restore/);
