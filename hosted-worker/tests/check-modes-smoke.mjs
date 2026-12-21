import assert from 'node:assert/strict';
import {newCharacter,characterCheck,setSkillTraining,skillTraining,modifier} from '../shared/rules.js';
const p=newCharacter('Ranger'),roll=()=>{let i=0;return()=>[.1,.9][i++]};
for(const [mode,face] of [['normal',3],['advantage',19],['disadvantage',3]]){const check=characterCheck(p,{ability:'DEX',mode},roll());assert.equal(check.face,face);assert.equal(check.rolls.length,mode==='normal'?1:2);assert.equal(check.total,face+modifier(p.abilities.DEX))}
assert.equal(characterCheck(p,{ability:'DEX',mode:'invalid'},roll()),null);
for(const level of [0,1,2,0]){assert(!setSkillTraining(p,'Perception',level).error);assert.equal(skillTraining(p,'Perception'),level);assert.equal(characterCheck(p,{kind:'skill',skill:'Perception'},()=>.5).modifier,modifier(p.abilities.WIS)+level*p.proficiency)}
assert(setSkillTraining(p,'Fake',2).error);assert(setSkillTraining(p,'Perception',3).error);
console.log('PASS: two d20 advantage/disadvantage, unchanged normal checks, expertise, skill validation and exact modifiers.');
