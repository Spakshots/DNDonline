import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {BATTLE_DICE_EVENTS,battleRollStages} from '../shared/dice-presentation.js';

const attack={attack:'Bryn',target:'Stormcliff Drake',weapon:'Longsword',rolls:[6,19],natural:19,mode:'advantage',bonus:4,total:23,ac:15,hit:true,critical:false,damageDice:[5,3],damageSides:8,damageBonus:3,damage:11,damageType:'slashing',remaining:19};
const initial=battleRollStages('board-attack-result',attack);
assert.equal(initial.length,2);
assert.deepEqual(initial[0].rollPair,[6,19]);assert.deepEqual(initial[0].equation,{modifier:4,total:23});
assert.equal(initial[1].result,8);assert.deepEqual(initial[1].equation,{modifier:3,total:11});
assert.equal(initial[1].description,'[5, 3] · 11 slashing · 19 HP left');
assert.equal(battleRollStages('board-attack-result',{...attack,total:99}).length,0);
assert.equal(battleRollStages('board-attack-result',{...attack,rolls:[6],natural:6,mode:'normal',total:10,hit:false,damageDice:[]}).length,1);
assert.equal(battleRollStages('board-attack-result',{...attack,damageDice:[],damageSides:0,damage:3}).length,1);
const heal={attack:'Fi',target:'Bryn',weapon:'Healing Word',kind:'heal',damageDice:[1],damageSides:6,damageBonus:-3,rawHealing:0,healing:0};
const [healCard]=battleRollStages('board-attack-result',heal);
assert.deepEqual(healCard.equation,{modifier:-3,total:-2});assert.match(healCard.description,/Minimum 0 · 0 HP restored/);
const death={name:'Aster',face:20,status:'recovered',outcome:'Recovered 1 HP',private:true,suspenseful:true};
assert.deepEqual(battleRollStages('death-save-result',death)[0].equation,{modifier:0,total:20});
assert(battleRollStages('death-save-result',death)[0].private);assert(battleRollStages('death-save-result',death)[0].suspenseful);
const aid={name:'Bryn',target:'Aster',face:9,modifier:4,total:13,passed:true};
assert.match(battleRollStages('first-aid-result',aid)[0].description,/DC 10 · Stable/);

