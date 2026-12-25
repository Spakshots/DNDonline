// A token can have multiple simultaneous conditions. Old single-condition
// records remain readable and continue to expose a primary label.
export const CONDITION_NAMES=Object.freeze(['None','Blinded','Charmed','Deafened','Exhaustion','Frightened','Grappled','Incapacitated','Invisible','Paralyzed','Petrified','Poisoned','Prone','Restrained','Stunned','Unconscious']);
export function normalizeConditions(values){
 if(!Array.isArray(values)||values.length>CONDITION_NAMES.length||values.some(v=>!CONDITION_NAMES.includes(v))||values.includes('None')&&values.some(v=>v!=='None'))return null;
 return CONDITION_NAMES.slice(1).filter(v=>values.includes(v))
}
export function tokenConditions(token){
 if(Array.isArray(token?.conditions))return normalizeConditions(token.conditions)||[];
 return token?.condition&&token.condition!=='None'&&CONDITION_NAMES.includes(token.condition)?[token.condition]:[]
}
export const hasCondition=(token,name)=>tokenConditions(token).includes(name);
export const hasAnyCondition=(token,names)=>tokenConditions(token).some(name=>names.includes(name));
export const ACTION_BLOCKING_CONDITIONS=Object.freeze(['Incapacitated','Paralyzed','Petrified','Stunned','Unconscious']);
export function setConditions(token,values){
 const clean=normalizeConditions(values);if(!clean)return false;
 if(token.conditionExpiries)token.conditionExpiries=Object.fromEntries(Object.entries(token.conditionExpiries).filter(([k])=>clean.includes(k)));token.conditions=clean;token.condition=clean.includes('Unconscious')?'Unconscious':clean[0]||'None';return true
}
export function conditionSummary(token){return tokenConditions(token).join(' · ')}
export function conditionLabel(token,limit=2){const all=tokenConditions(token);return all.length>limit?all.slice(0,limit).join(' · ')+' +'+(all.length-limit):all.join(' · ')}
// Round timers are absolute start-of-round expirations. A manual condition
// has no timer, and going backward in initiative cannot resurrect a cleared one.
export function validateConditionTimers(values,timers,round,down=false){
 if(timers===undefined)return {};
 if(!timers||typeof timers!=='object'||Array.isArray(timers)||!Number.isInteger(round))return null;
 const entries=Object.entries(timers);if(entries.length>CONDITION_NAMES.length)return null;
 if(entries.some(([k,v])=>!values.includes(k)||!Number.isInteger(v)||round<1||v<=round||v>round+99||down&&k==='Unconscious'))return null;
 return Object.fromEntries(entries)
}
export function setConditionTimers(token,values,timers,round){
 if(token?.type!=='token')return 'Select a token first.';
 const clean=normalizeConditions(values);if(!clean)return 'Choose valid conditions.';
 const down=!!token.ownerId&&token.hp===0,expiration=validateConditionTimers(clean,timers,round,down);if(!expiration)return 'Choose expiration rounds after the current round, or leave blank.';
 if(down&&!clean.includes('Unconscious'))clean.push('Unconscious');
 setConditions(token,clean);token.conditionExpiries=expiration;return null
}
export function expireConditions(token,round,reset=false){
 const timers=token?.conditionExpiries;if(!timers)return false;
 const expired=Object.keys(timers).filter(k=>reset||timers[k]<=round);
 if(!expired.length)return false;
 const down=!!token.ownerId&&token.hp===0;
 setConditions(token,tokenConditions(token).filter(k=>!expired.includes(k)||down&&k==='Unconscious'));
 for(const k of expired)delete timers[k];token.conditionExpiries=timers;return true
}
export function expireBoardConditions(board,reset=false){for(const o of board.objects||[])if(o.type==='token')expireConditions(o,board.round,reset)}
