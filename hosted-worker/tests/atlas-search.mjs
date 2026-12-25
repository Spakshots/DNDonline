import assert from 'node:assert/strict';
import {searchAtlasPlaces,bindAtlasSearch} from '../client/src/atlas-search.js';
const entries=[{id:'frostfall',name:'Frostfall',kind:'Town'},{id:'district:frostglass-lake',name:'Frostglass Lake',kind:'Landmark'},{id:'inn',name:'Lantern Inn',kind:'Moonfen'},{id:'shore',name:'Gullrock Isle',kind:'Town'},{id:'night',name:'Moon Shrine',kind:'Moonfen'}];
const names={shore:'Île de la Lune',inn:'The Reeds Inn'},label=id=>names[id]||entries.find(e=>e.id===id)?.name;
assert.deepEqual(searchAtlasPlaces(entries,'frost',label).map(e=>e.id),['frostfall','district:frostglass-lake']);
assert.equal(searchAtlasPlaces(entries,'ile de la lune',label)[0].id,'shore');
assert.equal(searchAtlasPlaces(entries,'Lantern Inn',label)[0].id,'inn');
assert.equal(searchAtlasPlaces(entries,'Moonfen shrine',label)[0].id,'night');
assert.equal(searchAtlasPlaces(entries.filter(e=>e.id==='frostfall'),'Frostglass',label).length,0);
assert.equal(searchAtlasPlaces(entries,' ',label).length,0);assert.equal(searchAtlasPlaces(entries,'frost',label,1).length,1);
class Mock{
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.events={};this.textContent='';this.value=''}
 setAttribute(k,v){this.attrs[k]=v}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}addEventListener(k,v){this.events[k]=v}querySelector(s){return this.children.find(c=>c.tag===s)}click(){if(this.onclick)this.onclick();else this.events.click?.({preventDefault(){},stopImmediatePropagation(){}})}focus(){this.focused=true}
}
globalThis.document={createElement:t=>new Mock(t)};
const root=new Mock('section'),input=new Mock('input'),results=new Mock('results'),status=new Mock('status');root.querySelector=s=>s==='input'?input:s==='.atlas-search-results'?results:status;
let selected=[];bindAtlasSearch(root,entries,label,e=>selected.push(e.id));assert(results.hidden);
input.value='frost';input.oninput();assert(!results.hidden&&results.children.length===2);
input.onkeydown({key:'Enter',preventDefault(){}});assert.deepEqual(selected,['frostfall']);assert(results.hidden);
input.value='crystal';input.oninput();assert(status.textContent.includes('No matching'));assert(!results.children.length);
input.value='frost';input.oninput();const key=key=>({key,preventDefault(){},stopPropagation(){}});results.children[0].events.keydown(key('ArrowDown'));assert(results.children[1].focused);results.children[1].focused=false;results.children[1].events.keydown(key('Home'));assert(results.children[0].focused);results.children[0].events.keydown(key('End'));assert(results.children[1].focused);results.children[0].events.keydown(key('ArrowUp'));assert(input.focused);results.children[1].events.keydown(key('Escape'));assert(results.hidden);assert.equal(input.value,'');
input.value='lune';input.oninput();input.onkeydown({key:'ArrowDown',preventDefault(){}});assert(results.children[0].focused);
input.onkeydown({key:'Escape',preventDefault(){},stopPropagation(){}});assert(results.hidden);
let dm=[];bindAtlasSearch(root,entries,label,()=>{},e=>dm.push(e.id));input.value='moon shrine';input.oninput();results.children[0].click();assert.deepEqual(dm,['night']);assert.equal(input.value,'');assert(results.hidden);assert.equal(results.children.length,1,'DM anchor remains connected until menu closes');
console.log('PASS: accent-insensitive renamed place search, known-place privacy, ranking and limit, keyboard selection, DM-only context actions.');

const {resetAtlasSearch,atlasTypingTarget}=await import('../client/src/atlas-search.js');
input.value='sky watch summit';resetAtlasSearch(input,{focus:true});assert.equal(input.value,'');assert(input.focused);assert(results.hidden);
assert(atlasTypingTarget({matches:()=>true}));assert(!atlasTypingTarget({matches:()=>false}));assert(!atlasTypingTarget(null));
console.log('PASS: DM selection clears query without removing context anchor, fresh map search focus and typing guard.');

const {customAtlasEntries}=await import('../client/src/campaign-atlas.js');
const custom=customAtlasEntries({zones:[{id:'harbor',name:'Willow Harbor',buildings:[{id:'inn',name:'Gull Inn'}]},{id:'wild',name:'Cypress Wilds',trail:true,buildings:[]}]});
assert.deepEqual(custom.map(e=>e.id),['custom:harbor','custom:harbor:inn','custom:wild']);
assert.equal(searchAtlasPlaces(custom,'gull inn',id=>custom.find(x=>x.id===id).name)[0].id,'custom:harbor:inn');
assert.equal(searchAtlasPlaces(custom,'cypress',id=>custom.find(x=>x.id===id).name)[0].id,'custom:wild');
assert.equal(searchAtlasPlaces(custom,'willow gull',id=>custom.find(x=>x.id===id).name)[0].id,'custom:harbor:inn');
console.log('PASS campaign search indexes only displayed zones and buildings, including exact DM action IDs.');
