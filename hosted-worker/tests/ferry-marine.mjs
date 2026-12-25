import assert from 'node:assert/strict';import {ferryCoastlineFrame} from '../client/src/ferry-coastline.js';import {marinePassage,paintFerryMarine,paintBlueTide} from '../client/src/ferry-marine.js';import {FERRIES,canStand} from '../shared/map.js';
const ferry=FERRIES['ferry:gullrock'];assert.equal(ferry.crossingMs,8000);const trips={};
for(const origin of ['emberhaven','gullrock']){const counts={whale:0,dolphins:0,none:0};for(let n=0;n<1800;n++){
 const trip={zone:ferry.id,origin,arriveAt:100000+n*13},s=marinePassage(trip,trip.arriveAt-4000);assert(s);counts[s.animal||'none']++;if(s.animal)trips[origin+':'+s.animal]??=trip;
 assert.equal(marinePassage(trip,trip.arriveAt-8001),null);assert.equal(marinePassage(trip,trip.arriveAt),null);assert.equal(marinePassage(trip,trip.arriveAt-7000).animal,null);
 assert.equal(marinePassage(trip,trip.arriveAt-500).animal,null);
 assert(s.center>=128&&s.center<=512);assert.equal(s.side,origin==='emberhaven'?1:-1);
}assert(counts.whale>60&&counts.whale<160);assert(counts.dolphins>500&&counts.dolphins<800);console.log(origin,counts);}
assert(!marinePassage({zone:'trail:0',origin:'emberhaven',arriveAt:1000},0));assert(!marinePassage({zone:ferry.id,origin:'invalid',arriveAt:1000},0));assert(!marinePassage(null,0));
function draw(trip,t,phase='day',reduced=false){const out=[];let color,alpha;const g={fillStyle(c,a){assert(Number.isInteger(c)&&Number.isFinite(a)&&a>=0&&a<=1);color=c;alpha=a},fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite)&&w>0&&h>0);assert(y<167||y>320,'water painted over deck');out.push([color,alpha,x,y,w,h]);},fillEllipse(x,y,w,h){assert([x,y,w,h].every(Number.isFinite)&&w>0&&h>0);assert(y-h/2>320,'animal ellipse touches deck');out.push([color,alpha,x,y,w,h]);}};paintFerryMarine(g,trip,t,phase,reduced);return out}
for(const [id,trip] of Object.entries(trips)){assert(marinePassage(trip,trip.arriveAt-4000).animal===id.split(':')[1]);const frames=[];for(let d=6400;d>=1200;d-=100)frames.push(draw(trip,trip.arriveAt-d));assert(frames.some(f=>f.length>90));assert.notDeepEqual(frames[0],frames[20]);assert.equal(draw(trip,trip.arriveAt).length,0);assert.notDeepEqual(draw(trip,trip.arriveAt-4000,'day',true),draw(trip,trip.arriveAt-4000,'night',true));assert.deepEqual(draw(trip,trip.arriveAt-4000,'day',true),draw(trip,trip.arriveAt-4000,'day',true));assert(!canStand(320,360,ferry.id));}
// Both directions pass the same geographical silhouettes; pixels are
// masked behind the fixed canvas sails and never touch the playable deck.
for(const q of [.18,.29,.41,.53,.68,.79,.88]){
 const out=ferryCoastlineFrame({p:q,side:1},'day'),back=ferryCoastlineFrame({p:1-q,side:-1},'day');
 assert.deepEqual(out,back);
 for(const p of out){
  assert(p.x>=0&&p.x+p.w<=640&&p.y>=0&&p.y+p.h<=160);
  assert(!(p.y>=54&&p.y<144&&p.x<393&&p.x+p.w>245));
  assert(!(p.y>=88&&p.y<156&&p.x<511&&p.x+p.w>450));
  assert(!(p.y>=62&&p.y<167&&p.x<327&&p.x+p.w>313));
  assert(!(p.y>=93&&p.y<167&&p.x<468&&p.x+p.w>458));
 }
}
const rock=ferryCoastlineFrame({p:.27,side:1},'day'),beacon=ferryCoastlineFrame({p:.84,side:1},'day');
assert(rock.length>30&&beacon.length>30);assert.notDeepEqual(rock,beacon);
assert.notDeepEqual(beacon,ferryCoastlineFrame({p:.84,side:1},'night'));
assert.deepEqual(ferryCoastlineFrame({p:0,side:1}),[]);assert.deepEqual(ferryCoastlineFrame({p:1,side:1}),[]);
console.log('PASS deterministic rare whales, dolphins, directional hull wake, deck-safe frames and expired voyage cleanup.');

const planktonColors=new Set([0x91eee4,0x51cfef,0x428fc9,0xa5f2e8]);
const trip={zone:ferry.id,origin:'emberhaven',arriveAt:177000};
const at=trip.arriveAt-4000;
assert(!draw(trip,at,'day').some(([c])=>planktonColors.has(c)));
assert(draw(trip,at,'night').some(([c])=>planktonColors.has(c)));
const blue=(p,t,reduced=false)=>{const rows=[];let col,alpha;paintBlueTide({fillStyle(c,a){col=c;alpha=a},fillRect(x,y,w,h){assert(x>=0&&x+w<=640&&y>=337&&y+h<390);assert(!canStand(x,y,ferry.id));assert(alpha>0&&alpha<=1);rows.push([col,alpha,x,y,w,h]);}},p,t,reduced);return rows};
const front=blue({p:.5,side:1},1000),back=blue({p:.5,side:-1},1000);assert(front.length>80&&front.length===back.length);assert.notDeepEqual(front,blue({p:.5,side:1},3000));
assert.deepEqual(blue({p:.5,side:1},1000,true),blue({p:.5,side:1},9000,true));
assert.equal(blue({p:0,side:1},0).length,0);assert.equal(blue({p:1,side:-1},0).length,0);
assert(blue({p:.01,side:1},1000).every(row=>row[1]<.05));
console.log('PASS: night-only bioluminescent blue tide, mirrored directions, deck-safe particles, reduced motion and faded voyage endpoints.');
