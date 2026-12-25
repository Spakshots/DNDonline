import {attackProfile,tokenDistance} from './tabletop-tokens.js';
import {currentCover} from './battle-cover.js';
import {deathStatus} from './death-saves.js';
import {maimProtected} from './maim.js';

// Match the encounter's boss presentation, including the legacy boss presets.
const legacyBosses=new Set(['drake','yeti','crystal']);
const participantIds=e=>e?.tokenIds||e?.participants||[];
export function isActingBoss(b,a){
 const e=b?.encounter;
 return !!(b?.active&&b.round&&b.activeTurn===a?.id&&e?.phase==='active'&&a?.type==='token'&&!a.ownerId&&!a.hidden&&!a.reinforcement&&a.hp>0&&participantIds(e).includes(a.id)&&(a.boss===true||(!e.bossId&&legacyBosses.has(a.enemyPreset))));
}
export function bossTargetCandidates(b,a,players={}){
 if(!isActingBoss(b,a))return [];
 const ids=participantIds(b.encounter),strict=b.encounter.strictRange===true,range=attackProfile(a,null).range;
 return (b.objects||[]).filter(t=>t.type==='token'&&!!t.ownerId&&ids.includes(t.id)&&!t.hidden&&!players[t.ownerId]?.ghost&&t.hp>0&&deathStatus(t)!=='dead'&&!maimProtected(t)&&currentCover(b,a,t)!=='total'&&(!strict||tokenDistance(a,t,b.grid||24)<=range));
}
// Turn-seeded pseudorandom rendezvous selection avoids rerolls on polling,
// refreshes, array ordering, or unrelated changes (e.g. another player's HP).
// The encounter ID and authoritative turn sequence change the draw each turn.
function targetScore(key,id){
 let h=2166136261;
 for(const c of key+'\0'+id){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}
 h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);return (h^(h>>>16))>>>0;
}
export function defaultBossTarget(b,a,players={}){
 const key=[b?.encounter?.id,b?.round,b?.turnSequence,a?.id].join(':');
 let pick=null,score=-1;
 for(const t of bossTargetCandidates(b,a,players)){
  const s=targetScore(key,t.id);if(s>score||s===score&&t.id<pick?.id){score=s;pick=t}
 }
 return pick;
}
export function bossTargetProjection(b,players={}){
 const actor=b?.objects?.find(o=>o.id===b.activeTurn);
 return isActingBoss(b,actor)?{bossDefaultTarget:defaultBossTarget(b,actor,players)?.id||null}:{};
}
