import assert from 'node:assert/strict';
globalThis.localStorage={getItem:()=> 'off',setItem(){}};
class Node {
 constructor(tag){this.tagName=tag;this.children=[];this.parent=null;this.dataset={};this.attributes={};this.hidden=false;this.disabled=false;this.className='';this.nodeValue='';this.classList={add(){},remove(){}}}
 setAttribute(k,v){this.attributes[k]=v}
 set textContent(v){this.replaceChildren();this.nodeValue=String(v)}
 get textContent(){return this.nodeValue+this.children.map(c=>c.textContent).join('')}
 get lastChild(){return this.children.at(-1)}
 append(...nodes){for(const n of nodes)this.insertBefore(n,null)}
 replaceChildren(...nodes){for(const n of this.children)n.parent=null;this.children=[];this.nodeValue='';this.append(...nodes)}
 insertBefore(n,ref){n.remove();n.parent=this;const i=ref?this.children.indexOf(ref):-1;if(i===-1)this.children.push(n);else this.children.splice(i,0,n)}
 remove(){if(this.parent){const a=this.parent.children;a.splice(a.indexOf(this),1);this.parent=null}}
 getContext(){return {fillRect(){}}}
 contains(n){return !!n&&(n===this||this.children.some(c=>c.contains(n)))}
 querySelectorAll(tag){return this.children.flatMap(c=>[...(c.tagName===tag?[c]:[]),...c.querySelectorAll(tag)])}
}
const ids=new Map();globalThis.document={activeElement:null,getElementById:k=>{if(!ids.has(k))ids.set(k,new Node('div'));return ids.get(k)},createElement:t=>new Node(t),createTextNode:t=>{const n=new Node('#text');n.nodeValue=String(t);return n}};
const {setupGift}=await import('../client/src/gift-ui.js');
const $=document.getElementById;let sent,ack;let requestCount=0;
const socket={on(){},timeout(){return this},emit(event,data,cb){if(event==='gift-options'){cb(null,{items:[{key:'ration',name:'Ration',count:7},{key:'gold',name:'Gold coins',count:32},{key:'Longbow',name:'Longbow',count:0}],recipients:[{id:'pal',name:'Pal'}]})}else if(event==='give-item'){requestCount++;sent=data;ack=cb}}};
$('gift-panel').hidden=true;setupGift({socket,onProfile(){},onNotice(){}});
$('give-item-open').onclick();const row=$('inventory-list').children[0],all=row.querySelectorAll('button').find(b=>b.textContent==='Give all');assert(all.disabled);
$('gift-recipient').children[0].onclick();assert(!all.disabled);const unavailable=$('inventory-list').children[2].querySelectorAll('button').find(b=>b.textContent==='Give all');assert(unavailable.disabled);
all.onclick();assert.equal(sent.recipientId,'pal');assert.deepEqual(sent.items,[{key:'ration',quantity:7}]);const first=sent.giftId;assert(all.disabled);all.onclick();assert.equal(requestCount,1);
ack(new Error('timeout'));assert.equal($('gift-send').textContent,'Retry same gift');$('gift-form').onsubmit({preventDefault(){}});assert.equal(sent.giftId,first);assert.deepEqual(sent.items,[{key:'ration',quantity:7}]);ack(null,{message:'Gift sent'});assert($('gift-panel').hidden);
console.log('PASS Give all sends one full unequipped stack only to selected recipient; prevents double dispatch and retries exact gift.');
$('give-item-open').onclick();$('gift-recipient').children[0].onclick();
const firstRow=$('inventory-list').children[0],secondRow=$('inventory-list').children[1];
firstRow.querySelectorAll('button').find(b=>b.textContent==='+').onclick();
secondRow.querySelectorAll('button').find(b=>b.textContent==='+').onclick();
$('gift-item-search').value='ration';$('gift-item-search').oninput();
assert(!firstRow.hidden&&secondRow.hidden);assert.match($('gift-match-count').textContent,/1 selected hidden by search/);assert.equal($('gift-send').textContent,'Give 2 item types');
$('gift-form').onsubmit({preventDefault(){}});assert.deepEqual(sent.items,[{key:'ration',quantity:1},{key:'gold',quantity:1}]);ack(null,{message:'Gift sent'});
$('give-item-open').onclick();assert.equal($('gift-item-search').value,'');assert($('inventory-list').children.every(r=>!r.hidden));
console.log('PASS gift filtering retains all selected quantities, warns when hidden, and resets on reopen.');
