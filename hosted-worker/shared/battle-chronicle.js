// The personal chronicle contains only the adventurer's own finalized
// contributions, not the DM's notes or other characters' private records.
export const CHRONICLE_LIMIT=12;
const count=v=>Number.isFinite(v)?Math.max(0,Math.min(999999,Math.floor(v))):0;
export function archiveVictory(report,players,now=Date.now()){
 if(!report?.id||!Array.isArray(report.party))return [];
 const changed=[];
 for(const member of report.party){
  const p=players[member.id];if(!p||p.ghost)continue;
  const previous=Array.isArray(p.battleChronicle)?p.battleChronicle:[],old=previous.find(e=>e.id===report.id);
  // The initial award records the real loot. A later end must not duplicate,
  // overwrite those rewards, or alter contributions after the victory.
  if(old)continue;
  const entry={id:report.id,name:String(report.name||'Encounter').slice(0,80),rating:count(report.rating),rounds:count(report.rounds),partySize:count(report.party.length),at:now,partial:!!report.partial,claimed:!!report.claimed,
   damage:count(member.damage),hits:count(member.hits),misses:count(member.misses),healing:count(member.healing),support:count(member.support),defeats:count(member.defeats),taken:count(member.taken),
   ...(report.claimed?{xp:count(member.xp),gold:count(member.gold),gear:(Array.isArray(member.gear)?member.gear:[]).filter(k=>typeof k==='string').slice(0,20)}:{})};
  p.battleChronicle=[entry,...previous].slice(0,CHRONICLE_LIMIT);p._updatedAt=now;changed.push(p.id)
 }
 return changed
}
