import assert from 'node:assert/strict';
import {minecartRidePose,paintCrystalMinecart,paintMinecartForeground,paintMinecartCaveLife} from '../client/src/minecart-art.js';
import {LAND_RIDES,LAND_RIDE_SEAT} from '../shared/land-transport.js';
const frames=[];
for(let i=0;i<=180;i++){
 const f=i/180,a=minecartRidePose(f,i*100,true),b=minecartRidePose(1-f,i*100,true,true);
 assert.equal(a.y,b.y);assert(Math.abs(a.trackY(280)-b.trackY(280))<1e-8);assert.equal(a.seatY,a.y+7);
 assert(a.y>=185&&a.y<=307);assert(Math.abs(a.slope)<=.45);
 if(i)assert(Math.abs(a.y-frames.at(-1).y)<8);
 frames.push(a);
 const still=minecartRidePose(f,0,true),later=minecartRidePose(f,56789,true);
 assert.equal(still.y,later.y);assert.equal(still.slope,later.slope);
}
assert(Math.max(...frames.map(p=>p.y))-Math.min(...frames.map(p=>p.y))>65);
assert(frames.some(p=>p.slope>.2));assert(frames.some(p=>p.slope<-.2));
assert.equal(frames[0].y,frames.at(-1).y);assert(Math.abs(frames[0].slope)<.025);assert(Math.abs(frames.at(-1).slope)<.025);
const recorder=()=>{const rows=[];return{rows,fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));assert(w>0&&h>0);rows.push([this.fillStyle,x,y,w,h])}}};
for(const f of [0,.23,.45,.75,1])for(const reverse of [false,true]){
 const render=recorder(),rear=recorder(),front=recorder(),p=minecartRidePose(f,100,true,reverse);
 paintCrystalMinecart(render,f,100,true,reverse);paintCrystalMinecart(rear,f,100,true,reverse,true);paintMinecartForeground(front,f,100,true,reverse);
 assert.deepEqual(render.rows,[...rear.rows,...front.rows]);
 assert(front.rows.every(([,x,y,w,h])=>x>=280&&x+w<=360&&y>=p.y-25&&y+h<p.y+30));
 const overlaps=(x,y)=>front.rows.some(([,a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);
 assert(overlaps(320,p.seatY-3),'front panel covers seated legs');
 assert(!overlaps(320,p.seatY-17),'torso/head remain unobscured');
}
assert.deepEqual(LAND_RIDE_SEAT,[320,244]);assert.equal(LAND_RIDES['ride:minecart:0'].duration,18000);assert.equal(LAND_RIDES['ride:minecart:1'].duration,18000);
console.log('PASS: continuous elevation and both directions, level stations, bounded frame steps, reduced motion, exact foreground composition and avatar occlusion; 18s authoritative timing unchanged.');

const life=(u,t,reduced,part)=>{const r=recorder();paintMinecartCaveLife(r,u,t,reduced,part);return r.rows};
assert(life(.5,1000,false,'water').length>20);
assert(life(.5,1000,false,'vault').length>20);
assert.notDeepEqual(life(.5,1000,false,'water'),life(.5,2000,false,'water'));
assert.notDeepEqual(life(.5,1000,false,'vault'),life(.5,2000,false,'vault'));
assert.deepEqual(life(.5,1000,true,'water'),life(.5,2000,true,'water'));assert.deepEqual(life(.5,1000,true,'vault'),[]);
assert.deepEqual(life(0,1000,false,'water'),[]);assert.deepEqual(life(1,1000,false,'vault'),[]);
console.log('PASS named underground river cave life, tiny fish behind trestles, flying bats and reduced motion.');