const general=battleRollStages('board-roll',{dice:[7],rolls:[7,19],mode:'disadvantage',sides:20,modifier:3,total:10});assert.deepEqual(general[0].rollPair,[7,19]);assert.equal(general[0].result,7);assert.match(general[0].description,/Kept 7/);
const {readFile}=await import('node:fs/promises');
const css=await readFile(new URL('../client/style.css',import.meta.url),'utf8');
assert.doesNotMatch(css,/battle-roll-toast|data-board=true\] #world-dice-toasts/);
assert.match(css,/\.dice-toast\{[^}]*background:#18392ef7/);assert.match(css,/\.dice-toast\[data-roll-context=battle\][^{]*\{background:#080808f7/);assert.match(css,/\.dice-toast\[data-roll-context=battle\]\.suspenseful[^{]*\{background:radial-gradient/);
const audio=[];
globalThis.__recordDiceAudio=key=>audio.push(key);
const hooks=registerHooks({resolve(specifier,context,next){
 if(specifier.startsWith('/shared/'))return next(new URL('..'+specifier,import.meta.url).href,context);
 if(specifier==='./audio.js'&&context.parentURL.endsWith('/world-dice.js'))return next('data:text/javascript,export const sound=(k)=>globalThis.__recordDiceAudio(k)',context);
 return next(specifier,context);
}});
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.style={};this.attributes=new Map();this.tokens=new Set();this._text='';
  this.classList={add:(...a)=>a.forEach(x=>this.tokens.add(x)),remove:(...a)=>a.forEach(x=>this.tokens.delete(x)),contains:x=>this.tokens.has(x)}
 }
 get className(){return [...this.tokens].join(' ')}
 set className(s){this.tokens=new Set(s.split(/\s+/))}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('')}
 set textContent(s){this._text=String(s);this.children=[]}
 append(...els){for(const e of els){e.parent=this;this.children.push(e)}}
 prepend(e){e.parent=this;this.children.unshift(e)}
 replaceChildren(...els){this.children=[];this.append(...els)}
 get lastChild(){return this.children.at(-1)}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(e=>e!==this)}
 removeAttribute(k){this.attributes.delete(k)}setAttribute(k,v){this.attributes.set(k,String(v))}
 querySelectorAll(s){return this.children.flatMap(c=>[...((s==='button'&&c.tag==='button')||(s.startsWith('.')&&c.tokens.has(s.slice(1)))||(s==='[data-roll-context=battle]'&&c.dataset.rollContext==='battle')?[c]:[]),...c.querySelectorAll(s)])}
}
const {setupWorldDice}=await import('../client/src/world-dice.js');
const {createCombatHealthPresentation}=await import('../client/src/combat-health-presentation.js');
hooks.deregister();
let now=0,serial=0,reduced=false;const tasks=new Map();
Object.defineProperty(globalThis,'performance',{value:{now:()=>now},configurable:true});
globalThis.setTimeout=(cb,ms=0)=>{tasks.set(++serial,{cb,at:now+ms});return serial};
globalThis.clearTimeout=id=>tasks.delete(id);
globalThis.matchMedia=()=>({matches:reduced});
globalThis.window={};
function tick(ms){
 const end=now+ms;let loops=0;
 for(;;){const task=[...tasks.entries()].sort((a,b)=>a[1].at-b[1].at)[0];if(!task||task[1].at>end)break;
  if(++loops>10000)throw Error('Timer loop');tasks.delete(task[0]);now=task[1].at;task[1].cb();
 }
 now=end;
}
function makeScene(prefersReducedMotion=false,onReveal=()=>{}){
 reduced=prefersReducedMotion;audio.length=0;tasks.clear();
 const ids=new Map(),byId=id=>{if(!ids.has(id))ids.set(id,new Element('div'));return ids.get(id)};
 byId('world-dice-sides').value='20';
 globalThis.document={getElementById:byId,createElement:tag=>new Element(tag),body:new Element('body'),addEventListener(){}};
 const handlers=new Map(),final=[];
 setupWorldDice({on(type,cb){assert(!handlers.has(type));handlers.set(type,cb)}},()=>1,()=>{},(event,r)=>{final.push([event,r]);onReveal(event,r)});
 assert(BATTLE_DICE_EVENTS.every(type=>handlers.has(type)));
 return {handlers,final,toasts:byId('world-dice-toasts')};
}
const a=makeScene();
a.handlers.get('board-attack-result')(attack);a.handlers.get('first-aid-result')(aid);
assert.equal(a.toasts.children.length,1);assert.match(a.toasts.textContent,/Longsword · Attack roll/);assert.doesNotMatch(a.toasts.textContent,/= 23/);assert.deepEqual(audio,['dice-roll']);
tick(720);assert.match(a.toasts.textContent,/\+ 4 = 23/);assert.match(a.toasts.textContent,/Hit vs AC 15/);assert.equal(a.final.length,0);
tick(1050);assert.equal(a.toasts.children.length,1);assert.match(a.toasts.textContent,/Longsword · Damage/);
tick(720);assert.match(a.toasts.textContent,/\+ 3 = 11/);assert.equal(a.final.length,1);assert.deepEqual(audio,['dice-roll','dice-roll']);
tick(1200+720);assert.equal(a.final.length,2);assert.match(a.toasts.textContent,/DC 10 · Stable/);

const battleNormal=makeScene();battleNormal.handlers.get('first-aid-result')(aid);
const battleCard=battleNormal.toasts.children[0],battleDie=battleCard.querySelectorAll('.dice-visual')[0];
const worldNormal=makeScene();worldNormal.handlers.get('check-result')({name:'Bryn',label:'Medicine',face:9,modifier:4,total:13});
const worldCard=worldNormal.toasts.children[0],worldDie=worldCard.querySelectorAll('.dice-visual')[0];
assert.equal(battleCard.className,worldCard.className);
assert.equal(battleDie.className,worldDie.className);
assert.equal(battleCard.dataset.rollContext,'battle');
assert.equal(worldCard.dataset.rollContext,undefined);
tick(720);
assert.deepEqual(audio,['dice-roll']);
assert.match(worldCard.textContent,/9\+ 4 = 13/);

const b=makeScene();b.handlers.get('death-save-result')(death);
assert.match(b.toasts.textContent,/Private · Death saving throw/);assert.deepEqual(audio,['dice-suspense']);
tick(2000);assert.equal(b.final.length,0);tick(500);assert.match(b.toasts.textContent,/\+ 0 = 20/);assert.deepEqual(audio,['dice-suspense']);
b.handlers.get('disconnect')();assert.equal(b.toasts.children.length,0);

