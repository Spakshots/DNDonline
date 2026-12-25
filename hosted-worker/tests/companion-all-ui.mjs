import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
class Node{
 constructor(tag){this.tagName=tag;this.children=[];this.parent=null;this.dataset={};this.attributes={};this.hidden=false;this.disabled=false;this.className='';this.nodeValue='';this.classList={add(){}}}
 setAttribute(k,v){this.attributes[k]=v}set textContent(v){this.replaceChildren();this.nodeValue=String(v)}get textContent(){return this.nodeValue+this.children.map(c=>c.textContent).join('')}get lastChild(){return this.children.at(-1)}
 prepend(...nodes){for(const n of nodes.reverse())this.insertBefore(n,this.children[0]||null)}append(...nodes){for(const n of nodes)this.insertBefore(n,null)}replaceChildren(...nodes){for(const n of this.children)n.parent=null;this.children=[];this.nodeValue='';this.append(...nodes)}
 insertBefore(n,ref){n.remove();n.parent=this;const i=ref?this.children.indexOf(ref):-1;if(i===-1)this.children.push(n);else this.children.splice(i,0,n)}remove(){if(this.parent){const a=this.parent.children;a.splice(a.indexOf(this),1);this.parent=null}}
 getContext(){return {fillRect(){}}}contains(n){return !!n&&(n===this||this.children.some(c=>c.contains(n)))}
 querySelectorAll(tag){const check=n=>tag.startsWith('.')?n.className===tag.slice(1):n.tagName===tag;return this.children.flatMap(c=>[...(check(c)?[c]:[]),...c.querySelectorAll(tag)])}
 querySelector(tag){return this.querySelectorAll(tag)[0]||null}
}
const ids=new Map();globalThis.document={activeElement:null,getElementById:k=>{if(!ids.has(k))ids.set(k,new Node('div'));return ids.get(k)},createElement:t=>new Node(t),createTextNode:t=>{const n=new Node('#text');n.nodeValue=String(t);return n}};
const p={id:'hero',companion:{id:'mule1',species:'mule',name:'Mule',inventory:{potion:5}},companionPack:{available:[{key:'ration',name:'Ration',count:30}]}};
globalThis.window={realmCompanions:[]};
let sent,reply;
const listeners=new Map();const socket={on(event,cb){listeners.set(event,cb)},timeout(){return this},emit(event,data,cb){if(event==='companion-action'||event==='npc-encounter'){sent=data;reply=cb}}};
const {setupCompanions,companionTravelBenefit}=await import('../client/src/companion-ui.js');
let zone='emberhaven',vendorSearches=0;const ui=setupCompanions({socket,position:()=>({zone,x:0,y:0}),profile:()=>p,refresh(){},notify(){},findUpgradeVendors:()=>{vendorSearches++;return true}});
window.openCompanion({id:'mule1'});const body=document.getElementById('companion-content');
const find=text=>body.querySelectorAll('button').find(b=>b.textContent===text);
assert(find('Find pack upgrades'));find('Find pack upgrades').onclick();assert.equal(vendorSearches,1);assert(document.getElementById('companion-panel').hidden);window.openCompanion({id:'mule1'});
const capacity=body.querySelector('.companion-capacity'),meter=body.querySelector('progress');assert.equal(meter.max,32);assert.equal(meter.value,5);assert.match(capacity.textContent,/27 items of free space/);assert(find('Pack max'));find('Pack max').onclick();assert.deepEqual(sent,{action:'deposit',id:'mule1',key:'ration',quantity:27});
reply(null,{message:'Packed'});find('Take all').onclick();assert.deepEqual(sent,{action:'withdraw',id:'mule1',key:'potion',quantity:5});
reply(null,{message:'Retrieved'});p.companionPack.available[0].count=8;window.openCompanion({id:'mule1'});assert(find('Pack all'));find('Pack all').onclick();assert.deepEqual(sent,{action:'deposit',id:'mule1',key:'ration',quantity:8});
reply(null,{message:'Packed'});p.companion.inventory={ration:32};window.openCompanion({id:'mule1'});assert.match(body.querySelector('.companion-capacity').textContent,/Pack full/);assert.equal(body.querySelector('progress').value,32);assert(find('Pack max').disabled);const fullRow=body.querySelectorAll('input').find(n=>n.dataset.companionField==='deposit:ration');assert(fullRow.disabled);assert.equal(fullRow.attributes['aria-invalid'],'false');
console.log('PASS animal pack all/take all, maximum, capacity indicator and full pack controls.');

