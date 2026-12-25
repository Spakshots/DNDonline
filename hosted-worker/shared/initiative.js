import {expireBoardConditions,hasCondition,hasAnyCondition,ACTION_BLOCKING_CONDITIONS} from './conditions.js';
import {maimProtected} from './maim.js';
import {modifier} from './rules.js';
// Shared initiative state for local and hosted campaign tables.
export function normalizeTurns(turns,objects){
 const seen=new Set();
 return (Array.isArray(turns)?turns:[]).flatMap(t=>{
  const o=objects.find(o=>o.id===t?.id&&['npc','token'].includes(o.type));
  if(!o||seen.has(o.id))return [];
  seen.add(o.id);
  const initiative=Number.isInteger(t.initiative)&&Math.abs(t.initiative)<=99?t.initiative:0,detail=validInitiativeDetail(t.initiativeDetail,initiative);
  return [{id:o.id,initiative,hidden:!!o.hidden,...(detail?{initiativeDetail:detail}:{}),...(Number.isInteger(t.tieRank)&&t.tieRank>=0&&t.tieRank<100?{tieRank:t.tieRank}:{})}];
 }).sort((a,b)=>b.initiative-a.initiative||(a.tieRank??100)-(b.tieRank??100)||a.id.localeCompare(b.id));
}
export function reconcileInitiative(b){
 b.turns=normalizeTurns(b.turns,b.objects);
 if(!b.turns.length){b.activeTurn=null;b.round=0;return}
 if(!b.turns.some(t=>t.id===b.activeTurn))b.activeTurn=null;
 if(!b.activeTurn)b.round=0;
 else if(!Number.isInteger(b.round)||b.round<1)b.round=1;
}
const turnSequence=b=>Number.isSafeInteger(b.turnSequence)&&b.turnSequence>=0?b.turnSequence:0;
// Defeated enemies and dead characters retain their original initiative
// entry for the history/card and revival, but no longer consume turns.
// A dying or stable character retains their turn for death saves and healing.
export function initiativeEligible(o){
 if(!o||!['npc','token'].includes(o.type))return false;
 return !(o.type==='token'&&o.hp===0&&(!o.ownerId||o.deathStatus==='dead'))
}
export function initiativeStatus(o){return initiativeEligible(o)?'':o?.ownerId?'Dead':'Defeated'}
function nextInitiative(b,step){
 const turns=b.turns||[],n=turns.length;if(!n||!['next','previous'].includes(step))return null;
 const eligible=t=>initiativeEligible((b.objects||[]).find(o=>o.id===t.id)),i=turns.findIndex(t=>t.id===b.activeTurn);
 if(i<0){if(step==='previous')return null;const first=turns.find(eligible);return first?{id:first.id,round:1}:null}
 const round=Number.isInteger(b.round)&&b.round>0?b.round:1,delta=step==='previous'?-1:1;
 for(let k=1;k<=n;k++){
  const raw=i+delta*k,wrap=raw>=n?1:raw<0?-1:0;
  if(round+wrap<1)return null;
  const candidate=turns[(raw+n)%n];if(eligible(candidate))return {id:candidate.id,round:round+wrap}
 }
 return null
}
export function canStepInitiative(b,step){return !!nextInitiative(b,step)}
function completeMaimTurn(b){
 const prior=b.objects.find(o=>o.id===b.activeTurn);
 if(maimProtected(prior)&&turnSequence(b)>prior.maimProtection)delete prior.maimProtection;
}
export function changeTurn(b,step){
 reconcileInitiative(b);
 if(step==='reset'){for(const o of b.objects)delete o.maimProtection;b.activeTurn=null;b.round=0;expireBoardConditions(b,true);b.turnSequence=turnSequence(b)+1;return true}
 const next=nextInitiative(b,step);if(!next)return false;
 completeMaimTurn(b);
 const priorRound=b.round||0;b.round=next.round;if(priorRound>=1&&next.round>priorRound)expireBoardConditions(b);
 b.activeTurn=next.id;
 if(step==='next'){const current=b.objects.find(o=>o.id===b.activeTurn);if(current&&current.helpRound<b.round){delete current.helpRound;delete current.helpTargetId}}
 b.turnSequence=turnSequence(b)+1;return true;
}
// DM-directed turn selection does not advance the round or restore spent actions.
export function selectEncounterTurn(b,id,sequence){
 if(b.encounter?.phase!=='active'||!b.round)return 'Start an encounter first.';
 if(b.pendingDamage)return 'Roll or cancel pending damage first.';
 if(!Number.isSafeInteger(sequence)||sequence!==turnSequence(b))return 'The turn has already changed.';
 const target=b.objects.find(o=>o.id===id&&o.type==='token');
 if(!b.encounter.tokenIds.includes(id)||!b.turns.some(t=>t.id===id)||!target)return 'Choose a participant in this encounter.';
 if(!initiativeEligible(target))return 'This defeated combatant has no turn. Revive them to restore initiative.';
 if(id===b.activeTurn)return 'That character already has the turn.';
 completeMaimTurn(b);
 b.activeTurn=id;b.turnSequence=turnSequence(b)+1;return null;
}
export function visibleInitiative(b,dm,allowed=true){
 const turns=allowed?normalizeTurns(b.turns,b.objects).filter(t=>dm||!t.hidden).map(t=>{if(dm)return t;const {tieRank,...visible}=t;return visible}):[];
 return {turns,activeTurn:turns.some(t=>t.id===b.activeTurn)?b.activeTurn:null,round:allowed&&Number.isInteger(b.round)?b.round:0,...(allowed&&turns.some(t=>t.id===b.activeTurn)?{turnSequence:turnSequence(b)}:{})};
}

