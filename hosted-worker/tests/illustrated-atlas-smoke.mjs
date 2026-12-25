import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
class Mock {
 constructor(tag='div'){this.tag=tag;this.attrs={};this.children=[];this.textContent='';this.events={}}
 setAttribute(k,v){this.attrs[k]=v} append(...a){this.children.push(...a)}replaceChildren(...a){this.children=a}addEventListener(k,f){this.events[k]=f}focus(){}
 find(fn){return [...(fn(this)?[this]:[]),...this.children.flatMap(c=>c.find(fn))]}
}
globalThis.document={createElementNS:(_,t)=>new Mock(t),createElement:t=>new Mock(t)};
const {renderExploration}=await import('../client/src/exploration-map.js');
const {REGIONS,ROUTES,FERRIES,CAVERNS,trailId}=await import('../shared/map.js');
const {VISTAS}=await import('../shared/vista-journal.js');const vistaTotal=Object.keys(VISTAS).length;
const box=new Mock(),ledger=new Mock(),detail=new Mock();renderExploration(box,ledger,detail,{visited:['emberhaven']},'emberhaven');
assert.equal(box.find(x=>x.attrs.class?.includes('atlas-marker')).length,1);assert(!box.find(x=>x.attrs.class==='atlas-route-glow').length);assert(!box.find(x=>x.textContent==='Frostfall').length);
const all=[...Object.keys(REGIONS),...Object.keys(FERRIES),...Object.keys(CAVERNS),...ROUTES.flatMap((r,i)=>Array.from({length:r[6].length},(_,j)=>trailId(i,j)))];renderExploration(box,ledger,detail,{visited:all},'verdant');
const map=box.children[0],towns=map.find(x=>x.attrs.class?.includes('atlas-marker')&&Object.values(REGIONS).some(r=>r.name===x.attrs['aria-label']));assert.equal(towns.length,Object.keys(REGIONS).length);const graphics=towns.map(t=>t.find(n=>n.tag==='path').map(n=>n.attrs.d).join(' '));assert.equal(new Set(graphics).size,Object.keys(REGIONS).length);assert.equal(map.find(x=>x.attrs.class==='atlas-route-glow').length,ROUTES.reduce((n,r)=>n+r[6].length+1,0)+2*Object.keys(FERRIES).length+Object.keys(CAVERNS).length-3);assert.equal(map.find(x=>x.attrs.class?.includes('atlas-current')).length,1);assert(map.find(x=>x.attrs['aria-hidden']==='true').length>100);
towns[0].events.click();assert(detail.textContent.includes(towns[0].attrs['aria-label']));
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
function XML(n){return '<'+n.tag+(n.tag==='svg'?' xmlns="http://www.w3.org/2000/svg"':'')+Object.entries(n.attrs).map(([k,v])=>' '+k+'="'+esc(v)+'"').join('')+'>'+esc(n.textContent)+n.children.map(XML).join('')+'</'+n.tag+'>'}
if(process.env.ATLAS_QA_PATH)writeFileSync(process.env.ATLAS_QA_PATH,XML(map));
console.log('PASS: distinct settlement landmarks, variable animated route segments, 100+ natural decorations, hidden unexplored towns/routes, current marker and clickable details.');
// Land rides reveal routes only after both endpoints are known. Station hints
// never expose an undiscovered destination or create a selectable transit zone.
renderExploration(box,ledger,detail,{visited:['frostfall']},'frostfall');
assert.equal(box.find(n=>n.attrs.class==='atlas-transport-route').length,0);
assert(ledger.find(n=>n.textContent==='Dog sled station at Frostfall · Required ride').length===1);
assert(!ledger.find(n=>n.textContent.includes('Glacier Foot')).length);
renderExploration(box,ledger,detail,{visited:['frostfall','trail:3:2','sunstone','trail:8:2']},'frostfall');
assert.equal(box.find(n=>n.attrs.class==='atlas-transport-route').length,2);
assert(ledger.find(n=>n.textContent.includes('Dog sled · Frostfall ↔ Glacier Foot')).length===1);
assert(ledger.find(n=>n.textContent.includes('Camel caravan · Sunstone ↔ Dustwind Flats')).length===1);
assert(!ledger.find(n=>n.tag==='button'&&n.textContent.includes('caravan ·')).length);
console.log('PASS known land transport routes are illustrated, while undiscovered endpoints and transient ride scenes remain hidden.');
// Local guide is only populated for known places, with private status and an
// accessible clickable map entry, no unknown destination name or hint.
renderExploration(box,ledger,detail,{visited:['emberhaven']},'emberhaven');assert(ledger.find(n=>n.textContent==='Local experiences · 1').length===1);assert(ledger.find(n=>n.textContent.includes('First Harbor Compass')).length>=1);assert(!ledger.find(n=>n.textContent.includes('Canopy Covenant')).length);
renderExploration(box,ledger,detail,{visited:['gullrock','trail:2:2','lanternrest'],archeryContest:{best:7},lanternWisp:{claimed:true}},'trail:2:2');
assert(ledger.find(n=>n.textContent==='Local experiences · 6').length===1);assert(ledger.find(n=>n.textContent==='Wagon-circle cooking · Lantern Rest').length===1);assert(!ledger.find(n=>n.textContent.includes('Hearth clearing')).length);
assert(ledger.find(n=>n.textContent==='Here · Completed').length===1);assert(ledger.find(n=>n.textContent==='Best 7 / 9').length===1);assert(!ledger.find(n=>n.textContent.includes('Moonroot ritual')).length);
const localRow=ledger.find(n=>n.tag==='button'&&n.children.some(c=>c.textContent==='Lantern Wisp chase · Lantern Fen'))[0];assert(localRow);localRow.onclick();assert(detail.textContent.includes('three drifting lights')&&detail.textContent.includes('You are at this location.'));assert(!detail.textContent.includes('You are here'));
const {activityMapKey}=await import('../client/src/atlas-activities.js');assert.notDeepEqual(activityMapKey({}),activityMapKey({lanternWisp:{claimed:true}}));assert.notDeepEqual(activityMapKey({}),activityMapKey({vistaJournal:['story:gullrock:2:upper']}));assert.notDeepEqual(activityMapKey({}),activityMapKey({fishingJournal:{'frost-char':{count:2}}}));
renderExploration(box,ledger,detail,{visited:['emberhaven','gullrock']},'emberhaven');const coastRow=ledger.find(n=>n.tag==='button'&&n.children.some(c=>c.textContent.startsWith('Tidepool beachcombing')))[0];coastRow.onclick();assert(detail.textContent.includes('Explore the connecting trails'));assert(!detail.textContent.includes('Silver Tern'));
console.log('PASS: discovered local activity guide, player-specific progress, clickable instructions and no route spoilers.');
renderExploration(box,ledger,detail,{visited:['frostfall']},'frostfall');assert(!box.find(n=>n.attrs['aria-label']==='Steamveil Baths').length);
renderExploration(box,ledger,detail,{visited:['frostfall','district:steamveil-baths']},'district:steamveil-baths');assert(box.find(n=>n.attrs['aria-label']==='Steamveil Baths').length===1);assert(ledger.find(n=>n.textContent==='Mineral spring soak · Steamveil Baths').length===1);const springRow=ledger.find(n=>n.tag==='button'&&n.children.some(c=>c.textContent==='Mineral spring soak · Steamveil Baths'))[0];springRow.onclick();assert(detail.textContent.includes('eight seconds'));



