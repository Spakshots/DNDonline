import assert from 'node:assert/strict';
import {REGIONAL_ITEMS,REGIONAL_MISSIONS,REGIONAL_RECIPES,regionalOptions,regionalJournal} from '../shared/regional-services.js';
import {service,newCharacter,servicesFor,explore,recordVisit,ITEMS,useItem,sellPrice} from '../shared/rules.js';
import {zoneInfo,REGIONS} from '../shared/map.js';
const char=()=>{const p=newCharacter();p.gold=500;return p};
let tested=0;
for(const [key,m] of Object.entries(REGIONAL_MISSIONS)){
 const zone='interior:'+key,z=zoneInfo(zone),p=char();assert(z);assert(m.visits.every(v=>zoneInfo(v)));
 assert(servicesFor(z.building.kind,zone,p).some(o=>o.id==='regional:accept'));
 assert(service(p,z.building.kind,'regional:complete',zone).error);assert(service(p,z.building.kind,'regional:accept',zone).message);
 assert(service(p,z.building.kind,'regional:accept',zone).error);for(const v of m.visits)recordVisit(p,v);
 assert(service(p,z.building.kind,'regional:complete',zone).error);
 p.ghost=true;for(const v of m.visits)explore(p,v);assert.equal(regionalJournal(p)[0].steps.filter(x=>x.label.startsWith('Visit')&&x.done).length,0);p.ghost=false;
 for(const v of m.visits)explore(p,v);for(const [k,n] of Object.entries(m.items))p.inventory[k]=n;
 const beforeGold=p.gold,beforeXP=p.xp,beforeReward=p.inventory[m.reward]||0;assert(service(p,z.building.kind,'regional:complete',zone).message);assert.equal(p.gold,beforeGold+m.gold);assert.equal(p.xp,beforeXP+m.xp);assert.equal(p.inventory[m.reward]||0,beforeReward-(m.items[m.reward]||0)+1);assert.equal(regionalJournal(p)[0].status,'complete');assert(service(p,z.building.kind,'regional:complete',zone).error);tested++;
}
for(const z of Object.values(REGIONS))for(const b of z.buildings){const zone='interior:'+b.id,p=char();
 for(const opt of regionalOptions(zone,p).filter(o=>o.item)){assert.equal(opt.price,REGIONAL_ITEMS[opt.item].price);assert(service(p,b.kind,opt.id,zone,0,2).message);assert.equal(p.gold,500-2*opt.price);assert(p.inventory[opt.item]);assert(sellPrice(opt.item)<opt.price);p.gold=500}
 if(REGIONAL_RECIPES[b.id]){const r=REGIONAL_RECIPES[b.id],c=char();c.inventory={};assert(service(c,b.kind,'regional:recipe',zone).error);c.inventory={...r.input};assert(service(c,b.kind,'regional:recipe',zone).message);assert.equal(c.inventory[r.output],1);for(const k of Object.keys(r.input))assert(!c.inventory[k])}
 if(regionalOptions(zone,p).some(o=>o.id==='regional:activity')){assert(service(p,b.kind,'regional:activity',zone,1000000).message);assert(service(p,b.kind,'regional:activity',zone,1000001).error)}

}
assert(!servicesFor('shop','interior:emberhaven:3').some(o=>o.item==='smoked-fish'));
for(const [k,v] of Object.entries(REGIONAL_ITEMS)){assert.equal(ITEMS[k],v);const p=char();p.inventory[k]=1;p.hunger=10;p.hp=1;assert(useItem(p,k,()=>0).message);assert(!p.inventory[k])}
console.log('PASS: '+tested+' distinct one-time commissions, regional stock, no teleport/ghost shortcut, consumables and price rules.');

// Every settlement offers its own locally themed, meaningful check activity,
// with distinct location, skill, reward, and cooldown, not a generic shop.
import {regionalActivityEligibility,regionalTrade} from '../shared/regional-services.js';
const seen=new Set(),names=new Set(),skills=new Set();
for(const [region,z] of Object.entries(REGIONS)){
 const activities=z.buildings.flatMap(b=>{const zone='interior:'+b.id,p=char();const e=regionalActivityEligibility(p,zone,0);return e.activity?[{zone,b,p,activity:e.activity}]:[]});
 assert(activities.length>=1,'missing signature activity '+region);
 for(const {zone,p,activity:a} of activities){
  seen.add(region);assert(!names.has(a.name));names.add(a.name);skills.add(a.skill);
  p.inventory={};const now=10000000;
  const success=regionalTrade(p,zone,'regional:activity',0,()=>{},(p,k)=>p.inventory[k]=(p.inventory[k]||0)+1,now,()=>({face:20,modifier:8,total:28}));
  assert.equal(p.inventory[a.output],1);assert(success.regionalRoll&&success.message.includes(a.name));
  assert(regionalActivityEligibility(p,zone,now+1).error);
  const failed=regionalTrade(p,zone,'regional:activity',0,()=>{},(p,k)=>p.inventory[k]=(p.inventory[k]||0)+1,now+a.cooldown,()=>({face:1,modifier:0,total:1}));
  assert.equal(p.inventory[a.output],1);assert(failed.regionalRoll);
 }
}
assert.equal(seen.size,11);assert(skills.size>=8);
const stew=regionalOptions('interior:emberhaven:5',char()).find(o=>o.id==='regional:fish-stew');
assert(stew.desc.includes('+'+ITEMS['fish-stew'].food+' hunger'));
console.log('PASS all eleven towns offer distinctive local checks with authoritative rewards, cooldowns and correct food tooltip.');
