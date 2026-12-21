import assert from 'node:assert/strict';
import {abusiveChat,profaneChat,applyConductTax,TAX_DURATION_MS} from '../server/chat-moderation.js';
import {newCharacter,activeBigotTax,marketPrice,taxQuoteMatches,service,conductDialogue} from '../shared/rules.js';
import {populationFor,talkToNpc,conductAvoidanceTargets,avoidanceStep} from '../shared/population.js';
import {interiorServicePoint,worldLocations} from '../shared/map.js';
import {customNpcInfo,customNpcAction} from '../shared/custom-npcs.js';
for(const t of ['nigga','n1gg3r','n i g g a','n.i.g.g.a','chnk','chink','beaner','dirty jew','cracker','you cracker','cr4cker'])assert(abusiveChat(t));
for(const t of ['Jewish history','Jew','Niger','crackers and cheese','I ate a cracker','the crack in the wall','bean soup','ordinary chat','Scunthorpe'])assert(!abusiveChat(t));
for(const t of ['fuck','shit','bullshit','fucking hell']){assert(profaneChat(t));assert(!abusiveChat(t))}
const p={...newCharacter('Fighter'),gold:100,x:320,y:248,zone:'emberhaven'};const now=1000000;assert.equal(applyConductTax(p,now),now+TAX_DURATION_MS);assert.equal(activeBigotTax(p,now),2);assert.equal(activeBigotTax(p,now+TAX_DURATION_MS),1);assert(!taxQuoteMatches(1,p,now));assert.equal(marketPrice(2,2,2),8);assert.equal(marketPrice(5,10,2),100);
assert(service(p,'shop','buy-ration','test',now,2).message);assert.equal(p.gold,92);assert(service(p,'shop','sell:ration','test',now,2).message);assert.equal(p.gold,93);
const n={id:'npc-x',name:'Mara',zone:'emberhaven',role:'Merchant',x:320,y:248,dialogue:'Welcome',stock:[{key:'ration',price:2,count:2}]};assert.equal(customNpcInfo(p,n,2,now).customNpc.stock[0].price,8);assert(customNpcAction(p,n,'buy','ration',2,now).message.includes('8 GP'));assert.equal(p.gold,85);
assert.equal(customNpcInfo(p,n,2,now).customNpc.dialogue,conductDialogue(p,n.id,now));assert.equal(customNpcInfo(p,n,2,now+TAX_DURATION_MS).customNpc.dialogue,'Welcome');
const zone=worldLocations().find(z=>z.id.startsWith('interior:')&&z.name.includes('Chapel')).id,chapel=populationFor(zone).npcs[0],visitor={...newCharacter('Fighter'),...interiorServicePoint(zone),zone,bigotTaxUntil:now+TAX_DURATION_MS};const rebuke=talkToNpc(visitor,chapel.id,now);assert(rebuke.shunned&&rebuke.resident&&!rebuke.lesson);assert(rebuke.message.includes(conductDialogue(visitor,chapel.id,now)));assert(!talkToNpc(visitor,chapel.id,now+TAX_DURATION_MS).shunned);
assert(!conductAvoidanceTargets(visitor,[],now).includes(chapel.id));assert(!conductAvoidanceTargets(visitor,[{...visitor,id:'merchant',role:'Merchant'}],now).includes('merchant'));assert(conductAvoidanceTargets(visitor,[{...visitor,id:'resident',role:'Resident'}],now).includes('resident'));assert.equal(conductAvoidanceTargets(visitor,[{...visitor,id:'resident',role:'Resident'}],now+TAX_DURATION_MS).length,0);
const lines=new Set(Array.from({length:100},(_,i)=>conductDialogue(p,'npc-'+i,now)));for(const line of ['Love everyone.','This is why I voted for Kamala.','Biden would never!'])assert(lines.has(line));assert(![...lines].some(l=>l.includes('Come back when')));
assert.equal(applyConductTax(p,now+60000),now+60000+TAX_DURATION_MS);console.log('PASS: abusive variants, neutral language, swear-only reaction classification, expiring stacked monetary penalty, no sell reward.');
// Taxed dialogue is audible from farther away, but no remote market transactions.
const {npcPosition,TAX_DIALOGUE_REACH}=await import('../shared/population.js');
const {canStand}=await import('../shared/map.js');
let found=false;for(const resident of populationFor('emberhaven').npcs){if(resident.resident)continue;const at=npcPosition(resident,now);for(let a=0;a<Math.PI*2;a+=Math.PI/12){const q={...newCharacter('Fighter'),zone:'emberhaven',x:at.x+Math.cos(a)*90,y:at.y+Math.sin(a)*90,bigotTaxUntil:now+20000};if(!canStand(q.x,q.y,q.zone))continue;const r=talkToNpc(q,resident.id,now);if(r.shunned){assert(talkToNpc({...q,bigotTaxUntil:0},resident.id,now).error);assert(!r.lesson);found=true;break}}if(found)break}
assert(found,'at least one valid extended conversation');assert.equal(TAX_DIALOGUE_REACH,120);
