import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {setupAbilityCreation}=await import('../client/src/ability-creation.js');
import {createAbilityRoll} from '../shared/ability-rolls.js';
// Source-level UI contract test. No external browser session or production accounts.
class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this.hidden=false;this.disabled=false;this.value='';this.textContent='';this.listeners={};this.classList={add(){}}}
 append(...nodes){this.children.push(...nodes)}replaceChildren(...nodes){this.children=nodes}
 setAttribute(k,v){this[k]=v}
 add(o){this.children.push(o)}get options(){return this.children}querySelectorAll(tag){return this.children.flatMap(e=>e.tag===tag?[e]:e.querySelectorAll?.(tag)||[])}
 addEventListener(event,fn){this.listeners[event]=fn}
}
const ids=Object.fromEntries(['creation-roll-panel','roll-groups','roll-assign','roll-skills','roll-next','roll-enter','roll-status','roll-luck','connection','roll-back','name','race','class'].map(k=>[k,new Element()]));
globalThis.document={getElementById:k=>ids[k],createElement:t=>new Element(t)};
globalThis.Option=class{constructor(text,value){this.text=text;this.value=value;this.disabled=false}};
ids.name.value='Fixture';ids.race.value='0';ids.class.value='Fighter';
const form=new Element('form'),dice=[1,2,3,4,2,3,4,5,3,4,5,6,4,4,4,4,5,5,5,5,6,6,6,6],roll=createAbilityRoll(()=>dice.shift());
let stored=null,joined=null;
const socket={connected:true,timeout(){return this},emit(event,data,cb){if(event==='ability-status')cb(null,{roll:stored});if(event==='ability-roll'){stored=roll;cb(null,{roll})}if(event==='join'){joined=data;cb(null,{id:'fixture'})}}};
setupAbilityCreation({socket,form,sound(){},reduced:true,hasCharacter:()=>false,enter(){}});
form.listeners.submit({preventDefault(){}});await new Promise(r=>setTimeout(r,0));assert.equal(ids['roll-groups'].children.length,6);
await ids['roll-next'].onclick();assert.equal(ids['roll-assign'].children.length,6);assert(ids['roll-skills'].children.length>=6);assert.equal(ids['roll-enter'].disabled,true);
const selects=ids['roll-assign'].querySelectorAll('select');
for(let i=0;i<6;i++){selects[i].value=String(i);selects[i].onchange();}assert.equal(ids['roll-enter'].disabled,false);
assert(selects[0].options.find(o=>o.value==='1').disabled);await ids['roll-enter'].onclick();assert.deepEqual(Object.values(joined.abilities),roll.scores);assert.equal(joined.training.skills.length,2);assert.equal(joined.training.background,'Soldier');
console.log('PASS: creation UI reveals six groups, disables used roll indices, submits exact assignment with original class/name.');
