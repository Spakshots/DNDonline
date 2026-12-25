import assert from 'node:assert/strict';
import {companionTarget,companionStep} from '../client/src/companion-motion.js';
import {paintCompanion,companionAnimationFrame,companionRestState} from '../client/src/companion-art.js';
const owner={x:100,y:100,moving:false,facing:'right'},stand=(x,y)=>x>=0&&x<=200&&y>=0&&y<=200&&!(x>116&&x<122&&y>72&&y<128);
const a=companionTarget(owner,'husky:a',0,stand),b=companionTarget(owner,'husky:a',12000,stand);assert.notDeepEqual(a,b);assert(stand(a.x,a.y)&&stand(b.x,b.y));assert(Math.hypot(a.x-owner.x,a.y-owner.y)<=42);
assert.deepEqual(companionTarget(owner,'husky:a',0,stand,true),companionTarget(owner,'husky:a',9000,stand,true));
let p=a;for(let i=0;i<180;i++){const next=companionStep(p,b,owner,16,stand);assert(stand(next.x,next.y));assert(Math.hypot(next.x-p.x,next.y-p.y)<3);p=next}
const frames=[];for(const [moving,frame,dir] of [[true,0,'right'],[true,1,'right'],[false,0,'right'],[false,2,'right'],[true,0,'left']]){const coords=[];paintCompanion({fillStyle(){},fillRect(...args){coords.push(args)},fillEllipse(){}},'husky',moving,frame,true,dir);frames.push(coords)}
assert.notDeepEqual(frames[0],frames[1]);assert.notDeepEqual(frames[2],frames[3]);assert.notDeepEqual(frames[0],frames[4]);
console.log('PASS companion wandering radius, stable reduced-motion target, bounded collision-aware stepping, animated husky paws/idle/facing');
// Facing-only changes cannot move or flip a companion.
const clear=()=>true, anchor={x:100,y:100,moving:true,facing:'up'},start={x:128,y:100,moving:false,facing:'left'};
for(const facing of ['up','down','left','right']){
 const leader={...anchor,facing},goal=companionTarget(leader,'husky:a',0,clear,false,start);
 assert.deepEqual(goal,{x:128,y:100});
 assert.deepEqual(companionStep(start,goal,leader,16,clear),start);
}
// Simulate repeatedly strafing up/down. The animal stays on its own side,
// never snaps to the opposite side based on the player's input direction.
let leader={...anchor},dog={...start},max=0,maxGap=0;
for(let i=0;i<800;i++){
 const direction=i%100<50?-1:1;
 leader={...leader,y:leader.y+direction*80*.016,facing:direction<0?'up':'down'};
 const next=companionStep(dog,companionTarget(leader,'husky:a',i*16,clear,false,dog),leader,16,clear);
 const speed=distForTest(next,dog)/.016;
 max=Math.max(max,speed);maxGap=Math.max(maxGap,distForTest(next,leader));
 assert(next.x>=leader.x-1,'dog must not swap over the owner during vertical strafing');
 if(Math.abs(next.x-dog.x)<.05)assert.equal(next.facing,dog.facing);
 dog=next;
}
assert(max<=94,'strafe speed should remain a normal trot: '+max);
assert(maxGap<70,'loose leash should keep companion nearby: '+maxGap);
// Long walks, even with the snowy trail boost, retain a finite leash.
dog={...start};leader={...anchor};
for(let i=0;i<1200;i++){
 leader={...leader,y:leader.y-100*.016,facing:i%2?'left':'right'};
 const next=companionStep(dog,companionTarget(leader,'husky:a',i*16,clear,false,dog),leader,16,clear);
 assert(distForTest(next,dog)/.016<=112.001);
 dog=next;
}
assert(distForTest(dog,leader)<80,'boosted owner should not leave the dog behind');
function distForTest(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
console.log('PASS independent facing, repeated up/down strafe and boosted travel leash');
// Dog sprites retain paw art but no large ground shadow.
for(const kind of ['husky','wolf','fox']){
 const ellipses=[],shadows=[],rects=[];let alpha=1;
 paintCompanion({fillStyle(_color,a){alpha=a},fillRect(...r){rects.push(r);if(alpha<1)shadows.push(r)},fillEllipse(...r){ellipses.push(r)}},kind,true,1,true,'right');
 assert(rects.length>5);assert.equal(ellipses.length,0);assert.equal(shadows.length,0);
}
console.log('PASS owned canine sprites omit ground shadows');

// Screenshot regression: a companion west of the Roadside Butcher must
// navigate around the real building footprint and reach its owner's east side.
const {canStand}=await import('../shared/map.js');
const {companionPath}=await import('../client/src/companion-motion.js');
const butcherStand=(x,y)=>canStand(x,y,'lanternrest')&&canStand(x-9,y,'lanternrest')&&canStand(x+9,y,'lanternrest');
const safe=(x,y)=>{for(let r=0;r<=40;r+=4)for(let angle=0;angle<16;angle++){const p={x:x+r*Math.cos(angle*Math.PI/8),y:y+r*Math.sin(angle*Math.PI/8)};if(butcherStand(p.x,p.y))return p}throw Error('fixture point blocked')};
let stuck={...safe(370,315),facing:'right'},waiter={...safe(551,326),moving:false};
const goal=safe(530,326);assert(butcherStand(stuck.x,stuck.y)&&butcherStand(goal.x,goal.y));
const detour=companionPath(stuck,goal,butcherStand);assert(detour&&detour.length>=2,'path routes around real building');
const startGap=distForTest(stuck,waiter);let reached=false,detourSeen=false;
for(let frame=0;frame<1800;frame++){
 const target=companionTarget(waiter,'husky:butcher',frame*16,butcherStand,false,stuck);
 const next=companionStep(stuck,target,waiter,16,butcherStand);
 assert(butcherStand(next.x,next.y));assert(distForTest(next,stuck)<112.001*.016+.001,'reachable dog never teleports');
 if(next.route?.length)detourSeen=true;
 stuck=next;if(distForTest(stuck,waiter)<48){reached=true;break}
}
assert(detourSeen&&reached,'companion rounds the shop and catches up from distance '+startGap);
// A genuinely disconnected pair of islands eventually reunites safely.
const isolated=(x,y)=>y>=0&&y<=90&&((x>=0&&x<=60)||(x>=310&&x<=380));
let lost={x:50,y:45,facing:'right'},far={x:340,y:45,moving:false};
for(let frame=0;frame<260;frame++)lost=companionStep(lost,{x:325,y:45},far,16,isolated);
assert(distForTest(lost,far)<48&&isolated(lost.x,lost.y),'disconnected routes recover only after prolonged separation');
console.log('PASS true building obstacle detour, no teleport in connected terrain, safely recovers disconnected far companion');

// Every pet species has its own idle loop and staggered gait; accessibility
// keeps the exact frame fixed, and each walking livestock has planted feet.
assert.notEqual(companionAnimationFrame('husky:a',1200,false),companionAnimationFrame('husky:b',1200,false));
assert.equal(companionAnimationFrame('husky:a',1200,false,true),0);
function art(kind,walking,frame,facing='right',reduced=false,resting=false,praised=false,restProgress=1){const rows=[];let col=0;paintCompanion({fillStyle(c){col=c},fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));assert(w>0&&h>0);rows.push([col,x,y,w,h])},fillEllipse(){}},kind,walking,frame,true,facing,reduced,praised,resting,restProgress);return rows}
for(const kind of ['husky','horse','mule','camel']){
 assert.notDeepEqual(art(kind,false,0),art(kind,false,9),kind+' idle');
 assert.notDeepEqual(art(kind,true,1),art(kind,true,3),kind+' gait');
 assert.deepEqual(art(kind,true,1,'right',true),art(kind,true,3,'right',true));
 assert.deepEqual(art(kind,false,9,'left'),art(kind,false,9).map(([col,x,y,w,h])=>[col,-x-w,y,w,h]));
 if(kind!=='husky')for(let frame=0;frame<4;frame++)assert(art(kind,true,frame).filter(q=>q[2]+q[4]===0).length>=2,'at least two hooves planted');
}
console.log('PASS individually phased idle sniff, head/ear and tail movements, alternating gaits, mirrored and reduced-motion static frames.');