const {worldLocations,zoneInfo}=await import('../shared/map.js');const trail=type=>worldLocations().find(z=>z.kind==='Trail'&&zoneInfo(z.id).biome===type).id;
assert.equal(companionTravelBenefit(p,'emberhaven'),null);
p.companion={id:'husky',species:'husky',name:'Husky',inventory:{}};window.openCompanion({id:'husky'});
assert.match(body.querySelector('.companion-travel-perk').textContent,/snowy trails · \+25% speed/);assert.equal(body.querySelector('.companion-travel-perk').dataset.active,'false');
zone=trail('snow');ui.refresh();assert.match(body.querySelector('.companion-travel-perk').textContent,/active · \+25% speed/);assert.equal(body.querySelector('.companion-travel-perk').dataset.active,'true');
zone=trail('desert');ui.refresh();assert.equal(body.querySelector('.companion-travel-perk').dataset.active,'false');
for(const [species,expected] of [['camel',25],['horse',18]]){p.companion.species=species;assert.match(companionTravelBenefit(p,zone).text,new RegExp('active · \\+'+expected+'% speed'))}
p.ghost=true;assert.match(companionTravelBenefit(p,zone).text,/paused/);
console.log('PASS companion travel status uses authoritative biome speed, changes with terrain, and adds no status for storage-only pets.');

p.ghost=false;p.hp=10;p.gold=100;p.companion={id:'mule-up',species:'mule',name:'Pebble',inventory:{ration:32}};delete p.companionPack.capacity;zone='emberhaven';
window.realmCompanions=[{id:'handler:stable:emberhaven:0',handler:true,handlerOnly:true,zone,name:'Stable handler',packUpgradeRemaining:2,packUpgrade:{level:0,nextLevel:1,capacity:32,nextCapacity:44,price:24}}];
window.openCompanion({id:'mule-up'});assert.equal(body.querySelector('progress').max,32);assert(!find('Upgrade storage · 24 GP'));
window.openCompanion(window.realmCompanions[0]);assert.match(body.textContent,/Expand storage from 32 to 44 items · 24 GP/);assert.match(body.textContent,/2 of 2 upgrades remaining/);const buy=find('Upgrade storage · 24 GP');assert(buy&&!buy.disabled);buy.onclick();
const firstUpgrade={...sent};assert.deepEqual({...firstUpgrade,upgradeId:'receipt'},{action:'upgrade-pack',id:'mule-up',handlerId:'handler:stable:emberhaven:0',expectedLevel:0,price:24,upgradeId:'receipt'});
reply(new Error('timeout'));find('Upgrade storage · 24 GP').onclick();assert.deepEqual(sent,firstUpgrade,'retry keeps the same quote and request identifier');
p.companion.packLevel=1;p.gold=76;p.companionPack.capacity=44;window.realmCompanions[0].packUpgradeRemaining=1;window.realmCompanions[0].packUpgrade={level:1,nextLevel:2,capacity:44,nextCapacity:56,price:36};
reply(null,{message:'Upgraded'});find('Manage Pebble’s pack').onclick();assert.equal(body.querySelector('progress').max,44);assert.match(body.textContent,/44 pack items/);assert.match(body.querySelector('.companion-capacity').textContent,/12 items of free space/);
p.gold=0;window.openCompanion(window.realmCompanions[0]);assert(find('Upgrade storage · 36 GP').disabled);assert.match(body.textContent,/1 of 2 upgrades remaining/);
p.companion.packLevel=2;window.realmCompanions[0].packUpgradeRemaining=0;window.realmCompanions[0].packUpgrade=null;ui.refresh();assert.match(body.textContent,/Both upgrades purchased from this handler. Visit another stable handler/);assert(!body.querySelectorAll('button').some(b=>b.textContent.startsWith('Upgrade storage')));assert.match(body.textContent,/no total upgrade limit/);find('Find other pack upgrades').onclick();assert.equal(vendorSearches,2);
console.log('PASS stable handler upgrade offers, level-specific prices, timeout-safe ticket, updated pack meter and space, gold restriction and per-handler allowance.');

