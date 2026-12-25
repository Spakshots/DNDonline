import assert from 'node:assert/strict';
import {WISP_ZONE,WISP_MARK,WISP_ANCHORS,WISP_REWARD,WISP_XP,WISP_DURATION,wispRound,wispPoint,wispInteraction,wispAction} from '../shared/lantern-wisp.js';
import {canStand,interactions,surfaceAt} from '../shared/map.js';import {newCharacter,itemRarity,ITEMS} from '../shared/rules.js';import {paintWispShrine,paintLanternWisp} from '../client/src/lantern-wisp-art.js';import {selectWorldInteraction} from '../client/src/world-interaction.js';
const now=10000,award=(p,n)=>p.xp=(p.xp||0)+n,p={...newCharacter('Fighter'),zone:WISP_ZONE,...WISP_MARK,hp:10},b={...p,inventory:{...p.inventory}};
assert.equal(itemRarity(WISP_REWARD),'rare');assert.equal(ITEMS[WISP_REWARD].dice,4);assert(canStand(WISP_MARK.x,WISP_MARK.y,WISP_ZONE));assert.equal(surfaceAt(WISP_ZONE,336,240),'bridge');assert(interactions(WISP_ZONE).every(g=>Math.hypot(g.x-WISP_MARK.x,g.y-WISP_MARK.y)>40));
assert.equal(selectWorldInteraction({wisp:wispInteraction(p,now)}).kind,'wisp');assert.equal(selectWorldInteraction({wisp:wispInteraction(p,now),activeFish:true}).kind,'fish');
assert(wispAction({...p,zone:'moonfen'},{action:'start'},now,award,'a').error);assert(wispAction({...p,ghost:true},{action:'start'},now,award,'a').error);assert(wispAction({...p,hp:0},{action:'start'},now,award,'a').error);
for(let i=0;i<3;i++){for(let t=0;t<WISP_DURATION;t+=100){const q=wispPoint({stage:i,started:now},now+t);assert(canStand(q.x,q.y,WISP_ZONE));assert(Math.hypot(q.x-WISP_ANCHORS[i].x,q.y-WISP_ANCHORS[i].y)<15)}}
for(let x=WISP_MARK.x;x<=WISP_ANCHORS[2].x;x+=4)assert(canStand(x,240,WISP_ZONE),'bridge blocked '+x);
assert(wispAction(p,{action:'start'},now,award,'a').message);assert.equal(wispRound(p,now).stage,0);assert(!b.lanternWisp);assert(wispAction(p,{action:'start'},now+100,award,'a2').error);assert(!wispRound(p,now+WISP_DURATION));assert(wispAction(p,{action:'touch',id:'obsolete',stage:0},now+100,award).error);assert(wispAction(p,{action:'touch',id:'a',stage:0},now+100,award).error);
const before=p.xp,bag=p.inventory[WISP_REWARD]||0;
for(let i=0;i<3;i++){const t=now+(i+1)*4000,q=wispPoint(wispRound(p,t),t);Object.assign(p,{x:q.x,y:q.y});assert.equal(wispInteraction(p,t).stage,i);const turn={action:'touch',id:'a',stage:i};if(i===2){p.inventory[WISP_REWARD]=999;assert(wispAction(p,turn,t,award).error);p.inventory[WISP_REWARD]=bag;}const result=wispAction(p,turn,t,award);assert(result.message);assert(wispAction(p,turn,t+1,award).error);if(i===2)assert.equal(result.item,WISP_REWARD);}
assert.equal(p.xp,before+WISP_XP);assert.equal(p.inventory[WISP_REWARD],bag+1);assert(p.lanternWisp.claimed);assert(!b.lanternWisp);
Object.assign(p,WISP_MARK);assert(wispAction(p,{action:'start'},now+20000,award,'b').message);
for(let i=0;i<3;i++){const t=now+24000+i*4000,q=wispPoint(wispRound(p,t),t);Object.assign(p,q);assert(wispAction(p,{action:'touch',id:'b',stage:i},t,award).message)}
assert.equal(p.xp,before+WISP_XP);assert.equal(p.inventory[WISP_REWARD],bag+1);
function draw(t,reduced=false,night=false){const ops=[];const g={fillStyle(...a){ops.push(a)},fillRect(...a){assert(a.every(Number.isFinite));ops.push(a)},fillEllipse(...a){assert(a.every(Number.isFinite));ops.push(a)}};paintWispShrine(g,152,248,true);paintLanternWisp(g,224,240,t,{active:true,reduced,night});return ops;}
assert.notDeepEqual(draw(100),draw(950));assert.deepEqual(draw(100,true),draw(950,true));assert.notDeepEqual(draw(400,false,false),draw(400,false,true));
console.log('PASS: real marsh bridge, three walkable moving wisps, server timing/stage and proximity, replay/expiry/ghost rejection, reward only once, private progress and accessible reduced-motion art.');
