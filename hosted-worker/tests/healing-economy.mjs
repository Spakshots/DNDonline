import assert from 'node:assert/strict';
import {ITEMS,servicesFor,newCharacter,marketQuote,service,useItem,PRICE_CHANGED,itemRestriction} from '../shared/rules.js';
import {worldLocations,zoneInfo} from '../shared/map.js';
import {FISH_ITEMS,FISH_SPECIES,fishingJournal} from '../shared/fishing.js';
import {itemDetails,ICON_KEYS} from '../client/src/item-icons.js';
const keyOf=o=>o.item||(o.id==='buy-ration'?'ration':o.id==='buy-potion'?'potion':null);
const hunger=[],heals=[];
const preexistingBag={ration:8,'trail-bread':4,'hearty-meal':3,'smoked-fish':1,'island-stew':2};
for(const l of worldLocations()){
 const z=zoneInfo(l.id);if(z?.building?.kind!=='shop')continue;
 const p=newCharacter('Fighter');p.gold=10000;p.inventory={...preexistingBag};const rows=servicesFor('shop',z.id,p);
 assert.equal(new Set(rows.map(o=>o.id)).size,rows.length,z.id+' distinct option IDs');
 const food=rows.filter(o=>ITEMS[keyOf(o)]?.food&&!ITEMS[keyOf(o)]?.dice);
 const recovery=rows.filter(o=>ITEMS[keyOf(o)]?.dice);
 assert.deepEqual(p.inventory,preexistingBag,'viewing merchant cannot convert inventory');
 if(food.length){assert(food.length<=2,z.id);assert(recovery.some(o=>o.price<=5),z.id+' affordable HP recovery');hunger.push(...food)}
 heals.push(...recovery);
 for(const o of recovery){
  const key=keyOf(o),item=ITEMS[key],before=p.inventory[key]||0,price=marketQuote(o.price,1.5,1).quotedUnitPrice,gold=p.gold;
  assert(item.dice>0&&!item.food&&!item.material&&!item.tool,z.id+' true healing consumable');
  assert(ICON_KEYS.includes(key));assert.match(itemDetails(key)[0],/HP/);
  assert.equal(service(p,'shop',o.id,z.id,10,1.5,()=>0,2,{quotedUnitPrice:price+1}).error,PRICE_CHANGED);
  assert.equal(p.gold,gold);assert.equal(p.inventory[key]||0,before);
  assert.equal(service(p,'shop',o.id,z.id,10,1.5,()=>0,2,{quotedUnitPrice:price}).item,key);
  assert.equal(p.gold,gold-price*2);assert.equal(p.inventory[key],before+2);
  p.hp=1;p.hunger=50;assert(useItem(p,key,()=>0).message);
  assert.equal(p.hunger,50);assert.equal(p.hp,Math.min(p.maxHp,1+item.dice+item.healBonus));assert.equal(p.inventory[key],before+1);
 }
}
assert.equal(hunger.length,30);assert.equal(heals.length,108); // V435: 95 food / 43 HP stock rows.
for(const key of ['ration','trail-bread','hearty-meal','smoked-fish','pine-nuts','oasis-dates','jungle-fruit','road-jerky','highspire-pie'])assert(hunger.some(o=>keyOf(o)===key),'important food still purchasable: '+key);
const fishHeals={sardine:[5,1,0],mackerel:[8,1,1],'river-carp':[7,1,0],'ice-perch':[7,1,2]};
for(const [key,[food,dice,bonus]] of Object.entries(fishHeals)){
 const p=newCharacter('Fighter');p.hunger=p.maxHunger;p.hp=1;p.inventory={[key]:2};p.fishingJournal={[key]:{count:7,best:42}};
 const records=fishingJournal(p);assert(FISH_SPECIES[key]);assert.equal(FISH_ITEMS[key].food,food);assert.equal(itemRestriction(p,key),'');assert.match(itemDetails(key)[0],/HP/);
 assert(useItem(p,key,()=>0).message);assert.equal(p.hp,1+dice+bonus);assert.equal(p.hunger,p.maxHunger);
 p.hp=p.maxHp;p.hunger=0;assert(useItem(p,key).message);assert.equal(p.hp,p.maxHp);assert.equal(p.hunger,food);assert.deepEqual(fishingJournal(p),records);assert(!p.inventory[key]);
}
console.log('PASS: 65 of 95 food stock rows replaced (68.4%); 108 healing stock rows, unchanged inventory and quotes, recipe staples, four common healing fish and unchanged fishing journal.');
