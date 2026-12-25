import {RACES} from './races.js';
export const CREATURE_SIZES=Object.freeze(['Tiny','Small','Medium','Large','Huge','Gargantuan']);
const smallRaces=/Halfling|Gnome|Goblin|Kobold|Fairy/;
const presetSizes={bird:'Tiny',bat:'Tiny',frog:'Tiny',hare:'Tiny',fox:'Small',lizard:'Small',scorpion:'Small',bear:'Large',yeti:'Large',drake:'Large',crocodile:'Large',guardian:'Large',sentinel:'Large',crystal:'Large'};
export function creatureSize(o){
 if(CREATURE_SIZES.includes(o?.creatureSize))return o.creatureSize;
 if(o?.ownerId&&smallRaces.test(RACES[o.race]?.name||''))return 'Small';
 return Object.hasOwn(presetSizes,o?.enemyPreset)?presetSizes[o.enemyPreset]:'Medium';
}
