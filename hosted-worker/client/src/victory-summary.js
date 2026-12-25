// Presentation helpers only. Older partial reports remain partial; never
// change contribution history or rewards to calculate the displayed MVP.
const number=v=>Number.isFinite(v)?Math.max(0,Math.round(v)):0;
export function hitRate(hits,misses){
 const h=number(hits),m=number(misses);return h+m?Math.round(h/(h+m)*100)+'%':'—'
}
export function victoryPartySummary(party=[]){
 const total={damage:0,hits:0,misses:0,healing:0,support:0,defeats:0,taken:0};
 for(const p of party)for(const key of Object.keys(total))total[key]+=number(p?.[key]);
 return {...total,accuracy:hitRate(total.hits,total.misses)}
}

// Most damage actually dealt to foes, after HP caps. Tied positive totals
// share the badge; no positive damage means no evidence for a damage MVP.
export function victoryMvp(party=[]){
 const damage=Math.max(0,...party.map(p=>number(p?.damage)));
 const ids=damage>0?party.filter(p=>number(p?.damage)===damage&&typeof p?.id==='string').map(p=>p.id):[];
 return {ids,damage,tied:ids.length>1};
}
export function victoryCardStats(p={}){
 return [
  {label:'Damage done',value:String(number(p.damage))},
  {label:'Damage taken',value:String(number(p.taken))},
  {label:'Hit rate',value:number(p.hits)+number(p.misses)?hitRate(p.hits,p.misses):'N/A',title:number(p.hits)+number(p.misses)?number(p.hits)+' hits / '+(number(p.hits)+number(p.misses))+' attacks':'No attacks recorded'}
 ];
}
