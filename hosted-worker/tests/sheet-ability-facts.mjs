import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {sheetAbilityFacts}=await import('../client/src/sheet-ability-facts.js');
const {newCharacter}=await import('../shared/rules.js');
const {speciesTalents}=await import('../shared/species-talents.js');
const {RACES}=await import('../shared/races.js');
const {listAbilities}=await import('../shared/custom-abilities.js');
const player=newCharacter('Ranger');player.abilities.DEX=18;
const shot=sheetAbilityFacts(player,listAbilities(player)[0]);
assert.match(shot.formula,/Attack d20 \+ 6 · On hit: 1d8\+4 Piercing/);
assert.match(shot.usage,/150 ft when range limits apply/);assert.match(shot.preview,/does not change anyone’s HP/);
for(let race=0;race<RACES.length;race++)for(const t of speciesTalents({...player,race})){
 const facts=sheetAbilityFacts({...player,race},t);
 assert(facts.formula);assert.match(facts.usage,/1 action/);assert.match(facts.charges,/1 \/ 1 use/);assert.equal(facts.preview,'');
}
const dwarf={...player,race:8,speciesTalentUsed:[0],rules:{hunger:true}};const talents=speciesTalents(dwarf);
assert.match(sheetAbilityFacts(dwarf,talents[0]).charges,/0 \/ 1/);assert.match(sheetAbilityFacts(dwarf,talents[1]).field,/10 hunger/);
assert(!sheetAbilityFacts({...dwarf,rules:{hunger:false}},talents[1]).field.includes('10 hunger'));
const drow=speciesTalents({...player,race:4});
assert.match(sheetAbilityFacts(player,drow[0]).usage,/Self/);assert.match(sheetAbilityFacts(player,drow[1]).usage,/Enemy/);
console.log('PASS: actual class formulas, all species action costs and charges, ally/self and enemy targets, field healing and hunger rule, preview-only dice distinction.');
