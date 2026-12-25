import assert from 'node:assert/strict';
import {setupRealmInvites} from '../worker/invite-script.js';
const el=()=>({textContent:'',hidden:false,disabled:false,attrs:{},setAttribute(k,v){this.attrs[k]=v}});
function card(id){const button=el(),detail=el(),code=el(),copy=el(),status=el();detail.querySelector=s=>s==='.key'?code:copy;return {button,detail,code,copy,status,dataset:{realm:id},querySelector:s=>({'.invite-toggle':button,'.invite-details':detail,'.invite-status':status}[s])}}
const a=card('realm-one'),b=card('realm-two'),doc={querySelectorAll:()=>[a,b],createRange:()=>({selectNodeContents(){}})},requests=[],copied=[],timers=[];
let fail=true;
const fetchCode=async(path,opts)=>{requests.push(path);assert.equal(opts.cache,'no-store');if(fail){fail=false;return {ok:false}}return {ok:true,json:async()=>({code:path.includes('realm-one')?'ABCDEFGH':'23456789'})}};
setupRealmInvites(doc,fetchCode,{writeText:async code=>copied.push(code)},()=>({removeAllRanges(){},addRange(){}}),fn=>timers.push(fn));
assert(a.detail.hidden&&b.detail.hidden);await a.button.onclick();assert(a.detail.hidden);assert.equal(a.button.textContent,'Try Invite again');assert.equal(a.code.textContent,'');assert(a.copy.disabled);
await a.button.onclick();assert(!a.detail.hidden);assert.equal(a.button.textContent,'Invite');assert.equal(a.code.textContent,'ABCDEFGH');await a.copy.onclick();assert.deepEqual(copied,['ABCDEFGH']);assert.equal(a.copy.textContent,'Copied!');
await a.button.onclick();assert(a.detail.hidden);assert.equal(a.code.textContent,'');assert(a.copy.disabled);timers.forEach(fn=>fn());
await b.button.onclick();assert.equal(b.code.textContent,'23456789');assert(!b.detail.hidden&&a.detail.hidden);await b.copy.onclick();assert.deepEqual(copied,['ABCDEFGH','23456789']);
const malformed=card('invalid');setupRealmInvites({querySelectorAll:()=>[malformed]},async()=>({ok:true,json:async()=>({code:'oops'})}),{},()=>({}),()=>{});await malformed.button.onclick();assert(malformed.detail.hidden);assert.equal(malformed.code.textContent,'');
assert.doesNotThrow(()=>new Function('('+setupRealmInvites.toString()+')'));
console.log('PASS: realm-specific invite retries restore the normal button, validate codes, clear hidden values, and copy only the selected realm.');
