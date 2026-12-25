// Keep the DM's draft visible without overwriting unrelated live HP updates.
export const TOKEN_STAT_FIELDS=Object.freeze({hp:'token-hp',tempHp:'token-temp-hp',maxHp:'token-maxhp',ac:'token-ac',speed:'token-speed'});
export const TOKEN_STAT_NAMES=Object.freeze({hp:'HP',tempHp:'temporary HP',maxHp:'maximum HP',ac:'armor class',speed:'speed'});
export function mergeTokenStatDraft(base,draft,next,previousConflicts=[]){
 const values={},conflicts=[];
 for(const key of Object.keys(TOKEN_STAT_FIELDS)){
  const existing=String(draft[key]),before=String(base[key]),latest=String(next[key]);
  if(existing===before||existing===latest){values[key]=latest;continue}
  values[key]=existing;
  if(before!==latest||previousConflicts.includes(key))conflicts.push(key);
 }
 return {values,conflicts}
}
export function combatantOptions(board){
 if(board.encounter?.phase!=='active')return [];
 const participants=new Set(board.encounter.participants||[]),order=new Map((board.turns||[]).map((o,i)=>[o.id,i]));
 return (board.objects||[]).filter(o=>o.type==='token'&&participants.has(o.id)).sort((a,b)=>(order.get(a.id)??999)-(order.get(b.id)??999)||String(a.label).localeCompare(String(b.label))).map(o=>({
 id:o.id,label:(o.label||'Token')+' · '+(o.hp??0)+'/'+(o.maxHp??0)+' HP'+(o.hidden?' · DM only':'')+(o.hp===0?' · down':'')
 }));
}
