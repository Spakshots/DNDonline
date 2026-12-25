// Tactical cover is an explicit DM ruling for the current attacker/target.
// It is invalidated by movement or a turn change; base AC remains unchanged.
// D&D 2024 SRD 5.2.1: half +2 AC, three-quarters +5 AC, total blocks direct targeting.
// Narrative saving throws remain DM adjudicated (no spatial target).
export const COVER={none:0,half:2,threeQuarters:5,total:null};
export const coverLabel=degree=>({none:'No cover',half:'Half cover (+2 AC)',threeQuarters:'Three-quarters cover (+5 AC)',total:'Total cover'})[degree]||'No cover';
export const ATTACK_MODES=['normal','advantage','disadvantage'];
const position=o=>[o.x,o.y];
const same=(o,p)=>o&&Array.isArray(p)&&o.x===p[0]&&o.y===p[1];
function currentRuling(b,actor,target){
 const rule=b.attackCover;
 if(!rule||!b.round||rule.seq!==b.turnSequence||rule.actor!==actor?.id||b.activeTurn!==actor?.id||!same(actor,rule.at)||!target)return null;
 const row=rule.targets?.find(q=>q.id===target.id);
 return row&&same(target,row.at)?row:null;
}
export function currentCover(b,actor,target){
 const degree=currentRuling(b,actor,target)?.degree;
 return Object.hasOwn(COVER,degree)?degree:'none';
}
export function currentAttackMode(b,actor,target){
 const mode=currentRuling(b,actor,target)?.mode;
 return ATTACK_MODES.includes(mode)?mode:'normal';
}
function setRuling(b,actor,target,req,key,value){
 if(!b.active||!b.round||!Number.isSafeInteger(req?.sequence)||req.sequence!==b.turnSequence||actor?.type!=='token'||actor.id!==b.activeTurn||target?.type!=='token'||actor.id===target.id)return 'Choose a different token in the current turn.';
 const old=b.attackCover,matched=old?.seq===b.turnSequence&&old.actor===actor.id&&same(actor,old.at);
 const previous=currentRuling(b,actor,target);
 const targets=matched?(old.targets||[]).filter(q=>q.id!==target.id):[];
 const row={id:target.id,at:position(target),degree:previous?.degree||'none',mode:previous?.mode||'normal',[key]:value};
 if(row.degree!=='none'||row.mode!=='normal')targets.push(row);
 b.attackCover={seq:b.turnSequence,actor:actor.id,at:position(actor),targets:targets.slice(-100)};
 return null;
}
export function setAttackCover(b,actor,target,req){
 if(!Object.hasOwn(COVER,req?.degree))return 'Choose a valid cover level.';
 return setRuling(b,actor,target,req,'degree',req.degree);
}
export function setAttackMode(b,actor,target,req){
 if(!ATTACK_MODES.includes(req?.mode))return 'Choose a valid attack roll mode.';
 return setRuling(b,actor,target,req,'mode',req.mode);
}
export function visibleAttackCover(b,objects){
 const actor=objects.find(o=>o.id===b.activeTurn);
 return actor?objects.filter(o=>o.type==='token'&&o.id!==actor.id).map(o=>({id:o.id,degree:currentCover(b,actor,o)})).filter(o=>o.degree!=='none'):[];
}
export function visibleAttackModes(b,objects){
 const actor=objects.find(o=>o.id===b.activeTurn);
 return actor?objects.filter(o=>o.type==='token'&&o.id!==actor.id).map(o=>({id:o.id,mode:currentAttackMode(b,actor,o)})).filter(o=>o.mode!=='normal'):[];
}
export function invalidateAttackCoverFor(b,id){
 if(!b.attackCover)return;
 if(b.attackCover.actor===id){delete b.attackCover;return}
 b.attackCover.targets=(b.attackCover.targets||[]).filter(q=>q.id!==id);
}