const dmButton=document.getElementById('dm-animal-requests');
const update=(dm,animalRequests=[],requests=[])=>listeners.get('board-state')({dm,animalRequests,wildlife:{requests}});
update(true);assert(dmButton.hidden,'no empty permanent DM tool');const request={id:'a',playerId:'hero',playerName:'Hero',action:'adopt',species:'mule',skill:'Animal Handling',dc:10,roll:{total:11}};
update(true,[request]);assert(!dmButton.hidden);assert.equal(dmButton.textContent,'Animal rulings (1)');dmButton.onclick();assert(find('Success')&&find('Failure'),'rulings remain available');
update(true);assert(dmButton.hidden);assert.match(body.textContent,/No pending animal checks/);
document.getElementById('companion-panel').hidden=true;update(true,[],[{id:'wild'}]);assert(!dmButton.hidden&&dmButton.textContent==='Animal rulings (1)');update(false,[request]);assert(dmButton.hidden,'non-DM never sees rulings');
console.log('PASS animal rulings appear only when actionable for the DM and remain available for success/failure and wildlife requests.');
p.ghost=false;p.companion={id:'mule-search',species:'mule',name:'Pebble',inventory:{potion:5,ration:4}};p.companionPack={capacity:32,available:[{key:'ration',name:'Ration',count:8},{key:'Longbow',name:'Longbow',count:3},{key:'potion',name:'Healing potion',count:2}]};
window.openCompanion({id:'mule-search'});
const search=body.querySelectorAll('input').find(e=>e.attributes['aria-label']==='Find companion pack item');assert(search);search.value='potion';search.oninput();
const rows=body.querySelectorAll('.companion-item');assert.equal(rows.length,5);assert.equal(rows.filter(r=>!r.hidden).length,2);
assert.match(body.querySelector('.companion-filter-count').textContent,/Pack 1\/2 · Inventory 1\/3/);
const before=rows.find(r=>!r.hidden);p.companion.inventory.potion=6;ui.refresh();assert(body.querySelectorAll('.companion-item').includes(before));assert.equal(search.value,'potion');
window.openCompanion({id:'mule-search'});const fresh=body.querySelectorAll('input').find(e=>e.attributes['aria-label']==='Find companion pack item');assert(!fresh.value);assert.equal(body.querySelectorAll('.companion-item').filter(r=>!r.hidden).length,5);
console.log('PASS companion search across both packs, preserves keyed rows on live updates, resets on reopen.');
const packCategory=body.querySelectorAll('select').find(e=>e.attributes['aria-label']==='Show pack item category');assert(packCategory);packCategory.value='combat-healing';packCategory.onchange();
let shown=body.querySelectorAll('.companion-item').filter(r=>!r.hidden);assert.equal(shown.length,2);assert(shown.every(r=>r.children[0].textContent.toLowerCase().includes('potion')));
const detailRow=shown[0],inspect=detailRow.children[0],detail=detailRow.children[4];assert(detail.hidden);const lastSent=sent;inspect.onclick();assert(!detail.hidden);assert.equal(inspect.attributes['aria-expanded'],'true');assert.match(detail.textContent,/2d4/);assert.equal(sent,lastSent,'item inspection is read-only');
p.companion.inventory.potion=7;ui.refresh();assert.equal(packCategory.value,'combat-healing');assert(body.querySelectorAll('.companion-item').includes(detailRow));assert(!detail.hidden);assert.match(inspect.textContent,/× 7/);
packCategory.value='gear';packCategory.onchange();assert.equal(body.querySelectorAll('.companion-item').filter(r=>!r.hidden).length,1);
window.openCompanion({id:'mule-search'});assert.equal(body.querySelectorAll('select').find(e=>e.attributes['aria-label']==='Show pack item category').value,'all');assert(body.querySelectorAll('.companion-item').every(r=>r.children[4].hidden));
console.log('PASS companion effect filter across both packs, read-only click-to-inspect item facts, live refresh preserves selection/details; fresh open clears both.');

// NPC requests reuse the existing pending-rulings panel rather than a permanent tool.
const person={id:'npc-1',name:'Alric',role:'Guard',message:'Hello.',resident:true};
window.openNpcEncounter(person);assert(find('Request encounter')&&find('Open services'));find('Request encounter').onclick();assert.deepEqual(sent,{action:'request',npcId:'npc-1'});
const npcRequest={id:'request-npc-1',npcId:'npc-1',name:'Alric',role:'Guard',location:'Emberhaven',playerId:'hero',playerName:'Hero'};
reply(null,{message:'Requested',request:npcRequest});assert(find('Withdraw request'));
find('Withdraw request').onclick();assert.deepEqual(sent,{action:'withdraw',requestId:npcRequest.id});reply(null,{message:'Withdrawn'});assert(find('Request encounter'));
listeners.get('board-state')({dm:true,npcEncounters:{requests:[npcRequest]}});assert.equal(dmButton.textContent,'Pending rulings (1)');dmButton.onclick();assert.match(body.textContent,/NPC encounters.*Hero · Alric.*Guard · Emberhaven/);find('Queue encounter').onclick();assert.deepEqual(sent,{action:'queue',requestId:npcRequest.id,includeHost:true});reply(null,{message:'Queued'});
assert(document.getElementById('companion-panel').hidden);
console.log('PASS NPC conversation, withdrawal and DM-only pending encounter queue controls.');

window.openCompanion({id:p.companion.id});const pet=find('Pet '+p.companion.name);assert(pet&&!pet.disabled);pet.onclick();
assert.deepEqual(sent,{action:'praise',id:p.companion.id});reply(null,{message:'Companion enjoys your attention.'});assert(document.getElementById('companion-panel').hidden);
window.openCompanion({id:p.companion.id});p.hp=0;ui.refresh();assert(find('Pet '+p.companion.name).disabled);p.hp=10;
console.log('PASS owned companion petting uses existing panel, sends exact owner action, closes to show response, and refuses downed players.');
