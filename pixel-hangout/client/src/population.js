// Pixel-art residents, travelers and discoverable containers.
// NPCs deliberately have NO overhead text. The world keeps player labels unchanged.
import {populationFor,npcPosition,nearbyPopulation,avoidanceStep} from '/shared/population.js';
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
  this.scene=scene;this.zone=zone;this.npcs=[];this.custom=[];this.caches=[];this.reactions=new Map();
  this.claims=new Set(Array.isArray(claims)?claims:[]);
  const data=populationFor(zone),now=Date.now();
  for(const npc of data.npcs){
   const p=npcPosition(npc,now),race=RACES[npc.race]||RACES[0],scale=race.size*.79;
   const shadow=scene.add.ellipse(0,-1,15,4,0x1a3329,.32);
   const sprite=scene.add.sprite(0,0,'race'+npc.race,'downIdle0').setOrigin(.5,.95).setScale(scale);
   const box=scene.add.container(p.x,p.y,[shadow,sprite]).setDepth(p.y);
   this.npcs.push({npc,box,sprite});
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
  for(const npc of relevant){const old=this.custom.find(n=>n.npc.id===npc.id);if(old){old.npc=npc;continue}const race=RACES[npc.race]||RACES[0],shadow=this.scene.add.ellipse(0,-1,15,4,0x1a3329,.32),sprite=this.scene.add.sprite(0,0,'race'+npc.race,'downIdle0').setOrigin(.5,.95).setScale(race.size*.79),box=this.scene.add.container(npc.x,npc.y,[shadow,sprite]).setDepth(npc.y);this.custom.push({npc,box,sprite})}}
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
 // Brief visual recoil. Each NPC follows a collision-safe path away from the
 // speaker, then returns to its original route; no permanent NPC edits or rewards.
 recoil(event){
  const ids=new Set(event.npcs||[]),now=Date.now();
  for(const n of [...this.npcs,...this.custom]){
   if(!ids.has(n.npc.id))continue;const p={x:n.box.x,y:n.box.y},a=Math.atan2(p.y-event.y,p.x-event.x),options=[0,.55,-.55,1.1,-1.1,Math.PI];
   let best={x:0,y:0},length=0;
   for(const off of options){const angle=a+off;let safe=0;for(let d=3;d<=105;d+=3){if(!canStand(p.x+Math.cos(angle)*d,p.y+Math.sin(angle)*d,this.zone))break;safe=d}if(safe>length){length=safe;best={x:Math.cos(angle)*safe,y:Math.sin(angle)*safe}}}
   const marker=this.scene.add.text(0,-34,'!',{fontFamily:'Pixelify',fontSize:'11px',color:'#ffe6ac',stroke:'#243427',strokeThickness:2}).setOrigin(.5,1);
   n.box.add(marker);const prior=this.reactions.get(n.npc.id);prior?.marker?.destroy();this.reactions.set(n.npc.id,{at:now,dx:best.x,dy:best.y,marker,anchor:p})
  }
 }
 avoid(event){
  const ids=new Set(event.npcs||[]),now=Date.now();
  for(const n of [...this.npcs,...this.custom]){
   if(!ids.has(n.npc.id)||n.npc.resident||['Merchant','Innkeeper','Priest','Craftsperson'].includes(n.npc.role))continue;
   const existing=this.reactions.get(n.npc.id),p={x:n.box.x,y:n.box.y};if(existing&&!existing.avoid)continue;
   if(existing&&now<existing.holdUntil&&Math.hypot(p.x-event.x,p.y-event.y)>70){existing.holdUntil=Math.max(existing.holdUntil||0,now+1800);continue}
   if(Math.hypot(p.x-event.x,p.y-event.y)>72||existing&&now-existing.at<900)continue;
   const d=avoidanceStep(this.zone,p,event);if(Math.hypot(d.x,d.y)<5)continue;
   this.reactions.set(n.npc.id,{avoid:true,at:now,holdUntil:now+3000,dx:d.x,dy:d.y,anchor:p});
  }
 }
 reacted(n,now){
  const r=this.reactions.get(n.npc.id);if(!r)return false;
  if(r.avoid){
   const t=now-r.at,walking=t<1700,returning=now>r.holdUntil;
   const home=n.npc.segments?npcPosition(n.npc,now):n.npc;
   let x,y,dx=r.dx,dy=r.dy;
   if(returning){const f=Math.min(1,(now-r.holdUntil)/2000),from={x:r.anchor.x+r.dx,y:r.anchor.y+r.dy};dx=home.x-from.x;dy=home.y-from.y;x=from.x+dx*f;y=from.y+dy*f;if(f>=1||!canStand(x,y,this.zone)){this.reactions.delete(n.npc.id);return false}}
   else {const f=Math.min(1,t/1700);x=r.anchor.x+r.dx*f;y=r.anchor.y+r.dy*f}
   const facing=Math.abs(dx)>Math.abs(dy)?'side':dy>=0?'down':'up';n.box.setPosition(x,y).setDepth(y);n.sprite.setFlipX(dx<0);n.sprite.setFrame(walking||returning?facing+Math.floor(t/150)%4:facing+'Idle0');return true
  }
  const elapsed=now-r.at;if(elapsed>=6500){r.marker.destroy();this.reactions.delete(n.npc.id);return false}
  const f=elapsed<250?0:elapsed<2300?(elapsed-250)/2050:elapsed<4200?1:Math.max(0,1-(elapsed-4200)/2300);
  const x=r.anchor.x+r.dx*f,y=r.anchor.y+r.dy*f,back=elapsed>4200?-1:1,facing=Math.abs(r.dx)>Math.abs(r.dy)?'side':r.dy*back>=0?'down':'up';
  n.box.setPosition(x,y).setDepth(y);n.sprite.setFlipX(r.dx*back<0);n.sprite.setFrame(((elapsed>250&&elapsed<2300||elapsed>4200&&elapsed<6500)?facing+Math.floor(elapsed/95)%4:facing+'Idle0'));r.marker.setVisible(elapsed<1100);return true;
 }
 near(x,y,now=Date.now()){
  const ordinary=nearbyPopulation(this.zone,x,y,[...this.claims],now),custom=this.custom.map(c=>c.npc).filter(n=>npcNearby({zone:this.zone,x,y},n,39)).map(n=>({id:n.id,x:n.x,y:n.y,kind:'npc',distance:Math.hypot(x-n.x,y-n.y),label:'Talk to '+n.role}));return [ordinary,...custom].filter(Boolean).filter(n=>!this.reactions.has(n.id)||this.reactions.get(n.id)?.avoid).sort((a,b)=>a.distance-b.distance)[0]||null;
 }
 update(now=Date.now()){
  for(const n of this.npcs){const {npc,box,sprite}=n;if(this.reacted(n,now))continue;
   const p=npcPosition(npc,now);
   const dir=p.facing==='left'||p.facing==='right'?'side':p.facing,
    phase=p.moving?Math.floor((now+npc.phase)/160)%4:Math.floor((now+npc.phase)/600)%4;
   sprite.setFrame(p.moving?dir+phase:dir+'Idle'+(this.scene.reduced?0:phase)).setFlipX(p.facing==='left');
   box.setPosition(p.x,p.y).setDepth(p.y);
  }
  for(const n of this.custom){const {npc,sprite,box}=n;if(this.reacted(n,now))continue;const dir=npc.facing==='left'||npc.facing==='right'?'side':npc.facing||'down',walk=now-(npc.movedAt||0)<400||Math.hypot(box.x-npc.x,box.y-npc.y)>1,phase=this.scene.reduced?0:Math.floor(now/(walk?160:600))%4;sprite.setFrame(walk?dir+phase:dir+'Idle'+phase).setFlipX(npc.facing==='left');if(Math.hypot(box.x-npc.x,box.y-npc.y)>60)box.setPosition(npc.x,npc.y);else box.setPosition(box.x+(npc.x-box.x)*.2,box.y+(npc.y-box.y)*.2);box.setDepth(box.y)}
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
