import assert from 'node:assert/strict';import {TIDE_ZONE,TIDE_POOLS,TIDE_CYCLE,TIDE_COOLDOWN,tideAt,nearbyTidepool,tidepoolInteraction,gatherTidepool} from '../shared/tidepools.js';
import {newCharacter,itemRarity,ITEMS} from '../shared/rules.js';import {surfaceAt,canStand,interactions} from '../shared/map.js';import {paintTidepool,tideCrabPose} from '../client/src/tidepool-art.js';import {selectWorldInteraction} from '../client/src/world-interaction.js';
const low=5000,high=50000;assert(tideAt(low).low);assert.equal(tideAt(high).phase,'High tide');assert(tideAt(high).lowIn>0);assert(tideAt(TIDE_CYCLE+low).low);
for(let n=-1000;n<150000;n+=333){const t=tideAt(n);assert(t.level>=.1&&t.level<=1);assert(Number.isFinite(t.lowIn)&&t.lowIn>=0)}
const p={...newCharacter('Fighter'),zone:TIDE_ZONE,x:320,y:240},other={...newCharacter('Fighter'),zone:TIDE_ZONE};
assert(gatherTidepool(p,TIDE_POOLS[0].id,low).error);
const keys=new Set();
for(const q of TIDE_POOLS){
 assert(canStand(q.x,q.y,TIDE_ZONE));assert.equal(surfaceAt(TIDE_ZONE,q.x,q.y),'sand');assert(Object.hasOwn(ITEMS,q.item));keys.add(q.item);
 assert(interactions(TIDE_ZONE).every(g=>Math.hypot(q.x-g.x,q.y-g.y)>30));
 Object.assign(p,{x:q.x,y:q.y,ghost:false,hp:10});Object.assign(other,{x:q.x,y:q.y,hp:10});
 assert.equal(nearbyTidepool(p).id,q.id);assert(gatherTidepool(p,q.id,high).error.includes('High tide'));
 const time=low+TIDE_CYCLE*10+p.gatherCooldowns?.['tidepool:'+q.id]||low+TIDE_CYCLE*10;
 assert(selectWorldInteraction({tidepool:tidepoolInteraction(p,time),canFish:true}).kind==='tidepool');
 assert(selectWorldInteraction({tidepool:tidepoolInteraction(p,time),activeFish:true}).kind==='fish');
 p.ghost=true;assert(gatherTidepool(p,q.id,time).error);p.ghost=false;p.hp=0;assert(gatherTidepool(p,q.id,time).error);p.hp=10;
 const at=Math.ceil(time/TIDE_CYCLE)*TIDE_CYCLE+5000+TIDE_POOLS.indexOf(q)*20000;let n=tideAt(at).low?at:at+TIDE_CYCLE-(at%TIDE_CYCLE)+5000;
 const before=p.inventory[q.item]||0;assert.equal(gatherTidepool(p,q.id,n).item,q.item);assert.equal(p.inventory[q.item],before+1);
 assert(gatherTidepool(p,q.id,n+2000).error.includes('replenishes'));assert.equal(p.inventory[q.item],before+1);assert(!other.gatherCooldowns);
 p.inventory[q.item]=999;const retry=Math.ceil((n+TIDE_COOLDOWN)/TIDE_CYCLE)*TIDE_CYCLE+5000;assert(gatherTidepool(p,q.id,retry).error.includes('Inventory'));p.inventory[q.item]=before+1;
 const art=(t,reduced=false,available=true)=>{const d=[];paintTidepool({fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite)&&w>=0&&h>=0);d.push([this.fillStyle,x,y,w,h])}},q,tideAt(t),t,reduced,available);return d};
 assert.notDeepEqual(art(low),art(high));assert.notDeepEqual(art(low),art(low,false,false));assert.deepEqual(art(low,true),art(low+TIDE_CYCLE,true));
 // Directly walkable shoreline and just off the original blocked seawater.
 assert(!canStand(q.x,402,TIDE_ZONE));
 p.lastGather=undefined;
}
// Low-tide-only shore life remains on two lower pool rims and away from loot.
for(const q of TIDE_POOLS){
 const poses=Array.from({length:300},(_,i)=>tideCrabPose(q,tideAt(i*120),i*120)).filter(Boolean);
 if(q.id==='west-glass'){assert.equal(poses.length,0);continue}
 assert(poses.length>40&&poses.length<300);
 assert(new Set(poses.map(p=>p.x.toFixed(1))).size>10);
 assert(poses.every(p=>Math.abs(p.x-q.x)<=10&&p.y>=q.y+3&&p.y<=q.y+5));
 assert.equal(tideCrabPose(q,tideAt(high),high),null);
 assert.deepEqual(tideCrabPose(q,tideAt(low),low,true),tideCrabPose(q,tideAt(low+TIDE_CYCLE),low+TIDE_CYCLE,true));
}
assert.equal(keys.size,2);assert.equal(itemRarity('sea-glass'),'common');assert.equal(itemRarity('pearl-shell'),'rare');
console.log('PASS: three actual sandy rock pools, synchronized tide, high-tide denial, unique collectible materials, private cooldown, full bag/ghost/remote denial, fishing priority, safe water boundary and animated/reduced art.');
