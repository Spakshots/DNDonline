import assert from 'node:assert/strict';import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
globalThis.localStorage={getItem:()=>null,setItem(){}};globalThis.window={};globalThis.matchMedia=()=>({matches:true});
const events={},logs=[],timers=[];
class Node{constructor(){this.children=[];this.hidden=false;this.textContent='';this.classList={remove(){},add(){}};this.style={}}replaceChildren(...a){this.children=a}setAttribute(){}querySelector(){return new Node()}querySelectorAll(){return []}}
const nodes=new Map();globalThis.document={getElementById:id=>{if(!nodes.has(id))nodes.set(id,new Node());return nodes.get(id)},createElement:()=>new Node()};
const {setupMaim}=await import('../client/src/maim-ui.js');
const oldSet=globalThis.setTimeout,oldClear=globalThis.clearTimeout;globalThis.setTimeout=fn=>{timers.push(fn);return timers.length};globalThis.clearTimeout=()=>{};
try{
 setupMaim({on:(event,fn)=>events[event]=fn},{onProfile(){},onOpen(){},onClose(){},log:v=>logs.push(v)});
 const a={eventSeq:101,face:4,sides:20,name:'Player',outcome:'Broken stride',description:'Slow movement'};
 const b={...a,eventSeq:102,face:5,outcome:'Fractured guard'};
 events['maim-result'](a);events['maim-result'](a);events['maim-result'](b);events['maim-result'](b);assert.equal(logs.length,1);
 while(timers.length)timers.shift()();
 assert.equal(logs.length,2);assert.match(logs[0],/Broken stride/);assert.match(logs[1],/Fractured guard/);
 events['maim-result'](a);assert.equal(logs.length,2);assert.equal(timers.length,0);
 events['maim-result']({...a,eventSeq:103});assert.equal(logs.length,3);while(timers.length)timers.shift()();
 assert(nodes.get('maim-reveal').hidden);
 console.log('PASS: duplicated Maim events before, during and after queued cinematics never replay; distinct identical faces remain allowed.');
}finally{globalThis.setTimeout=oldSet;globalThis.clearTimeout=oldClear}
