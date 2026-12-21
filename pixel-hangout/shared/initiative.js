// Shared initiative state for local and hosted campaign tables.
export function normalizeTurns(turns,objects){
 const seen=new Set();
 return (Array.isArray(turns)?turns:[]).flatMap(t=>{
  const o=objects.find(o=>o.id===t?.id&&['npc','token'].includes(o.type));
  if(!o||seen.has(o.id))return [];
  seen.add(o.id);
  return [{id:o.id,initiative:Number.isInteger(t.initiative)&&Math.abs(t.initiative)<=99?t.initiative:0,hidden:!!o.hidden}];
 }).sort((a,b)=>b.initiative-a.initiative||a.id.localeCompare(b.id));
}
export function reconcileInitiative(b){
 b.turns=normalizeTurns(b.turns,b.objects);
 if(!b.turns.length){b.activeTurn=null;b.round=0;return}
 if(!b.turns.some(t=>t.id===b.activeTurn))b.activeTurn=null;
 if(!b.activeTurn)b.round=0;
 else if(!Number.isInteger(b.round)||b.round<1)b.round=1;
}
export function changeTurn(b,step){
 reconcileInitiative(b);
 if(step==='reset'){b.activeTurn=null;b.round=0;return true}
 if(!b.turns.length)return false;
 const i=b.turns.findIndex(t=>t.id===b.activeTurn);
 if(i<0){if(step==='previous')return false;b.activeTurn=b.turns[0].id;b.round=1;return true}
 if(step==='previous'&&i===0&&b.round===1)return false;
 const n=b.turns.length,delta=step==='previous'?-1:1;
 if(i+delta>=n)b.round++;
 if(i+delta<0)b.round--;
 b.activeTurn=b.turns[(i+delta+n)%n].id;return true;
}
export function visibleInitiative(b,dm,allowed=true){
 const turns=allowed?normalizeTurns(b.turns,b.objects).filter(t=>dm||!t.hidden):[];
 return {turns,activeTurn:turns.some(t=>t.id===b.activeTurn)?b.activeTurn:null,round:allowed&&Number.isInteger(b.round)?b.round:0};
}
