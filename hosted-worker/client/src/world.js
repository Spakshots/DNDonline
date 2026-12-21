import * as Phaser from '/vendor/phaser.esm.js';
import { TILE, COLS, ROWS, zoneInfo, interactions, closestInteraction, canStand, surfaceAt, nearInteriorService, interiorServicePoint } from '/shared/map.js';
import {merchantProfile} from '/shared/rules.js';
import { RACES } from '/shared/races.js';
import { createArt, ensureZoneArt, createEquipmentArt } from './art.js';
import {getEnvironment} from './light-cycle.js';
import { sound,ambientSound } from './audio.js';
import { PopulationView } from './population.js';

const SPEED = 80; // pixels per second
const ZOOM = 3;

export class World extends Phaser.Scene {
  init({ socket, players, selfId, held = new Set(), reduced = false }) {
    Object.assign(this, { socket, players, selfId, held, reduced, avatars: new Map(), sendTimer: 0, lastSent: '' });
  }

  create() {
    createArt(this.textures);
    this.me={...this.players.get(this.selfId),zone:this.players.get(this.selfId).zone||'emberhaven'};
    this.keys=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT',false);
    this.game.events.on('blur',()=>this.input.keyboard.resetKeys());
    this.zoneObjects=[];this.gearSerial=0;this.locationNames=window.realmLocations||{};this.travelTicket=0;this.renderZone(this.me.zone);this.lastStep=0;
  }
  renderZone(zone, discovered=false) {
    const info=zoneInfo(zone);if(!info)return;
    const previous=this.zone;
    // Build new textures before clearing the previous view.
    ensureZoneArt(this.textures,zone);
    this.cameras.main.stopFollow();
    this.zone=zone;document.body.dataset.indoor=String(info.biome==='interior');
    this.population?.destroy();
    for(const o of this.zoneObjects||[])o.destroy();this.zoneObjects=[];
    for(const a of this.avatars.values()){a.box.destroy();if(a.gearTexture)this.textures.remove(a.gearTexture)}this.avatars.clear();
    // Old world textures are no longer visible; keep memory bounded during long sessions.
    if(previous&&previous!==zone){
      const oldInfo=zoneInfo(previous);
      this.textures.remove('map:'+previous);
      oldInfo?.trees.forEach((_,i)=>this.textures.remove('tree:'+previous+':'+i));
    }
    const add=o=>(this.zoneObjects.push(o),o);
    add(this.add.image(0,0,'map:'+zone).setOrigin(0).setDepth(-100));
    info.trees.forEach(([tx,ty],i)=>{const y=ty*TILE+12;add(this.add.image(tx*TILE+8,y,'tree:'+zone+':'+i).setOrigin(.5,50/58).setDepth(y+1))});
    this.ambient=add(this.add.graphics().setDepth(-10));
    this.fireflies=add(this.add.graphics().setDepth(998));
    this.motes=Array.from({length:info.biome==='interior'?14:58},(_,i)=>({x:(i*139)%630+5,y:(i*83)%430+7,p:i*1.37}));
    this.population=new PopulationView(this,zone,this.me.claimedLoot||[]);
    this.riverRipples=[];for(const [tx,ty,w,h] of info.water||[])for(let x=tx;x<tx+w;x++)for(let y=ty;y<ty+h;y++){if((info.bridges||[]).some(([a,b,c,d])=>x>=a&&x<a+c&&y>=b&&y<b+d))continue;if((x*13+y*7)%3===0)this.riverRipples.push({x:x*TILE+3,y:y*TILE+5,phase:(x*7+y*13)*.27})}
    this.waves=zone==='emberhaven'?Array.from({length:90},(_,i)=>({x:(i*127)%620,y:374+(i*37)%100,p:i*.92})):[];
    for(const b of info.buildings)if(b.name)add(this.add.text((b.x+b.w/2)*TILE,b.y*TILE+8,this.locationNames['interior:'+b.id]||b.name,{fontFamily:'Pixelify',fontSize:'8px',color:'#fff1d1',backgroundColor:'#26342d',padding:{x:3,y:2},resolution:ZOOM*2}).setOrigin(.5));
    if(info.biome==='interior'){const desk=interiorServicePoint(zone);const role=merchantProfile(zone)?.role||({inn:'Innkeeper',temple:'Priest',hall:'Steward',study:'Archivist',home:'Resident'})[info.building.kind]||'Service';if(desk)add(this.add.text(desk.x,desk.y-37,role.toUpperCase(),{fontFamily:'Pixelify',fontSize:'7px',color:'#fff0c4',backgroundColor:'#21372e',padding:{x:2,y:1},resolution:ZOOM*2}).setOrigin(.5).setDepth(1000));}
    for(const q of interactions(zone)){
      // Doors have a tiny threshold marker, while trails have visible signposts.
      const marker=this.add.graphics().setDepth(-5);
      marker.fillStyle(0xc7a263,.85);
      if(q.direction){marker.fillRect(q.x-1,q.y-15,2,14);marker.fillStyle(0x766149,1);marker.fillRect(q.x-9,q.y-15,18,7);marker.fillStyle(0xe5d2a4,1);marker.fillRect(q.x-6,q.y-13,12,2)}
      else{marker.fillRect(q.x-5,q.y-1,10,2);marker.fillRect(q.x-3,q.y-3,6,1)}
      add(marker);
      if(q.direction)add(this.add.text(q.x,Math.max(9,q.y-25),this.locationNames[q.destination]||q.label.split(' → ').at(-1).replace('Return to ','').replace('Continue to ',''),{fontFamily:'Pixelify',fontSize:'8px',color:'#fff0c4',backgroundColor:'#21372e',padding:{x:2,y:1},resolution:ZOOM*2}).setOrigin(.5));
    }
    const mine=this.avatar(this.me);
    this.cameras.main.setZoom(ZOOM).setBounds(0,0,COLS*TILE,ROWS*TILE).startFollow(mine.box,true).setRoundPixels(true);
    this.cameras.main.scrollX=this.me.x-this.cameras.main.width/(2*ZOOM);
    this.cameras.main.scrollY=this.me.y-this.cameras.main.height/(2*ZOOM);
    if(!this.reduced)this.cameras.main.fadeIn(220,12,25,22);
    if(previous&&previous!==zone&&info.biome!=='interior')this.locationTitle(info,discovered);
  }
  locationTitle(info,discovered){
    const banner=document.getElementById('location-banner');if(!banner)return;
    document.getElementById('location-title').textContent=this.locationNames[info.id]||info.name;
    document.getElementById('location-detail').textContent=discovered?'New location discovered':info.subtitle||'';
    banner.classList.remove('location-arrive');void banner.offsetWidth;banner.classList.add('location-arrive');
    clearTimeout(this.locationTimer);this.locationTimer=setTimeout(()=>banner.classList.remove('location-arrive'),1900);
    if(discovered)sound('discover');
  }
  updateLocationNames(names){this.locationNames=names||{};if(this.zone&&this.ambient)this.renderZone(this.zone)}
  remoteTeleport(data){
    const previous=this.zone;this.travelTicket++;this.travelPending=false;this.held.clear();this.input.keyboard.resetKeys();Object.assign(this.me,{zone:data.zone,x:data.x,y:data.y,facing:'down',moving:false});this.players.set(this.selfId,{...this.me});this.lastSent='';this.travelAt=this.time.now;this.renderZone(data.zone);if(previous===data.zone||zoneInfo(data.zone)?.biome==='interior')this.locationTitle(zoneInfo(data.zone),false);sound('travel')
  }
  interact(q=null){
    if(this.travelPending||['spectator-panel','possession-panel','world-draft-panel'].some(id=>!document.getElementById(id)?.hidden))return;
    const me=this.me;q=q||closestInteraction(this.zone,me.x,me.y);
    if(!q){
      const near=this.population?.near(me.x,me.y);
      if(near){
        if(this.populationPending)return;
        this.populationPending=true;this.socket.emit('move',{x:me.x,y:me.y,facing:me.facing,moving:false,zone:me.zone});
        this.socket.timeout(4000).emit(near.kind==='loot'?'claim-loot':'talk-npc',{id:near.id},(err,data)=>{
          this.populationPending=false;if(err||data?.error){sound('error');window.worldNotice?.(data?.error||'Try again');return}
          if(data?.lootId){this.me.claimedLoot=data.profile?.claimedLoot||[];this.population?.claim(data.lootId);window.refreshProfile?.(data.profile);}
          if(data?.lesson&&data.profile){window.refreshProfile?.(data.profile);sound('join')}
          if(data?.customNpc)window.openCustomNpc?.(data.customNpc);
          if(data?.resident)window.openBuildingService?.();
          if(data?.lootId&&data.rewards)window.worldLoot?.(data.rewards,data.message);else if(data?.message)window.worldNotice?.(data.message);
        });return;
      }
      if(nearInteriorService(this.zone,me.x,me.y))window.openBuildingService?.();
      return;
    }
    this.travelPending=true;const ticket=++this.travelTicket;this.travelAt=this.time.now;
    this.socket.emit('move',{x:me.x,y:me.y,facing:me.facing,moving:false,zone:me.zone});
    this.socket.timeout(4000).emit('interact',{id:q.id},(err,data)=>{
      if(ticket!==this.travelTicket)return;this.travelPending=false;
      if(err||!data?.player){sound('error');return;}
      this.me={...data.player};this.players.set(this.selfId,{...this.me});this.lastSent='';window.refreshProfile?.(data.player);
      if(!q.auto){this.held.clear();this.input.keyboard.resetKeys();}sound('travel');this.renderZone(this.me.zone,!!data.notice);this.travelAt=this.time.now;
    });
  }

