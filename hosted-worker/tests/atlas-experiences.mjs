import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,n){return n(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {knownActivityEntries}=await import('../client/src/atlas-activities.js');
const {filterExperiences,renderExperienceDirectory}=await import('../client/src/atlas-experience-directory.js');
const known=['lanternrest','district:frostglass-lake','gullrock'];
const entries=knownActivityEntries({},'lanternrest',known);
assert.deepEqual(filterExperiences(entries,'ice fishing').map(a=>a.id),['district:frostglass-lake']);
assert.deepEqual(filterExperiences(entries,'archery lantern').map(a=>a.id),['lanternrest']);
assert(!filterExperiences(entries,'moonroot').length);assert(filterExperiences(entries,'here').every(a=>a.here));
assert.equal(filterExperiences(entries,'  ').length,entries.length);
class Node{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.events={};this.scrollTop=0;this.value='';this.open=false}
 setAttribute(){} append(...els){this.children.push(...els)} replaceChildren(...els){if(this.contains(document.activeElement)&&document.activeElement!==this)document.activeElement=null;this.children=els}contains(node){return this===node||this.children.some(c=>c.contains(node))}addEventListener(k,f){this.events[k]=f}dispatchEvent(e){this.events[e.type]?.(e)}focus(){document.activeElement=this}
}
globalThis.document={activeElement:null,createElement:tag=>new Node(tag)};
const container=new Node('details'),selected=[];
renderExperienceDirectory(container,entries,a=>selected.push('old:'+a.name));
const [summary,field,count,list]=container.children;assert(container.open);field.value='archery';field.focus();field.selectionStart=3;field.dispatchEvent(new Event('input'));list.scrollTop=25;
const row=list.children[0];assert.equal(list.children.length,1);assert.equal(count.textContent,'1 of '+entries.length+' known experiences');
renderExperienceDirectory(container,entries,a=>selected.push('new:'+a.name));assert.equal(container.children[1],field);assert.equal(list.children[0],row);assert.equal(document.activeElement,field);assert.equal(field.selectionStart,3);assert.equal(list.scrollTop,25);row.onclick();assert.deepEqual(selected,['new:Roadside archery']);
const renamed=knownActivityEntries({archeryContest:{best:7}},'lanternrest',known,{lanternrest:'Caravan Rest'});renderExperienceDirectory(container,renamed,a=>selected.push(a.location));assert.equal(container.children[1],field);assert.equal(document.activeElement,field);assert.equal(field.selectionStart,3);assert.equal(list.children[0].children[0].textContent,'Roadside archery · Caravan Rest');assert.equal(list.children[0].children[1].textContent,'Here · Best 7 / 9');
field.value='';field.dispatchEvent(new Event('input'));assert.equal(list.scrollTop,0);assert.equal(list.children.length,renamed.length);
console.log('PASS: searchable discovered-only local experiences, multiword activity/location, focus and scroll stay stable on progress/rename, current callback and fresh search clear.');
