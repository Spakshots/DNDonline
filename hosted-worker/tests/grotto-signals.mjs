import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
import {GROTTO_ZONE,GROTTO_SIGNALS,GROTTO_REWARD,GROTTO_XP,grottoProgress,grottoInteraction,activateGrottoSignal} from '../shared/grotto-signals.js';
import {canStand,worldInteractions} from '../shared/map.js';
import {ITEMS,newCharacter,awardXP} from '../shared/rules.js';
import {freshRealm,realmEvent,snapshot} from '../worker/realm.js';
import {selectWorldInteraction} from '../client/src/world-interaction.js';
const {paintGrottoSignals}=await import('../client/src/grotto-signals-art.js');
const {knownActivityEntries,activityMapKey}=await import('../client/src/atlas-activities.js');
assert.equal(ITEMS[GROTTO_REWARD].rarity,'rare');
const p={...newCharacter('Fighter'),zone:GROTTO_ZONE,x:GROTTO_SIGNALS[0].x,y:GROTTO_SIGNALS[0].y};
assert.equal(grottoInteraction(p).id,'harbor');assert.equal(selectWorldInteraction({grotto:grottoInteraction(p),population:true}).kind,'grotto');
for(const q of [{...p,hp:0},{...p,ghost:true},{...p,zone:'gullrock'},{...p,x:320,y:240}])assert(activateGrottoSignal(q,'harbor',awardXP).error);
assert(activateGrottoSignal(p,'untrusted',awardXP).error);
assert.deepEqual(grottoProgress({grottoSignals:['harbor','harbor','fake','home']}),['harbor','home']);
for(let i=0;i<3;i++){Object.assign(p,GROTTO_SIGNALS[i]);assert.equal(activateGrottoSignal(p,GROTTO_SIGNALS[i].id,awardXP).count,i+1)}
// Never silently discard the final one-time reward if the inventory is full.
Object.assign(p,GROTTO_SIGNALS[3]);p.inventory[GROTTO_REWARD]=999;assert(activateGrottoSignal(p,'home',awardXP).error);assert.equal(grottoProgress(p).length,3);delete p.inventory[GROTTO_REWARD];
assert(activateGrottoSignal(p,'home',awardXP).complete);assert.equal(p.inventory[GROTTO_REWARD],1);assert.equal(p.xp,GROTTO_XP);
const saved=JSON.stringify(p);assert(activateGrottoSignal(p,'home',awardXP).replay);assert.equal(JSON.stringify(p),saved);
for(const x of GROTTO_SIGNALS)assert(canStand(x.x,x.y,GROTTO_ZONE));
const draws=(profile,t,reduced=false)=>{const out=[];paintGrottoSignals({fillStyle(c,a){assert(Number.isFinite(c)&&a>=0&&a<=1);this.col=c;this.alpha=a},fillRect(...r){assert(r.every(Number.isFinite));out.push([this.col,this.alpha,...r])},fillCircle(...r){assert(r.every(Number.isFinite));out.push([this.col,this.alpha,...r])}},profile,t,reduced);return out};
assert.notDeepEqual(draws({},0),draws(p,0));assert.notDeepEqual(draws(p,0),draws(p,500));assert.deepEqual(draws(p,0,true),draws(p,500,true));
assert.notDeepEqual(activityMapKey({}),activityMapKey(p));assert(!knownActivityEntries({},'gullrock',['gullrock']).some(a=>a.id===GROTTO_ZONE));assert.equal(knownActivityEntries(p,GROTTO_ZONE,[GROTTO_ZONE])[0].status,'Completed');
// Real Worker realm entry, then physical walking along the horseshoe path.
let now=1700000000000;const s=freshRealm(),live=new Set(['a','b']),session=id=>({client_id:id,host_id:'a',dm:id==='a',campaign_id:'grotto-fixture'}),ev=(id,n,d,dt=100)=>realmEvent(s,session(id),n,d,null,live,now+=dt);
for(const id of live)assert(ev(id,'join',{name:id,race:0,className:'Fighter'}).changed);
const a=s.players.a,entry=worldInteractions('gullrock').find(q=>q.destination===GROTTO_ZONE);Object.assign(a,{zone:'gullrock',x:entry.x,y:entry.y,_moveAt:now});assert(ev('a','interact',{id:entry.id}).changed);assert.equal(a.zone,GROTTO_ZONE);
assert(ev('a','grotto-signal',{id:'harbor'}).ack.error);
const key=(x,y)=>x+','+y;
function walk(mark){
 const first=[a.x,a.y],queue=[first],parents=new Map([[key(...first),null]]);let end;
 for(let i=0;i<queue.length;i++){const [x,y]=queue[i];if(grottoInteraction({...a,x,y})?.id===mark.id&&Math.hypot(x-mark.x,y-mark.y)<12){end=queue[i];break}
  for(const [dx,dy] of [[4,0],[-4,0],[0,4],[0,-4]]){const n=[x+dx,y+dy],k=key(...n);if(!parents.has(k)&&canStand(...n,GROTTO_ZONE)&&canStand(x+dx/2,y+dy/2,GROTTO_ZONE)){parents.set(k,[x,y]);queue.push(n)}}}
 assert(end,'Lantern '+mark.id+' reachable from physical path');
 const path=[];for(let n=end;n;n=parents.get(key(...n)))path.unshift(n);
 for(const [x,y] of path.slice(1)){const r=ev('a','move',{zone:GROTTO_ZONE,x,y,facing:'up',moving:true});assert(r.ack.ok,JSON.stringify(r.ack))}
}
const started=a.xp,order=[0,1,2,3];
for(const [idx,i] of order.entries()){const mark=GROTTO_SIGNALS[i];walk(mark);const r=ev('a','grotto-signal',{id:mark.id});assert(r.changed,JSON.stringify(r.ack));assert.equal(r.ack.profile.grottoSignals.length,idx+1);assert(ev('a','grotto-signal',{id:mark.id}).ack.replay);}
assert.equal(a.xp,started+GROTTO_XP);assert.equal(a.inventory[GROTTO_REWARD],1);
assert.equal(snapshot(s,session('a'),live,0,1).profile.grottoSignals.length,4);assert(!JSON.stringify(snapshot(s,session('b'),live,0,1)).includes('grottoSignals'));
console.log('PASS: four personal signal lanterns, real cave entry and legal dry walking, wrong/remote/ghost/replay/full-inventory checks, private once-only compass +140 XP, visible progress and animated lights.');
