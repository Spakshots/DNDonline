import {equipmentFor} from './equipment.js';
import {effectiveMaxHp} from './maim.js';
// Deliberately exclude travel, position, movement and timestamps. The DM
// receives a small revision marker only; the targeted profile is read when open.
export function inspectionStructureKey(p,maim=p?.maim){
 const m=maim?{...maim}:null;if(m&&m.carryLimit==null)delete m.carryUsed;
 return JSON.stringify([p?.id,p?.name,p?.race,p?.background,p?.className,p?.classes,p?.subclasses,p?.abilities,p?.level,p?.xp,p?.proficiency,p?.rules,p?.skillProficiencies,p?.skillExpertise,p?.skillTrainingCustomized,p?.customAbilities,p?.speciesTalentUsed,p?.earnedLessons,p?.abilityRollLuck,p?.nextLevelClass,p?.fishingJournal,p?.diceLocked,p?.checkLocked,equipmentFor(p),m]);
}
function digest(value){let a=2166136261,b=0x9e3779b9;for(let i=0;i<value.length;i++){const c=value.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822519)^(b>>>13)}return (a>>>0).toString(36)+'.'+(b>>>0).toString(36)}
export function inspectionRevision(p,table){
 if(!p)return '';
 return digest(JSON.stringify([inspectionStructureKey(p,p.maim),p.gold,p.inventory,p.creatureJournal,p.battleChronicle,p.vistaJournal,p.monumentJournal,p.naturalistJournal,p.hunger>=p.maxHunger,p.hp>0,p.hp>=effectiveMaxHp(p),table?.sides,table?.enabled]));
}
