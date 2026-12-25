// A staged attack is one journal entry, even though its hit and damage roll
// are separate actions. Terminal states must win over late animation reveals.
export function createCombatLog(container,{limit=12,history=128,makeLine=()=>document.createElement('div')}={}){
 const records=new Map();let currentEncounter=null;
 // The journal belongs to one battle. Keep its final results after the
 // encounter ends; only a genuinely new active encounter starts a blank log.
 function beginEncounter(id){
  if(typeof id!=='string'||!id||id===currentEncounter)return false;
  currentEncounter=id;records.clear();
  while(container.lastChild)container.lastChild.remove();
  container.scrollTop=0;return true;
 }
 function write(text,cls,{id=null,phase='resolved'}={}){
  const key=typeof id==='string'&&id?id:null,rank=phase==='pending'?1:2,old=key?records.get(key):null;
  if(old&&old.rank>=rank)return false;
  const line=old?.line&&container.contains(old.line)?old.line:makeLine();
  // Anchor the first unchanged visible row, not the old numeric scrollbar
  // position: a wrapped result or reordered hit changes everything above it.
  const scroll=container.scrollTop;
  const anchors=scroll>1?Array.from(container.children)
   .filter(row=>row!==line&&Number.isFinite(row.offsetTop)&&Number.isFinite(row.offsetHeight)&&row.offsetTop+row.offsetHeight>scroll&&row.offsetTop<scroll+(container.clientHeight||Infinity))
   .map(row=>({row,top:row.offsetTop})):[];
  line.className='combat-result '+cls;line.textContent=text;
  if(key){line.dataset.damageRoll=key;line.dataset.damagePhase=phase;records.delete(key);records.set(key,{rank,line});if(records.size>history)records.delete(records.keys().next().value)}
  container.prepend(line);while(container.children.length>limit)container.lastChild.remove();
  const anchor=anchors.find(({row})=>container.contains(row));
  if(scroll<=1)container.scrollTop=0;
  else if(anchor)container.scrollTop=Math.max(0,scroll+anchor.row.offsetTop-anchor.top);
  else container.scrollTop=scroll;
  return true;
 }
 return {write,beginEncounter};
}
export function combatAttackEquation(r){
 const faces=Array.isArray(r?.rolls)?r.rolls:[],face=r?.natural??faces[0]??'?';
 const mode=faces.length>1?'d20 ['+faces.join(', ')+'] kept '+face:'d20 '+face,bonus=Number(r?.bonus)||0;
 return mode+(bonus<0?' − ':' + ')+Math.abs(bonus)+' = '+r.total;
}
