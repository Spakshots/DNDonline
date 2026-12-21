import assert from 'node:assert/strict';
import {saveWorldDraft} from '../shared/world-draft.js';
import {compileCampaignWorld,customNpcPosition,applyCustomConductMotion,canWalkZone,clearWorldPath} from '../shared/campaign-world.js';
const result=compileCampaignWorld(saveWorldDraft(null,'Zone: Port | mediterranean\n'+Array.from({length:12},(_,i)=>'NPC: Resident '+i+' | '+(i===0?'Merchant':'Traveler')).join('\n'),1).draft,1000);
assert(!result.error,result.error);const world=result.world,z=world.zones[0];const chars=z.npcs;
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),px=(a,b)=>Math.hypot((a.x-b.x)*640,(a.y-b.y)*440);
let updates=0,moved=0;
for(let now=1000;now<78000;now+=100){
 let positions=chars.map(n=>customNpcPosition(n,world,now));
 if(now%400===200){const target=positions[Math.floor(now/3600)%positions.length];let speaker={...target,active:true,zone:z.id,room:null};
  // A valid speaker may be nearer than one sprite width; offset along legal ground.
  for(const dx of [.03,-.03,.02,-.02]){const test={x:target.x+dx,y:target.y};if(canWalkZone(z,test.x,test.y)&&clearWorldPath(z,target,test)){Object.assign(speaker,test);break}}
  const changed=applyCustomConductMotion(world,speaker,now%3200===200?'panic':'avoid',now);updates+=changed.length;
  const immediate=chars.map(n=>customNpcPosition(n,world,now));for(let i=0;i<chars.length;i++)assert(d(immediate[i],positions[i])<1e-9,'teleported on route change');positions=immediate;
 }
 for(let i=0;i<positions.length;i++){
  assert(canWalkZone(z,positions[i].x,positions[i].y),'NPC through obstacle');
  const next=customNpcPosition(chars[i],world,now+100);const speed=px(next,positions[i]);assert(speed<=12.1,'NPC changed too quickly');if(speed>.1)moved++;
  for(let j=i+1;j<positions.length;j++)assert(d(positions[i],positions[j])>=.044,'NPC overlap');
 }
}
assert(updates>30);assert(moved>100);
const merchant=chars[0],motion=world.motions[merchant.id];if(motion){const final=customNpcPosition(merchant,world,motion.returnEnd+100);assert(d(final,merchant)<1e-9,'stationary merchant did not return')}
for(const n of chars.slice(1)){const m=world.motions[n.id];if(m){const final=customNpcPosition(n,world,m.hold+1);assert(d(final,m.to)<.003,'roaming NPC did not stay in new area')}}
console.log('PASS: '+updates+' continuous custom-world re-plans, NPC separation, bounded speed, obstacle avoidance and stationary return.');
const {applyCustomWorldConduct,customResidentPosition,roomPath,roomWalk}=await import('../shared/campaign-world-session.js');
const rooms=compileCampaignWorld(saveWorldDraft(null,'Zone: Hamlet | mediterranean\n'+['home','shop','temple','inn','study','hall'].map(k=>'Building: '+k+' | '+k).join('\n'),1).draft,1000).world;
const town=rooms.zones[0];for(const b of town.buildings){const room=b.interior,start=customResidentPosition(room,rooms,1000),speaker={x:start.x,y:start.y+.06,active:true,zone:town.id,room:b.id};assert(roomPath(room,speaker,start));const changed=applyCustomWorldConduct(rooms,speaker,'panic',1000);assert(changed.length===1,room.kind+' cannot flee');assert(d(customResidentPosition(room,rooms,1000),start)<1e-9);for(let t=1000;t<16000;t+=100){const pos=customResidentPosition(room,rooms,t);assert(roomWalk(room,pos.x,pos.y));assert(px(pos,customResidentPosition(room,rooms,t+100))<=12.1)}
 const m=rooms.motions[changed[0]],final=customResidentPosition(room,rooms,m.returnEnd+200);if(['shop','inn'].includes(room.kind))assert(d(final,start)<1e-9);else assert(d(final,start)>.025);
}
console.log('PASS: all six custom interior NPCs flee along valid paths; shop/inn return, others keep new patrols.');
