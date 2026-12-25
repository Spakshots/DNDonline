import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
class Node{constructor(){this.children=[];this.hidden=false;this.disabled=false;this.textContent='';this.attrs={};this.classes=new Set();this.classList={toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k)}}setAttribute(k,v){this.attrs[k]=v}append(...n){this.children.push(...n)}getContext(){return{canvas:this,fillStyle:'',clearRect(){},fillRect(){}}}}
globalThis.document={createElement:()=>new Node()};
const {setupGlassMosaic}=await import('../client/src/glass-mosaic-ui.js');const {glassTarget}=await import('../shared/glass-mosaic.js');
const [panel,reference,board,status,submit]=Array.from({length:5},()=>new Node());panel.hidden=true;let p={id:'mosaic-ui'},requests=[],sounds=[];
const ui=setupGlassMosaic({panel,reference,board,status,submit,profile:()=>p,open:()=>panel.hidden=false,send:(tiles,cb)=>requests.push({tiles,cb}),sound:k=>sounds.push(k),onProfile:q=>p={...p,...q}});
ui.open();assert.equal(board.children.length,6);assert.equal(reference.children.length,6);assert(!submit.disabled);submit.onclick();submit.onclick();assert.equal(requests.length,1);requests.pop().cb(null,{mistake:true,message:'0 / 6 pieces'});assert(!submit.disabled);
for(const [a,b] of [[0,4],[1,2],[3,5]]){board.children[a].onclick();assert.equal(board.children[a].attrs['aria-pressed'],'true');board.children[b].onclick();assert.equal(board.children[a].attrs['aria-pressed'],'false')}
assert(board.children.every((n,i)=>n.children[1].textContent===reference.children[i].children[1].textContent));submit.onclick();assert.deepEqual(requests[0].tiles,glassTarget(p.id));requests.pop().cb(null,{solved:true,profile:{glassMosaicSolved:true},message:'Sunlight!'});assert(submit.disabled&&board.classes.has('glass-complete'));assert(sounds.includes('discover'));ui.close();ui.open();assert(submit.disabled&&status.textContent.includes('already recorded'));
console.log('PASS UI reference and six accessible swap buttons, invalid attempt, duplicate submission guard, success celebration, no replay reward.');
