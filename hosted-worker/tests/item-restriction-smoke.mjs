import assert from 'node:assert/strict';
import {newCharacter,itemRestriction} from '../shared/rules.js';
import {equipGear} from '../shared/equipment.js';
const r=newCharacter('Ranger');r.inventory['Splint Armor:epic']=1;r.inventory['Chain Shirt']=1;
assert.match(itemRestriction(r,'Splint Armor:epic'),/heavy armor/);assert.equal(itemRestriction(r,'Chain Shirt'),'');assert.match(itemRestriction(r,'ration'),/already full/);assert.match(itemRestriction(r,'potion'),/full health/);r.hp--;assert.equal(itemRestriction(r,'potion'),'');r.hunger--;assert.equal(itemRestriction(r,'ration'),'');
const f=newCharacter('Fighter');f.inventory.Shield=1;f.inventory.Longbow=1;equipGear(f,'Shield');assert.match(itemRestriction(f,'Longbow'),/shield/);equipGear(f,null,'shield',true);equipGear(f,'Longbow');assert.match(itemRestriction(f,'Shield'),/two-handed/);
assert.match(itemRestriction(f,'Plate Armor'),/do not own/);console.log('PASS: precise item restrictions for training, health, hunger, equipment conflicts and ownership');
