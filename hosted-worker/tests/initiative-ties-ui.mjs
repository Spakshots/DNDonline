import assert from 'node:assert/strict';
import {renderInitiativeTies} from '../client/src/initiative-ties-ui.js';
class Element{constructor(){this.children=[];this.dataset={};this.hidden=false;this.open=false;this.disabled=false;this.textContent='';this.attributes={}}append(...items){this.children.push(...items)}replaceChildren(){this.children=[]}setAttribute(k,v){this.attributes[k]=v}}
globalThis.document={createElement:()=>new Element()};
const panel=new Element(),list=new Element(),turns=[{id:'a',initiative:17},{id:'b',initiative:12},{id:'c',initiative:12,hidden:true},{id:'d',initiative:8}],objects=turns.map(t=>({id:t.id,label:t.id.toUpperCase()}));let action,finish;
const submit=(data,done)=>{action=data;finish=done};
renderInitiativeTies(panel,list,turns,objects,false,submit);assert(panel.hidden);
renderInitiativeTies(panel,list,turns,objects,true,submit);assert(!panel.hidden);assert.equal(list.children.length,2);
const [b,c]=list.children;assert.equal(c.children[0].textContent,'C · 12 (hidden)');assert(b.children[1].disabled);assert(!b.children[2].disabled);
b.children[2].onclick();assert.deepEqual(action,{id:'b',neighborId:'c',direction:'later'});assert(c.children[1].disabled);finish(false);assert(!c.children[1].disabled);assert(c.children[2].disabled);
panel.open=true;renderInitiativeTies(panel,list,[turns[0],turns[2],turns[1],turns[3]],objects,true,submit);assert.equal(list.children[0].children[0].textContent,'C · 12 (hidden)');assert(panel.open);
renderInitiativeTies(panel,list,turns,objects,false,submit);assert(panel.hidden&&!panel.open);
console.log('PASS: compact host-only tie UI, neighbors, disabled stale/invalid controls, and updates.');