renderExploration(box,ledger,detail,{visited:['verdant']},'verdant');
assert(!box.find(n=>n.attrs['aria-label']==='Emerald Canopy Bridges').length);
renderExploration(box,ledger,detail,{visited:['verdant','canopy:verdant-bridges','trail:5:2']},'canopy:verdant-bridges');
assert(box.find(n=>n.attrs['aria-label']==='Emerald Canopy Bridges').length===1);
assert(ledger.find(n=>n.textContent==='Landmarks').length===1);
assert(box.find(n=>n.attrs.class==='atlas-route-glow').length===2,'only the two discovered canopy connections are shown');

renderExploration(box,ledger,detail,{visited:['moonfen']},'moonfen');
assert(ledger.find(n=>n.textContent==='Lantern punt station at Moonfen').length===1);
assert(!box.find(n=>n.attrs.class==='atlas-transport-route').length);
renderExploration(box,ledger,detail,{visited:['moonfen','trail:2:1']},'moonfen');
assert(box.find(n=>n.attrs['aria-label']==='Moonfen Lantern Punt').length===1);
assert(ledger.find(n=>n.textContent.includes('Lantern punt · Moonfen ↔ Reedwater Brook')).length===1);
renderExploration(box,ledger,detail,{visited:['trail:11:1']},'trail:11:1');
assert(ledger.find(n=>n.textContent==='Cloudbreak gondola station at Silver Snowsteps · Required ride').length===1);
assert(!box.find(n=>n.attrs.class==='atlas-transport-route').length);
assert(!ledger.find(n=>n.textContent.includes('Cloudbreak Ridge')).length);
renderExploration(box,ledger,detail,{visited:['trail:11:1','trail:11:2']},'trail:11:2');
assert(box.find(n=>n.attrs['aria-label']==='Cloudbreak Ropeway').length===1);
assert(ledger.find(n=>n.textContent==='Cloudbreak gondola · Silver Snowsteps ↔ Cloudbreak Ridge · 23s · Required ride').length===1);
assert(!ledger.find(n=>n.tag==='button'&&n.textContent.includes('gondola')).length);
renderExploration(box,ledger,detail,{visited:['trail:8']},'trail:8');
assert(ledger.find(n=>n.textContent==='Dunewind camel crossing station at Golden Dunes · Required ride').length===1);
assert(!box.find(n=>n.attrs.class==='atlas-transport-route').length);
assert(!ledger.find(n=>n.textContent.includes('Copper Oasis')).length);
renderExploration(box,ledger,detail,{visited:['trail:8','trail:8:1']},'trail:8:1');
assert(box.find(n=>n.attrs['aria-label']==='Dunewind Camel Crossing').length===1);
assert(ledger.find(n=>n.textContent==='Dunewind camel crossing · Golden Dunes ↔ Copper Oasis · 17s · Required ride').length===1);
assert(!ledger.find(n=>n.tag==='button'&&n.textContent.includes('sailcart')).length);
renderExploration(box,ledger,detail,{visited:['trail:10:1']},'trail:10:1');
assert(ledger.find(n=>n.textContent==='Crystal minecart station at Crystal Ledge').length===1);
assert(!box.find(n=>n.attrs.class==='atlas-transport-route').length);
assert(!ledger.find(n=>n.textContent.includes('Lantern Terrace')).length);
renderExploration(box,ledger,detail,{visited:['trail:10:1','lanternterrace']},'lanternterrace');
assert(box.find(n=>n.attrs['aria-label']==='Crystal Vein Minecart').length===1);
assert(ledger.find(n=>n.textContent==='Crystal minecart · Crystal Ledge ↔ Lantern Terrace · 18s').length===1);
assert(!ledger.find(n=>n.tag==='button'&&n.textContent.includes('minecart')).length);

