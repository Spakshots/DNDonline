import assert from 'node:assert/strict';
import {RACES} from '../shared/races.js';
import {speciesTalents,speciesTalent,speciesEffectTags,spendSpeciesTalent} from '../shared/species-talents.js';
import {freshRealm,realmEvent,snapshot} from '../worker/realm.js';
import {resolveSpeciesEffect,attackRollMode,resolveAttack} from '../shared/tabletop-tokens.js';
import {dmRestTransition} from '../shared/party-rest.js';
for(let race=0;race<RACES.length;race++){
 const p={race};const talents=speciesTalents(p);assert.equal(talents.length,2);
 for(const t of talents){assert(t.name&&t.description&&['attack','heal','talent'].includes(t.type));assert(!t.spent);spendSpeciesTalent(p,t.index);assert(speciesTalent(p,t.index).spent)}
}
const s=freshRealm(),live=new Set(['dm','a','other']),session=id=>({client_id:id,dm:id==='dm',host_id:'dm',campaign_id:'fixture'});let now=Date.now();const event=(id,n,d)=>realmEvent(s,session(id),n,d,null,live,now+=2000);
for(const id of live)assert(event(id,'join',{name:id,race:id==='a'?4:0,className:'Fighter'}).changed);
const a={id:'a',ownerId:'a',type:'token',label:'Drow',x:.4,y:.4,hp:10,maxHp:10,ac:12},t={id:'t',type:'token',label:'Foe',x:.48,y:.44,hp:50,maxHp:50,ac:10},ally={id:'other',ownerId:'other',type:'token',label:'Ally',x:.4,y:.44,hp:10,maxHp:10,ac:10};
s.board={active:true,round:1,turnSequence:10,activeTurn:a.id,grid:24,objects:[a,t,ally],turns:[{id:a.id,initiative:20},{id:t.id,initiative:10},{id:ally.id,initiative:8}],explorers:{},revision:0};
const act=(who,idx,target)=>event(who,'board-attack',{attackerId:'a',targetId:target,abilityId:'species-'+idx});
assert(act('other',0,'a').ack.error);assert(!s.players.a.speciesTalentUsed?.length);
s.board.dmOnlyRolls=true;assert(act('a',0,'a').ack.error);s.board.dmOnlyRolls=false;
assert(act('a',0,'a').changed);assert.equal(a.speciesVeilUntil,2);assert.equal(attackRollMode(s.board,t,a,5),'disadvantage');assert.equal(attackRollMode(s.board,a,t,5),'disadvantage');assert.deepEqual(speciesEffectTags(a,1),['Veiled']);
const see=id=>snapshot(s,session(id),live,0,1).board.characterActions;
assert(see('a').a.find(x=>x.id==='species-0').spent);assert(!see('other').a);
s.board.round=2;s.board.turnSequence++;
assert(act('a',0,'a').ack.error);assert(act('a',1,'other').ack.error);assert(act('a',1,'t').changed);assert.equal(t.speciesMarkUntil,3);assert.equal(attackRollMode(s.board,ally,t,5),'advantage');assert.equal(attackRollMode(s.board,a,t,5),'normal');
s.board.round=4;assert.equal(attackRollMode(s.board,ally,t,5),'normal');assert(!speciesEffectTags(a,4).length);
assert.equal(s.events.filter(e=>e.event==='board-species-result').length,2);
s.board.round=0;s.board.active=false;s.players.a.race=8;s.players.a.speciesTalentUsed=[];s.players.a.hp=1;s.players.a.hunger=70;s.players.a.abilities.CON=18;
const healed=event('a','species-field',{index:1});assert(healed.changed,JSON.stringify(healed));assert(s.players.a.hp>1);assert.equal(s.players.a.hunger,80);assert(event('a','species-field',{index:1}).ack.error);
assert(!dmRestTransition({},s.players,{action:'long',recipients:['a'],confirm:'REST',requestId:'species-rest-001'}).error);assert(!speciesTalent(s.players.a,1).spent);
const b={active:true,round:1,activeTurn:'a',grid:24,objects:[a,t]};delete a.attackRound;delete a.speciesVeilUntil;delete t.speciesMarkUntil;
assert(!resolveSpeciesEffect(b,a,a,'a',false,speciesTalent({race:1},1)).error);
assert.equal(a.speciesWardUntil,2);b.activeTurn='t';t.x=.44;t.y=.4;let attack=resolveAttack(b,t,a,'dm',true,null,()=>10);assert.equal(attack.ac,14);
console.log('PASS: 100 species talents, authoritative use/charges and targeting, Drow Darkness/Faerie Fire, DM lock, public effects, ward and field recovery.');
