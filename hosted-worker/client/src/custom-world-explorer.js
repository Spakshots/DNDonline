import {customAutoTransit} from '/shared/custom-world-doors.js';
import {canWalkZone,clearWorldPath,customNpcPosition} from '/shared/campaign-world.js';
import {roomWalk,roomPath,customResidentPosition} from '/shared/campaign-world-session.js';
import {SERVICES,ITEMS,marketPrice,sellPrice} from '/shared/rules.js';
import {gearInfo,equipmentFor} from '/shared/equipment.js';
import {sound,ambientSound,npcScaredVoices} from './audio.js';
import {getEnvironment} from './light-cycle.js';
import {itemLabel} from './item-icons.js';
import {paintCustomTerrain,paintCustomRoom,renderCustomWorld,WORLD_W,WORLD_H} from './custom-world-art.js';
const $=id=>document.getElementById(id),el=(tag,text)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const btn=(text,fn)=>{const b=el('button',text);b.type='button';b.onclick=fn;return b};
const hosted=()=>!!document.querySelector('meta[name="dnd-realm"]');
export function setupCustomExplorer({socket,getProfile,onProfile,onOpen,onClose,joined,getHeld,reduced}){
 const stage=$('custom-world-stage'),canvas=$('custom-world-canvas'),ctx=canvas.getContext('2d'),openButton=$('custom-world-enter'),shop=$('custom-service-panel'),atlas=$('custom-atlas-panel'),status=$('custom-world-status');
 const base=document.createElement('canvas');base.width=canvas.width=WORLD_W;base.height=canvas.height=WORLD_H;const ground=base.getContext('2d');
 let summary=null,world=null,fetching='',me=null,peers=[],active=false,busy=false,frame=0,last=0,sendAt=0,lastSent='',lastStep=0,sceneKey='',loadEpoch=0,imageReady=true,shopKind='',shopKey='',jumpAt=0,noticeTimer,ambientKey='',transitAt=0,titleTimer=null,visited=new Set(),peerVisual=new Map();
 const keys=new Set();
 const typing=()=>document.activeElement?.matches('input,textarea,select,[contenteditable=true]');
 const blocked=()=>typing()||document.body.dataset.board==='true'||['settings-panel','encounter-editor','spectator-panel','possession-panel','world-draft-panel','npc-editor-panel','dm-advanced-panel','trigger-panel','world-snapshot-panel'].some(id=>$(id)&&!$(id).hidden);
 const tell=(text,urgent=false)=>{status.textContent=text||'';status.classList.toggle('custom-error',urgent);clearTimeout(noticeTimer);if(text)noticeTimer=setTimeout(()=>{status.textContent=''},4500)};
 const rpc=(event,data,cb)=>socket.timeout(9000).emit(event,data,(err,r)=>{if(err||r?.error){tell(r?.error||'Connection timed out. Try again.',true);sound('error');cb?.(null,r);return}cb?.(r)});
 function location(){const z=world?.zones.find(z=>z.id===me?.zone),room=z?.buildings.find(b=>b.id===me?.room)?.interior;return {z,room}}
 function updateOpenButton(){openButton.hidden=!summary||!joined();openButton.disabled=busy;openButton.textContent=active?'Return to original realm':summary?'Explore '+summary.title:'Explore campaign world'}
 function installMotions(next){if(!world)return;const incoming=next||{},old=world.motions||{},prior=world.priorMotions||{};for(const [id,m] of Object.entries(incoming))if(old[id]?.at!==m.at)prior[id]=old[id]||null;for(const id of Object.keys(prior))if(!incoming[id])delete prior[id];world.motions=incoming;world.priorMotions=prior}
 function fetchLayout(){if(!summary||fetching===summary.revision||world?.revision===summary.revision)return;const rev=summary.revision;fetching=rev;
  rpc('custom-world-layout',{},r=>{fetching='';if(!r?.world||r.world.revision!==summary?.revision)return;world={...r.world,motions:{},priorMotions:{}};installMotions(summary.motions);if(summary.me?.active&&joined())show(summary.me);if(active)prepareScene()})
 }
 function receive(s){summary=s;updateOpenButton();if(!s){if(active)hide();world=null;return}if(world?.revision!==s.revision){fetchLayout();return}
  installMotions(s.motions);
  if(!s.me?.active){if(active)hide();return}
  if(!joined())return;
  if(!active)show(s.me);
  else if(me?.zone!==s.me.zone||me?.room!==s.me.room){me={...s.me};lastSent='';prepareScene();sound('travel')}
  else if(!me.moving&&dist(me,s.me)>.125){me={...s.me};lastSent=''}
  peers=s.peers||[];
 }
 function show(position){if(!world||!position||!joined())return;me={...position};peers=summary?.peers||[];if(active){prepareScene();return}
  active=true;document.body.dataset.customWorld='true';stage.hidden=false;onOpen();updateOpenButton();last=0;lastSent='';prepareScene();frame=requestAnimationFrame(tick)
 }
 function hide(){if(!active)return;active=false;document.body.dataset.customWorld='false';stage.hidden=true;shop.hidden=true;atlas.hidden=true;keys.clear();cancelAnimationFrame(frame);loadEpoch++;peerVisual.clear();sceneKey='';ambientKey='';$('interact').hidden=true;onClose();updateOpenButton()}
 function toggle(){if(busy||!summary||!joined())return;if(active){busy=true;updateOpenButton();sendPosition(true);rpc('custom-world',{action:'leave',revision:world.revision},r=>{busy=false;updateOpenButton();if(r)hide()});return}
  busy=true;updateOpenButton();rpc('custom-world',{action:'enter'},r=>{busy=false;updateOpenButton();if(r){if(r.profile)onProfile(r.profile);if(world?.revision===summary?.revision)show(r.explorer);else fetchLayout();if(r.discoveryXP)tell('New region · +'+r.discoveryXP+' XP')}})
 }
 openButton.onclick=toggle;$('custom-world-return').onclick=()=>{if(active)toggle()};
 let jumpPending=false;
 function jump(){if(!active||jumpPending)return false;jumpAt=performance.now();jumpPending=true;sound('jump');setTimeout(()=>jumpPending=false,450);return true}
 function updateTitle(z,room){$('custom-world-name').textContent=room?.name||z.name;$('custom-world-caption').textContent=(room?'Interior · ':z.biome+' · ')+world.title;
  const banner=$('custom-world-location');banner.classList.remove('location-fade');if(!reduced)requestAnimationFrame(()=>banner.classList.add('location-fade'));clearTimeout(titleTimer);banner.style.opacity='1';titleTimer=setTimeout(()=>{banner.style.opacity='0'},2300);
  const v=room?.id||z.id;if(!visited.has(v)){visited.add(v);sound('discover')}
 }
 function prepareScene(){
  if(!active)return;const {z,room}=location();if(!z)return;const key=world.revision+':'+z.id+':'+(room?.id||'');if(sceneKey===key)return;sceneKey=key;loadEpoch++;peerVisual.clear();keys.clear();shop.hidden=true;shopKind='';shopKey='';updateTitle(z,room);transitAt=performance.now();if(!reduced){canvas.classList.remove('custom-arrival');requestAnimationFrame(()=>canvas.classList.add('custom-arrival'))}
  const token=loadEpoch;imageReady=!z.mapId||!!room;if(room)paintCustomRoom(ground,room);else paintCustomTerrain(ground,z,null);
  if(z.mapId&&!room){
   const openImage=src=>{const img=new Image();img.onload=()=>{if(token!==loadEpoch)return;paintCustomTerrain(ground,z,img);imageReady=true};img.onerror=()=>{if(token!==loadEpoch)return;imageReady=true;tell('Map image unavailable. Showing walkable terrain.',true)};img.src=src};
   if(hosted())openImage('/api/custom-world/map/'+z.mapId);else rpc('custom-world-image',{id:z.mapId},r=>{if(r?.image)openImage(r.image);else imageReady=true})
  }
 }
 function sendPosition(force=false){
  if(!me||!active||!socket.connected)return;const data={revision:world.revision,zone:me.zone,room:me.room,x:me.x,y:me.y,facing:me.facing,moving:!!me.moving};const key=JSON.stringify(data);
  if(!force&&key===lastSent)return;lastSent=key;socket.emit('custom-world-walk',data)
 }
 function near(){const {z,room}=location();if(!me||!z)return null;const options=[],claimed=new Set(getProfile()?.claimedLoot||[]),taxed=window.realmTaxFactor?.()===2;
  if(room){if(me.y>=.78&&Math.abs(me.x-.5)<.17)options.push({action:'door',label:'Exit '+room.name,d:Math.hypot(me.x-.5,me.y-.88)});
   const resident=customResidentPosition(room,world);if(dist(me,resident)<(taxed?.20:.09)&&roomPath(room,me,resident))options.push({action:'talk',label:'Talk to '+room.resident.role,d:dist(me,resident)})
  }else{
   for(const b of z.buildings)if(dist(me,b.door)<.055&&clearWorldPath(z,me,b.door))options.push({action:'door',id:b.id,label:'Enter '+b.name,d:dist(me,b.door)});
   for(const p of z.portals)if(dist(me,p)<.065&&clearWorldPath(z,me,p))options.push({action:'portal',id:p.id,label:'Travel to '+p.name,d:dist(me,p)});
   for(const n of z.npcs){const p=customNpcPosition(n,world);if(dist(me,p)<(taxed?.20:.07)&&clearWorldPath(z,me,p))options.push({action:'talk',id:n.id,label:'Talk to '+n.name,d:dist(me,p)})}
  }
  for(const c of (room?.caches||(!room?z.caches:[])||[]))if(!claimed.has(c.id)&&dist(me,c)<.075&&(room?roomPath(room,me,c):clearWorldPath(z,me,c)))options.push({action:'loot',id:c.id,label:c.style==='chest'?'Open chest':'Search hidden cache',d:dist(me,c)});
  return options.sort((a,b)=>a.d-b.d)[0]||null
 }
 function updateInteract(){const b=$('interact'),target=near();b.hidden=!target;if(target)b.querySelector('span').textContent=target.label}
 function interact(candidate=null){if(!active||busy||blocked())return;const n=candidate||near();if(!n){tell('Move closer to a doorway, portal or resident.');return}
  busy=true;me.moving=false;if(!reduced&&['door','portal'].includes(n.action))canvas.classList.add('custom-departing');sendPosition(true);rpc('custom-world',{action:n.action,id:n.id,revision:world.revision},r=>{busy=false;canvas.classList.remove('custom-departing');updateOpenButton();if(!r)return;if(r.explorer){me={...r.explorer};lastSent='';prepareScene();updateInteract();if(n.action==='door'||n.action==='portal')sound('travel')}
   if(r.profile)onProfile(r.profile);if(r.rewards)window.worldLoot?.(r.rewards,r.message);else if(r.message)tell(r.message);if(r.discoveryXP)tell('Discovered '+location().z.name+' · +'+r.discoveryXP+' XP');if(r.kind){shopKind=r.kind;shopKey='';shop.hidden=false;renderShop()}if(r.lesson)sound('discover')
  })
 }
 function renderShop(){
  if(shop.hidden||!shopKind)return;const {room}=location(),p=getProfile();if(!room||!p){shop.hidden=true;return}
  const multiplier=window.realmPriceMultiplier?.()||1,tax=window.realmTaxFactor?.()||1,k=JSON.stringify([room.id,p.gold,p.inventory,p.hp,p.hunger,multiplier,tax]);if(k===shopKey)return;shopKey=k;
  $('custom-service-title').textContent=room.name;$('custom-service-gold').textContent='Your gold: '+(p.gold||0)+' GP'+(tax===2?' · Bigot Tax: 2× purchases':'');
  const content=$('custom-service-content'),scroll=content.scrollTop;content.replaceChildren();
  const row=(name,desc,price,id,verb='Buy')=>{const item=el('div');item.className='item-row';const label=el('div');label.append(el('strong',name),el('small',desc));const b=btn(verb+(price?' · '+price+' GP':' · Free'),()=>purchase(id));if(verb==='Buy'&&price>(p.gold||0))b.disabled=true;item.append(label,b);content.append(item)};
  for(const item of SERVICES[shopKind]||[])row(item.name,item.desc,marketPrice(item.price,multiplier,tax),item.id,shopKind==='shop'?'Buy':'Use');
  if(shopKind==='shop'){content.append(el('h3','Sell inventory'));for(const [id,qty] of Object.entries(p.inventory||{})){const price=sellPrice(id);if(price===null||!qty)continue;row((gearInfo(id)?.name||ITEMS[id]?.name||id)+' ×'+qty,'Sales use the regular price',price,'sell:'+id,'Sell')}}
  content.scrollTop=scroll;
 }
 function purchase(id){if(busy)return;busy=true;rpc('custom-world',{action:'service',id,revision:world.revision,priceMultiplier:window.realmPriceMultiplier?.()||1,taxFactor:window.realmTaxFactor?.()||1},r=>{busy=false;updateOpenButton();if(r?.profile){onProfile(r.profile);shopKey='';renderShop();tell(r.message);sound('join')}})}
 $('custom-service-close').onclick=()=>{shop.hidden=true;shopKey=''};$('custom-atlas-close').onclick=()=>atlas.hidden=true;
 function openAtlas(){if(!active||!world)return;const body=$('custom-atlas-content');body.replaceChildren();for(const z of world.zones){const row=el('div');row.className='custom-route-row';row.append(el('strong',z.name+(z.id===me.zone?' · You are here':'')),el('small',z.biome+' · '+z.buildings.length+' buildings'),el('p',z.portals.map(v=>v.name).join(' ↔ ')||'No connected zones'));body.append(row)}atlas.hidden=!atlas.hidden}
 function tick(t){
  if(!active)return;frame=requestAnimationFrame(tick);if(!me||!world)return;const {z,room}=location();if(!z)return;
  const dt=Math.min(50,last?t-last:16)/1000;last=t;
  const held=getHeld?.()||new Set(),input=(a,b,d)=>Number(keys.has(a)||keys.has(b)||held.has(d));
  const dx=blocked()||busy?0:input('d','arrowright','right')-input('a','arrowleft','left'),dy=blocked()||busy?0:input('s','arrowdown','down')-input('w','arrowup','up');
  // Real map speed, constant in both axes; slide only along collision-free edges.
  const speed=80,mag=Math.hypot(dx,dy)||1,stepX=dx/mag*speed/WORLD_W*dt,stepY=dy/mag*speed/WORLD_H*dt,oldX=me.x,oldY=me.y;
  const safe=(a,b)=>room?roomPath(room,a,b):clearWorldPath(z,a,b);
  const a={x:me.x+stepX,y:me.y};if(safe(me,a))me.x=a.x;const b={x:me.x,y:me.y+stepY};if(safe(me,b))me.y=b.y;
  me.moving=oldX!==me.x||oldY!==me.y;if(dx)me.facing=dx>0?'right':'left';if(dy)me.facing=dy>0?'down':'up';
  if(me.moving&&t-transitAt>650){const automatic=customAutoTransit(z,room,{x:oldX,y:oldY},me);if(automatic){interact(automatic);return}}
  if(me.moving&&t-lastStep>270){lastStep=t;sound('step-'+(room?'wood':z.biome==='desert'?'sand':z.biome==='snow'?'snow':z.biome==='swamp'?'mud':z.biome==='city'||z.biome==='dungeon'?'stone':'grass'))}
  if(t-sendAt>=110){sendAt=t;sendPosition()}
  const env=getEnvironment(),ambient=env.ambient==='auto'?(room?'off':z.biome==='coast'?'ocean':'forest'):env.ambient,key=ambient+':'+env.volume+':'+!!room;if(key!==ambientKey){ambientKey=key;ambientSound(ambient,room?Math.round(env.volume*.45):env.volume)}
  const ids=new Set(peers.map(p=>p.id));for(const id of peerVisual.keys())if(!ids.has(id))peerVisual.delete(id);
  const visual=peers.map(p=>{let v=peerVisual.get(p.id);if(!v){v={...p};peerVisual.set(p.id,v)}else{const blend=1-Math.exp(-dt*8),x=v.x+(p.x-v.x)*blend,y=v.y+(p.y-v.y)*blend;Object.assign(v,p,{x,y})}return v});
  const jumpHeight=jumpPending?Math.sin(Math.min(1,(t-jumpAt)/450)*Math.PI)*.035:0;
  renderCustomWorld(ctx,base,z,room,world,{...me,y:me.y-jumpHeight,equipment:equipmentFor(getProfile()||{}),ghost:!!getProfile()?.ghost},visual,t,imageReady,reduced,getProfile()?.claimedLoot||[]);updateInteract();renderShop()
 }
 document.addEventListener('keydown',e=>{if(!active||typing()||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();keys.add(k)}},true);
 document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()),true);window.addEventListener('blur',()=>keys.clear());
 socket.on('custom-world-state',receive);socket.on('custom-world-correction',p=>{if(active&&p&&me?.zone===p.zone&&me?.room===p.room){me={...p};lastSent=''}});
 socket.on('custom-world-recoil',d=>{if(active&&d?.zone===me?.zone&&d?.room===me?.room)npcScaredVoices(d.npcs?.length||1)});
 socket.on('disconnect',()=>{keys.clear();if(active)tell('Connection lost. Your last saved location is safe.',true)});
 return {isActive:()=>active,interact,openAtlas,jump,joined:()=>{updateOpenButton();if(summary?.me?.active&&world)show(summary.me);else if(summary)fetchLayout()},closeLocal:()=>{if(active)hide()}}
}
