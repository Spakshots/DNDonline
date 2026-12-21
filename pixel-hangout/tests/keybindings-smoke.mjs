import assert from 'node:assert/strict';
import {DEFAULT_KEYS,validBindings,getBindings,setBindings,isBinding,labelKey,ALLOWED_KEYS} from '../client/src/keybindings.js';
assert(validBindings(DEFAULT_KEYS));assert(!validBindings({...DEFAULT_KEYS,inventory:'w'}));assert(!validBindings({...DEFAULT_KEYS,inventory:'t'}));assert(!validBindings({...DEFAULT_KEYS,inventory:'Enter'}));assert.equal(new Set(ALLOWED_KEYS).size,ALLOWED_KEYS.length);
assert(isBinding({key:'E'},'inventory'));assert(!isBinding({key:'e',ctrlKey:true},'inventory'));assert(!isBinding({key:'e',isComposing:true},'inventory'));
assert(setBindings({...DEFAULT_KEYS,inventory:'i'}));assert.equal(getBindings().inventory,'i');assert(isBinding({key:'I'},'inventory'));assert(!isBinding({key:'E'},'inventory'));assert(!setBindings({...DEFAULT_KEYS,chat:'f'}));assert.equal(getBindings().inventory,'i');assert(setBindings(DEFAULT_KEYS));assert.equal(labelKey(' '),'Space');
console.log('PASS: default/custom keybinds, movement reservation, duplicate rejection and keyboard modifier guards');
