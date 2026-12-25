import assert from 'node:assert/strict';
import {makeBattleCinematics,defeatStyle,defeatPose} from '../client/src/battle-cinematics.js';
let t=1000,reduce=false;const sounds=[],labels=[],rects=[],victories=[];
const c=new Proxy({globalAlpha:1,fillText:s=>labels.push(s),fillRect:(...r)=>rects.push(r)},{get:(o,k)=>k in o?o[k]:()=>{}});
const fx=makeBattleCinematics({now:()=>t,reduced:()=>reduce,sound:s=>sounds.push(s),onVictory:d=>victories.push(d)});
const e={phase:'active',id:'blizzard',terrain:'snow',name:'The Frost Watch',participants:['a','b','p'],victoryReady:false},giant={id:'a',type:'token',x:.5,y:.5,boss:true,hp:0,enemyPreset:'yeti'},ghost={id:'b',type:'token',x:.1,y:.3,hp:8,enemyPreset:'spirit'},p={id:'p',type:'token',ownerId:'p',hp:0};
assert.equal(defeatStyle(giant),'collapse');assert.equal(defeatStyle(ghost),'dissolve');
fx.enter(e);fx.enter(e);fx.sync([{...giant,hp:7},ghost,p],e);assert.deepEqual(sounds,['encounter-snow']);fx.overlay(c,t+400,900,600,e);assert(labels.includes('The Frost Watch'));assert(labels.includes('The mountain holds its breath'));fx.ambient(c,t,900,600,e);assert(rects.length>=60);
assert(!fx.defeat({targetId:'p',hit:true,remaining:0,damage:6},[giant,ghost,p],e));assert(!fx.defeat({targetId:'b',hit:true,remaining:2,damage:6},[giant,ghost,p],e));
fx.sync([giant,ghost,p],e);assert(fx.defeat({targetId:'a',hit:true,remaining:0,damage:6},[giant,ghost,p],e));assert(!fx.defeat({targetId:'a',hit:true,remaining:0,damage:6},[giant,ghost,p],e));
assert(fx.pose('a',t+700).angle>0);assert(fx.pose('a',t+700).sy<1);fx.overlay(c,t+1600,900,600,e);assert(!sounds.includes('battle-victory'));
t+=3000;const done={...e,victoryReady:true};fx.sync([giant,{...ghost,hp:0},p],done);fx.overlay(c,t+1500,900,600,done);assert(!sounds.includes('battle-victory'));assert.equal(victories.length,0);
assert(fx.defeat({targetId:'b',hit:true,remaining:0,damage:8},[giant,{...ghost,hp:0},p],done));assert(fx.pose('b',t+700).dy<0);fx.overlay(c,t+1600,900,600,done);fx.overlay(c,t+1750,900,600,done);assert.equal(sounds.filter(s=>s==='battle-victory').length,1);assert(!labels.includes('VICTORY'),'no initial mini victory card in the arena');assert.equal(victories.length,1);assert(victories[0]>=1000&&victories[0]<2200,'fullscreen follows final defeat promptly');
reduce=true;const before=rects.length;fx.ambient(c,t,900,600,e);assert.equal(rects.length,before);assert.deepEqual(defeatPose('collapse',700,true),{alpha:.4,dy:0,angle:0,sy:1});
fx.clear();assert.equal(fx.pose('a',t),null);fx.enter({...e,id:'desert',terrain:'desert'});assert.equal(sounds.at(-1),'encounter-desert');console.log('PASS: unique biome entrances, ambient particles, individual collapse/dissolve, no victory until final enemy, once-only cues, reduced motion and player exclusion.');

const muted=[];const h=makeBattleCinematics({now:()=>t,sound:s=>muted.push(s),onVictory:d=>victories.push(d)}),hiddenFight={phase:'active',id:'hidden-fight',name:'Hidden foe',terrain:'forest',participants:['a','secret'],victoryReady:false};
h.enter(hiddenFight);h.sync([{...giant,hp:5}],hiddenFight);h.sync([giant],hiddenFight);h.defeat({targetId:'a',hit:true,remaining:0,damage:5},[giant],hiddenFight);h.overlay(c,t+4000,800,500,hiddenFight);assert(!muted.includes('battle-victory'),'visible enemy defeat cannot imply victory when server says no');
t+=5000;const hiddenDone={...hiddenFight,victoryReady:true};h.sync([giant],hiddenDone);h.overlay(c,t+100,800,500,hiddenDone);assert.equal(muted.filter(s=>s==='battle-victory').length,1);
const restored={...giant,hp:5};h.sync([restored],hiddenFight);assert.equal(h.pose('a',t),null);h.sync([giant],hiddenDone);h.overlay(c,t+1500,800,500,hiddenDone);assert.equal(muted.filter(s=>s==='battle-victory').length,1);h.defeat({targetId:'a',hit:true,remaining:0,damage:5},[giant],hiddenDone);h.overlay(c,t+1500,800,500,hiddenDone);assert.equal(muted.filter(s=>s==='battle-victory').length,2);
console.log('PASS: server-authoritative hidden-enemy victory, pending dice reveal, one-time transition and resurrection reset.');

// A previously defeated creature can be revived before a delayed damage
// animation reveals. The live creature must never collapse from stale data.
const delayed=makeBattleCinematics({now:()=>t,sound:()=>{},onVictory:()=>{throw Error('Stale victory')}});
delayed.enter({...e,id:'new'});delayed.sync([{...giant,hp:7}],{...e,id:'new'});
assert.equal(delayed.defeat({encounterId:'old',targetId:'a',hit:true,remaining:0,damage:7},[giant],{...e,id:'new'}),false);
assert.equal(delayed.defeat({encounterId:'new',targetId:'a',hit:true,remaining:0,damage:7},[{...giant,hp:7}],{...e,id:'new'}),false);
assert.equal(delayed.pose('a',t),null);
console.log('PASS stale death animations never replay across encounters or on revived enemies.');

// A claimed reward is not the same thing as a still-won encounter. Reopening
// finished battles skips the entrance, reviving enemies restores active play.
const cues=[],reports=[];const revivedFx=makeBattleCinematics({now:()=>t,sound:s=>cues.push(s),onVictory:d=>reports.push(d)});
const won={...e,id:'revived',won:true,rewarded:true,victoryReady:false};
revivedFx.enter(won);revivedFx.sync([giant,{...ghost,hp:0}],won);revivedFx.overlay(c,t+500,800,500,won);assert.deepEqual(cues,[]);
const live={...won,won:false};revivedFx.sync([{...giant,hp:5},{...ghost,hp:0}],live);revivedFx.overlay(c,t+600,800,500,live);assert.equal(reports.length,0);
revivedFx.sync([giant,{...ghost,hp:0}],won);assert.equal(reports.length,0);assert(revivedFx.defeat({targetId:'a',hit:true,remaining:0,damage:5},[giant,{...ghost,hp:0}],won));revivedFx.overlay(c,t+1600,800,500,won);assert.deepEqual(cues,['enemy-boss-collapse','battle-victory']);assert.equal(reports.length,1);
console.log('PASS: finished encounters do not replay entrance; claimed rewards cannot override authoritative revival.');
