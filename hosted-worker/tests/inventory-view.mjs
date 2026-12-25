import assert from 'node:assert/strict';
import {newCharacter} from '../shared/rules.js';
import {equipGear} from '../shared/equipment.js';
import {createInventoryView} from '../client/src/inventory-view.js';
import {itemDetails,stackLabel} from '../client/src/item-icons.js';
class Node{
 constructor(tag){this.tagName=tag;this.children=[];this.parent=null;this.dataset={};this.attributes={};this.hidden=false;this.disabled=false;this.scrollTop=0;this.className='';this.nodeValue='';this.classList={add(){}}}
 setAttribute(k,v){this.attributes[k]=v}
 removeAttribute(k){delete this.attributes[k]}
 set textContent(v){this.nodeValue=String(v);this.replaceChildren()}
 get textContent(){return this.nodeValue+this.children.map(c=>c.textContent).join('')}
 get lastChild(){return this.children.at(-1)}
 append(...nodes){for(const n of nodes)this.insertBefore(n,null)}
 replaceChildren(...nodes){for(const n of this.children)n.parent=null;this.children=[];this.append(...nodes)}
 insertBefore(n,ref){n.remove();n.parent=this;const i=ref?this.children.indexOf(ref):-1;if(i===-1)this.children.push(n);else this.children.splice(i,0,n)}
 remove(){if(this.parent){const a=this.parent.children;a.splice(a.indexOf(this),1);this.parent=null}}
 replaceWith(n){const p=this.parent,i=p.children.indexOf(this);this.remove();p.insertBefore(n,p.children[i]||null)}
 getContext(){return {fillRect(){}}}
 focus(){document.activeElement=this}
}
globalThis.document={activeElement:null,createElement:t=>new Node(t),createTextNode:t=>{const n=new Node('#text');n.nodeValue=String(t);return n}};
const find=(n,f)=>f(n)?n:n.children.map(c=>find(c,f)).find(Boolean);
const list=new Node('div'),gold=new Node('div'),slots=new Node('div'),ac=new Node('div'),actions=[];let drawings=0;
const view=createInventoryView({list,gold,slots,ac,drawPreview:()=>drawings++,request:(event,data)=>actions.push([event,data])});
const p=newCharacter('Fighter');p.id='qa';p.gold=7;p.inventory.ration=3;p.inventory.potion=2;p.inventory.Longbow=1;
view.render(p);
const ration=find(list,n=>n.dataset.item==='ration'),title=find(ration,n=>n.className==='item-title'),reason=find(ration,n=>n.className==='item-restriction'),use=find(ration,n=>n.tagName==='button'&&n.textContent==='Use'),goldTitle=find(gold,n=>n.className==='item-title'),weapon=slots.children[0];assert(ration&&title&&reason&&use);assert(use.disabled);assert(!reason.hidden);assert.match(title.attributes['aria-label'],/already full/);
title.onclick();title.focus();list.scrollTop=43;assert.equal(title.attributes['aria-expanded'],'true');
p.hunger=70;p.inventory.ration=4;p.gold+=2;view.render(p);
assert.equal(find(list,n=>n.dataset.item==='ration'),ration);assert.equal(find(ration,n=>n.className==='item-title'),title);assert.equal(document.activeElement,title);assert.equal(title.attributes['aria-expanded'],'true');assert.match(title.textContent,/× 4/);assert(reason.hidden);assert.equal(title.attributes['aria-label'],undefined);assert.equal(use.disabled,false);assert.equal(goldTitle.textContent,'9 GP');assert.equal(slots.children[0],weapon);assert.equal(list.scrollTop,43);assert.equal(drawings,1);use.onclick();assert.deepEqual(actions.at(-1),['use-item',{id:'ration'}]);
assert(equipGear(p,'Longbow').ok||p.equipment.weapon==='Longbow');view.render(p);assert.notEqual(slots.children[0],weapon);assert.equal(drawings,2);
const gift=new Node('div');gift.className='gift-item-row';list.replaceChildren(gift);view.render(p);assert(!list.children.includes(gift));assert.equal(find(list,n=>n.dataset.item==='ration'),ration);assert.equal(title.attributes['aria-expanded'],'true');
delete p.inventory.ration;view.render(p);assert(!list.children.includes(ration));
assert.match(itemDetails('xp')[1],/automatically/);assert.match(itemDetails('potion')[1],/Campaign encounter HP stays synchronized/);
console.log('PASS: inventory reuses disclosure, controls, gold and slots across health/hunger/gold/wallet changes, updates red restriction, restores from gift mode and removes spent items.');
// DM inspection uses the same separate inventory layout with zero mutation controls,
// even when the host inspects themself and both views have the same player ID.
const actionCount=actions.length;view.render(p,{inspect:true});
const editable=n=>n.tagName==='button'&&['Use','Equip','Equipped','Unequip'].includes(n.textContent);
assert(!find(list,editable));assert(!find(slots,editable));assert(find(list,n=>n.dataset.item==='potion'));assert.equal(actions.length,actionCount);
view.render(p);assert(find(list,editable));assert(find(slots,editable));
console.log('PASS read-only DM inventory disables all item/gear mutations; own inventory restores controls.');