  avatar(p) {
    let a = this.avatars.get(p.id);
    if (!a) {
      const sprite = this.add.sprite(0, 0, `race${p.race}`, 'down0').setOrigin(0.5, 0.95).setScale(RACES[p.race].size * .82);
      const label = this.add.text(0, -31 * RACES[p.race].size * .82, p.name, { fontFamily: 'Pixelify', fontSize: '8px',
        color: '#fbebcf', stroke: '#172c27', strokeThickness: 2, resolution: ZOOM * 2 }).setOrigin(0.5, 1);
      const shadow=this.add.ellipse(0,-1,16,5,0x142620,.36);a = {sprite,label,shadow,box:this.add.container(p.x,p.y,[shadow,sprite,label])};
      this.avatars.set(p.id, a);
    }
    return a;
  }

  say(id, text) {
    const a = this.avatars.get(id);
    if (!a) return;
    a.bubble?.destroy();
    const bubble = this.add.text(0, -32 * a.sprite.scaleY - 12, text, { fontFamily: 'Pixelify', fontSize: '8px', color: '#fff0ce',
      backgroundColor: '#142e2c', padding: { x: 3, y: 2 }, wordWrap: { width: 110, useAdvancedWrap: true }, resolution: ZOOM * 2 }).setOrigin(0.5, 1);
    a.box.add(bubble);
    a.bubble = bubble;
    this.time.delayedCall(5000, () => {if(bubble.scene)bubble.destroy();});
  }

