import assert from 'node:assert/strict';
import {volcanicVentPlan,volcanicVentFrame,paintVolcanicVents} from '../client/src/volcanic-vents.js';
import {zoneInfo,canStand} from '../shared/map.js';
const zone=zoneInfo('district:cinderfall-forge'),vents=volcanicVentPlan(zone);
const contains=(rects,x,y)=>rects.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);
assert(vents.length>=3&&vents.length<=6);
assert.deepEqual(volcanicVentPlan(zone),vents);assert.deepEqual(volcanicVentPlan(zoneInfo('sunstone')),[]);
for(const v of vents){assert(contains(zone.lava,v.tx,v.ty));assert(!contains(zone.bridges,v.tx,v.ty));assert(!canStand(v.x,v.y,zone.id));assert(vents.filter(p=>Math.hypot(p.x-v.x,p.y-v.y)<75).length===1)}
const vent=vents[0],begin=(vent.period-vent.offset%vent.period)%vent.period;
assert.deepEqual(volcanicVentFrame([vent],begin+3000),[]);
const a=volcanicVentFrame([vent],begin+900),b=volcanicVentFrame([vent],begin+1300);
assert(a.length>3);assert.notDeepEqual(a,b);assert(a.every(q=>q.alpha>0&&q.alpha<.36&&Math.abs(q.x-vent.x)<25&&q.y<=vent.y&&q.w<=10&&q.h<=3));
assert.deepEqual(volcanicVentFrame([vent],begin+900,true),[]);
const shifted=volcanicVentFrame([vent],begin+900,false,(x,y)=>({x:x-100,y:y+50}));
assert.deepEqual(shifted,a.map(q=>({...q,x:q.x-100,y:q.y+50})));
let draws=0;paintVolcanicVents({fillStyle(){},fillRect(){draws++}},[vent],begin+900,false,(x,y)=>({x,y}));assert.equal(draws,a.length);
console.log('PASS separated volcanic shoreline vents, no bridge or passable path placement, intermittent wisps bounded to hot lava, exact projection and reduced motion.');
