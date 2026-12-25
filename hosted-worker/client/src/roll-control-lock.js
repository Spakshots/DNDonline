// The server enforces campaign-wide and individual restrictions. Present
// those same restrictions consistently in every player-facing roll control.
export const GLOBAL_ROLL_LOCK='DM-only rolls are enabled.';
export const FREE_ROLL_LOCK='The Dungeon Master has locked your free rolls.';
export const CHECK_ROLL_LOCK='The Dungeon Master has locked your character checks.';
export function rollControlLocks({global=false,dice=false,checks=false,delegate=false}={}){
 if(delegate)return {free:'',check:''};
 const free=global?GLOBAL_ROLL_LOCK:dice?FREE_ROLL_LOCK:'';
 return {free,check:free||(checks?CHECK_ROLL_LOCK:'')};
}
export function rollControlReason(event,locks){
 if(event==='roll-check')return locks.check;
 if(['world-dice','ability-dice','species-field'].includes(event))return locks.free;
 return '';
}