  act(id, action) {
    const a = this.avatars.get(id);
    if (!a) return;
    const icon = '✦';
    const hue=action.match(/fire|flame|burn|hellish|explosion|breath/i)?0xf5a464:action.match(/shadow|dark|raven|vanish/i)?0xb2a2eb:action.match(/water|tide|wave|bubble/i)?0x79dce0:0xf0d090;
    if(!this.reduced){
      for(let i=0;i<15;i++){
        const q=i*Math.PI*2/15;
        const spark=this.add.rectangle(a.box.x,a.box.y-14,2+(i%3),2+(i%2),hue,.85).setDepth(9998);
        this.tweens.add({targets:spark,x:spark.x+Math.cos(q)*(15+(i%4)*5),y:spark.y+Math.sin(q)*23,alpha:0,scale:.3,duration:440+(i%3)*160,ease:'Quad.easeOut',onComplete:()=>spark.destroy()})
      }
    }
    for (let i = 0; i < (this.reduced?1:2); i++) {
      const angle = i * Math.PI / 4;
      const spark = this.add.text(a.box.x, a.box.y - 10, icon, { fontSize: '10px', resolution: ZOOM * 2 }).setOrigin(0.5).setDepth(9999);
      this.tweens.add({ targets: spark, x: spark.x + Math.cos(angle) * 30, y: spark.y + Math.sin(angle) * 30,
        alpha: 0, duration: 900, onComplete: () => spark.destroy() });
    }
  }

