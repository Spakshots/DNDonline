import assert from 'node:assert/strict';
import {crowdSafeStep,NPC_SPACING,applyNpcConductMotion,populationFor,npcPosition,livingNpcPosition} from '../shared/population.js';
import {canStand} from '../shared/map.js';
const zone='emberhaven';const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// Find actual clear ground rather than assuming a particular artwork coordinate.
let anchor;for(let y=100;y<350&&!anchor;y+=10)for(let x=100;x<500&&!anchor;x+=10)if([[0,0],[20,0],[40,0],[60,0],[0,20],[20,20],[40,20],[60,20],[0,-20],[20,-20],[40,-20],[60,-20]].every(([dx,dy])=>canStand(x+dx,y+dy,zone)))anchor={x,y};assert(anchor);
let a={...anchor},b={x:anchor.x+60,y:anchor.y},crossed=false;
for(let i=0;i<150;i++){a=crowdSafeStep(zone,a,{x:anchor.x+60,y:anchor.y},[b],2);b=crowdSafeStep(zone,b,anchor,[a],2);assert(distance(a,b)>=NPC_SPACING-1e-4,'two moving actors intersected');assert(canStand(a.x,a.y,zone)&&canStand(b.x,b.y,zone));if(a.x>b.x)crossed=true}
assert(crossed,'walkers should steer to the side and pass');
let c={...anchor},d={x:anchor.x+9,y:anchor.y};for(let i=0;i<15;i++)c=crowdSafeStep(zone,c,{x:anchor.x-40,y:anchor.y},[d],2);assert(distance(c,d)>=NPC_SPACING,'existing overlap must separate');
const now=1234567,pop=populationFor(zone).npcs,motions={};const speaker={...npcPosition(pop[0],now),zone};
const result=applyNpcConductMotion(speaker,[],motions,now,'panic');assert(result.changed.length>0);
let coords=pop.map(n=>npcPosition(n,now)),pairs=0;
for(let t=20;t<=12000;t+=20){for(let i=0;i<coords.length;i++){const target=livingNpcPosition(pop[i],motions,now+t),before=coords.map(p=>({...p})),next=crowdSafeStep(zone,coords[i],target,coords.filter((_,j)=>j!==i),2.8);assert(canStand(next.x,next.y,zone));for(let j=0;j<coords.length;j++){if(i===j)continue;const old=distance(before[i],before[j]),after=distance(next,coords[j]);if(old>=NPC_SPACING)assert(after>=NPC_SPACING-1e-4);else assert(after>=old-1e-4);pairs++}coords[i]=next}}
console.log('PASS: head-on actors pass without touching, existing overlap separates, '+pairs+' continuous hometown pair checks.');
// Direct movement with a nearby but nonblocking actor must not veer sideways.
const direct=crowdSafeStep(zone,anchor,{x:anchor.x+2,y:anchor.y},[{x:anchor.x+28,y:anchor.y+9}],2);
assert.deepEqual(direct,{x:anchor.x+2,y:anchor.y});
const {normalizeCrowdedPatrols}=await import('../shared/population.js');const legacy=Object.values(motions).find(m=>!m.stationary);
if(legacy){delete legacy.version;const t=legacy.at+legacy.duration+100,p0=livingNpcPosition(pop.find(n=>n.id===legacy.id),motions,t);const changed=normalizeCrowdedPatrols(zone,[],motions,t);assert(changed.includes(legacy.id));const p1=livingNpcPosition(pop.find(n=>n.id===legacy.id),motions,t);assert(distance(p0,p1)<.001,'old patrol must not teleport during normalization')}
// NPCs following a route that ends inside another NPC must settle at its
// contact boundary instead of orbiting or flip-flopping every frame.
let yielding={...anchor},occupied={x:anchor.x+34,y:anchor.y},steering={side:0},travelAfterSettle=0;
for(let i=0;i<300;i++){const next=crowdSafeStep(zone,yielding,occupied,[occupied],.8,NPC_SPACING,steering);assert(distance(next,occupied)>=NPC_SPACING-1e-4);if(i>100)travelAfterSettle+=distance(yielding,next);yielding=next}
assert(travelAfterSettle<.01,'stationary nearby characters should not jitter');
assert(distance(yielding,occupied)<NPC_SPACING+1);
// When the obstruction moves, the NPC resumes its normal route.
let continued=0;for(let i=0;i<60;i++){const next=crowdSafeStep(zone,yielding,occupied,[],.8,NPC_SPACING,steering);continued+=distance(next,yielding);yielding=next}
assert(continued>19);assert(distance(yielding,occupied)<.01);
console.log('PASS: occupied destination yields without jitter, resumes when free.');
