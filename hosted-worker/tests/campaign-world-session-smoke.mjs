import assert from 'node:assert/strict';
import {saveWorldDraft} from '../shared/world-draft.js';
import {compileCampaignWorld,canWalkZone,clearWorldPath,customNpcPosition} from '../shared/campaign-world.js';
import {customExplorerEvent,publicCustomWorld,publishCampaignWorld,customWorldLayout,roomWalk,roomPath} from '../shared/campaign-world-session.js';
import {newCharacter} from '../shared/rules.js';
const draft=saveWorldDraft(null,'World: Mist Coast\nZone: Port | coast\nBuilding: Trade House | shop\nBuilding: Moon Temple | temple\nNPC: Rowan | Traveler | Hello.\nPortal: Woods\nZone: Woods | jungle\nPortal: Port',1).draft,preview=compileCampaignWorld(draft,2);
assert(!preview.error,preview.error);
assert(publishCampaignWorld(null,draft,{confirm:'NO',revision:preview.world.revision}).error);
assert(publishCampaignWorld(null,draft,{confirm:'PUBLISH',revision:'stale'}).error);
const pub=publishCampaignWorld(null,draft,{confirm:'PUBLISH',revision:preview.world.revision,now:1000});
assert(!pub.error,pub.error);const w=pub.world,p={id:'a',name:'A',race:0,...newCharacter('Fighter'),zone:'emberhaven',x:10,y:20},q={id:'b',name:'B',race:1,...newCharacter('Fighter')};let now=1000;
const act=(event,data={},dt=200)=>customExplorerEvent(w,p,event,data,now+=dt),z=w.zones[0];
assert(act('move',{x:.5,y:.5}).error);assert.equal(act('enter').discoveryXP,50);assert(customExplorerEvent(w,q,'enter',{},now).ok);
assert.equal(publicCustomWorld(w,p.id,new Set(['a','b']),{a:p,b:q}).peers.length,1);q.ghost=true;assert.equal(publicCustomWorld(w,p.id,new Set(['a','b']),{a:p,b:q}).peers.length,0);
const me=w.explorers.a;assert(act('move',{x:1,y:1,zone:z.id,facing:'right'}).error);assert(act('door',{id:z.buildings[0].id}).error);
function walk(target,inside=false){const zone=w.zones.find(q=>q.id===me.zone),room=zone.buildings.find(b=>b.id===me.room)?.interior,can=(x,y)=>inside?roomWalk(room,x,y):canWalkZone(zone,x,y),pathOK=(a,b)=>inside?roomPath(room,a,b):clearWorldPath(zone,a,b);
 const size=80,pt=i=>({x:(i%size+.5)/size,y:(Math.floor(i/size)+.5)/size}),start=Array.from({length:size*size},(_,i)=>i).filter(i=>can(pt(i).x,pt(i).y)&&pathOK(me,pt(i))).sort((a,b)=>Math.hypot(pt(a).x-me.x,pt(a).y-me.y)-Math.hypot(pt(b).x-me.x,pt(b).y-me.y))[0],prev=new Map([[start,null]]),queue=[start];let end;
 for(let k=0;k<queue.length;k++){const i=queue[k],a=pt(i);if(Math.hypot(a.x-target.x,a.y-target.y)<.025&&pathOK(a,target)){end=i;break}for(const j of [i%size?i-1:-1,i%size<size-1?i+1:-1,i-size,i+size]){if(j<0||j>=size*size||prev.has(j))continue;const b=pt(j);if(can(b.x,b.y)&&pathOK(a,b)){prev.set(j,i);queue.push(j)}}}assert(end!==undefined,'Target inaccessible');const route=[];for(let i=end;i!==null;i=prev.get(i))route.unshift(pt(i));route.push(target);
 for(const a of route){const r=act('move',{...a,zone:me.zone,room:me.room,facing:'down',moving:true},200);assert(!r.error,r.error)}
}
const shop=z.buildings.find(b=>b.kind==='shop');walk(shop.door);assert(act('door',{id:shop.id}).ok);assert.equal(me.room,shop.id);
assert(act('service',{id:'buy-ration'}).error);
const publicLayout=customWorldLayout(w),cache=publicLayout.zones[0].buildings.find(b=>b.id===shop.id).interior.caches[0];assert(cache&&!cache.reward);assert(act('loot',{id:cache.id}).error);walk(cache,true);const goldBefore=p.gold,xpBefore=p.xp,loot=act('loot',{id:cache.id});assert(loot.ok,loot.error);assert(p.gold>goldBefore&&p.xp>xpBefore);assert(p.claimedLoot.includes(cache.id));assert(act('loot',{id:cache.id}).error);assert(!Object.keys(loot.rewards).some(k=>k.includes('mythic')));walk(shop.interior.resident,true);const gold=p.gold;assert(act('talk').ok);assert(act('service',{id:'buy-ration',priceMultiplier:2}).error);assert(act('service',{id:'buy-ration',priceMultiplier:1,taxFactor:1}).ok);assert.equal(p.gold,gold-2);
walk(shop.interior.spawn,true);assert(act('door').ok);assert.equal(me.room,null);
walk(z.portals[0]);assert.equal(act('portal',{id:z.portals[0].id}).discoveryXP,50);assert.equal(me.zone,w.zones[1].id);assert.equal(publicCustomWorld(w,p.id,new Set(['a','b'])).peers.length,0);const saved={x:me.x,y:me.y,zone:me.zone};assert(act('leave').ok);assert.equal(act('enter').discoveryXP,0);assert.deepEqual({x:w.explorers.a.x,y:w.explorers.a.y,zone:w.explorers.a.zone},saved);assert.deepEqual([p.zone,p.x,p.y],['emberhaven',10,20]);
const changed=saveWorldDraft(draft,draft.source.replace('World: Mist Coast','World: Amber Coast'),now).draft,rev=compileCampaignWorld(changed).world.revision;assert.notEqual(rev,w.revision);assert(publishCampaignWorld(w,changed,{confirm:'PUBLISH',revision:rev,live:new Set(['a'])}).error);assert(publishCampaignWorld(w,changed,{confirm:'PUBLISH',revision:rev,live:new Set()}).world.explorers.a);
assert(!JSON.stringify(customWorldLayout(w)).includes('Hello.'));
assert(Object.values(w.zones).flatMap(z=>z.npcs).every(n=>[now,now+3000,now+6000].every(t=>Number.isFinite(customNpcPosition(n,w,t).x))));
console.log('PASS: explicit revision-checked publication, online replacement guard, legal movement, doors, remote service rejection, price validation, asset layout privacy, portal transitions, saved positions, ghost filtering and original world preservation.');
