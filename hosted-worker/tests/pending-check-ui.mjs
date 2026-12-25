import assert from 'node:assert/strict';
import {renderPendingCheck} from '../client/src/pending-check-ui.js';
class Element{constructor(){this.children=[];this.dataset={};this.hidden=false;this.textContent='';this.disabled=false}append(...items){this.children.push(...items)}replaceChildren(){this.children=[]}setAttribute(){}}
globalThis.document={createElement:()=>new Element()};
const box=new Element(),player={id:'p',name:'Scout',pendingCheck:{id:'abc',label:'WIS check',mode:'advantage',dc:15,showDC:false}};
let sent,reply;const send=(event,id,requestId,done)=>{sent={event,id,requestId};reply=done};
renderPendingCheck(box,player,send);assert.equal(box.hidden,false);assert.match(box.children[0].textContent,/DC 15 \(private\)/);
const [roll,cancel]=box.children[1].children;roll.onclick();assert.deepEqual(sent,{event:'dm-fulfill-check',id:'p',requestId:'abc'});assert.equal(cancel.disabled,true);
reply('Error');assert.equal(roll.disabled,false);cancel.onclick();assert.equal(sent.event,'dm-cancel-check');
renderPendingCheck(box,{...player,pendingCheck:null},send);assert.equal(box.hidden,true);reply(null,'Cancelled');assert.equal(box.children.length,0);
console.log('PASS: shared host-only request UI, exact request IDs, error/replay controls, cleared state.');
const both={...player,pendingRegional:{id:'fish',label:'Cast a fishing net',skill:'Survival',dc:12}};
renderPendingCheck(box,both,send);assert.equal(box.children.length,6);
assert.match(box.children[3].textContent,/Activity request.*Survival DC 12/);
box.children[4].children[0].onclick();assert.deepEqual(sent,{event:'dm-fulfill-regional',id:'p',requestId:'fish'});
reply('Moved away');box.children[4].children[1].onclick();assert.equal(sent.event,'dm-cancel-regional');
renderPendingCheck(box,{...both,pendingRegional:null},send);assert.equal(box.children.length,3);
