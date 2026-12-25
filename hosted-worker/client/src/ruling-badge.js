// Only the host's authenticated ruling list can drive these badges. Count
// unresolved roll IDs once; an in-flight decision is still unresolved until
// the server acknowledges it.
export function pendingRulingCount(dm,rulings,knownOutcome=id=>null){
 if(!dm||!Array.isArray(rulings))return 0;
 const pending=new Set();for(const r of rulings)if(Number.isSafeInteger(r?.rollId)&&!r.outcome&&!knownOutcome(r.rollId))pending.add(r.rollId);
 return pending.size;
}
// Unrolled animal checks and proposed encounters live in their own queues.
// Once a companion check is rolled, its linked die already counts above.
// Deduplicate during the response → next authoritative snapshot transition.
export function pendingInteractionCount(dm,state,rulings=[]){
 if(!dm||!state)return 0;
 const linked=new Set((Array.isArray(rulings)?rulings:[]).map(q=>q?.companionRuling?.requestId).filter(Boolean));
 const pending=new Set();
 for(const [kind,rows] of [['animal',state.animalRequests],['wildlife',state.wildlife?.requests],['npc',state.npcEncounters?.requests]]){
  for(const q of Array.isArray(rows)?rows:[]){
   if(typeof q?.id!=='string'||!q.id||kind==='animal'&&linked.has(q.id))continue;
   pending.add(kind+':'+q.id);
  }
 }
 return pending.size;
}
export function updateRulingBadge(button,diceCount,interactionCount=0){
 if(!button)return;
 const count=diceCount+interactionCount;
 if(count>0){
  button.dataset.pendingRulings=String(count);
  button.dataset.pendingDiceRulings=String(diceCount);
  const descriptions=[];
  if(diceCount)descriptions.push(diceCount+' dice ruling'+(diceCount===1?'':'s'));
  if(interactionCount)descriptions.push(interactionCount+' interaction request'+(interactionCount===1?'':'s'));
  button.setAttribute('aria-description',descriptions.join(' and ')+' awaiting your decision');
 }else{
  delete button.dataset.pendingRulings;delete button.dataset.pendingDiceRulings;
  button.removeAttribute('aria-description');
 }
}
export function revealPendingRulings(button,rulings,group=null){
 if(!(Number(button?.dataset?.pendingDiceRulings??button?.dataset?.pendingRulings)>0)||!rulings)return false;
 if(group)group.open=true;rulings.open=true;return true;
}
