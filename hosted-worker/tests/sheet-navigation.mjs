import assert from 'node:assert/strict';
import {createSheetNavigation} from '../client/src/sheet-navigation.js';
class Node{
 constructor(id=''){this.id=id;this.children=[];this.attrs={};this.heading={focus:o=>{this.focused=o}}}
 setAttribute(k,v){this.attrs[k]=v}
 append(...n){this.children.push(...n)}
 querySelector(q){return q==='h3'?this.heading:null}
 scrollIntoView(o){this.scrolled=o}
}
global.document={createElement:()=>new Node()};
const saves=new Node('sheet-checks'),combat=new Node('sheet-combat'),pack=new Node('sheet-pack');
const nav=createSheetNavigation([['Checks',saves],['Combat',combat],['Missing',null],['Pack',pack]]);
assert.equal(nav.attrs['aria-label'],'Jump to character sheet section');
assert.deepEqual(nav.children.map(b=>b.attrs['aria-controls']),['sheet-checks','sheet-combat','sheet-pack']);
nav.children[1].onclick();assert.deepEqual(combat.scrolled,{block:'start',behavior:'instant'});assert.deepEqual(combat.focused,{preventScroll:true});assert.equal(combat.heading.tabIndex,-1);assert(!saves.scrolled);
console.log('PASS: labeled jump navigation targets real sections and returns keyboard focus.');
let opened=0;
const inventoryNav=createSheetNavigation([['Checks',saves],['Inventory',()=>opened++,'inventory-panel']]);
assert.equal(inventoryNav.children[1].attrs['aria-controls'],'inventory-panel');inventoryNav.children[1].onclick();assert.equal(opened,1);
const {readFile}=await import('node:fs/promises');
const sheet=await readFile(new URL('../client/src/character-sheet.js',import.meta.url),'utf8');
assert(!sheet.includes('sheet-pack'));assert(!sheet.includes('data-sheet-item'));assert.match(sheet,/\['Inventory',inventory,'inventory-panel'\]/);
console.log('PASS one inventory navigation action opens the separate panel rather than rendering a duplicate pack list.');
