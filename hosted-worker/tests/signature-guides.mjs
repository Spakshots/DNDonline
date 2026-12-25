import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
import {REGIONAL_CRAFTS} from '../shared/regional-craft-data.js';
import {zoneInfo,interiorServicePoint} from '../shared/map.js';
import {populationFor,talkToNpc} from '../shared/population.js';
import {localNpcGreeting} from '../shared/local-dialogue.js';
import {gearKey} from '../shared/equipment.js';
import {newCharacter} from '../shared/rules.js';
const {knownActivityEntries,activityMapKey}=await import('../client/src/atlas-activities.js');
for(const [zone,r] of Object.entries(REGIONAL_CRAFTS)){
 const p=newCharacter('Fighter'),n=populationFor(zone).npcs[0];assert(n.resident);
 let now=120000000;let lines=[0,1].map(i=>localNpcGreeting(zoneInfo(zone),n,now+i*120000,p));const hint=lines.find(s=>s.includes(r.name));assert(hint&&hint.includes('Bring'),r.name);
 const entry=()=>knownActivityEntries(p,zone,[zone]).find(e=>e.name==='Signature craft · '+r.name);
 assert.equal(entry().status,'Gather ingredients');assert(!knownActivityEntries(p,'emberhaven',['emberhaven']).some(e=>e.name.includes(r.name)));
 const prev=activityMapKey(p);p.inventory[gearKey(r.base,r.inputRarity)]=1;for(const [k,c] of Object.entries(r.materials))p.inventory[k]=c;
 assert.equal(entry().status,'Materials ready');assert.notDeepEqual(activityMapKey(p),prev);
 lines=[0,1].map(i=>localNpcGreeting(zoneInfo(zone),n,now+i*120000,p));assert(lines.some(s=>s.includes('Local signature craft')));
 p.inventory[gearKey(r.name,r.rarity)]=1;assert.equal(entry().status,'Owned');
 lines=[0,1].map(i=>localNpcGreeting(zoneInfo(zone),n,now+i*120000,p));assert(lines.some(s=>s.includes('mark of this workshop')));
 Object.assign(p,{zone,...interiorServicePoint(zone)});const greetings=[0,1].map(i=>talkToNpc(p,n.id,now+i*120000));assert(greetings.some(g=>g.message.includes(r.name)));
 p.bigotTaxUntil=now+10000;assert(talkToNpc(p,n.id,now).shunned);assert(!talkToNpc(p,n.id,now).message.includes(r.name));
}
const deck=populationFor('ferry:gullrock').npcs[0],lines=[0,1].map(i=>localNpcGreeting(zoneInfo('ferry:gullrock'),deck,120000000+i*120000));assert(lines.some(s=>s.includes('Silverfin')));
console.log('PASS all eight local craft guides: discovered-only atlas statuses, actionable private resident hints, material/reward state refresh, conduct priority and ferry fishing dialogue.');
