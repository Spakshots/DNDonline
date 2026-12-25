import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
import {trailElevationProfile,trailHeight,trailSpeedFactor,trailMovementCost,trailGrade} from '../shared/trail-elevation.js';
import {TRAILS,canStand,interactions} from '../shared/map.js';
import {realmEvent,freshRealm} from '../worker/realm.js';
const zones=Object.values(TRAILS).filter(z=>z.mountain||z.biome==='desert'||z.biome==='snow');
assert(zones.length>=14);assert.equal(trailElevationProfile('emberhaven'),null);
assert.equal(trailSpeedFactor(null,0,0,1,0),1);
assert.equal(trailMovementCost(null,0,0,3,4),5);
const types=new Set();
for(const z of zones){
 const p=trailElevationProfile(z);assert(p,z.id);types.add(p.kind);assert.strictEqual(trailElevationProfile(z.id),p);
 const hills=[];
 for(let y=18;y<462;y+=5)for(let x=18;x<622;x+=5){
  assert(Number.isFinite(trailHeight(p,x,y)));
  const forward=p.vertical?{x:0,y:p.reverse?-1:1}:{x:p.reverse?-1:1,y:0};
  const a=trailSpeedFactor(p,x,y,forward.x,forward.y),b=trailSpeedFactor(p,x,y,-forward.x,-forward.y);
  assert(a>=.61&&a<=1&&b>=.61&&b<=1);
  if(canStand(x,y,z.id)&&a<.88&&b===1)hills.push([x,y]);
 }
 assert(hills.length>0,'real walkable uphill must be harder than downhill '+z.id);
 for(const q of interactions(z.id))assert(canStand(q.x,q.y,z.id)&&canStand(...q.arrival,q.destination));
 if(z.mountain){
  const y0=p.reverse?480:0,y1=p.reverse?0:480;
  assert(Math.abs(trailHeight(p,320,y1)-trailHeight(p,320,y0)-p.rise)<1e-6);
 }
 for(const [x,y,w,h] of z.bridges){const bx=(x+w*.5)*16,by=(y+h*.5)*16;assert.equal(trailGrade(p,bx,by,0,1),0)}
}
assert(types.size>=8);
const dunes=['trail:8','trail:8:1','trail:8:2','trail:4'].map(id=>trailElevationProfile(id));
const signature=p=>Array.from({length:12},(_,i)=>Math.round(trailHeight(p,110+i*35,220)-p.base)).join(',');
assert.equal(new Set(dunes.map(signature)).size,4);
// The server applies exactly the uphill cost that the client uses. Find a
// real straight, walkable northbound slope, long enough to exceed the 35 px
// base tolerance. Reversing the route must be accepted, whereas a too-quick
// uphill batch is rejected despite identical position distance.
const zone='trail:11',p=trailElevationProfile(zone),now=1700000000000,session={client_id:'fixture',dm:true},live=new Set(['fixture']);
let route;
outer:for(let y=70;y<455;y+=2)for(let x=30;x<610;x+=2){
 const ny=y-27;
 if(Array.from({length:28},(_,i)=>canStand(x,y-i,zone)).every(Boolean)&&trailMovementCost(p,x,y,x,ny)>35&&trailMovementCost(p,x,ny,x,y)<=35){route=[x,y,ny];break outer}
}
assert(route);const [x,y,ny]=route;
const state=(py)=>{const s=freshRealm();realmEvent(s,session,'join',{name:'Fixture',race:0},null,live,now);Object.assign(s.players.fixture,{x,y:py,zone,_moveAt:now});return s};
const attempt=(s,py)=>realmEvent(s,session,'move',{x,y:py,zone,facing:'up',moving:true},null,live,now+100);
assert(attempt(state(y),ny).ack.error);
assert(attempt(state(y),Number.MAX_VALUE).ack.error);
assert.equal(trailMovementCost(p,0,0,Number.MAX_VALUE,0),Infinity);
assert(attempt(state(ny),y).ack.ok);
const slower=state(y);assert(realmEvent(slower,session,'move',{x,y:ny,zone,facing:'up',moving:true},null,live,now+500).ack.ok);
assert(Math.abs(trailMovementCost(p,x,y,x,ny)-trailMovementCost(p,x,y,x,y-12)-trailMovementCost(p,x,y-12,x,ny))<.15);
// Art is deterministic and contains actual areas of light, shadow and contour
// rather than a single decorative icon.
const {paintTrailRelief}=await import('../client/src/trail-relief-art.js');
const art=z=>{const colors=new Set();let count=0,hash=0;const ctx={fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite)&&w>0&&h>0);colors.add(this.fillStyle);count++;hash=(hash*31+x*71+y*41+w*13+h+this.fillStyle.length)>>>0}};paintTrailRelief(ctx,z);assert(colors.size>=4&&count>200);return [count,hash].join(',')};
assert.equal(art(TRAILS['trail:8']),art(TRAILS['trail:8']));
assert.equal(new Set(['trail:8','trail:8:2','trail:11:1','trail:11:2','trail:11:3'].map(id=>art(TRAILS[id]))).size,5);
console.log('PASS: '+zones.length+' traversable slopes, '+types.size+' elevation profiles, matching uphill client/server costs, deterministic dune/snow relief, bridge and gate safety.');