renderExploration(box,ledger,detail,{visited:['gullrock','story:gullrock:2:upper']},'story:gullrock:2:upper');
assert(ledger.find(n=>n.textContent==='Scenic atlas · 0 / '+vistaTotal+' recorded').length===1);
assert(ledger.find(n=>n.tag==='button'&&n.attrs['aria-label']?.startsWith('The Lantern Coast ·')&&n.attrs['data-recorded']==='false').length===1);
renderExploration(box,ledger,detail,{visited:['gullrock','story:gullrock:2:upper'],vistaJournal:['story:gullrock:2:upper']},'story:gullrock:2:upper');
assert(ledger.find(n=>n.textContent==='Scenic atlas · 1 / '+vistaTotal+' recorded').length===1);
assert(ledger.find(n=>n.tag==='button'&&n.attrs['aria-label']?.startsWith('The Lantern Coast ·')&&n.attrs['data-recorded']==='true').length===1);
assert(!ledger.find(n=>n.textContent==='Roof of the Realm').length);

renderExploration(box,ledger,detail,{visited:['sunstone']},'sunstone');
assert(!box.find(n=>n.attrs['aria-label']==='Sunken Sun Labyrinth').length);
renderExploration(box,ledger,detail,{visited:['sunstone','ruin:sun-labyrinth']},'ruin:sun-labyrinth');
assert(box.find(n=>n.attrs['aria-label']==='Sunken Sun Labyrinth').length===1);assert(!box.find(n=>n.attrs['aria-label']==='Chamber of the Sun').length);
assert.equal(box.find(n=>n.attrs.class==='atlas-route-glow').length,1);
renderExploration(box,ledger,detail,{visited:['sunstone','ruin:sun-labyrinth','ruin:sun-chamber']},'ruin:sun-chamber');
assert(box.find(n=>n.attrs['aria-label']==='Chamber of the Sun').length===1);
assert.equal(box.find(n=>n.attrs.class==='atlas-route-glow').length,2);

