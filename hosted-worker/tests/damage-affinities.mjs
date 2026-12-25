import assert from 'node:assert/strict';
import {applyDamageAffinity,normalizeAffinities,presetAffinities,presetDamageType,weaponDamageType} from '../shared/damage-affinities.js';
import {resolveAttack,finishAttackDamage,attackProfile,setTokenAffinities} from '../shared/tabletop-tokens.js';
import {battleRollStages} from '../shared/dice-presentation.js';
import {newCharacter} from '../shared/rules.js';
import {quickAttack} from '../shared/custom-abilities.js';
import {validateEncounter,encounterTemplate,encounterPartyProfile,estimateEncounter} from '../shared/encounter.js';
import {freshRealm,realmEvent,snapshot} from '../worker/realm.js';
for(const [mode,result] of [['resistant',4],['vulnerable',18],['immune',0],['both',8]])assert.deepEqual(applyDamageAffinity(9,{Fire:mode},'Fire'),{rawDamage:9,damage:result,affinity:mode});
assert.equal(applyDamageAffinity(9,{Cold:'immune'},'Fire').damage,9);assert.equal(normalizeAffinities({Fire:'half'}),null);assert.equal(normalizeAffinities({Healing:'immune'}),null);assert.equal(normalizeAffinities([]),null);
assert.equal(weaponDamageType('Longbow'),'Piercing');assert.equal(weaponDamageType('Longsword'),'Slashing');assert.equal(weaponDamageType('Warhammer'),'Bludgeoning');
assert.equal(presetDamageType('drake'),'Lightning');assert.equal(presetAffinities('drake').Lightning,'resistant');assert(encounterTemplate('frost-watch').enemies.some(e=>Object.keys(e.damageAffinities).length));
const caster={...newCharacter('Wizard'),id:'a',race:2};const spell=quickAttack({name:'Fire bolt',ability:'INT',sides:10,damageMode:'roll',rollMode:'normal',damageType:'Fire'},'fire-qa');const owner={...caster,customAbilities:[spell]};
const make=()=>{const a={id:'a',ownerId:'a',type:'token',label:'Mage',x:.4,y:.4,hp:10,maxHp:10},t={id:'t',type:'token',label:'Foe',x:.44,y:.44,hp:50,maxHp:50,ac:1,damageAffinities:{Fire:'resistant'}},b={active:true,round:1,turnSequence:10,activeTurn:'a',objects:[a,t],turns:[{id:'a',initiative:20},{id:'t',initiative:10}],grid:24,encounter:{phase:'active',strictRange:false,tokenIds:['a','t']}};return {a,t,b}};
{
 const {a,t,b}=make();const hit=resolveAttack(b,a,t,'a',false,owner,n=>{assert.equal(n,20);return 15},'fire-qa',{id:'hit',availableAt:500});assert(hit.awaitingDamage);assert.equal(t.hp,50);assert.equal(hit.damageType,'Fire');
 const result=finishAttackDamage(b,'hit','a',false,n=>{assert.equal(n,10);return 9},501);assert.equal(result.rawDamage,9);assert.equal(result.damage,4);assert.equal(result.affinity,'resistant');assert.equal(t.hp,46);
 const stages=battleRollStages('board-damage-result',result);assert.equal(stages.length,1);assert.equal(stages[0].equation.total,9);assert.match(stages[0].description,/Resistance · 9 → 4/);
}
{
 const p={...newCharacter('Fighter'),id:'a'}, {a,t,b}=make();b.encounter=undefined;t.damageAffinities={Slashing:'immune'};
 const r=resolveAttack(b,a,t,'a',false,p,n=>n===20?15:8);assert.equal(r.damageType,'Slashing');assert.equal(r.damage,0);assert(r.rawDamage>0);assert.equal(t.hp,50);assert.match(battleRollStages('board-attack-result',r).at(-1).description,/Immunity/);
 assert.equal(attackProfile({},p).damageType,'Slashing');
}
const draft={name:'Affinity fixture',difficulty:4,enemies:[{name:'Foe',preset:'scout',hp:10,ac:12,attack:3,damage:1,die:6,range:5,speed:30,damageType:'Cold',damageAffinities:{Fire:'resistant'}}]};
assert.equal(validateEncounter(draft).enemies[0].damageType,'Cold');assert(validateEncounter({...draft,enemies:[{...draft.enemies[0],damageType:'Healing'}]}).error);assert(validateEncounter({...draft,enemies:[{...draft.enemies[0],damageAffinities:{Fire:'cheat'}}]}).error);
const s=freshRealm(),live=new Set(['dm','a']),session=id=>({client_id:id,dm:id==='dm',host_id:'dm',campaign_id:'affinity'});let now=Date.now();const event=(id,n,d)=>realmEvent(s,session(id),n,d,null,live,now+=1000);
for(const id of live)assert(event(id,'join',{name:id,race:0,className:'Fighter'}).changed);
const {a,t,b}=make();s.board={...b,encounter:undefined,explorers:{},revision:0};
const req={action:'token-affinities',id:'t',damageAffinities:{Fire:'immune',Slashing:'resistant'}};
assert(event('a','board-update',req).ack.error);assert(event('dm','board-update',req).changed);assert.equal(t.damageAffinities.Fire,'immune');assert(event('dm','board-update',{...req,damageAffinities:{Fire:'bad'}}).ack.error);
const visible=id=>snapshot(s,session(id),live,0,1).board.objects.find(o=>o.id==='t');
assert.equal(visible('dm').damageAffinities.Fire,'immune');assert(!('damageAffinities' in visible('a')));
s.board.pendingDamage={base:{targetId:'t'}};assert(event('dm','board-update',{...req,damageAffinities:{}}).ack.error);delete s.board.pendingDamage;
assert(event('dm','board-update',{action:'token-attack-config',id:'t',bonus:4,damage:2,die:8,range:5,damageType:'Cold'}).changed);assert.equal(attackProfile(t,null).damageType,'Cold');
const wizard={...newCharacter('Wizard'),id:'w',race:34,hp:20,maxHp:20,abilities:{STR:8,DEX:10,CON:12,INT:18,WIS:10,CHA:12},inventory:{Quarterstaff:1}};
const party=[encounterPartyProfile(wizard)],enemy={hp:12,ac:14,attack:3,damage:1,die:6,damageType:'Cold'};
assert(estimateEncounter([{...enemy,damageAffinities:{Fire:'immune'}}],party)>estimateEncounter([enemy],party));
assert(setTokenAffinities({type:'token'},null));
console.log('PASS: typed weapons, resistance floor, vulnerability, immunity, combined order, actual separated-roll HP, arithmetic captions, DM permissions, hidden enemy defenses and affinity-sensitive difficulty.');
