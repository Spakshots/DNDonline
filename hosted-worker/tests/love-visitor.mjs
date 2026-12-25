import assert from 'node:assert/strict';
import {REGIONS,canStand,zoneInfo} from '../shared/map.js';
import {loveMessage,loveVisitorRoute,loveVisitorFrame,heartPixels,LOVE_VISITOR_DURATION} from '../client/src/love-visitor.js';
for(const s of ['I love you','LOVE!','I love this place','“love”','love, friend'])assert(loveMessage(s));
for(const s of ['gloves','beloved','loves','lovely','ordinary chat',''])assert(!loveMessage(s));
assert(!loveVisitorRoute({x:0,y:0},()=>false));
assert(!loveVisitorRoute({x:NaN,y:10},()=>true));
let routes=0,frames=0;
for(const z of [...Object.values(REGIONS),zoneInfo('story:verdant:7:upper'),zoneInfo('story:sunstone:5:upper')]){
 const usable=(x,y)=>canStand(x,y,z.id);let route=null;
 for(let x=80;x<560&&!route;x+=32)for(let y=80;y<400&&!route;y+=32)if(usable(x,y))route=loveVisitorRoute({x,y},usable);
 assert(route,z.id);routes++;let kissed=false;
 for(let t=0;t<LOVE_VISITOR_DURATION;t+=25){const f=loveVisitorFrame(route,t,route.target);assert(f&&usable(f.x,f.y));assert(f.alpha>=0&&f.alpha<=1);assert(['up','down','left','right'].includes(f.facing));if(f.kiss!==null){kissed=true;assert(!f.moving)}frames++}
 assert(kissed);assert.equal(loveVisitorFrame(route,LOVE_VISITOR_DURATION,route.target),null);
 assert.equal(loveVisitorFrame(route,100,{x:route.target.x+27,y:route.target.y}),null);
 for(const t of [0,700,1400,2200]){const f=loveVisitorFrame(route,t,route.target,true);assert.equal(f.x,route.end.x);assert.equal(f.y,route.end.y);assert(!f.moving)}
}
let n=0;heartPixels({fillStyle(c,a){assert(c>=0&&a>=0&&a<=1)},fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite)&&w>0&&h>0);n++}},10,10,1,.8);assert(n>=10);
console.log('PASS '+routes+' real collision-safe approaches, '+frames+' sampled frames, standalone love keyword, cosmetic animation, safe cancellation and reduced motion.');