// A player can hand off their own turn, but cannot advance another actor or reuse
// a click if the DM moves backward to the same actor and round.
export function endOwnedTurn(b,player,data){
 if(!b.active||!player||player.ghost||!b.round)return 'No active turn to end.';
 if(data?.id!==b.activeTurn||data?.sequence!==turnSequence(b))return 'The turn has already changed.';
 const o=b.objects.find(o=>o.id===b.activeTurn);
 if(o?.type!=='token'||o.hidden||o.ownerId!==player.id)return 'You can only end your own turn.';
 if(b.encounter&&(b.encounter.phase!=='active'||!b.encounter.tokenIds.includes(o.id)))return 'Wait for the encounter to start.';
 return changeTurn(b,'next')?null:'No turn to advance.';
}

// Initiative is a Dexterity check. Generic, unassigned enemy tokens have no
// character ability score; the DM may manually edit their total.
const INITIATIVE_REASONS=['Invisible','Incapacitated','Poisoned','Frightened'];
function validInitiativeDetail(v,total){
 if(!v||!['normal','advantage','disadvantage'].includes(v.mode)||!Array.isArray(v.rolls)||v.rolls.length!==(v.mode==='normal'?1:2)||!v.rolls.every(n=>Number.isInteger(n)&&n>=1&&n<=20)||!Number.isInteger(v.modifier)||v.modifier< -10||v.modifier>20||!Array.isArray(v.reasons)||v.reasons.some(x=>!INITIATIVE_REASONS.includes(x)))return null;
 const face=v.mode==='advantage'?Math.max(...v.rolls):v.mode==='disadvantage'?Math.min(...v.rolls):v.rolls[0];
 if(v.face!==face||face+v.modifier!==total)return null;
 return {mode:v.mode,rolls:[...v.rolls],face,modifier:v.modifier,reasons:[...new Set(v.reasons)]}
}
// Initiative is a Dexterity ability check. 2024 Invisible grants advantage;
// incapacitated, poisoned and DM-adjudicated frightened impose disadvantage.
export function initiativeEntry(token,players,roll){
 const score=players[token.ownerId]?.abilities?.DEX,bonus=Number.isInteger(score)?modifier(score):0,reasons=[];
 const advantage=hasCondition(token,'Invisible');if(advantage)reasons.push('Invisible');
 if(hasAnyCondition(token,ACTION_BLOCKING_CONDITIONS))reasons.push('Incapacitated');
 if(hasCondition(token,'Poisoned')&&!hasCondition(token,'Petrified'))reasons.push('Poisoned');
 if(hasCondition(token,'Frightened'))reasons.push('Frightened');
 const disadvantage=reasons.some(x=>x!=='Invisible'),mode=advantage===disadvantage?'normal':advantage?'advantage':'disadvantage';
 const rolls=Array.from({length:mode==='normal'?1:2},()=>roll(20)),face=mode==='advantage'?Math.max(...rolls):mode==='disadvantage'?Math.min(...rolls):rolls[0];
 return {id:token.id,initiative:face+bonus,initiativeDetail:{mode,rolls,face,modifier:bonus,reasons}}
}
export function initiativeTotal(token,players,roll){return initiativeEntry(token,players,roll).initiative}
export function initiativeDescription(turn){
 const d=validInitiativeDetail(turn?.initiativeDetail,turn?.initiative);if(!d)return 'Manually set initiative';
 const mode=d.mode==='normal'?(d.reasons.includes('Invisible')&&d.reasons.some(x=>x!=='Invisible')?'Advantage and disadvantage cancel · ':''):d.mode==='advantage'?'Advantage · ':'Disadvantage · ';
 const dice=d.rolls.length===2?'['+d.rolls.join(', ')+'] kept ':'';
 return mode+dice+d.face+(d.modifier<0?' − ':' + ')+Math.abs(d.modifier)+' = '+turn.initiative+(d.reasons.length?' · '+d.reasons.join(' / '):'');
}
export function missingInitiativeTokens(board,players){
 const scheduled=new Set((board.turns||[]).map(t=>t.id));
 return (board.objects||[]).filter(o=>o.type==='token'&&o.hp!==0&&!scheduled.has(o.id)&&!players[o.ownerId]?.ghost);
}
export function rollMissingInitiative(board,players,roll){
 if(board.round||board.encounter)return {error:'Finish the current combat before rolling initiative.'};
 const tokens=missingInitiativeTokens(board,players);
 const prior=normalizeTurns(board.turns,board.objects);
 if(!tokens.length)return {error:'No unlisted living tokens.'};
 if(prior.length+tokens.length>100)return {error:'Turn order is limited to 100 participants.'};
 board.turns=normalizeTurns([...prior,...tokens.map(o=>initiativeEntry(o,players,roll))],board.objects);
 return {count:tokens.length};
}

// A DM can order equal totals without falsifying dice or changing an active round.
// Exact adjacent pair + direction prevents stale clicks reversing another choice.
export function reorderInitiativeTie(board,data){
 if(board.round||board.encounter)return {error:'Resolve initiative ties before combat begins.'};
 if(!['earlier','later'].includes(data?.direction)||typeof data?.id!=='string'||typeof data?.neighborId!=='string')return {error:'Choose a direction and an adjacent tied token.'};
 const turns=normalizeTurns(board.turns,board.objects),at=turns.findIndex(t=>t.id===data.id),next=at+(data.direction==='earlier'?-1:1),a=turns[at],b=turns[next];
 if(!a||!b||a.initiative!==b.initiative||b.id!==data.neighborId)return {error:'The tied order changed; choose adjacent tokens with equal initiative.'};
 [turns[at],turns[next]]=[b,a];
 const tie=a.initiative;let rank=0;
 board.turns=turns.map(t=>t.initiative===tie?{...t,tieRank:rank++}:t);
 return {message:'Initiative tie order updated.'};
}
