import {ATTACK_DAMAGE_TYPES,normalizeAffinities,AFFINITY_LABELS} from '/shared/damage-affinities.js';
export function createDamageTypeSelect(value='Bludgeoning'){
 const select=document.createElement('select');select.setAttribute('aria-label','Attack damage type');for(const type of ATTACK_DAMAGE_TYPES)select.add(new Option(type,type));select.value=ATTACK_DAMAGE_TYPES.includes(value)?value:'Bludgeoning';return select
}
export function affinitySummary(value){
 const entries=Object.entries(normalizeAffinities(value)||{});return entries.length?entries.map(([type,mode])=>type+' · '+AFFINITY_LABELS[mode]).join(', '):'Normal damage'
}
export function createAffinityEditor(value={},onChange=()=>{}){
 const wrap=document.createElement('details'),summary=document.createElement('summary'),grid=document.createElement('div'),tip=document.createElement('small'),fields={};wrap.className='damage-affinity-editor';grid.className='damage-affinity-grid';tip.className='dm-help';tip.textContent='Choose a response to each damage type. Resistance halves (round down); vulnerability doubles; immunity prevents damage.';
 function read(){return Object.fromEntries(ATTACK_DAMAGE_TYPES.filter(k=>fields[k].value).map(k=>[k,fields[k].value]))}
 function refresh(){let current=read(),n=Object.keys(current).length;summary.textContent='Damage defenses'+(n?' · '+n+' set':' · Normal');summary.title=affinitySummary(current)}
 function set(v){const checked=normalizeAffinities(v)||{};for(const type of ATTACK_DAMAGE_TYPES)fields[type].value=checked[type]||'';refresh()}
 for(const type of ATTACK_DAMAGE_TYPES){const label=document.createElement('label');label.textContent=type;const select=document.createElement('select');select.setAttribute('aria-label',type+' defense');for(const [key,name] of [['','Normal'],['resistant','Resistant (½)'],['vulnerable','Vulnerable (2×)'],['immune','Immune (0)'],['both','Both (½ then 2×)']])select.add(new Option(name,key));fields[type]=select;select.onchange=()=>{refresh();onChange(read())};label.append(select);grid.append(label)}
 wrap.append(summary,tip,grid);set(value);return {wrap,read,set}
}
