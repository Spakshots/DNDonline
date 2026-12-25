import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';import {readFileSync} from 'node:fs';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {merchantCatalog,merchantView,merchantOptionTab}=await import('../client/src/merchant-catalog.js');
const {servicesFor,newCharacter,sellPrice,ITEMS}=await import('../shared/rules.js');
const {worldLocations,zoneInfo}=await import('../shared/map.js');
const player=newCharacter('Fighter');player.gold=10000;player.inventory={ration:30,'Longsword':3,'Dagger:epic':2,'hearty-meal':4,potion:0,missing:5};
let locations=0,all=0;
for(const z of worldLocations().map(l=>zoneInfo(l.id)).filter(z=>z?.biome==='interior'&&z.building)){
 const options=servicesFor(z.building.kind,z.id,player),c=merchantCatalog(z.building.kind,options,player.inventory);
 const actual=c.tabs.flatMap(t=>merchantView(c,t.key).rows).filter(r=>r.kind==='option').map(r=>r.value.id);
 assert.deepEqual(actual.sort(),options.map(o=>o.id).sort(),z.id+' every original option retained exactly once');
 assert.equal(c.tabs.some(t=>t.key==='sell'),z.building.kind==='shop');assert.equal(c.sections.sell.length,z.building.kind==='shop'?Object.entries(player.inventory).filter(([k,n])=>n>0&&sellPrice(k)!==null).length:0);
 for(const t of c.tabs){const v=merchantView(c,t.key,'no-such-merchant-item');assert.equal(v.matching,0);assert.equal(v.active,t.key);assert.equal(v.quantity,['buy','sell'].includes(t.key));assert.equal(merchantView(c,t.key).rows.length,t.count)}
 locations++;all+=options.length;
}
const shop=merchantCatalog('shop',servicesFor('shop','interior:emberhaven:3',player),player.inventory);
assert(shop.tabs.some(t=>t.key==='craft'));assert.equal(merchantView(shop,'buy','longsword').rows.every(r=>r.value.gear&&r.name.toLowerCase().includes('longsword')),true);
assert(merchantView(shop,'craft','tideglass').matching>0);assert.equal(merchantView(shop,'sell','ration').rows[0].count,30);
const healingShop=merchantCatalog('shop',[
 {id:'buy-sardine',item:'sardine',name:'Sardine'},
 {id:'buy-syrup',item:'silverwood-syrup',name:'Silverwood syrup'},
 {id:'buy-ration',name:'Travel ration'},
 {id:'buy-potion',name:'Healing potion'},
 {id:'buy-sword',gear:'Longsword',name:'Longsword'}],{sardine:1,'silverwood-syrup':1,ration:1});
assert.deepEqual(merchantView(healingShop,'buy','healing').rows.map(r=>r.name),['Sardine','Silverwood syrup','Healing potion']);
assert.deepEqual(merchantView(healingShop,'buy','combat healing').rows.map(r=>r.name),['Silverwood syrup','Healing potion']);
assert.deepEqual(merchantView(healingShop,'sell','health hunger').rows.map(r=>r.name),['Sardine']);
assert.equal(merchantOptionTab({id:'regional:activity'}),'services');assert.equal(merchantOptionTab({id:'signature:abc',forge:true,signature:true}),'craft');
const html=readFileSync('client/index.html','utf8'),main=readFileSync('client/src/main.js','utf8');
for(const id of ['merchant-browser','merchant-tabs','merchant-search','merchant-matches','merchant-clear-search','merchant-notices'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
assert(main.includes("merchantQuantity=1;$('merchant-count').value='1';resetMerchantBrowser()"));assert(main.includes("expectedSite:z.id")&&main.includes("merchantPurchaseRestriction(profile,option,price,quantity)")&&main.includes("merchantSaleRestriction(profile,key,quantity)"));
console.log('PASS '+locations+' actual interiors and '+all+' options retained once, separate buy/craft/services/sell, searchable categories and unchanged server quote restrictions.');
const custom=readFileSync('client/src/custom-world-explorer.js','utf8');
for(const id of ['custom-merchant-browser','custom-merchant-tabs','custom-merchant-search','custom-merchant-matches','custom-merchant-clear-search'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
assert(custom.includes('merchantCatalog(shopKind,options,p.inventory)')&&custom.includes('resetShopBrowser();shop.hidden=false;renderShop()')&&custom.includes("expectedSite},r=>"));
const source=main.slice(main.indexOf('function showQuestLocation'),main.indexOf('function openMap'));
assert(source.includes('atlasQuest={id,label,kind}')&&source.includes('freshAtlasView({panel:atlasPanel')&&source.includes('focus:false'));
console.log('PASS shared merchant classification in custom world, exact service destination and fresh quest-driven map open.');
