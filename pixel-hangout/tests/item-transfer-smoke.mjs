import assert from 'node:assert/strict';
import {newCharacter} from '../shared/rules.js';
import {equipmentFor} from '../shared/equipment.js';
import {giftItems,transferGift} from '../shared/item-transfer.js';
const a={...newCharacter('Fighter'),id:'a'},b={...newCharacter('Ranger'),id:'b'};
const before=a.gold+b.gold;assert.equal(transferGift(a,b,'gold',4).label,'4 GP');assert.equal(a.gold+b.gold,before);
const held=equipmentFor(a).weapon;assert(!giftItems(a).some(i=>i.key===held));assert(transferGift(a,b,held,1).error);
assert(transferGift(a,b,'ration',-1).error);assert(transferGift(a,b,'ration',1.5).error);assert(transferGift(a,b,'__proto__',1).error);assert(transferGift(a,a,'ration',1).error);
assert.equal(transferGift(a,b,'ration',2).quantity,2);assert.equal(a.inventory.ration,1);assert.equal(b.inventory.ration,5);a.inventory[held]=2;assert.equal(transferGift(a,b,held,1).quantity,1);assert.equal(equipmentFor(a).weapon,held);b.inventory.ration=999;assert(transferGift(a,b,'ration',1).error);assert.equal(a.inventory.ration,1);console.log('PASS: gift gold and inventory conservation, equipped item protection, invalid/overflow/self rejection.');