  hop(id){
    const a=this.avatars.get(id);if(!a||a.jumpStart&&this.time.now-a.jumpStart<490)return;
    a.jumpStart=this.time.now;sound('jump');
  }
  pose(a, { facing, moving, equipment, ghost }) {
    const gearKey=JSON.stringify(equipment||{});if(a.gearKey!==gearKey){
      if(a.gear){a.gear.destroy();a.gear=null}
      if(a.gearTexture){this.textures.remove(a.gearTexture);a.gearTexture=null}
      if(equipment&&Object.values(equipment).some(Boolean)){
        const key='gear:'+(++this.gearSerial);
        createEquipmentArt(this.textures,key,equipment);a.gearTexture=key;
        a.gear=this.add.sprite(0,0,key,'down0').setOrigin(.5,.95).setScale(a.sprite.scaleX);a.box.addAt(a.gear,2)
      }
      a.gearKey=gearKey;
    }
    const dir = facing === 'left' || facing === 'right' ? 'side' : facing;
    const step=moving?Math.floor(this.time.now/115)%4:this.reduced?0:Math.floor((this.time.now+a.box.x*9)/580)%4;
    const frame=moving?dir+step:dir+'Idle'+step;a.sprite.setFrame(frame).setFlipX(facing==='left').setAlpha(ghost?.42:1);if(ghost)a.sprite.setTint(0xc2f5da);else a.sprite.clearTint();a.gear?.setFrame(frame).setFlipX(facing==='left').setAlpha(ghost?.26:1);a.label.setVisible(!ghost);a.shadow.setAlpha(ghost?.1:.36);
    const progress=a.jumpStart?Math.min(1,(this.time.now-a.jumpStart)/490):1;
    const height=progress<1?Math.sin(progress*Math.PI)*15:0;
    a.sprite.y=-height;if(a.gear)a.gear.y=-height;a.label.y=-31*a.sprite.scaleY-height;a.shadow.setScale(1-height*.018);
    if(a.jumpStart&&progress===1){a.jumpStart=0;if(a===this.avatars.get(this.selfId))sound('step-'+surfaceAt(this.zone,this.me.x,this.me.y))}
    a.box.setDepth(a.box.y);
  }

