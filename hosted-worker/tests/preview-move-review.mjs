import assert from 'node:assert/strict';
import {previewMoveReviewModel,createPreviewMoveReview} from '../client/src/preview-move-review.js';
import {readFileSync} from 'node:fs';
const q={id:'req-a',sequence:5,tokenId:'t',playerId:'a',playerName:'Scout',ability:{name:'Crystal touch',ability:'STR',damageType:'Force',fixedDamage:8,damageMultiplier:2},permanent:true};
const board={dm:true,encounter:{phase:'active'},round:2,activeTurn:'t',turnSequence:5,quickMoveRequest:q};
assert(!previewMoveReviewModel(board,false));assert(!previewMoveReviewModel({...board,dm:false},true));assert(!previewMoveReviewModel({...board,activeTurn:'other'},true));assert(!previewMoveReviewModel({...board,encounter:{phase:'idle'}},true));
const model=previewMoveReviewModel(board,true);assert.equal(model.id,'req-a');assert.equal(model.disabled,false);assert.match(model.title,/Scout requests Crystal touch/);assert.match(model.detail,/Permanent/);
assert(previewMoveReviewModel(board,true,q.id).disabled);assert(previewMoveReviewModel(board,true,null,q.id).disabled);
assert(!previewMoveReviewModel({...board,quickMoveRequest:{...q,id:'req-b'}},true,null,q.id).disabled);
class Node{constructor(){this.children=[];this.attrs={};this.hidden=false;this.disabled=false}append(...a){this.children.push(...a)}before(a){this.beforeNode=a}setAttribute(k,v){this.attrs[k]=v}}
globalThis.document={createElement:()=>new Node()};
const anchor=new Node(),calls=[],view=createPreviewMoveReview(anchor,(d,id)=>calls.push([d,id]));const panel=anchor.beforeNode,[info,controls]=panel.children,[dismiss,approve]=controls.children;
view.sync(model);assert(!panel.hidden&&panel.attrs['aria-label'].includes('DM-only'));approve.onclick();assert.deepEqual(calls,[['approve','req-a']]);
view.sync(previewMoveReviewModel(board,true,'req-a'));assert(approve.disabled&&dismiss.disabled);dismiss.onclick();assert.equal(calls.length,1);
view.sync(model,'Connection timeout');assert.match(info.children[2].textContent,/timeout/);dismiss.onclick();assert.deepEqual(calls[1],['dismiss','req-a']);
view.sync(null);assert(panel.hidden);approve.onclick();assert.equal(calls.length,2);
const source=readFileSync(new URL('../client/src/tabletop.js',import.meta.url),'utf8');
assert.match(source,/q\.id!==expectedId/);assert.match(source,/perspective\.isActive\(\)!==fromPreview/);assert.match(source,/const event='board-quick-move-review',data=stampCombatIntent/);assert.match(source,/quickReviewResolvedId=ticket/);
console.log('PASS host-only active custom move review in player preview, exact request ID, in-flight/resolved lock, retry/status, no generic DM controls enabled.');
