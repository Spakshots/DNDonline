import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {skyLensTarget} from '../shared/sky-lens.js';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
class Node{
 constructor(){this.children=[];this.hidden=false;this.disabled=false;this.textContent='';this.attrs={};this.classes=new Set();this.classList={toggle:(v,on)=>on?this.classes.add(v):this.classes.delete(v)}}
 setAttribute(k,v){this.attrs[k]=v}
 append(...nodes){this.children.push(...nodes)}
 getContext(){return {fillStyle:'',fillRect(){}}}
}
globalThis.document={createElement:()=>new Node()};
const {setupSkyLens}=await import('../client/src/sky-lens-ui.js');
const [panel,targetCanvas,currentCanvas,controls,status,submit]=Array.from({length:6},()=>new Node());panel.hidden=true;
let p={id:'ui-adventurer'},requests=[],sound=[],profileUpdates=0;
const setup=()=>setupSkyLens({panel,targetCanvas,currentCanvas,controls,status,submit,profile:()=>p,open:()=>panel.hidden=false,send:(rings,cb)=>requests.push({rings,cb}),sound:k=>sound.push(k),onProfile:q=>{p={...p,...q};profileUpdates++}});
const ui=setup();ui.open();assert(!panel.hidden);assert.equal(controls.children.length,3);assert.notEqual(targetCanvas.attrs['aria-label'].replace('Reference chart: ',''),
 currentCanvas.attrs['aria-label'].replace('Current rings: ',''));
submit.onclick();submit.onclick();assert.equal(requests.length,1);assert(submit.disabled);
requests.pop().cb(null,{mistake:true,message:'0 / 3 rings aligned.'});assert(!submit.disabled);assert(status.textContent.includes('0 / 3'));
for(let i=0;i<3;i++){const [title,left,value,right]=controls.children[i].children;assert(title.textContent&&left.attrs['aria-label']&&right.attrs['aria-label']);const n=[3,5,2][i];for(let j=0;j<n;j++)left.onclick();}
assert.equal(targetCanvas.attrs['aria-label'].replace('Reference chart: ',''),currentCanvas.attrs['aria-label'].replace('Current rings: ',''));
submit.onclick();assert.deepEqual(requests[0].rings,skyLensTarget(p.id));requests.pop().cb(null,{solved:true,profile:{skyLensSolved:true},message:'Chart completed'});assert.equal(profileUpdates,1);assert.equal(submit.textContent,'Recorded');assert(submit.disabled&&currentCanvas.classes.has('sky-lens-recorded'));assert(sound.includes('discover'));ui.close();ui.open();assert(submit.disabled&&status.textContent.includes('already recorded'));assert.equal(requests.length,0);
console.log('PASS: real lens UI opens, rotates by labelled controls, rejects duplicate submission, applies success profile, and keeps repeat reward disabled.');
