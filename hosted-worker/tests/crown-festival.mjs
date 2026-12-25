import assert from 'node:assert/strict';
import {zoneInfo,worldLocations,canStand} from '../shared/map.js';
import {CROWN_FESTIVAL_ID,CROWN_FESTIVAL_ANCHORS,crownFestivalPlan,crownFestivalFrame,paintCrownFestival} from '../client/src/crown-festival.js';
const z=zoneInfo(CROWN_FESTIVAL_ID),plan=crownFestivalPlan(z);assert(plan&&plan.flags.length===19);assert.equal(plan.flags.filter(f=>f.lantern).length,4);
assert(CROWN_FESTIVAL_ANCHORS.every(a=>!canStand(a.x,a.y+3,z.id)));for(const l of worldLocations())if(l.id!==z.id)assert.equal(crownFestivalPlan(zoneInfo(l.id)),null);
assert.equal(crownFestivalPlan({...z,props:[]}),null);
for(let t=0;t<12000;t+=103)for(const q of crownFestivalFrame(plan,t,'evening','storm')){assert(q.x>=72&&q.x+q.w<=569&&q.y>=146&&q.y+q.h<=170);assert(q.w>0&&q.h>0&&q.alpha>0&&q.alpha<=1);assert(z.buildings.every(b=>q.y>=16*(b.y+b.h)||q.y+q.h<=16*b.y||q.x>=16*(b.x+b.w)||q.x+q.w<=16*b.x));}
const a=crownFestivalFrame(plan,250,'day');assert.notDeepEqual(a,crownFestivalFrame(plan,1250,'day'));assert.notDeepEqual(a,crownFestivalFrame(plan,250,'night'));assert.deepEqual(crownFestivalFrame(plan,50,'night','clear',true),crownFestivalFrame(plan,9500,'night','clear',true));assert.notDeepEqual(a,crownFestivalFrame(plan,250,'day','storm'));let n=0;assert.equal(paintCrownFestival({fillStyle(){},fillRect(){n++}},plan,250,'day','clear',false),n);
console.log('PASS Crown Artisan Arcade flags and lamps suspended from existing posts, no buildings/paths changed, wind, night glow and reduced motion.');
