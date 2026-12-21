// Pixel-art residents, travelers and discoverable containers.
// NPCs deliberately have NO overhead text. The world keeps player labels unchanged.
import {populationFor,npcPosition,nearbyPopulation,livingNpcPosition,motionPosition,crowdSafeStep,TAX_DIALOGUE_REACH} from '/shared/population.js';
import {npcNearby} from '/shared/custom-npcs.js';
import {canStand} from '/shared/map.js';
import {RACES} from '/shared/races.js';

function chestArt(g,style,open){
 g.clear();
 const stash=style==='stash',body=stash?0x6d6341:0x855137,trim=stash?0x56613d:0x5a3b28,
  wood=stash?0x85815a:0xa36d41,edge=stash?0xa5a475:0xe0b470,metal=stash?0xb2ac7b:0xe9c26d;
 const rect=(c,x,y,w,h,a=1)=>{g.fillStyle(c,a);g.fillRect(x,y,w,h)};
 rect(0x132921,-11,-2,23,4,.36);
 if(open){
  // Lid sits up with a dark interior, no leftover sparkle to bait repeat claims.
  rect(0x302b25,-9,-19,18,7);rect(body,-8,-18,16,5);
  rect(edge,-7,-18,14,1);rect(trim,-8,-13,16,2);
  rect(0x1a2722,-9,-12,18,5);rect(metal,-5,-12,2,1);rect(0x4a3826,-9,-7,18,7);
 }else{
  rect(trim,-9,-13,18,13);rect(body,-8,-12,16,11);
  rect(wood,-7,-11,14,4);rect(edge,-7,-11,14,1);
  rect(trim,-8,-7,16,2);rect(wood,-6,-5,12,4);
 }
 rect(trim,-9,-7,2,7);rect(trim,7,-7,2,7);
 rect(metal,-6,-11,2,10);rect(metal,4,-11,2,10);
 rect(edge,-6,-10,1,8,.7);rect(edge,4,-10,1,8,.7);
 rect(0x48382a,-2,-7,4,5);rect(metal,-2,-6,4,4);rect(0x755638,0,-5,1,2);
 if(stash){
  rect(0x304b32,-11,-8,3,5);rect(0x63734a,-10,-9,2,2);
  rect(0x375940,8,-4,4,3);rect(0x8d9362,8,-5,2,2);
 }
}
export class PopulationView {
 constructor(scene,zone,claims=[]){
  this.scene=scene;this.zone=zone;this.npcs=[];this.custom=[];this.caches=[];this.reactions=new Map();this.motions={};this.setMotions(window.realmNpcMotions||[]);this.frameAt=Date.now();
  this.claims=new Set(Array.isArray(claims)?claims:[]);
  const data=populationFor(zone),now=Date.now();
  for(const npc of data.npcs){
   const p=livingNpcPosition(npc,this.motions,now),race=RACES[npc.race]||RACES[0],scale=race.size*.79;
   const shadow=scene.add.ellipse(0,-1,15,4,0x1a3329,.32);
   const sprite=scene.add.sprite(0,0,'race'+npc.race,'downIdle0').setOrigin(.5,.95).setScale(scale);
   const box=scene.add.container(p.x,p.y,[shadow,sprite]).setDepth(p.y);
   this.npcs.push({npc,box,sprite,...(this.motions[npc.id]?{motionClock:{at:this.motions[npc.id].at,t:now-110}}:{})});
  }
  this.setCustom(window.realmCustomNpcs||[]);
  for(const c of data.caches){
   const body=scene.add.graphics().setPosition(c.x,c.y).setDepth(c.y);
   const sparkle=scene.add.graphics().setPosition(c.x,c.y).setDepth(c.y+2);
   const open=this.claims.has(c.id);chestArt(body,c.style,open);
   this.caches.push({item:c,body,sparkle,open,openedAt:null});
  }
 }
 setCustom(list){const relevant=list.filter(n=>n.zone===this.zone);for(const old of this.custom.slice())if(!relevant.some(n=>n.id===old.npc.id&&n.race===old.npc.race)){old.box.destroy();this.custom.splice(this.custom.indexOf(old),1)}
  for(const npc of relevant){const old=this.custom.find(n=>n.npc.id===npc.id);if(old){old.npc=npc;continue}const race=RACES[npc.race]||RACES[0],shadow=this.scene.add.ellipse(0,-1,15,4,0x1a3329,.32),sprite=this.scene.add.sprite(0,0,'race'+npc.race,'downIdle0').setOrigin(.5,.95).setScale(race.size*.79),box=this.scene.add.container(npc.x,npc.y,[shadow,sprite]).setDepth(npc.y);this.custom.push({npc,box,sprite});if(this.motions[npc.id]){const pos=livingNpcPosition(npc,this.motions);box.setPosition(pos.x,pos.y);this.custom.at(-1).motionClock={at:this.motions[npc.id].at,t:Date.now()-110}}}}
 setClaims(ids){
  if(!Array.isArray(ids))return;
  // Never reset an already-open cache on a stale private-profile packet.
  for(const id of ids)this.claims.add(id);
  for(const c of this.caches){
   if(c.open||!this.claims.has(c.item.id))continue;
   c.open=true;chestArt(c.body,c.item.style,true);
  }
 }
 claim(id){
  if(typeof id!=='string')return;
  this.claims.add(id);
  const c=this.caches.find(c=>c.item.id===id);if(!c)return;
  if(!c.open){c.open=true;chestArt(c.body,c.item.style,true)}
  if(!this.scene.reduced)c.openedAt=Date.now();
 }
 setMotions(list){this.motions=Object.fromEntries((list||[]).filter(m=>m.zone===this.zone).map(m=>[m.id,m]))}
 // Gasp particles never control position. All actual movement follows synchronized,
 // collision-checked paths; roamers continue their new patrol after the scare.
 recoil(event){
  const ids=new Set(event.npcs||[]),now=Date.now();
  for(const n of [...this.npcs,...this.custom])if(ids.has(n.npc.id)){
   this.reactions.get(n.npc.id)?.marker?.destroy();const marker=this.scene.add.text(0,-34,'!',{fontFamily:'Pixelify',fontSize:'11px',color:'#ffe6ac',stroke:'#243427',strokeThickness:2}).setOrigin(.5,1);n.box.add(marker);this.reactions.set(n.npc.id,{at:now,marker})
  }
 }
 avoid(){}
 // Drawn actors yield even between server route updates. Fixed service residents
 // remain in place while walkers steer to either side.
 separate(n,target,maxStep){return crowdSafeStep(this.zone,n.box,target,[...this.npcs,...this.custom].filter(o=>o!==n).map(o=>o.box),maxStep)}
 motionPose(n,now,dt){
  const motion=this.motions[n.npc.id];if(!motion&&!n.motionClock)return false;
  const box=n.box,sprite=n.sprite;
  if(motion){
   if(n.motionClock?.at!==motion.at){const prev=n.motionClock?.t??now-110;n.motionClock={at:motion.at,t:Math.max(motion.at,Math.min(now-110,prev))}};
   const clock=n.motionClock,delay=now-110,advance=Math.min(Math.max(0,delay-clock.t),dt*(clock.t<delay-300?1.20:1));
   const p=motionPosition(motion,clock.t+advance),dx=p.x-box.x,dy=p.y-box.y,d=Math.hypot(dx,dy);
   // Catch up at walking speed rather than snapping on receipt of a new route.
   const before={x:box.x,y:box.y},next=this.separate(n,p,dt*.115),vx=next.x-before.x,vy=next.y-before.y,step=Math.hypot(vx,vy);
   box.setPosition(next.x,next.y).setDepth(next.y);if(Math.hypot(p.x-next.x,p.y-next.y)<Math.max(2,dt*.10))clock.t+=advance;
   const dir=step>.05?(Math.abs(vx)>Math.abs(vy)?'side':vy<0?'up':'down'):(p.facing==='left'||p.facing==='right'?'side':p.facing);sprite.setFlipX(step>.05?vx<0:p.facing==='left');sprite.setFrame(step>.05?dir+Math.floor(now/Math.max(75,170-step/Math.max(1,dt)*600))%4:dir+'Idle0');
   return true
  }
  n.motionClock=null;return false
 }
 near(x,y,now=Date.now()){
  const taxed=window.realmTaxFactor?.()>1,ordinary=nearbyPopulation(this.zone,x,y,[...this.claims],now,this.motions,taxed),custom=this.custom.map(c=>({...c.npc,...livingNpcPosition(c.npc,this.motions,now)})).filter(n=>npcNearby({zone:this.zone,x,y},n,taxed?TAX_DIALOGUE_REACH:39)).map(n=>({id:n.id,x:n.x,y:n.y,kind:'npc',distance:Math.hypot(x-n.x,y-n.y),label:'Talk to '+n.role}));return [ordinary,...custom].filter(Boolean).sort((a,b)=>a.distance-b.distance)[0]||null;
 }
 update(now=Date.now()){
  const dt=Math.min(60,Math.max(1,now-this.frameAt));this.frameAt=now;for(const [id,r] of this.reactions)if(now-r.at>1100){r.marker.destroy();this.reactions.delete(id)}
  for(const n of this.npcs){const {npc,box,sprite}=n;if(this.motionPose(n,now,dt))continue;
   const p=npcPosition(npc,now);
   const next=npc.resident?{x:box.x,y:box.y}:this.separate(n,p,dt*.043),dx=next.x-box.x,dy=next.y-box.y,moving=Math.hypot(dx,dy)>.035,dir=moving?(Math.abs(dx)>Math.abs(dy)?'side':dy>0?'down':'up'):(p.facing==='left'||p.facing==='right'?'side':p.facing),
    phase=moving?Math.floor((now+npc.phase)/160)%4:Math.floor((now+npc.phase)/600)%4;
   sprite.setFrame(moving?dir+phase:dir+'Idle'+(this.scene.reduced?0:phase)).setFlipX(moving?dx<0:p.facing==='left');
   box.setPosition(next.x,next.y).setDepth(next.y);
  }
  for(const n of this.custom){const {npc,sprite,box}=n;if(this.motionPose(n,now,dt))continue;const dir=npc.facing==='left'||npc.facing==='right'?'side':npc.facing||'down',walk=now-(npc.movedAt||0)<400||Math.hypot(box.x-npc.x,box.y-npc.y)>1,phase=this.scene.reduced?0:Math.floor(now/(walk?160:600))%4;sprite.setFrame(walk?dir+phase:dir+'Idle'+phase).setFlipX(npc.facing==='left');if(walk){const next=this.separate(n,npc,dt*.085);box.setPosition(next.x,next.y)}box.setDepth(box.y)}
  for(const c of this.caches){
   const g=c.sparkle;g.clear();if(this.scene.reduced)continue;
   if(c.open){
    if(c.openedAt===null)continue;
    const t=(now-c.openedAt)/850;
    if(t>=1){c.openedAt=null;continue}
    for(let i=0;i<7;i++){
     const a=i*Math.PI*2/7,rr=22*t,x=Math.cos(a)*rr,y=-10+Math.sin(a)*rr-14*t;
     g.fillStyle(i%2?0xf5e5b5:0xffcc6a,(1-t)*.9);g.fillRect(Math.round(x),Math.round(y),2,2);
    }
    continue;
   }
   // A quick glint, infrequent enough that a trail cache still feels discoverable.
   const tick=(now+Math.round(c.item.x*37+c.item.y*19))%4200;
   if(tick>600)continue;
   const a=Math.sin(tick/600*Math.PI)*.7;
   g.fillStyle(0xffeca6,a);g.fillRect(4,-15,1,5);g.fillRect(2,-13,5,1);
  }
 }
 destroy(){
  for(const n of [...this.npcs,...this.custom])n.box.destroy();this.custom.length=0;
  for(const c of this.caches){c.body.destroy();c.sparkle.destroy()}
  this.npcs.length=0;this.caches.length=0;this.reactions.clear();
 }
}
