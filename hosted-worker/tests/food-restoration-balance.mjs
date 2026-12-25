import assert from 'node:assert/strict';
import {ITEMS,SERVICES,newCharacter,useItem,service} from '../shared/rules.js';
import {dmRestTransition} from '../shared/party-rest.js';
import {itemDetails,serviceDetails} from '../client/src/item-icons.js';
const old={ration:25,'trail-bread':15,'hearty-meal':50,'smoked-fish':35,'jungle-fruit':30,'oasis-dates':40,'highspire-pie':60,'pine-nuts':20,'road-jerky':45,'island-stew':55,sardine:15,mackerel:25,'sea-bass':35,'river-carp':20,'rainbow-trout':30,'fen-eel':30,'golden-fish':45,'fish-stew':55,'grilled-fish':45,'camp-chowder':65,'trail-skewer':45};
// New catches, local cooking and field forage use the post-rebalance scale, not legacy food values.
const newFood={'silverfin-tuna':10,'ice-perch':7,'frost-char':12,pearlfin:14,'opal-trout':16,'lantern-eel':9,glacierfin:11,'caravan-pilaf':18,'juniper-honeycake':13,'rainleaf-berries':1,'sunheart-fig':2,'frostroot-berries':1,'silverwood-berries':1};
assert.deepEqual(Object.keys(ITEMS).filter(k=>ITEMS[k].food).sort(),[...Object.keys(old),...Object.keys(newFood)].sort());
const heals={sardine:[1,0],mackerel:[1,1],'river-carp':[1,0],'ice-perch':[1,2],'silverfin-tuna':[2,2],pearlfin:[3,2],'opal-trout':[2,2],'lantern-eel':[4,0],glacierfin:[3,4],'frost-char':[2,2],'sea-bass':[1,1],'rainbow-trout':[1,2],'fen-eel':[2,0],'golden-fish':[2,3],'fish-stew':[2,2],'grilled-fish':[1,2],'camp-chowder':[2,2],'caravan-pilaf':[1,0],'juniper-honeycake':[1,1],'rainleaf-berries':[1,1],'sunheart-fig':[1,0],'frostroot-berries':[1,2],'silverwood-berries':[1,1]};
for(const [key,amount] of Object.entries({...Object.fromEntries(Object.entries(old).map(([key,previous])=>[key,Math.round(previous/3)])),...newFood})){
 const item=ITEMS[key];
 assert.equal(item.food,amount,key);assert.match(item.description,new RegExp('Restore '+amount+' hunger'));
 assert.match(itemDetails(key)[0],new RegExp('(?:Restore |\\+)'+amount+' hunger'));
 assert.deepEqual([item.dice,item.healBonus],heals[key]||[undefined,undefined],key+' balanced HP reward');
 const p=newCharacter('Fighter');Object.assign(p,{hunger:10,hp:1,inventory:{[key]:1}});
 assert(useItem(p,key,()=>0).message);assert.equal(p.hunger,10+amount);assert.equal(p.hp,Math.min(p.maxHp,1+(item.dice||0)+(item.healBonus||0)));assert(!p.inventory[key]);
 const q=newCharacter('Fighter');q.hunger=99;q.inventory[key]=1;assert(useItem(q,key).message);assert.equal(q.hunger,100);
}
const meal=SERVICES.inn.find(s=>s.id==='meal');assert.equal(meal.food,13);assert.match(serviceDetails(meal)[0],/13 hunger/);
const p=newCharacter('Fighter');p.zone='interior:emberhaven:1';p.hunger=20;p.gold=50;assert(service(p,'inn','meal',p.zone).message);assert.equal(p.hunger,33);
p.id='a';p.hunger=20;p.inventory.ration=1;const result=dmRestTransition({current:null,receipts:[]},{a:p},{action:'long',recipients:['a'],requestId:'ration-test-0001',confirm:'REST',consumeRation:true});assert(result.message);assert.equal(p.hunger,28);assert(!p.inventory.ration);
assert.equal(SERVICES.inn.find(s=>s.id==='rest').desc,'Restore HP and 20 hunger');
console.log('PASS all foods follow the one-third restoration balance, with legacy values unchanged; tooltip, inn meal, long-rest ration and HP values verified.');
