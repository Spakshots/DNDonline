import assert from 'node:assert/strict';
import {newCharacter} from '../shared/rules.js';
import {createCheckRequest,visibleCheckRequest,hostCheckRequest,resolveCheckRequest,CHECK_REQUEST_TTL} from '../shared/check-requests.js';
const p={...newCharacter('Ranger'),id:'target',name:'Scout'},q={...p,id:'other'},now=1000,uuid=()=> 'request-fixture';
const r=createCheckRequest(p,{kind:'skill',skill:'Perception',mode:'advantage',dc:18,showDC:false},uuid,now).request;
assert(r.id);assert.equal(visibleCheckRequest(r,now).dc,undefined);assert.equal(visibleCheckRequest(r,now+CHECK_REQUEST_TTL),null);
assert(resolveCheckRequest(r,q,r.id,()=>.5,now).error);assert(resolveCheckRequest(r,p,'bad',()=>.5,now).error);assert(resolveCheckRequest(r,p,r.id,()=>.5,now+CHECK_REQUEST_TTL).error);
let i=0;const result=resolveCheckRequest(r,p,r.id,()=>[.1,.9][i++],now);assert.equal(result.roll.face,19);assert.equal(result.publicContext.dc,undefined);assert.equal(result.dmOutcome.dc,18);
for(const data of [{ability:'STR',dc:0},{ability:'STR',mode:'invalid'},{kind:'skill',skill:'unknown'}])assert(createCheckRequest(p,data,uuid,now).error);
const publicRequest=createCheckRequest(p,{kind:'save',ability:'CON',mode:'disadvantage',dc:12,showDC:true},uuid,now).request;assert.equal(visibleCheckRequest(publicRequest,now).dc,12);i=0;const publicRoll=resolveCheckRequest(publicRequest,p,publicRequest.id,()=>[.1,.9][i++],now);assert.equal(publicRoll.roll.face,3);assert.equal(publicRoll.publicContext.dc,12);assert.equal(publicRoll.publicContext.passed,false);
console.log('PASS: directed roll validation, targeted acceptance, expiration, hidden/public DC, and authoritative advantage/disadvantage.');

assert.equal(hostCheckRequest(r,now).dc,18);assert.equal(hostCheckRequest(r,now).showDC,false);
assert.equal(hostCheckRequest(r,now+CHECK_REQUEST_TTL),null);
console.log('PASS: only host projection retains hidden DC; expired requests omitted.');
