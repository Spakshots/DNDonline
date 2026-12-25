import assert from 'node:assert/strict';
import {REGIONS,zoneInfo,interiorServicePoint} from '../shared/map.js';
import {populationFor,npcPosition,talkToNpc} from '../shared/population.js';
import {localNpcGreeting} from '../shared/local-dialogue.js';
import {newCharacter} from '../shared/rules.js';
let count=0;const lines=new Set(),now=120000000;
for(const [id,z] of Object.entries(REGIONS)){
 const n=populationFor(id).npcs[0];assert(n);
 const all=Array.from({length:4},(_,i)=>localNpcGreeting(z,n,now+i*120000));assert.equal(new Set(all).size,4,id);
 for(const s of all){assert(s.length>30&&s.length<180);assert(!lines.has(s));lines.add(s)}
 assert.equal(localNpcGreeting(z,n,now),localNpcGreeting(z,n,now+400));
 const at=npcPosition(n,now),p={...newCharacter('Fighter'),zone:id,...at},r=talkToNpc(p,n.id,now);
 assert(r.message.includes(all[0]),id);count++;
 const rebuked=talkToNpc({...p,bigotTaxUntil:now+15000},n.id,now);assert(rebuked.shunned&&!rebuked.message.includes(all[0]));
}
const inn='interior:lanternrest:0',n=populationFor(inn).npcs[0],p={...newCharacter('Fighter'),zone:inn,...interiorServicePoint(inn)};
assert(talkToNpc(p,n.id,now).resident);assert.notEqual(localNpcGreeting(zoneInfo(inn),n,now),localNpcGreeting(zoneInfo(inn),n,now+120000));
assert.equal(localNpcGreeting({id:'unknown'},{id:'npc:test',greeting:'Existing greeting'},now),'Existing greeting');
console.log('PASS: '+lines.size+' distinct town greetings across '+count+' settlements, stable epochs, indoor services, and conduct override; actual NPC interactions use local voice.');