renderExploration(box,ledger,detail,{visited:['highspire']},'highspire');
assert(!box.find(n=>n.attrs['aria-label']==='Crown Artisan Arcade').length);
renderExploration(box,ledger,detail,{visited:['highspire','district:crown-arcade']},'district:crown-arcade');
assert(box.find(n=>n.attrs['aria-label']==='Crown Artisan Arcade').length===1);
assert.equal(box.find(n=>n.attrs.class==='atlas-route-glow').length,1);

for(const [parent,id,name] of [['frostfall','district:frostglass-lake','Frostglass Lake'],['trail:8:2','district:cinderfall-forge','Cinderfall Gorge'],['juniper','district:moonroot-grove','Moonroot Grove']]){
 renderExploration(box,ledger,detail,{visited:[parent]},parent);assert(!box.find(n=>n.attrs['aria-label']===name).length);
 renderExploration(box,ledger,detail,{visited:[parent,id]},id);const loc=box.find(n=>n.attrs['aria-label']===name);assert(loc.length===1);loc[0].events.click();assert(detail.textContent.includes(name));assert.equal(box.find(n=>n.attrs.class==='atlas-route-glow').length,1);
}
assert(!box.find(n=>n.attrs['aria-label']==='Rootheart Sanctum').length);
renderExploration(box,ledger,detail,{visited:['juniper','district:moonroot-grove','district:rootheart-sanctum']},'district:rootheart-sanctum');assert(box.find(n=>n.attrs['aria-label']==='Rootheart Sanctum').length===1);assert.equal(box.find(n=>n.attrs.class==='atlas-route-glow').length,2);
console.log('PASS: Frostglass, Cinderfall, Moonroot and Rootheart reveal distinct clickable icons and connecting routes only after discovery.');

