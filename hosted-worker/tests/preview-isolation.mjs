import assert from 'node:assert/strict';
import {createPreviewIsolation} from '../client/src/preview-isolation.js';
function element(inert,aria){
 const attrs=new Map();if(aria!==null)attrs.set('aria-hidden',aria);
 return {inert,setAttribute(k,v){attrs.set(k,String(v))},getAttribute(k){return attrs.get(k)??null},removeAttribute(k){attrs.delete(k)}};
}
const header=element(false,null),layout=element(false,'false'),preHidden=element(true,'true');
const iso=createPreviewIsolation([header,layout,null,preHidden]);
iso.activate();for(const e of [header,layout,preHidden]){assert(e.inert);assert.equal(e.getAttribute('aria-hidden'),'true')}
iso.activate();iso.restore();
assert(!header.inert&&header.getAttribute('aria-hidden')===null);
assert(!layout.inert&&layout.getAttribute('aria-hidden')==='false');
assert(preHidden.inert&&preHidden.getAttribute('aria-hidden')==='true');
iso.restore();iso.activate();iso.restore();
assert(header.getAttribute('aria-hidden')===null&&!header.inert);
console.log('PASS player-perspective modal excludes underlying board from keyboard/accessibility, preserves prior state and restores exactly on return.');
