// Preview only. Use the exact authoritative equip/AC/speed/attack functions on
// an isolated character copy; never mutate inventory or roll a die.
import {gearInfo,equipmentFor,equipGear,armorClass,equipmentSpeed} from '../../shared/equipment.js';
import {CLASSES} from '../../shared/rules.js';
import {attackProfile} from '../../shared/tabletop-tokens.js';
const signed=n=>n>=0?'+'+n:String(n);
const average=a=>a.die?Array.from({length:a.die},(_,i)=>Math.max(0,1+i+a.damage)).reduce((x,y)=>x+y,0)/a.die:Math.max(0,a.damage);
const fmt=x=>Number.isInteger(x)?String(x):x.toFixed(1);
const formula=a=>a.die?'1d'+a.die+(a.damage?signed(a.damage):''):String(a.damage);
export function equipmentComparison(p,key){
 const g=gearInfo(key);if(!g||!p||!CLASSES[p.className]||!p.abilities)return null;
 const eq=equipmentFor(p),old=gearInfo(eq[g.slot]);
 if(eq[g.slot]===key)return null;
 const draft={...p,inventory:{...(p.inventory||{}),[key]:Math.max(1,p.inventory?.[key]||0)},equipment:{...eq}};
 const r=equipGear(draft,key);
 const title=(old?.name||(g.slot==='weapon'?'Unarmed strike':'Empty '+g.slot+' slot'))+' → '+g.name;
 if(r.error)return {title,reason:r.error,rows:[]};
 const rows=[],row=(label,before,after,delta=null)=>rows.push({label,before:String(before),after:String(after),delta:delta===null?null:+delta.toFixed(2)});
 if(g.slot==='weapon'){
  const a=attackProfile({},p),b=attackProfile({},draft);
  row('Attack roll',signed(a.bonus),signed(b.bonus),b.bonus-a.bonus);
  row('Damage on hit',formula(a),formula(b));
  row('Average damage',fmt(average(a)),fmt(average(b)),average(b)-average(a));
  if(a.range!==b.range)row('Range (if enforced)',a.range+' ft',b.range+' ft',null);
 }else{
  const a=armorClass(p),b=armorClass(draft),v=equipmentSpeed(p),w=equipmentSpeed(draft);
  row('Armor class',a,b,b-a);row('Movement speed',v+' ft',w+' ft',w-v);
 }
 return {title,rows,reason:''};
}
