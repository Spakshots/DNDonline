// Companion controls receive live player/stock updates. Preserve the user's
// draft instead of replacing it with the latest authoritative value.
export function createCompanionDraft(){
 let name=null;const quantities=new Map(),checked=new Map();
 return {
  reset(){name=null;quantities.clear();checked.clear()},
  name(current){if(!name||name.value===name.base||name.value===current)name={base:current,value:current};return {...name,conflict:name.base!==current}},
  setName(value){if(name)name.value=String(value)},
  acceptName(current){name={base:current,value:current}},
  quantity(key){return quantities.get(key)??'1'},
  setQuantity(key,value){quantities.set(key,String(value))},
  clearQuantity(key){quantities.delete(key)},
  checked(key,fallback=false){return checked.has(key)?checked.get(key):fallback},
  setChecked(key,value){checked.set(key,!!value)}
 }
}
export function companionQuantity(raw,available,remaining=Infinity){
 const count=Number(raw),limit=Math.max(0,Math.min(available,remaining,999));
 return {count,limit,valid:typeof raw==='string'&&raw.trim()!==''&&Number.isSafeInteger(count)&&count>=1&&count<=limit}
}