// A stationary three-player party uses distinct available parking locations;
// the preference never creates collisions or changes a moving pet's leash.
const group=[{id:'hero-a',x:100,y:100,moving:false},{id:'hero-b',x:120,y:100,moving:false},{id:'hero-c',x:140,y:100,moving:false}];
const parked=[];
for(const owner of group){
 const neighbors=[...parked.map(q=>({...q,clearance:34})),...group.filter(q=>q.id!==owner.id).map(q=>({...q,clearance:20}))];
 const q=companionTarget(owner,owner.id,0,()=>true,true,null,neighbors);
 assert(distForTest(q,owner)<=42.001);assert(parked.every(p=>distForTest(q,p)>=34));assert(neighbors.every(p=>distForTest(q,p)>=p.clearance));parked.push(q);
}
const blocker=[{x:start.x,y:start.y,clearance:999}];
assert.deepEqual(companionTarget({...anchor},'husky:a',0,clear,false,start,blocker),companionTarget({...anchor},'husky:a',0,clear,false,start));
assert(companionTarget(group[0],'small-room',0,()=>true,true,null,blocker),'crowded fallback remains reachable');
console.log('PASS soft idle spacing for three companions, ordinary follow speed and fallback unchanged.');

const waiting=companionRestState(null,1000,true);assert.deepEqual(waiting,{since:1000,ready:false});
assert.equal(companionRestState(waiting.since,2749,true).ready,false);assert.equal(companionRestState(waiting.since,2750,true).ready,true);
assert.deepEqual(companionRestState(waiting.since,3200,false),{since:null,ready:false});
const resting=art('husky',false,0,'right',false,true),standing=art('husky',false,0);
assert.notDeepEqual(resting,standing);assert.notDeepEqual(resting,art('husky',false,2,'right',false,true));
assert.deepEqual(art('husky',false,0,'left',false,true),resting.map(([col,x,y,w,h])=>[col,-x-w,y,w,h]));
assert.deepEqual(art('husky',true,0,'right',false,true),art('husky',true,0));
assert.deepEqual(art('husky',false,2,'right',false,true,true),art('husky',false,2,'right',false,false,true));
assert.deepEqual(art('husky',false,2,'right',true,true),art('husky',false,2,'right',true));
console.log('PASS owner-and-team pause delay, distinct lying and sitting poses, instant walking/praise reset, mirrored art and reduced motion.');

