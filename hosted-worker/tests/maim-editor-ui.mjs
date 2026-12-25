import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {defaultMaimTable} from '../shared/maim.js';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
globalThis.localStorage={getItem:()=> 'off',setItem(){}};
globalThis.matchMedia=()=>({matches:false});
let events={},saved=null;
class Element{constructor(tag='div'){this.tag=tag;this.children=[];this.hidden=false;this.disabled=false;this.value='';this.textContent='';this.attributes={};this.classList={add(){}}}
 append(...nodes){this.children.push(...nodes)}prepend(...nodes){this.children.unshift(...nodes)}replaceChildren(...nodes){this.children=nodes}
 setAttribute(k,v){this.attributes[k]=v}add(o){this.children.push(o)}querySelector(){return new Element('button')}querySelectorAll(){return []}}
const ids=new Map();globalThis.document={getElementById:k=>{if(!ids.has(k))ids.set(k,new Element());return ids.get(k)},createElement:t=>new Element(t)};
globalThis.Option=class{constructor(text,value){this.text=text;this.value=value}};
const {setupMaim}=await import('../client/src/maim-ui.js');
const socket={on(event,fn){events[event]=fn},timeout(){return this},emit(event,data,cb){if(data.action==='load')cb(null,{table:defaultMaimTable()});else if(data.action==='save'){saved=data.table;cb(null,{table:saved,message:'Saved'})}}};
setupMaim(socket,{onProfile(){},onOpen(){},onClose(){},log(){}});
events['board-state']({dm:true});document.getElementById('dm-maim-open').onclick();
const body=document.getElementById('dm-maim-body'),rows=body.children[2],speed=rows.children[1],kind=speed.children[2],amount=speed.children[3];
assert.equal(amount.children[0].textContent,'−');assert.equal(amount.children[1].value,15);assert.equal(amount.children[2].textContent,'%');
assert.match(amount.children[1].attributes['aria-label'],/percentage reduction/);
kind.value='defense';kind.onchange();assert.equal(amount.children[2].textContent,'pts');assert.match(amount.children[1].attributes['aria-label'],/point deduction/);
amount.children[1].value=3;amount.children[1].oninput();body.children[3].onclick();assert.equal(saved.rows[1].value,3);assert.equal(saved.rows[1].kind,'defense');
kind.value='none';kind.onchange();assert.equal(amount.children[2].textContent,'');assert(amount.children[1].disabled);
console.log('PASS Maim Table dynamic signed percent/point units and unchanged positive stored magnitudes.');
