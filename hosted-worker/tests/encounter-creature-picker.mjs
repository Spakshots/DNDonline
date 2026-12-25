import assert from 'node:assert/strict';
import {creatureSearch,bindCreaturePicker} from '../client/src/encounter-creature-picker.js';
import {difficultyStats,ENEMY_PRESETS} from '../shared/encounter.js';
assert.equal(creatureSearch('').length,32);
for(const [key,v] of Object.entries(ENEMY_PRESETS)){
 assert.equal(creatureSearch(v.name)[0].id,key);
 assert(creatureSearch(key).some(x=>x.id===key),key);
}
assert.deepEqual(creatureSearch('fallen knight').map(x=>x.id),['knight']);
assert.deepEqual(creatureSearch('stormcliff').map(x=>x.id),['drake']);assert.equal(creatureSearch('not real').length,0);
class Node{
 constructor(){this.children=[];this.attrs={};this.hidden=false;this.disabled=false;this.focused=false;this.value=''}
 setAttribute(k,v){this.attrs[k]=v}
 append(...a){this.children.push(...a)}
 replaceChildren(...a){this.children=a}
 focus(){this.focused=true}
 click(){this.onclick?.()}
}
globalThis.document={createElement:()=>new Node()};globalThis.matchMedia=()=>({matches:false});
let allowed=true,chosen=[],levels=[5,5,5,5],panel;
const button=new Node(),picker=bindCreaturePicker(button,{allowed:()=>allowed,onSelect:v=>chosen.push(v),sliders:()=>levels,insert:p=>panel=p});
assert(panel.hidden&&button.attrs['aria-expanded']==='false');
button.click();assert(!panel.hidden&&button.attrs['aria-expanded']==='true');
const [input,status,list]=panel.children;assert.equal(list.children.length,32);assert(input.focused);assert.equal(chosen.length,0);
input.value='knight';input.oninput();assert.equal(list.children.length,1);assert.equal(list.children[0].attrs['aria-label'],'Add Fallen knight');
const stable=list.children[0];picker.refresh();assert.equal(list.children[0],stable,'live poll must preserve focused/clickable result');
const row=ENEMY_PRESETS.knight;let expected=difficultyStats('knight',...levels);assert.match(stable.children[1].textContent,new RegExp(expected.hp+' HP'));
levels=[9,9,9,9];picker.refresh();expected=difficultyStats('knight',...levels);assert.match(list.children[0].children[1].textContent,new RegExp(expected.hp+' HP'));
list.children[0].click();assert.deepEqual(chosen,['knight']);assert(panel.hidden&&input.value==='');
button.click();input.value='invalid';input.oninput();assert.equal(list.children.length,0);assert.match(status.textContent,/unchanged/);assert.equal(chosen.length,1);
input.value='drake';input.oninput();input.onkeydown({key:'Enter',preventDefault(){}});assert.deepEqual(chosen,['knight','drake']);assert(panel.hidden);
button.click();input.value='wolf';input.oninput();input.onkeydown({key:'Escape',preventDefault(){},stopPropagation(){}});assert(panel.hidden&&input.value==='');assert.equal(chosen.length,2);
button.click();allowed=false;picker.refresh();assert(button.disabled&&panel.hidden);button.click();assert(panel.hidden);allowed=true;picker.refresh();assert(!button.disabled);
console.log('PASS searchable 32 presets and aliases; explicit selection, live difficulty stats, stable refresh, keyboard cancel/Enter, max/permission guard and fresh reopen.');
