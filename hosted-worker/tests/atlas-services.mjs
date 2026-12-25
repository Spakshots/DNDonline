import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {knownServices,filterKnownServices,serviceSummary,serviceDistanceLabel,openKnownServiceSearch}=await import('../client/src/atlas-services.js');
const profile={visited:['emberhaven','frostfall'],seenLocations:['emberhaven','interior:emberhaven:5','interior:frostfall:5','interior:emberhaven:4','story:highspire:2:spiral']};
const renamed={'interior:emberhaven:5':'Silver Net','emberhaven':'Harbor Haven','interior:gullrock:1':'Secret Shop'};
const entries=knownServices(profile,'interior:emberhaven:5',renamed);
assert.equal(entries[0].name,'Silver Net');assert.equal(entries[0].town,'Harbor Haven');assert(entries[0].here);assert(entries[0].regional.some(x=>x.includes('fishing')));
assert(entries.some(x=>x.id==='interior:emberhaven:4'&&x.regional.some(y=>y.includes('Harbor supply run'))));
assert(!entries.some(x=>x.id==='interior:gullrock:1'||x.id==='story:highspire:2:spiral'));
assert.deepEqual(filterKnownServices(entries,'silver fishing').map(x=>x.id),['interior:emberhaven:5']);
assert.equal(filterKnownServices(entries,'SECRET SHOP').length,0);
const stable=knownServices({visited:['frostfall'],packUpgradeDirectory:{frostfall:{handlers:1,total:2,remaining:0},sunstone:{handlers:2,total:4,remaining:4}}},'frostfall');
assert.equal(stable.length,1);assert.equal(stable[0].id,'frostfall');assert.equal(stable[0].category,'Stable handlers');assert(stable[0].regional.includes('0 of 2 pack upgrades remaining'));
assert.deepEqual(filterKnownServices(stable,'pack storage').map(e=>e.id),['frostfall']);
assert.equal(filterKnownServices(stable,'sunstone').length,0);assert.equal(serviceSummary(stable[0]),'Buy or adopt companions; expand travel pack storage. · 1 handler · 0 of 2 pack upgrades remaining');assert(serviceSummary(entries[0]).startsWith('Harbor Haven · '));
const multiple=knownServices({visited:['sunstone'],packUpgradeDirectory:{sunstone:{handlers:2,total:4,remaining:3}}},'sunstone');
assert(multiple[0].regional.includes('3 of 4 pack upgrades remaining'));
assert.deepEqual(filterKnownServices([...stable,...multiple],'pack upgrades available').map(e=>e.id),['sunstone']);
assert.equal(filterKnownServices(knownServices({visited:['frostfall']},'frostfall'),'pack upgrades available').length,1);
let event='',focused=false,scrolled=false;const search={value:'old',dispatchEvent:e=>{event=e.type},focus:()=>{focused=true}};const directoryNode={open:false,querySelector:()=>search,scrollIntoView:()=>{scrolled=true}};
assert(openKnownServiceSearch(directoryNode,'pack upgrades available'));assert(directoryNode.open&&event==='input'&&focused&&scrolled&&search.value==='pack upgrades available');assert.equal(openKnownServiceSearch(null,'pack upgrades available'),false);
assert(knownServices({visited:['frostfall']},'frostfall')[0].regional.includes('Two pack upgrades per handler'));
assert.equal(filterKnownServices(entries,'  ').length,entries.length);
// Discover the default catalog by its effect, regardless of the name or specialty.
const {worldLocations,zoneInfo}=await import('../shared/map.js');
const {ITEMS,servicesFor}=await import('../shared/rules.js');
const shops=worldLocations().map(l=>l.id).filter(id=>zoneInfo(id)?.building?.kind==='shop');
const directory=knownServices({seenLocations:shops},null);
const keyOf=o=>o.item||(o.id==='buy-ration'?'ration':o.id==='buy-potion'?'potion':'');
let available=0,unavailable=0;
for(const entry of directory){
 const healing=servicesFor('shop',entry.id).some(o=>ITEMS[keyOf(o)]?.dice>0);
 assert.equal(entry.regional.includes('HP recovery supplies'),healing,entry.id);
 assert.equal(filterKnownServices([entry],'hp recovery').length,Number(healing),entry.id);
 if(healing)available++;else unavailable++;
}
assert(available>10&&unavailable>2);
const inns=worldLocations().map(l=>l.id).filter(id=>zoneInfo(id)?.building?.kind==='inn');
const inn=knownServices({seenLocations:inns.slice(0,1)},null)[0];
assert(inn.regional.includes('HP recovery and overnight rest'));assert.equal(filterKnownServices([inn],'hp healing').length,1);assert.equal(filterKnownServices([inn],'combat potion').length,0);
assert(!knownServices({seenLocations:['emberhaven']},null).some(e=>e.id===shops[0]));
const {knownLocationRoute}=await import('../client/src/atlas-waypoint.js');
const nearby=knownServices(profile,'emberhaven',renamed);
assert(nearby[0].steps===0&&nearby[0].here);
assert.equal(nearby.find(e=>e.id==='interior:emberhaven:5').steps,1);
assert.equal(nearby.find(e=>e.id==='interior:frostfall:5').steps,null);
assert.equal(serviceDistanceLabel(nearby.find(e=>e.steps===1)),'1 crossing away');
assert.equal(serviceDistanceLabel(nearby.find(e=>e.steps===null)),'Route not explored');
const allKnown={id:'route-test',seenLocations:worldLocations().map(l=>l.id)};
const byDistance=knownServices(allKnown,'frostfall');
assert(byDistance.length>20&&byDistance[0].here);
let last=-1;
for(const entry of byDistance){
 const route=knownLocationRoute(allKnown,'frostfall',entry.id);
 const count=route?.available||route?.arrived?route.remaining:null;
 assert.equal(entry.steps,count,entry.id);
 const distance=entry.steps??Infinity;assert(distance>=last);last=distance;
}
assert.deepEqual(filterKnownServices(nearby,'secret shop'),[]);
console.log('PASS: visited-only atlas service index, real specialty and regional options, no unvisited names, renamed locations, current-first and multiword search.');

