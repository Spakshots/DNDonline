import assert from 'node:assert/strict';
import {outsideMenuPointer,battleMenuEscape,MENU_KEEP_OPEN} from '../client/src/menu-dismissal.js';
const canvas={closest:()=>null},button={},dialog={contains:target=>target===button};
assert(outsideMenuPointer(canvas,[dialog]));assert(!outsideMenuPointer(button,[dialog]));assert(!outsideMenuPointer(canvas,[]));
for(const id of ['#touch-controls','#combat-stick','#board-walk-stick','#combat-step','#jump','#character-toggle','#realm-location-tag','#world-dice-toasts']){
 assert(MENU_KEEP_OPEN.includes(id));assert(!outsideMenuPointer({closest:s=>s.includes(id)?{}:null},[dialog]));
}
const event=(key,extra={})=>({key,target:canvas,...extra});
assert(battleMenuEscape(event('Escape'),true,true));
assert(!battleMenuEscape(event('Escape'),true,false));
assert(!battleMenuEscape(event('Escape'),false,true));
assert(!battleMenuEscape(event('e'),true,true));
assert(!battleMenuEscape(event('Escape',{repeat:true}),true,true));
assert(!battleMenuEscape(event('Escape',{isComposing:true}),true,true));
assert(!battleMenuEscape(event('Escape',{target:{closest:()=>({})}}),true,true));
console.log('PASS: outside clicks dismiss all visible overlays but not their content or movement controls; Escape closes a battle sub-menu rather than exiting the battle, preserving native select interaction.');