  update(time, delta) {
    if(document.body.dataset.customWorld==='true')return;
    this.ambient.clear();this.fireflies.clear();this.population?.update();
    if(!this.reduced){
      if(this.zone==='emberhaven'){for(let x=0;x<640;x+=4){const y=366+Math.round(2*Math.sin(x*.07+time*.002)+1.6*Math.sin(x*.034-time*.0013));this.ambient.fillStyle(0xe4efce,.6);this.ambient.fillRect(x,y,4,1.5)}}
      for(const w of this.waves){const x=(w.x+time*.018)%640,alpha=.16+.35*(1+Math.sin(time*.0014+w.p))/2;this.ambient.fillStyle(0x9ad8c7,alpha);this.ambient.fillRect(x,w.y+Math.sin(time*.0013+w.p)*2,7+(w.p%10),1)}
      for(const r of this.riverRipples){const x=r.x+Math.sin(time*.002+r.phase)*2,y=r.y+(time*.009+r.phase)%5;this.ambient.fillStyle(0xb3e4cb,.15+.3*(.5+.5*Math.sin(time*.0017+r.phase)));this.ambient.fillRect(x,y,5,1)}
      const night=document.body.dataset.light==='night';
      for(const m of this.motes){const x=m.x+7*Math.sin(time*.00046+m.p),y=(m.y-time*.005+4800)%430,alpha=night?.2+.8*(1+Math.sin(time*.0017+m.p))/2:.10+.1*(1+Math.sin(time*.0017+m.p))/2;this.fireflies.fillStyle(0xf7cc76,alpha*.16);this.fireflies.fillRect(x-1,y-1,4,4);this.fireflies.fillStyle(0xffe9a3,alpha);this.fireflies.fillRect(x,y,1.5,1.5)}
    }
    const environment=getEnvironment(),weather=environment.weather,outdoor=zoneInfo(this.zone)?.biome!=='interior',intensity=environment.intensity/100;
    if(outdoor&&!this.reduced&&weather!=='clear'&&intensity>0){
      const count=Math.round((weather==='snow'?36:weather==='mist'?12:80)*intensity);
      for(let i=0;i<count;i++){const speed=weather==='storm'?0.19:weather==='rain'?.13:weather==='snow'?.022:.006,x=((i*137+time*speed*.37)%640+Math.sin(time*.001+i)*4+640)%640,y=(i*73+time*speed)%480;
       if(weather==='rain'||weather==='storm'){this.fireflies.fillStyle(0xc6dbc8,weather==='storm'?.45:.35);this.fireflies.fillRect(Math.floor(x),Math.floor(y),1,weather==='storm'?7:4)}
       else if(weather==='snow'){this.fireflies.fillStyle(0xf6f5dc,.7);this.fireflies.fillRect(Math.floor(x),Math.floor(y),2,2)}
       else{this.fireflies.fillStyle(0xd9dfc8,.05);this.fireflies.fillRect(Math.floor(x),Math.floor(y),30,5)}
      }
    }
    const biome=zoneInfo(this.zone)?.biome,kind=environment.ambient==='auto'?(weather==='rain'||weather==='storm'?'rain':biome==='coast'?'ocean':outdoor?'forest':'off'):environment.ambient;
    const ambientKey=JSON.stringify([kind,environment.volume,outdoor]);if(this.ambientKey!==ambientKey){this.ambientKey=ambientKey;ambientSound(kind,outdoor?environment.volume:Math.round(environment.volume*.45))}
    const { W, A, S, D, UP, DOWN, LEFT, RIGHT } = this.keys;
    const h=this.held;
    const motion=(key,arrow,dir)=>Number(key.isDown||arrow.isDown||h.has(dir));
    const typing=document.body.dataset.board==='true'||document.activeElement?.matches('input,select,textarea')||this.travelPending||['settings-panel','encounter-editor','spectator-panel','possession-panel','world-draft-panel'].some(id=>!document.getElementById(id).hidden);
    const dx=typing?0:motion(D,RIGHT,'right')-motion(A,LEFT,'left'),dy=typing?0:motion(S,DOWN,'down')-motion(W,UP,'up');
    const distance = SPEED * Math.min(delta, 50) / 1000 / (Math.hypot(dx, dy) || 1);
    const me = this.me, before = { x: me.x, y: me.y };
    // One axis at a time, so you slide along walls.
    if (canStand(me.x + dx * distance, me.y,this.zone)) me.x += dx * distance;
    if (canStand(me.x, me.y + dy * distance,this.zone)) me.y += dy * distance;
    if (dx) me.facing = dx > 0 ? 'right' : 'left';
    if (dy) me.facing = dy > 0 ? 'down' : 'up';
    me.moving=me.x!==before.x||me.y!==before.y;
    if(me.moving && !this.avatars.get(this.selfId)?.jumpStart && time-this.lastStep>280){this.lastStep=time;sound('step-'+surfaceAt(this.zone,me.x,me.y))}
    const q=closestInteraction(this.zone,me.x,me.y),button=document.getElementById('interact');
    const isDoor=q&&!q.direction;const nearPop=this.population?.near(me.x,me.y);const nearService=nearInteriorService(this.zone,me.x,me.y);
    button.hidden=!((q?.direction)||nearPop||nearService);
    if(q?.direction)button.querySelector('span').textContent=this.locationNames[q.destination]?'Travel to '+this.locationNames[q.destination]:q.label;
    else if(nearPop)button.querySelector('span').textContent=nearPop.label;
    else if(nearService)button.querySelector('span').textContent='Use '+zoneInfo(this.zone).building.kind+' service';
    const headingIn=q?.direction?({north:dy<0,south:dy>0,east:dx>0,west:dx<0}[q.direction]):q?.id==='exit'?dy>0:dy<0;
    if((isDoor||q?.auto)&&headingIn&&me.moving&&!this.travelPending&&time-(this.travelAt||0)>650&&Math.abs(me.x-q.x)<12&&Math.abs(me.y-q.y)<12){this.interact(q);return;}

    const mine = this.avatar(me);
    mine.box.setPosition(me.x, me.y);
    this.players.set(this.selfId,{...me});
    this.pose(mine, me);

    // Send at most 20 times a second, and only when something changed.
    this.sendTimer += delta;
    const state = {x:me.x,y:me.y,facing:me.facing,moving:me.moving,zone:this.zone};
    const json = JSON.stringify(state);
    if (this.sendTimer >= 50 && (json !== this.lastSent||window.realmTaxFactor?.()>1&&this.sendTimer>=1300) && this.socket.connected) {
      this.socket.emit('move', state);
      this.lastSent = json;
      this.sendTimer = 0;
    }

    const blend = 1 - Math.exp(-delta / 50); // smooth other players between updates
    for (const p of this.players.values()) {
      if (p.id === this.selfId || (p.zone||'emberhaven')!==this.zone) continue;
      const a = this.avatar(p);
      a.box.x += (p.x - a.box.x) * blend;
      a.box.y += (p.y - a.box.y) * blend;
      this.pose(a, p);
    }
    for (const [id, a] of this.avatars) {
      if (this.players.has(id)&&(this.players.get(id).zone||'emberhaven')===this.zone) continue;
      a.box.destroy();if(a.gearTexture)this.textures.remove(a.gearTexture);
      this.avatars.delete(id);
    }
  }
}