const c=makeScene(true);c.handlers.get('board-attack-result')(heal);
assert.match(c.toasts.textContent,/− 3 = -2/);assert.deepEqual(audio,['dice-land']);assert.equal(c.final.length,1);assert(!c.toasts.children[0].querySelectorAll('.rolling').length);
console.log('PASS: battle, heal, death and aid share one top dice channel; hit/damage sequence, one landed callback, private labels, suspense audio, reduced-motion reveal and disconnect cleanup.');
const staged=makeScene();
const pendingHit={...attack,eventSeq:701,awaitingDamage:true,damageDice:[],damage:undefined};
staged.handlers.get('board-attack-result')(pendingHit);staged.handlers.get('board-attack-result')(pendingHit);
tick(720+5000);
assert.deepEqual(audio,['dice-roll']);assert.equal(staged.final.length,1);
const damageOnly={...attack,eventSeq:702};
staged.handlers.get('board-damage-result')(damageOnly);staged.handlers.get('board-damage-result')(damageOnly);
assert.match(staged.toasts.textContent,/Longsword · Damage/);
tick(720+3000);
assert.deepEqual(audio,['dice-roll','dice-roll']);assert.equal(staged.final.length,2);
console.log('PASS: duplicate event delivery plays once, manual damage event creates exactly one separate dice sound/animation.');

const autoScene=makeScene();
const autoFailure={name:'Bryn',label:'STR save',automatic:true,total:null,conditionNote:'Paralyzed · automatic failure',rollId:100,eventSeq:100};
autoScene.handlers.get('check-result')(autoFailure);autoScene.handlers.get('check-result')(autoFailure);
assert.equal(autoScene.toasts.children.length,1);assert.match(autoScene.toasts.textContent,/Automatic failure/);assert.match(autoScene.toasts.textContent,/Paralyzed/);assert.equal(autoScene.toasts.querySelectorAll('.dice-visual').length,0);assert.deepEqual(audio,[]);
autoScene.handlers.get('roll-ruling-result')({...autoFailure,outcome:'success'});assert.match(autoScene.toasts.textContent,/DM ruling: Success/);
tick(5000);assert.equal(autoScene.toasts.children.length,0);
console.log('PASS: automatic failed saves surface once without a fake dice roll or audio, and support DM override.');

const focusScene=makeScene();
const focusRoll={name:'Bryn',effect:'Moonbeam',face:16,modifier:4,total:20,rolls:[7,16],mode:'advantage',dc:11,passed:true,eventSeq:900};
focusScene.handlers.get('concentration-save-result')(focusRoll);
focusScene.handlers.get('concentration-save-result')(focusRoll);
assert.match(focusScene.toasts.textContent,/Concentration · Bryn/);
assert.deepEqual(audio,['dice-roll']);tick(720);
assert.match(focusScene.toasts.textContent,/\+ 4 = 20/);assert.match(focusScene.toasts.textContent,/Moonbeam · DC 11 · Maintained/);
assert.equal(focusScene.final.length,1);assert.deepEqual(audio,['dice-roll']);
console.log('PASS: concentration shares the battle roll card, exact arithmetic, advantage and one sound per event.');

const grappleScene=makeScene();
const grappleRoll={name:'Bryn',skill:'Athletics',face:15,modifier:3,total:18,rolls:[15],mode:'normal',dc:13,passed:true,eventSeq:901};
grappleScene.handlers.get('grapple-escape-result')(grappleRoll);grappleScene.handlers.get('grapple-escape-result')(grappleRoll);
assert.match(grappleScene.toasts.textContent,/Escape · Bryn/);assert.deepEqual(audio,['dice-roll']);tick(720);
assert.match(grappleScene.toasts.textContent,/\+ 3 = 18/);assert.match(grappleScene.toasts.textContent,/Athletics · DC 13 · Escaped/);
assert.equal(grappleScene.final.length,1);assert.deepEqual(audio,['dice-roll']);
console.log('PASS: grapple escape shares battle dice arithmetic, outcome and one recorded roll sound.');

