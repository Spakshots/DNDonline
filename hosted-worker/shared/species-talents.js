import {RACES} from './races.js';
// Original realm adaptations, not a complete reproduction of official rules.
// Each species has two named talents that actually affect combat or recovery.
// Charges belong to the character, not transient battle tokens.
const A=(ability,die,type,range=5)=>({kind:'attack',ability,die,damageType:type,range});
const H=(ability='WIS',fieldFood=false)=>({kind:'heal',ability,die:6,damageType:'Healing',range:30,fieldFood});
const E={kind:'evade'},W={kind:'ward'},V={kind:'veil'},M={kind:'mark',range:60},F={kind:'focus',range:30};
const slash=A('STR',8,'Slashing'),bow=A('DEX',6,'Piercing',60),arcane=A('INT',8,'Force',60),bite=A('STR',6,'Piercing'),punch=A('STR',6,'Bludgeoning'),flame=A('CHA',8,'Fire',30),wave=A('WIS',6,'Cold',30),spark=A('CHA',6,'Lightning',60);
const specs=[
 [slash,F], // Human
 [bow,W], // Elf
 [arcane,F], // High Elf
 [V,bow], // Wood Elf
 [V,M], // Drow
 [E,F], // Eladrin
 [W,V], // Shadar-kai
 [wave,F], // Sea Elf
 [slash,H('CON',true)], // Dwarf
 [W,H('CON',true)], // Hill Dwarf
 [A('STR',8,'Bludgeoning'),W], // Mountain Dwarf
 [F,H('CON',true)], // Halfling
 [E,F], // Lightfoot
 [W,H('CON',true)], // Stout
 [F,V], // Gnome
 [F,V], // Forest Gnome
 [W,A('INT',8,'Fire',30)], // Rock Gnome
 [A('CON',8,'Fire',30),M], // Dragonborn
 [flame,F], // Tiefling
 [A('CHA',8,'Radiant',60),H('CHA')], // Aasimar
 [E,slash], // Orc
 [W,A('STR',8,'Slashing')], // Half-Orc
 [W,punch], // Goliath
 [E,A('DEX',6,'Piercing')], // Goblin
 [F,slash], // Hobgoblin
 [A('STR',6,'Bludgeoning',10),A('DEX',8,'Piercing')], // Bugbear
 [M,F], // Kobold
 [bite,W], // Lizardfolk
 [E,A('DEX',6,'Slashing')], // Tabaxi
 [V,F], // Kenku
 [wave,A('CHA',6,'Thunder',30)], // Triton
 [spark,F], // Genasi
 [A('CON',8,'Thunder',30),E], // Air
 [W,V], // Earth
 [A('CON',6,'Fire',30),A('CON',8,'Fire',15)], // Fire
 [H('WIS',true),W], // Water
 [V,F], // Firbolg
 [W,H('WIS')], // Tortle
 [E,F], // Harengon
 [E,A('DEX',6,'Thunder',30)], // Aarakocra
 [A('CHA',8,'Poison',30),M], // Yuan-ti
 [V,F], // Changeling
 [W,F], // Shifter
 [W,H('CON')], // Warforged
 [E,M], // Fairy
 [F,punch], // Satyr
 [E,bow], // Centaur
 [punch,M], // Minotaur
 [V,A('STR',6,'Bludgeoning',10)], // Plasmoid
 [F,A('DEX',8,'Slashing')] // Thri-kreen
];
const effectInfo={
 evade:['Evasive burst','Double movement this turn and impose disadvantage on incoming attacks until your next turn.'],
 ward:['Guard · +2 AC','Gain +2 effective AC through the end of the next round.'],
 veil:['Obscuring veil','Attacks against you and your own attack rolls have disadvantage through the end of the next round.'],
 mark:['Expose foe','Illuminate or expose the chosen enemy; attacks against it have advantage through the end of the next round.'],
 focus:['Inspiration','Grant yourself or an ally advantage on its next attack through the end of the next round.']
};
const cleanName=label=>String(label||'Talent').replace(/^[^A-Za-z]+/,'').trim()||'Talent';
export function speciesTalent(p,index){
 if(!Number.isInteger(index)||index<0||index>1)return null;
 const race=RACES[p?.race??0],spec=specs[p?.race??0]?.[index];if(!race||!spec)return null;
 const name=cleanName(race.actions[index]),spent=Array.isArray(p.speciesTalentUsed)&&p.speciesTalentUsed.includes(index);
 const common={id:'species-'+index,name,species:true,index,spent,kind:spec.kind};
 if(spec.kind==='attack'||spec.kind==='heal'){
  const heal=spec.kind==='heal';return {...common,type:spec.kind,description:(heal?'Restore an ally’s health with '+spec.die+'-sided healing. May also restore your own HP while exploring.':'Deal weapon or magical damage with a '+spec.die+'-sided die.')+' One use per long or inn rest. Realm house rule.',ability:spec.ability,sides:spec.die,count:1,flat:0,range:spec.range,damageType:spec.damageType,trained:true,addModifier:true,fieldFood:!!spec.fieldFood};
 }
 const [label,info]=effectInfo[spec.kind];return {...common,type:'talent',effectLabel:label,range:spec.range||0,description:info+' One use per long or inn rest. Realm house rule.'}
}
export function speciesTalents(p){return [0,1].map(i=>speciesTalent(p,i)).filter(Boolean)}
export function spendSpeciesTalent(p,index){p.speciesTalentUsed=[...new Set([...(p.speciesTalentUsed||[]).filter(i=>i===0||i===1),index])];}
export function speciesSelfTarget(t){return t?.type==='talent'&&['ward','veil','evade'].includes(t.kind)}
export function speciesSupport(t){return t?.type==='heal'||t?.kind==='focus'}
export function speciesEffectActive(token,key,round){return Number.isInteger(round)&&round>0&&Number.isInteger(token?.[key])&&token[key]>=round}
export const SPECIES_EFFECTS=['speciesVeilUntil','speciesMarkUntil','speciesFocusUntil','speciesWardUntil'];
export function speciesEffectTags(t,round){return SPECIES_EFFECTS.flatMap((key,i)=>speciesEffectActive(t,key,round)?[['Veiled','Exposed','Inspired','Ward +2 AC'][i]]:[])}
export function speciesFieldEligible(p,t){return t?.type==='heal'&&!t.spent&&p.hp>0}