// Real search node remains mounted during any atlas rebuild; query and cursor
// survive pack allowance, route-distance or discoverability changes.
class ViewNode{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.handlers={};this.scrollTop=0;this.value='';this.open=false;this.textContent=''}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){if(this.contains(document.activeElement)&&this!==document.activeElement)document.activeElement=null;this.children=nodes}
 contains(node){return this===node||this.children.some(child=>child.contains(node))}
 querySelector(tag){return this.children.find(child=>child.tag===tag)||null}
 addEventListener(type,fn){this.handlers[type]=fn}
 dispatchEvent(event){this.handlers[event.type]?.(event)}
 setAttribute(){}
 focus(){document.activeElement=this}
}
globalThis.document={activeElement:null,createElement:tag=>new ViewNode(tag)};
const {renderKnownServices}=await import('../client/src/atlas-services.js');
const panel=new ViewNode('details'),selects=[];
const directoryProfile={visited:['sunstone','frostfall'],packUpgradeDirectory:{sunstone:{total:4,remaining:3},frostfall:{total:2,remaining:2}}};
renderKnownServices(panel,directoryProfile,'sunstone',{},e=>selects.push('old:'+e.id));
const field=panel.querySelector('input'),list=panel.children.at(-1);panel.open=true;field.value='pack upgrades available';field.selectionStart=5;field.focus();field.dispatchEvent(new Event('input'));list.scrollTop=22;
const originalCard=list.children[0];
renderKnownServices(panel,directoryProfile,'sunstone',{},e=>selects.push('latest:'+e.id));
assert.equal(panel.querySelector('input'),field);assert.equal(list.children[0],originalCard);assert.equal(document.activeElement,field);assert.equal(field.value,'pack upgrades available');assert.equal(field.selectionStart,5);assert.equal(list.scrollTop,22);
originalCard.onclick();assert.deepEqual(selects,['latest:sunstone']);
directoryProfile.packUpgradeDirectory.sunstone.remaining=0;renderKnownServices(panel,directoryProfile,'sunstone',{},e=>selects.push(e.id));
assert.equal(panel.querySelector('input'),field);assert.equal(document.activeElement,field);assert.equal(field.selectionStart,5);assert.equal(list.children.length,1);assert.equal(list.children[0].dataset.serviceId,'frostfall');
assert.equal(list.scrollTop,22);list.children[0].focus();directoryProfile.packUpgradeDirectory.frostfall.remaining=0;
renderKnownServices(panel,directoryProfile,'sunstone',{},()=>{});assert.equal(document.activeElement,field);assert.equal(list.children[0].className,'atlas-service-empty');
field.value='';field.dispatchEvent(new Event('input'));assert.equal(list.scrollTop,0);assert.equal(list.children.length,2);assert(panel.open);
console.log('PASS: stable service search input, keyboard focus, result scroll, updated callbacks and pack allowance across live atlas updates; fresh filter starts at top.');
