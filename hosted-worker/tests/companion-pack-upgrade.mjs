import assert from 'node:assert/strict';
import {stableAnimals,SPECIES,companionCapacity,companionPackLevel,packUpgradeQuote,companionView,packUpgradeDirectory} from '../shared/companions.js';
import {freshRealm,realmEvent,snapshot} from '../worker/realm.js';
let s=freshRealm();const live=new Set(['dm','a','b']),session=id=>({client_id:id,dm:id==='dm',host_id:'dm',campaign_id:'test',campaign_name:'Test'});
let now=Date.now();
const evt=(id,event,data)=>realmEvent(s,session(id),event,data,null,live,now+=1100),act=(id,d)=>evt(id,'companion-action',d),ok=(id,d)=>{const r=act(id,d);assert.equal(r.changed,true,JSON.stringify(r));return r.ack},reject=(id,d)=>assert(act(id,d).ack.error);
for(const id of live)assert(evt(id,'join',{name:id,className:'Ranger',race:0}).changed);
let a=s.players.a;const b=s.players.b;const horse=stableAnimals('emberhaven')[0];
Object.assign(a,{zone:horse.zone,x:horse.x,y:horse.y,gold:200});
ok('a',{action:'buy',id:horse.id,price:32});const own=a.companion;own.name='Moonwind';own.inventory={ration:16};
const handler=companionView(s,a,live).find(x=>x.handlerOnly);assert(handler);assert.equal(handler.id,'handler:'+horse.id);assert.equal(handler.x,horse.x-20);assert.equal(handler.packUpgrade.capacity,16);assert.equal(handler.packUpgrade.nextCapacity,24);assert.equal(handler.packUpgrade.price,16);assert.equal(companionCapacity(own),16);
const quote={action:'upgrade-pack',id:own.id,handlerId:handler.id,expectedLevel:0,price:16,upgradeId:'pack-upgrade-001'};
Object.assign(b,{zone:horse.zone,x:horse.x,y:horse.y,gold:200});reject('b',quote);assert.equal(b.gold,200);
reject('a',{...quote,price:1});reject('a',{...quote,handlerId:'stable:fake:0'});assert.equal(a.gold,168);
a.ghost=true;reject('a',quote);a.ghost=false;
const hp=a.hp;a.hp=0;reject('a',quote);a.hp=hp;
s.board.encounter={phase:'active',id:'test',members:['a']};reject('a',quote);s.board.encounter=null;
a.gold=15;reject('a',quote);a.gold=168;
a.zone='verdant';reject('a',quote);a.zone=horse.zone;
// Same eligible location, no second radius test after opening the menu.
a.x=1;a.y=1;const first=ok('a',quote);assert.match(first.message,/24 items/);assert.equal(a.gold,152);assert.equal(own.name,'Moonwind');assert.equal(own.species,'horse');assert.deepEqual(own.inventory,{ration:16});assert.equal(first.profile.companionPack.capacity,24);
assert.equal(first.profile.companionPack.level,1);assert.equal(first.profile._packUpgradeReceipts,undefined);assert.equal(first.profile._packUpgradeVendors,undefined);assert.deepEqual(first.profile.packUpgradeDirectory.emberhaven,{handlers:1,total:2,remaining:1});assert.equal(first.companions.find(x=>x.handlerOnly).packUpgradeRemaining,1);
assert.equal(ok('a',quote).message,first.message);assert.equal(a.gold,152);
reject('a',{...quote,upgradeId:'pack-upgrade-002'});reject('a',{...quote,price:2});assert.equal(a.gold,152);
a.inventory.ration=20;ok('a',{action:'deposit',id:own.id,key:'ration',quantity:8});assert.equal(own.inventory.ration,24);reject('a',{action:'deposit',id:own.id,key:'ration',quantity:1});
s.priceMultiplier=1.5;a.bigotTaxUntil=now+100000;
const next=packUpgradeQuote(own,1.5,2);assert.equal(next.price,72);const second={...quote,expectedLevel:1,price:72,upgradeId:'pack-upgrade-003'};reject('a',{...second,price:24});ok('a',second);assert.equal(a.gold,80);assert.equal(companionCapacity(own),32);assert.equal(companionPackLevel(own),2);assert(packUpgradeQuote(own));assert.equal(companionView(s,a,live).find(x=>x.handlerOnly).packUpgradeRemaining,0);assert.equal(companionView(s,a,live).find(x=>x.handlerOnly).packUpgrade,null);
assert.match(act('a',{...second,expectedLevel:2,upgradeId:'pack-upgrade-004'}).ack.error,/both upgrades/);assert.equal(a.gold,80);
const serialized=JSON.parse(JSON.stringify(s));assert.equal(companionCapacity(serialized.players.a.companion),32);assert.equal(serialized.players.a.companion.name,'Moonwind');assert.equal(serialized.players.a.companion.inventory.ration,24);
assert.deepEqual(packUpgradeDirectory(a).emberhaven,{handlers:1,total:2,remaining:0});assert.equal(packUpgradeDirectory(a).sunstone,undefined);
const bView=snapshot(s,session('b'),live,0,1);assert.equal(bView.board.companions.find(c=>c.ownerId==='a').name,'Moonwind');assert.equal(bView.board.companions.find(c=>c.ownerId==='a').inventory,undefined);assert.equal(bView.board.companions.find(c=>c.ownerId==='a').packLevel,undefined);assert.deepEqual(bView.profile.packUpgradeDirectory.emberhaven,{handlers:1,total:2,remaining:2});assert.equal(bView.players.find(player=>player.id==='a')?.packUpgradeDirectory,undefined);
for(const [species,meta] of Object.entries(SPECIES)){assert.equal(companionCapacity({species}),meta.capacity);assert(companionCapacity({species,packLevel:2})>meta.capacity)}
// Reload and visit two additional handlers. The same character gets six
// upgrades in total; none of the previous storage or items is discarded.
s=serialized;a=s.players.a;a.gold=1000;const otherVendors=['verdant','sunstone'];
for(const zone of otherVendors){
 a.zone=zone;
 const seller=companionView(s,a,live).find(x=>x.handler&&x.packUpgrade);
 assert(seller);assert.equal(seller.packUpgradeRemaining,2);
 for(let i=0;i<2;i++){
  const v=companionView(s,a,live).find(x=>x.id===seller.id),q=v.packUpgrade;
  assert(q);assert.equal(v.packUpgradeRemaining,2-i);
  const d={action:'upgrade-pack',id:a.companion.id,handlerId:v.id,expectedLevel:q.level,price:q.price,upgradeId:'pack-multi-'+zone+'-'+i};
  const gold=a.gold;reject('a',{...d,price:q.price+1});assert.equal(a.gold,gold);
  ok('a',d);assert.equal(a.gold,gold-q.price);assert.equal(companionCapacity(a.companion),q.nextCapacity);
 }
 const used=companionView(s,a,live).find(x=>x.id===seller.id);assert.equal(used.packUpgradeRemaining,0);assert.equal(used.packUpgrade,null);
 assert.match(act('a',{action:'upgrade-pack',id:a.companion.id,handlerId:seller.id,expectedLevel:a.companion.packLevel,price:72,upgradeId:'pack-extra-'+zone}).ack.error,/both upgrades/);
}
assert.equal(a.companion.packLevel,6);assert.equal(companionCapacity(a.companion),64);assert.deepEqual(a.companion.inventory,{ration:24});
// The sold-out display alias refers to the same NPC, even when the other
// stable animal is still available. A new companion or rename never resets it.
const sunVendors=stableAnimals('sunstone');assert(sunVendors.length>1);const sun=sunVendors[0];
s.players.b.companion={id:sun.id,species:sun.species,name:'Sold animal',inventory:{}};
a.companion={id:'new-pet',species:'mule',name:'New companion',inventory:{ration:4}};
const alias='handler:'+sun.id,afterSale=companionView(s,a,live).find(x=>x.id===alias),other=companionView(s,a,live).find(x=>x.id===sunVendors[1].id);
assert(afterSale?.handlerOnly);assert.equal(afterSale.packUpgradeRemaining,0);assert.equal(other.packUpgradeRemaining,2);
assert.match(act('a',{action:'upgrade-pack',id:a.companion.id,handlerId:alias,expectedLevel:0,price:24,upgradeId:'pack-alias-003'}).ack.error,/both upgrades/);
const otherId=other.id,q=other.packUpgrade;ok('a',{action:'upgrade-pack',id:a.companion.id,handlerId:otherId,expectedLevel:q.level,price:q.price,upgradeId:'pack-other-sun'});assert.equal(a.companion.packLevel,1);assert.deepEqual(a.companion.inventory,{ration:4});
// Preserve unknown legacy upgrades without arbitrarily debiting the vendor;
// old known receipts count against the exact stable NPC that sold them.
delete a._packUpgradeVendors;a._packUpgradeReceipts=[];a.companion.packLevel=2;a.zone='emberhaven';
assert.equal(companionCapacity(a.companion),56);assert.equal(companionView(s,a,live).find(x=>x.handler).packUpgradeRemaining,2);
a._packUpgradeReceipts=[{id:'old-1',fingerprint:JSON.stringify(['old-pet','handler:'+horse.id,0,16])}];
assert.equal(companionView(s,a,live).find(x=>x.handler).packUpgradeRemaining,1);
const old=companionView(s,a,live).find(x=>x.handler);ok('a',{action:'upgrade-pack',id:a.companion.id,handlerId:old.id,expectedLevel:2,price:old.packUpgrade.price,upgradeId:'legacy-migration'});assert.equal(a.companion.packLevel,3);assert.equal(companionCapacity(a.companion),68);
assert.equal(companionView(s,a,live).find(x=>x.handler).packUpgradeRemaining,0);assert.deepEqual(a.companion.inventory,{ration:4});
assert(Number.isSafeInteger(companionCapacity({species:'mule',packLevel:Number.MAX_SAFE_INTEGER})));
assert.equal(packUpgradeQuote({species:'mule',packLevel:Number.MAX_SAFE_INTEGER}),null);
console.log('PASS pack quotes, owner/ghost/location eligibility, retry safety, six upgrades across three NPCs, two per vendor, persistent alias/companion replacement limits, known and unknown legacy migration, private ledger, safe numerical bounds and inventory preservation.');
