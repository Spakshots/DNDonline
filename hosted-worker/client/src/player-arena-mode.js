// Derive permissions from the same active-turn snapshot as the arena controls.
export function playerArenaMode(board,dm,exploring=false){
 return !dm&&!exploring&&board?.encounter?.phase==='active';
}
export function quickMoveUI(board,playerId,dm){
 const actor=board?.objects?.find(o=>o.type==='token'&&o.id===board.activeTurn),q=board?.quickMoveRequest;
 const pending=!!(q&&q.sequence===board.turnSequence&&q.tokenId===board.activeTurn&&(dm||q.playerId===playerId));
 const own=actor?.ownerId===playerId;
 const writable=!!(board?.active&&board.round&&actor?.ownerId&&!actor.hidden&&actor.hp>0&&(actor.attackRound||0)<board.round&&!board.pendingDamage&&!board.pendingShove);
 return {pending,review:pending&&dm,canCreate:writable&&(dm||own&&playerArenaMode(board,false)&&!pending)};
}
