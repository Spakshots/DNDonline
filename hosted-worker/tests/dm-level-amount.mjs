import assert from 'node:assert/strict';
import {freshRealm,realmEvent,snapshot} from '../worker/realm.js';
import {adjustLevels,newCharacter,levelUp,levelDown} from '../shared/rules.js';
const s=freshRealm({maxLevel:8}),live=new Set(['dm','p']),session=id=>({client_id:id,dm:id==='dm',host_id:'dm',campaign_id:'dm-level-count'});let now=Date.now();const ev=(id,event,d)=>realmEvent(s,session(id),event,d,null,live,now+=1000);
for(const id of live)assert(ev(id,'join',{name:id,className:'Fighter',race:0}).changed);
const p=s.players.p,change=(action,amount,className,actor='dm')=>ev(actor,'dm-character',{id:'p',action,...(amount===undefined?{}:{amount}),...(className?{className}:{})});
const original=structuredClone(p),expected=structuredClone(p);for(let i=0;i<3;i++)assert(!levelUp(expected,'Fighter',true).error);
assert(change('level',3).changed);assert.equal(p.level,4);for(const key of ['maxHp','hp','xp','proficiency'])assert.equal(p[key],expected[key]);assert.deepEqual(p.classes,expected.classes);
const before=structuredClone(p);for(const amount of [0,20,1.5,'2',null,5]){assert(change('level',amount).ack.error);assert.deepEqual(p,before)}
assert(change('level-down',4,'Fighter').ack.error);assert.deepEqual(p,before);assert(change('level-down',2,'Fighter','p').ack.error);assert.deepEqual(p,before);
assert(change('level-down',2,'Fighter').changed);assert.equal(p.level,2);assert(change('level-down',undefined,'Fighter').changed);assert.equal(p.level,1);assert.equal(p.maxHp,original.maxHp);assert(change('level',undefined).changed);assert.equal(p.level,2);
assert(change('level',1).changed);assert.equal(p.level,3);assert.equal(snapshot(s,session('p'),live,0,1).profile.level,3);
const multi=newCharacter('Fighter');for(let i=0;i<4;i++)assert(!levelUp(multi,'Fighter',true).error);multi.abilities.DEX=16;assert(!levelUp(multi,'Rogue',true).error);assert(!levelUp(multi,'Rogue',true).error);const copy=structuredClone(multi);assert(adjustLevels(multi,'Rogue',-3).error);assert.deepEqual(multi,copy);assert(!adjustLevels(multi,'Rogue',-2).error);assert.equal(multi.classes.Rogue,undefined);assert.equal(multi.classes.Fighter,5);assert.equal(multi.level,5);
console.log('PASS: DM atomic amount level grant/removal, invalid count/permission/cap rejection without partial mutations, legacy single-level requests, and multiclass bounds.');