const actions=new Mock(),pins=[],known={id:'p',visited:['emberhaven','trail:0','trail:0:1','trail:0:2','trail:0:3','verdant']};
renderExploration(box,ledger,detail,known,'emberhaven',{},null,null,actions,id=>pins.push(id));
const verdant=box.find(n=>n.attrs['aria-label']==='Verdant Reach')[0];verdant.events.click();
const track=actions.find(n=>n.textContent==='Track route')[0];assert(track);track.onclick();assert.deepEqual(pins,['verdant']);assert(actions.find(n=>n.textContent.includes('5 crossings remaining')).length===1);
renderExploration(box,ledger,detail,known,'emberhaven',{},null,null,actions,id=>pins.push(id),'verdant');
assert.equal(box.find(n=>n.attrs['data-tracked']==='true').length,5);
assert(actions.find(n=>n.textContent==='Tracking route').length===1);
renderExploration(box,ledger,detail,{id:'p',visited:['emberhaven','verdant']},'emberhaven',{},null,null,actions,id=>pins.push(id));
box.find(n=>n.attrs['aria-label']==='Verdant Reach')[0].events.click();
assert(!actions.find(n=>n.textContent==='Track route').length);assert(actions.find(n=>n.textContent.includes('No fully explored route')).length===1);
console.log('PASS: select a discovered town, track all five connecting road highlights, and hide unavailable tracking through unknown routes.');
renderExploration(box,ledger,detail,{id:'p',visited:['frostfall','trail:3:2']},'frostfall',{},null,null,actions,id=>pins.push(id),'trail:3:2');
assert.equal(box.find(n=>n.attrs['data-tracked']==='true').length,1);
assert(actions.find(n=>n.textContent.includes('Frostwind Dog Sled')).length===1);
console.log('PASS: known scenic alternate route has its own highlight and boarding action.');
const previews=[];
renderExploration(box,ledger,detail,{id:'p',visited:['emberhaven','verdant']},'emberhaven',{},null,null,actions,id=>pins.push(id),null,null,null,null,null,null,id=>previews.push(id));
box.find(n=>n.attrs['aria-label']==='Verdant Reach')[0].events.click();
const planAction=actions.find(n=>n.textContent==='View town plan')[0];assert(planAction);planAction.onclick();assert.deepEqual(previews,['verdant']);
console.log('PASS: discover-town marker offers local-plan preview even before connecting roads are explored.');
renderExploration(box,ledger,detail,{id:'p',visited:['frostfall','district:frostglass-lake'],vistaJournal:['district:frostglass-lake']},'frostfall',{},null,null,actions,id=>pins.push(id));
assert(ledger.find(n=>n.textContent==='Scenic atlas · 1 / '+vistaTotal+' recorded').length===1);
const journalCard=ledger.find(n=>n.tag==='button'&&n.attrs['aria-label']?.startsWith('Mirror of Winter ·'))[0];assert(journalCard);journalCard.onclick();
assert(actions.find(n=>n.tag==='canvas'&&n.attrs['aria-label']==='Recorded panorama: Mirror of Winter').length===1);assert(!actions.find(n=>n.attrs['aria-label']?.includes('Golden Sand')).length);
renderExploration(box,ledger,detail,{id:'p',visited:['gullrock','story:gullrock:2:upper'],vistaJournal:['story:gullrock:2:upper']},'frostfall',{},null,null,actions,id=>pins.push(id));
const windowCard=ledger.find(n=>n.tag==='button'&&n.attrs['aria-label']?.startsWith('The Lantern Coast ·'))[0];assert(windowCard);windowCard.onclick();assert(actions.find(n=>n.tag==='canvas'&&n.attrs['aria-label']==='Recorded panorama: The Lantern Coast').length===1);
const meter=ledger.find(n=>n.tag==='progress'&&n.attrs['aria-label']==='Scenic atlas progress')[0];assert(meter);assert.equal(meter.max,vistaTotal);assert.equal(meter.value,1);
console.log('PASS: recorded outdoor and window vistas can be viewed from anywhere; no additional reward or undiscovered journal art.');

// Journal/quest jumps should offer the same route button as clicking a marker.
const focusPins=[],trailFocus={id:'trail:0:1',label:'Greywood wolf · Cypress Creek',kind:'Wildlife sighting'};
renderExploration(box,ledger,detail,known,'emberhaven',{},trailFocus,null,actions,id=>focusPins.push(id));
assert(detail.textContent.includes('Wildlife sighting destination: Greywood wolf'));
assert(actions.find(n=>n.textContent==='Track route').length===1);
actions.find(n=>n.textContent==='Track route')[0].onclick();assert.deepEqual(focusPins,['trail:0:1']);
renderExploration(box,ledger,detail,{id:'p',visited:['emberhaven','verdant']},'emberhaven',{}, {id:'verdant',label:'Quest giver',kind:'Quest'},null,actions,id=>focusPins.push(id));
assert(!actions.find(n=>n.textContent==='Track route').length);
assert(actions.find(n=>n.textContent.includes('No fully explored route')).length===1);
console.log('PASS focused wildlife/quest destination exposes tracking only for a fully explored route, without automatically pinning.');
