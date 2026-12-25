// Turn-bound commands may be delivered after an interrupted connection or a
// DM's manual initiative jump. Pin intent to the observed turn and encounter.
const bound=new Set(['board-attack','board-action','board-death-save','board-first-aid','board-grapple-escape','board-shove-begin','board-end-turn','board-quick-move','board-quick-move-request','board-quick-move-review','board-cover','board-attack-mode']);
export function isTurnBound(event,data){
 return bound.has(event)||event==='board-token-move'&&data?.sequence!==undefined||
 event==='board-update'&&['turn-step','turn-select'].includes(data?.action)||
 event==='dm-enemy-control'&&['attack','dash','dodge'].includes(data?.action)
}
export function combatIntent(board){return {sequence:Number.isSafeInteger(board?.turnSequence)?board.turnSequence:0,encounterId:board?.encounter?.phase==='active'?board.encounter.id:null}}
// Imported arenas intentionally reuse authored token IDs. Bind every board edit
// to the arena it was composed in, not merely to the current token ID. These
// edits do not depend on initiative; they may validly arrive on the next turn.
const arenaEvents=new Set(['board-token-move','board-concentration-set','board-concentration-end','board-concentration-save','board-grapple-release','board-enter','board-walk','board-door','board-npc','board-service','dm-enemy-control']);
export function isArenaBound(event,data){return event==='board-update'||arenaEvents.has(event)}
export function stampCombatIntent(board,event,data){return isTurnBound(event,data)?{...combatIntent(board),...data}:isArenaBound(event,data)?{encounterId:combatIntent(board).encounterId,...data}:data}
export function staleCombatIntent(board,event,data){
 if(!isTurnBound(event,data)&&!isArenaBound(event,data))return '';
 const current=combatIntent(board);
 if(data?.encounterId!==undefined&&data.encounterId!==current.encounterId)return 'The encounter has already changed.';
 if(isTurnBound(event,data)&&data?.sequence!==undefined&&data.sequence!==current.sequence)return 'The turn has already changed.';
 return '';
}
