import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this.hidden=false;this.disabled=false;this.value='20';this.textContent='';this.dataset={};this.attrs={};this.className='';this.classList={add:(...a)=>this.className+=' '+a.join(' '),remove:(...a)=>this.className=this.className.split(' ').filter(v=>!a.includes(v)).join(' ')}}
 append(...els){this.children.push(...els)}replaceChildren(...els){this.children=els}prepend(...els){this.children.unshift(...els)}setAttribute(k,v){this.attrs[k]=v}get lastChild(){return this.children.at(-1)}remove(){}querySelectorAll(tag){return this.children.flatMap(e=>[...(e.tag===tag?[e]:[]),...(e.querySelectorAll?.(tag)||[])])}
}
const ids=Object.fromEntries(['world-dice-menu','world-dice-toggle','world-dice-sides','world-dice-roll','world-dice-toasts','world-check-options','world-check-toggle','world-dice-error','world-dice-private','world-dice-visibility','world-dice-form','world-dice-private-label'].map(k=>[k,new Element()]));
ids['world-dice-menu'].hidden=true;ids['world-check-options'].hidden=true;
const body=new Element('body');globalThis.document={body,getElementById:id=>ids[id],createElement:t=>new Element(t),addEventListener(){}};
globalThis.window={realmDiceLocked:()=>false,realmChecksLocked:()=>false};globalThis.localStorage={getItem:()=> 'off'};globalThis.matchMedia=()=>({matches:true});
const {setupWorldDice}=await import('../client/src/world-dice.js');
let submitted,events={},log=[];const socket={timeout(){return this},emit(event,data,cb){submitted={event,data};cb(null,{ok:true})},on(e,cb){events[e]=cb}};
const nativeTimeout=setTimeout;globalThis.setTimeout=()=>0;
try{
 setupWorldDice(socket,()=>({id:'fixture'}),s=>log.push(s));
 ids['world-dice-toggle'].onclick();ids['world-check-toggle'].onclick();
 const modes=ids['world-check-options'].children[0];modes.children[1].onclick();ids['world-check-options'].children[1].onclick();assert.equal(submitted.data.mode,'advantage');assert.equal(modes.children[0].attrs['aria-pressed'],'true');
 events['check-result']({name:'Aster',label:'STR check',mode:'advantage',rolls:[3,16],face:16,modifier:3,total:19});const card=ids['world-dice-toasts'].children[0];assert(card.className.includes('check-revealed'));assert(card.className.includes('pair-picked'));assert.equal(card.children[1].children[0].children[0].textContent,16);assert.equal(card.children[1].children[1].children[0].textContent,3);assert.equal(card.children[1].children[2].textContent,'+ 3 = 19');assert(log.at(-1).includes('Advantage'));
 events['check-result']({name:'Aster',label:'DEX check',mode:'normal',rolls:[8],face:8,modifier:2,total:10});const ordinary=ids['world-dice-toasts'].children[0];assert(!ordinary.className.includes('pair-roll'));assert.equal(ordinary.children[1].children[1].textContent,'+ 2 = 10');
 const prompt=body.children[0];events['check-request-state']({id:'fixture-request',label:'Perception',mode:'disadvantage',expiresAt:Date.now()+30000});assert(!prompt.hidden);assert(prompt.children[1].textContent.includes('Disadvantage'));prompt.children[2].children[0].onclick();assert.equal(submitted.event,'accept-check-request');assert.equal(submitted.data.id,'fixture-request');assert(prompt.hidden);
 console.log('PASS: quick selector sends correct mode, resets, two dice show selected face and equation; normal toast unchanged.');
}finally{globalThis.setTimeout=nativeTimeout}
