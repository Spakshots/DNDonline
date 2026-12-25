// Only a new authoritative turn for this character triggers the personal cue.
// Repeated status polls, DM previews, hidden tokens and old packets stay quiet.
import {initiativeEligible} from '../../shared/initiative.js';
export function createTurnCue(){
 const seen=new Map();
 return {observe(board,playerId){
  if(!playerId||board?.encounter?.phase!=='active'||!board.encounter.id||!Number.isSafeInteger(board.turnSequence)||!board.round)return false;
  const own=board.objects.find(o=>o.type==='token'&&!o.hidden&&o.ownerId===playerId&&board.encounter.participants?.includes(o.id));
  if(!own)return false;
  const key=board.encounter.id+':'+playerId,last=seen.get(key)??-1;
  if(board.turnSequence<=last)return false;
  seen.set(key,board.turnSequence);if(seen.size>80)seen.delete(seen.keys().next().value);
  return board.activeTurn===own.id&&initiativeEligible(own);
 },clear(){seen.clear()}}
}
