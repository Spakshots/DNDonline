// Local input preferences only; never alter campaign or character state.
export const DEFAULT_KEYS=Object.freeze({inventory:'e',chat:'t',interact:'f',ability1:'1',ability2:'2',jump:' ',map:'m',sheet:'r',companion:'q'});
export const KEY_LABELS=Object.freeze({inventory:'Inventory',chat:'Town chat',interact:'Interact / enter',ability1:'Ability 1',ability2:'Ability 2',jump:'Jump',map:'Exploration map',sheet:'Character stat sheet',companion:'Companion pack'});
export const ALLOWED_KEYS=Object.freeze([...'0123456789qertyuiopfg hjklzxcvbnm'.replaceAll(' ',''),' ']);
export const labelKey=k=>k===' '?'Space':String(k).toUpperCase();
export function validBindings(value){return !!value&&Object.keys(DEFAULT_KEYS).every(k=>ALLOWED_KEYS.includes(value[k]))&&new Set(Object.keys(DEFAULT_KEYS).map(k=>value[k])).size===Object.keys(DEFAULT_KEYS).length}
// Migrate old saved layouts without clobbering a user's chosen controls.
export function migrateBindings(saved){
 if(!saved||typeof saved!=='object')return {...DEFAULT_KEYS};
 const value={...saved};
 for(const key of ['map','sheet','companion'])if(!value[key]){
  const used=new Set(Object.values(value)),preferred=DEFAULT_KEYS[key];value[key]=used.has(preferred)?ALLOWED_KEYS.find(k=>!used.has(k)):preferred;
 }
 return validBindings(value)?Object.fromEntries(Object.keys(DEFAULT_KEYS).map(k=>[k,value[k]])):{...DEFAULT_KEYS};
}
let current={...DEFAULT_KEYS};
try{current=migrateBindings(JSON.parse(localStorage.getItem('dndonline.keybindings.v1')||'null'))}catch{}
export function getBindings(){return {...current}}
export function setBindings(value){if(!validBindings(value))return false;current=Object.fromEntries(Object.keys(DEFAULT_KEYS).map(k=>[k,value[k]]));try{localStorage.setItem('dndonline.keybindings.v1',JSON.stringify(current))}catch{}return true}
export function isBinding(event,action){return !event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.isComposing&&event.key.toLowerCase()===current[action]}