assert.equal(stackLabel('Splint Armor +1',2),'(Splint Armor +1) × 2');assert.equal(stackLabel('Longbow +2',3),'(Longbow +2) × 3');assert.equal(stackLabel('Ration',4),'Ration × 4');
const potion=find(list,n=>n.dataset.item==='potion'),potionTitle=find(potion,n=>n.className==='item-title');potionTitle.onclick();goldTitle.onclick();list.scrollTop=222;view.resetSession();assert.equal(list.scrollTop,0);assert.equal(potionTitle.attributes['aria-expanded'],'false');view.render(p);assert.equal(find(potion,n=>n.className==='item-title').attributes['aria-expanded'],'false');
console.log('PASS fresh inventory session resets scrolling and open details; live updates remain keyed.');
const {inventoryMatches,inventoryCategory}=await import('../client/src/inventory-view.js');
assert.equal(inventoryCategory('Longbow'),'gear');assert.equal(inventoryCategory('ration'),'consumables');assert.equal(inventoryCategory('mining-pick'),'supplies');
assert(inventoryMatches('Longbow:epic','longbow epic','gear'));assert(!inventoryMatches('Longbow:epic','longbow','consumables'));
for(const key of ['potion','greater-potion','rainleaf-tincture','frostroot-draught','sardine','rainleaf-berries'])assert(inventoryMatches(key,'','healing'),key);
for(const key of ['ration','Longbow','mining-pick','no-such-item'])assert(!inventoryMatches(key,'','healing'),key);
assert(inventoryMatches('silverwood-syrup','silverwood','combat-healing'));assert(!inventoryMatches('silverwood-syrup','frostroot','combat-healing'));
assert(!inventoryMatches('sardine','','combat-healing'));assert(!inventoryMatches('rainleaf-berries','','combat-healing'));
assert(inventoryMatches('sardine','healing'));assert(inventoryMatches('silverwood-syrup','combat healing'));assert(inventoryMatches('rainleaf-berries','health hunger'));
assert(!inventoryMatches('ration','healing'));assert(!inventoryMatches('sardine','combat healing'));assert(!inventoryMatches('Longbow','health'));


const filterSearch=new Node('input'),filterCategory=new Node('select'),filterClear=new Node('button'),filterCount=new Node('small');
const filtered=createInventoryView({list,gold,slots,ac,drawPreview:()=>{},request:()=>{},search:filterSearch,category:filterCategory,clearSearch:filterClear,resultCount:filterCount});
p.inventory.ration=4;p.inventory.potion=3;p.inventory.Longbow=1;p.inventory['mining-pick']=2;filtered.render(p);
filterSearch.value='potion';filterSearch.focus();filterSearch.oninput();
const potionRow=find(list,n=>n.dataset.item==='potion'),bowRow=find(list,n=>n.dataset.item==='Longbow');
assert(!potionRow.hidden&&bowRow.hidden);assert.match(filterCount.textContent,/1 of/);
p.inventory.potion=5;filtered.render(p);assert.equal(find(list,n=>n.dataset.item==='potion'),potionRow);assert.equal(document.activeElement,filterSearch);
filterClear.onclick();assert(!potionRow.hidden&&!bowRow.hidden&&filterSearch.value==='');
filterCategory.value='gear';filterCategory.onchange();assert(potionRow.hidden&&!bowRow.hidden);
p.inventory.sardine=2;p.inventory['silverwood-syrup']=1;filtered.render(p);
const fishRow=find(list,n=>n.dataset.item==='sardine'),brewRow=find(list,n=>n.dataset.item==='silverwood-syrup');
filterCategory.value='healing';filterCategory.onchange();assert(!potionRow.hidden&&!fishRow.hidden&&!brewRow.hidden&&bowRow.hidden);
filterCategory.value='combat-healing';filterCategory.onchange();assert(!potionRow.hidden&&fishRow.hidden&&!brewRow.hidden&&bowRow.hidden);

list.scrollTop=200;filtered.resetSession();assert.equal(list.scrollTop,0);assert.equal(filterCategory.value,'all');assert.equal(filterSearch.value,'');assert(!potionRow.hidden&&!bowRow.hidden);
filtered.render(p,{inspect:true});assert(!find(list,editable));assert.equal(filterSearch.value,'');filtered.render(p);
console.log('PASS searchable inventory and category reset, keyed live-update focus, read-only inspection, and fresh top.');