for(const id of ['husky:a','husky:b','mule:old']){
 let changes=0,last=null;
 for(let time=0;time<=60000;time+=400){
  const next=companionTarget(owner,id,time,()=>true);assert(Math.hypot(next.x-owner.x,next.y-owner.y)<=44.001);
  if(last&&(next.x!==last.x||next.y!==last.y))changes++;
  last=next;
 }
 assert(changes>=4&&changes<=8,'independent idle walks are intermittent, not perpetual: '+changes);
}
console.log('PASS staggered, longer idle wander cadence keeps the ordinary loose follow leash.');

for(const species of ['horse','mule','camel']){
 const atRest=art(species,false,0,'right',false,true),standing=art(species,false,0);
 assert.notDeepEqual(atRest,standing,species+' distinct resting silhouette');
 assert.notDeepEqual(atRest,art(species,false,0,'right',false,true,false,.5),species+' gradual settling');
 assert.deepEqual(atRest.map(([col,x,y,w,h])=>[col,-x-w,y,w,h]),art(species,false,0,'left',false,true));
 assert.deepEqual(art(species,true,2,'right',false,true),art(species,true,2));
 assert.deepEqual(art(species,false,2,'right',false,true,true),art(species,false,2,'right',false,false,true));
 assert.deepEqual(art(species,false,2,'right',true,true),art(species,false,2,'right',true));
}
console.log('PASS resting horse/mule graze or sniff, camel kneels, gradual transitions, resets, mirrors and reduced motion.');
