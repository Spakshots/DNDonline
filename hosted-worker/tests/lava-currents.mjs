import assert from 'node:assert/strict';
import {zoneInfo,worldLocations,canStand,surfaceAt,TILE} from '../shared/map.js';
import {lavaCurrentPlan,lavaCurrentFrame,paintLavaCurrents} from '../client/src/lava-currents.js';
const id='district:cinderfall-forge',zone=zoneInfo(id),plan=lavaCurrentPlan(zone);assert(plan&&plan.length>8);
const inside=(rects,x,y)=>(rects||[]).some(([a,b,w,h])=>x>=a&&y>=b&&x<a+w&&y<b+h);
for(const l of worldLocations())if(l.id!==id)assert.equal(lavaCurrentPlan(zoneInfo(l.id)),null);
for(let t=0;t<18000;t+=347)for(const q of lavaCurrentFrame(plan,t,'evening','clear')){
 assert(q.alpha>0&&q.alpha<=1);assert(q.w>0&&q.h>0);for(const x of [q.x,q.x+q.w-1])for(const y of [q.y,q.y+q.h-1]){const tx=Math.floor(x/TILE),ty=Math.floor(y/TILE);assert(inside(zone.lava,tx,ty));assert(!inside(zone.bridges,tx,ty));assert(!inside(zone.cliffs,tx,ty));assert(!inside(zone.paths,tx,ty));assert(!canStand(x,y,id))}
}
let a=lavaCurrentFrame(plan,900,'day');assert(a.length>30&&a.length<600);assert.notDeepEqual(a,lavaCurrentFrame(plan,2200,'day'));assert.notDeepEqual(a,lavaCurrentFrame(plan,900,'night'));assert.deepEqual(lavaCurrentFrame(plan,50,'night','clear',true),lavaCurrentFrame(plan,9500,'night','clear',true));assert(lavaCurrentFrame(plan,900,'day','dust').every((q,i)=>q.alpha<a[i].alpha));let n=0;assert.equal(paintLavaCurrents({fillStyle(){},fillRect(){n++}},plan,900,'day','clear',false),n);
console.log('PASS slow Cinderfall lava currents and cooling crust follow real molten geometry without spilling onto bridges, banks, paths or other zones; reduced motion stable.');