const cancelledEarly=makeScene();cancelledEarly.handlers.get('board-attack-result')({...pendingHit,eventSeq:1000,damageRollId:'cancel-early'});
cancelledEarly.handlers.get('board-damage-cancelled')({damageRollId:'cancel-early',reason:'DM cancelled damage'});
assert.doesNotMatch(cancelledEarly.toasts.textContent,/Damage cancelled/);tick(720);
assert.match(cancelledEarly.toasts.textContent,/Damage cancelled by DM · No damage rolled/);assert.doesNotMatch(cancelledEarly.toasts.textContent,/Roll damage next/);assert.deepEqual(audio,['dice-roll']);
const cancelledLate=makeScene();cancelledLate.handlers.get('board-attack-result')({...pendingHit,eventSeq:1001,damageRollId:'cancel-late'});tick(720);
assert.match(cancelledLate.toasts.textContent,/Roll damage next/);cancelledLate.handlers.get('board-damage-cancelled')({damageRollId:'cancel-late',reason:'Encounter ended'});
assert.match(cancelledLate.toasts.textContent,/Encounter ended · No damage rolled/);assert.doesNotMatch(cancelledLate.toasts.textContent,/Roll damage next/);assert.deepEqual(audio,['dice-roll']);
console.log('PASS: staged attack toast reflects cancellation before or after reveal without a fictitious damage roll or duplicate sound.');

// The authoritative board may change before the old dice queue lands.
// Cancel only the old battle queue; ordinary/check dice are independent.
const scoped=makeScene(),board=id=>({encounter:id?{phase:'active',id}:{phase:'idle'}});
scoped.handlers.get('board-state')(board('fight-a'));
scoped.handlers.get('board-attack-result')({...attack,encounterId:'fight-a',eventSeq:2010,suspenseful:true});
scoped.handlers.get('board-damage-result')({...attack,encounterId:'fight-a',eventSeq:2011});
scoped.handlers.get('world-dice-result')({sides:20,result:12,mode:'normal',name:'Bryn',eventSeq:2012});
assert.equal(scoped.toasts.children.length,2);
scoped.handlers.get('board-state')(board('fight-b'));
assert.equal(scoped.toasts.children.length,1);assert.match(scoped.toasts.textContent,/Bryn · d20/);
scoped.handlers.get('board-attack-result')({...attack,encounterId:'fight-a',eventSeq:2013});
scoped.handlers.get('board-damage-result')({...attack,encounterId:'fight-b',eventSeq:2014});
tick(9000);
assert.equal(scoped.final.length,1);assert.equal(scoped.final[0][1].eventSeq,2014);
assert.deepEqual(audio,['dice-suspense','dice-roll','dice-roll']);
const tableScope=makeScene();tableScope.handlers.get('board-state')(board(null));tableScope.handlers.get('board-roll')({dice:[5],sides:6,modifier:0,total:5,encounterId:null,eventSeq:3010});tick(720);assert.equal(tableScope.final.length,1);
tableScope.handlers.get('board-state')(board('new-fight'));tableScope.handlers.get('board-roll')({dice:[4],sides:6,modifier:0,total:4,encounterId:null,eventSeq:3011});tick(3000);assert.equal(tableScope.final.length,1);
console.log('PASS encounter switch cancels unrevealed old battle dice and rejects late old events while independent general rolls and new fight dice stay intact.');

// Actual top-screen roll timers gate the display projection. Server HP is
// already committed, but it remains visually unchanged through both phases.
for(const suspenseful of [false,true]){
 const h=createCombatHealthPresentation();
 const scene=makeScene(false,(_event,r)=>h.release(r));
 const board=(hp,won=false)=>({encounter:{phase:'active',id:'drake',won,victoryReady:won},objects:[{id:'boss',type:'token',hp,tempHp:0,conditions:[]}]});
 const r={...attack,encounterId:'drake',eventSeq:550,attackerId:'hero',targetId:'boss',suspenseful,damage:11,hpLost:11,absorbed:0,remainingTempHp:0,remaining:0};
 h.capture([{event:'board-attack-result',seq:550,data:r}],board(11));
 const committed=board(0,true);scene.handlers.get('board-state')(committed);scene.handlers.get('board-attack-result')(r);
 assert.equal(h.project(committed).objects[0].hp,11);assert(!h.project(committed).encounter.won);
 const rollTime=suspenseful?2500:720;tick(rollTime);assert.equal(h.project(committed).objects[0].hp,11);assert.equal(scene.final.length,0);
 tick(1050+rollTime-1);assert.equal(h.project(committed).objects[0].hp,11);tick(1);
 assert.equal(h.project(committed).objects[0].hp,0);assert(h.project(committed).encounter.won);assert.equal(scene.final.length,1);assert.equal(committed.objects[0].hp,0);
}
console.log('PASS actual normal and suspenseful attack + damage reveal keeps HP and victory unchanged until final die lands.');
