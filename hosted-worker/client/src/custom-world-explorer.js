import {setRealmLocationTag} from './location-tag.js';
import {resetPanelScroll} from './fresh-panel.js';
import {bindAtlasSearch,resetAtlasSearch} from './atlas-search.js';
import {atlasActionsButton,bindAtlasContext} from './atlas-context.js';
import {merchantPurchaseRestriction,merchantSaleRestriction} from './merchant-restrictions.js';
import {merchantCatalog,merchantView} from './merchant-catalog.js';
import {equipmentComparison} from './gear-comparison.js';
import {realmNow} from './realm-clock.js';
import {customFishingSpot,customFishLocation,customFishingShop,activeFishingAt,fishingRod} from '/shared/fishing.js';
import {customQuestDirections} from '/shared/quest-directions.js';
import {renderCampaignAtlas,customAtlasEntries} from './campaign-atlas.js';
import {customAutoTransit} from '/shared/custom-world-doors.js';
import {canWalkZone,clearWorldPath,customNpcPosition} from '/shared/campaign-world.js';
import {roomWalk,roomPath,customResidentPosition} from '/shared/campaign-world-session.js';
import {SERVICES,servicesFor,ITEMS,marketQuote,sellPrice,itemRarity} from '/shared/rules.js';
import {gearInfo,equipmentFor} from '/shared/equipment.js';
import {sound,ambientSound,ambientLocaleSound,npcScaredVoices,landmarkSound} from './audio.js';
import {localClimate,climateParticles} from '/shared/environment.js';
import {getEnvironment} from './light-cycle.js';
import {itemLabel,itemDisclosure,serviceIcon,serviceDetails,stackLabel} from './item-icons.js';
import {paintCustomTerrain,paintCustomRoom,renderCustomWorld,WORLD_W,WORLD_H} from './custom-world-art.js';
const $=id=>document.getElementById(id),el=(tag,text)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const btn=(text,fn)=>{const b=el('button',text);b.type='button';b.onclick=fn;return b};
const hosted=()=>!!document.querySelector('meta[name="dnd-realm"]');
export function setupCustomExplorer({socket,getProfile,onProfile,onOpen,onClose,joined,getHeld,reduced,dmAtlasContext=null,isDM=()=>false}){
 const stage=$('custom-world-stage'),canvas=$('custom-world-canvas'),ctx=canvas.getContext('2d'),openButton=$('custom-world-enter'),shop=$('custom-service-panel'),atlas=$('custom-atlas-panel'),status=$('custom-world-status');
 const base=document.createElement('canvas');base.width=canvas.width=WORLD_W;base.height=canvas.height=WORLD_H;const ground=base.getContext('2d');
 let summary=null,world=null,fetching='',me=null,peers=[],active=false,busy=false,frame=0,last=0,sendAt=0,lastSent='',lastStep=0,sceneKey='',loadEpoch=0,imageReady=true,shopKind='',shopKey='',jumpAt=0,noticeTimer,ambientKey='',transitAt=0,titleTimer=null,autoTransitPending=false,transitionTicket=0,visited=new Set(),peerVisual=new Map();
 const keys=new Set();let shopTab='',shopQuery='',shopTabKey='';
 function resetShopBrowser(){shopTab='';shopQuery='';shopTabKey='';const search=$('custom-merchant-search');search.value='';resetPanelScroll(shop,$('custom-service-content'))}
 $('custom-merchant-search').oninput=()=>{shopQuery=$('custom-merchant-search').value;shopKey='';$('custom-service-content').scrollTop=0;renderShop()};
 $('custom-merchant-clear-search').onclick=()=>{$('custom-merchant-search').value='';shopQuery='';shopKey='';$('custom-service-content').scrollTop=0;renderShop();$('custom-merchant-search').focus()};
 function shopBrowser(catalog){
  const view=merchantView(catalog,shopTab,shopQuery);shopTab=view.active;const key=JSON.stringify([view.active,catalog.tabs]);
  if(shopTabKey!==key){shopTabKey=key;const root=$('custom-merchant-tabs');root.replaceChildren();for(const tab of catalog.tabs){const b=btn(tab.label+' · '+tab.count,()=>{shopTab=tab.key;shopQuery='';$('custom-merchant-search').value='';shopKey='';$('custom-service-content').scrollTop=0;renderShop()});b.classList.toggle('active',tab.key===view.active);b.setAttribute('aria-pressed',String(tab.key===view.active));root.append(b)}}
  $('custom-merchant-tabs').hidden=catalog.tabs.length<2;
  $('custom-merchant-search').placeholder={buy:'Search stock…',craft:'Search crafts…',services:'Search services…',sell:'Search your items…'}[view.active]||'Search…';
  $('custom-merchant-clear-search').hidden=!shopQuery;
  $('custom-merchant-matches').textContent=shopQuery?view.matching+' of '+view.total+' results':view.total+' '+(view.active==='sell'?'sellable items':view.total===1?'option':'options');
  $('custom-merchant-browser').hidden=catalog.tabs.length<2&&view.total<6&&!shopQuery;return view;
 }

 const typing=()=>document.activeElement?.matches('input,textarea,select,[contenteditable=true]');
 const blocked=()=>typing()||document.body.dataset.board==='true'||['settings-panel','encounter-editor','spectator-panel','possession-panel','world-draft-panel','dm-reward-panel','dm-objectives-panel','npc-editor-panel','dm-advanced-panel','trigger-panel','world-snapshot-panel'].some(id=>$(id)&&!$(id).hidden);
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
  else if(me?.zone!==s.me.zone||me?.room!==s.me.room||me?.teleportId!==s.me.teleportId){const teleported=me?.teleportId!==s.me.teleportId;me={...s.me};lastSent='';if(teleported){transitionTicket++;autoTransitPending=false;busy=false;keys.clear();window.stopWorldStick?.();canvas.classList.remove('custom-departing');shop.hidden=true;atlas.hidden=true;shopKind='';shopKey='';transitAt=performance.now();updateOpenButton()}prepareScene(autoTransitPending&&!teleported);sound('travel')}
  else if(!me.moving&&!socket.movementPending?.('custom-world-walk')&&dist(me,s.me)>.125){me={...s.me};lastSent=''}
  if(me&&s.me&&me.zone===s.me.zone&&me.room===s.me.room)me.fishing=s.me.fishing||null;
  peers=s.peers||[];
 }
 function show(position){if(!world||!position||!joined())return;me={...position};peers=summary?.peers||[];if(active){prepareScene();return}
  active=true;landmarkSound(null);document.body.dataset.customWorld='true';stage.hidden=false;onOpen();updateOpenButton();last=0;lastSent='';prepareScene();frame=requestAnimationFrame(tick)
 }
 function hide(){if(!active)return;transitionTicket++;autoTransitPending=false;busy=false;active=false;ambientLocaleSound([]);document.body.dataset.customWorld='false';stage.hidden=true;shop.hidden=true;atlas.hidden=true;keys.clear();cancelAnimationFrame(frame);loadEpoch++;peerVisual.clear();sceneKey='';ambientKey='';$('interact').hidden=true;$('fish-interact').hidden=true;onClose();updateOpenButton()}
 function toggle(){if(busy||!summary||!joined())return;if(active){busy=true;updateOpenButton();sendPosition(true);rpc('custom-world',{action:'leave',revision:world.revision},r=>{busy=false;updateOpenButton();if(r)hide()});return}
  busy=true;updateOpenButton();rpc('custom-world',{action:'enter'},r=>{busy=false;updateOpenButton();if(r){if(r.profile)onProfile(r.profile);if(world?.revision===summary?.revision)show(r.explorer);else fetchLayout();if(r.discoveryXP)tell('New region · +'+r.discoveryXP+' XP')}})
 }
 openButton.onclick=toggle;$('custom-world-return').onclick=()=>{if(active)toggle()};
 let jumpPending=false;
 function jump(){if(!active||jumpPending)return false;jumpAt=performance.now();jumpPending=true;sound('jump');setTimeout(()=>jumpPending=false,450);return true}
 function updateTitle(z,room){setRealmLocationTag(room?.name||z.name);$('custom-world-name').textContent=room?.name||z.name;$('custom-world-caption').textContent=(room?'Interior · ':z.biome+' · ')+world.title;
  const banner=$('custom-world-location');banner.classList.remove('location-fade');if(!reduced)requestAnimationFrame(()=>banner.classList.add('location-fade'));clearTimeout(titleTimer);banner.style.opacity='1';titleTimer=setTimeout(()=>{banner.style.opacity='0'},2300);
  const v=room?.id||z.id;if(!visited.has(v)){visited.add(v);sound('discover')}
 }
 function prepareScene(preserveMotion=false){
  if(!active)return;const {z,room}=location();if(!z)return;const key=world.revision+':'+z.id+':'+(room?.id||'');if(sceneKey===key)return;sceneKey=key;loadEpoch++;peerVisual.clear();if(!preserveMotion){keys.clear();window.stopWorldStick?.()}shop.hidden=true;shopKind='';shopKey='';updateTitle(z,room);transitAt=performance.now();if(!reduced){canvas.classList.remove('custom-arrival');requestAnimationFrame(()=>canvas.classList.add('custom-arrival'))}
  const token=loadEpoch;imageReady=!z.mapId||!!room;if(room)paintCustomRoom(ground,room);else paintCustomTerrain(ground,z,null);
  if(z.mapId&&!room){
   const openImage=src=>{const img=new Image();img.onload=()=>{if(token!==loadEpoch)return;paintCustomTerrain(ground,z,img);imageReady=true};img.onerror=()=>{if(token!==loadEpoch)return;imageReady=true;tell('Map image unavailable. Showing walkable terrain.',true)};img.src=src};
   if(hosted())openImage('/api/custom-world/map/'+z.mapId);else rpc('custom-world-image',{id:z.mapId},r=>{if(r?.image)openImage(r.image);else imageReady=true})
  }
 }
 function sendPosition(force=false){
  if(!me||!active||!socket.connected)return;const data={revision:world.revision,zone:me.zone,room:me.room,teleportId:me.teleportId,x:me.x,y:me.y,facing:me.facing,moving:!!me.moving};const key=JSON.stringify(data);
  if(!force&&key===lastSent)return;lastSent=key;socket.emit('custom-world-walk',data)
 }
 function near(){const {z,room}=location();if(!me||!z)return null;const options=[],claimed=new Set(window.realmCacheClaims?.()||getProfile()?.claimedLoot||[]),taxed=window.realmTaxFactor?.()===2;
  if(room){if(me.y>=.78&&Math.abs(me.x-.5)<.17)options.push({action:'door',label:'Exit '+room.name,d:Math.hypot(me.x-.5,me.y-.88)});
   const resident=customResidentPosition(room,world,realmNow(socket));if(dist(me,resident)<(taxed?.20:.09)&&roomPath(room,me,resident))options.push({action:'talk',label:'Talk to '+room.resident.role,d:dist(me,resident)})
  }else{
   for(const b of z.buildings)if(dist(me,b.door)<.055&&clearWorldPath(z,me,b.door))options.push({action:'door',id:b.id,label:'Enter '+b.name,d:dist(me,b.door)});
   for(const p of z.portals)if(dist(me,p)<.065&&clearWorldPath(z,me,p))options.push({action:'portal',id:p.id,label:'Travel to '+p.name,d:dist(me,p)});
   for(const n of z.npcs){const p=customNpcPosition(n,world,realmNow(socket));if(dist(me,p)<(taxed?.20:.07)&&clearWorldPath(z,me,p))options.push({action:'talk',id:n.id,label:'Talk to '+n.name,d:dist(me,p)})}
  }
  for(const c of (room?.caches||(!room?z.caches:[])||[]))if(!claimed.has(c.id)&&dist(me,c)<.075&&(room?roomPath(room,me,c):clearWorldPath(z,me,c)))options.push({action:'loot',id:c.id,label:c.style==='chest'?'Open chest':'Search hidden cache',d:dist(me,c)});
  return options.sort((a,b)=>a.d-b.d)[0]||null
 }
 function updateInteract(){const b=$('interact'),target=near();b.hidden=!target;if(target)b.querySelector('span').textContent=target.label}
 function interact(candidate=null){if(!active||busy||blocked())return;const n=candidate||near();if(!n){const {z,room}=location();if(!room&&(activeFishingAt(me,customFishLocation(me),realmNow(socket))||customFishingSpot(z,me.x,me.y)))fish();else tell('Move closer to a doorway, portal or resident.');return}
  const automatic=!!candidate&&['door','portal'].includes(n.action),ticket=++transitionTicket;autoTransitPending=automatic;busy=true;me.moving=false;if(!reduced&&['door','portal'].includes(n.action))canvas.classList.add('custom-departing');sendPosition(true);rpc('custom-world',{action:n.action,id:n.id,revision:world.revision},r=>{if(ticket!==transitionTicket)return;busy=false;autoTransitPending=false;canvas.classList.remove('custom-departing');updateOpenButton();if(!r)return;if(r.explorer){const changed=me?.zone!==r.explorer.zone||me?.room!==r.explorer.room;me={...r.explorer};lastSent='';prepareScene(automatic);updateInteract();if(changed&&(n.action==='door'||n.action==='portal'))sound('travel')}
   if(r.profile)onProfile(r.profile);if(r.rewards)window.worldLoot?.(r.rewards,r.message);else if(r.message)tell(r.message);if(r.discoveryXP)tell('Discovered '+location().z.name+' · +'+r.discoveryXP+' XP');if(r.kind){shopKind=r.kind;shopKey='';resetShopBrowser();shop.hidden=false;renderShop()}if(r.lesson)sound('discover')
  })
 }
 function renderShop(){
  if(shop.hidden||!shopKind)return;const {room}=location(),p=getProfile(),resident=room&&customResidentPosition(room,world,realmNow(socket));if(!room||!p||!resident||dist(me,resident)>.09||!roomPath(room,me,resident)){shop.hidden=true;shopKey='';return}
  const multiplier=window.realmPriceMultiplier?.()||1,tax=window.realmTaxFactor?.()||1,k=JSON.stringify([room.id,p.gold,p.inventory,p.hp,p.maxHp,p.hunger,equipmentFor(p),p.level,p.className,p.abilities,p.rules,p.marketClaims,multiplier,tax,busy,shopTab,shopQuery]);if(k===shopKey)return;shopKey=k;const options=servicesFor(shopKind,room.serviceKey,p,{fishingShop:customFishingShop(location().z,room)}),view=shopBrowser(merchantCatalog(shopKind,options,p.inventory));
  $('custom-service-title').textContent=room.name;$('custom-service-gold').textContent='Your gold: '+(p.gold||0)+' GP'+(tax===2?' · Bigot Tax: 2× purchases':'');
  const content=$('custom-service-content'),scroll=content.scrollTop;content.replaceChildren();
  if(busy){const notice=el('p','Completing transaction…');notice.className='merchant-specialty';notice.setAttribute('role','status');content.append(notice)}
  const row=(name,desc,price,id,verb='Buy',key=null,quote=null,restriction='',details=undefined)=>{const item=el('div');item.className='item-row';const label=el('div'),disclosure=itemDisclosure(key||serviceIcon(id),name,'custom-service:'+room.id+':'+id,details,restriction);if(verb==='Buy'&&gearInfo(key))disclosure.updateComparison(equipmentComparison(p,key));label.append(disclosure,el('small',desc));const b=btn(verb+(price?' · '+price+' GP':' · Free'),()=>purchase(id,quote,room.id));b.disabled=busy||!!restriction;b.title=busy?'Transaction in progress':restriction;item.append(label,b);content.append(item)};
  if(!view.rows.length){const empty=el('p',shopQuery?'No matching items or services.':view.active==='sell'?'No sellable items in your inventory.':'No options available.');empty.className='merchant-empty';content.append(empty)}
  if(view.active!=='sell')for(const group of view.groups){const h=el('h3',group.name);h.className='merchant-group-title';content.append(h);for(const entry of group.rows){const item=entry.value,quote=marketQuote(item.price,multiplier,tax),restriction=merchantPurchaseRestriction(p,item,quote.quotedUnitPrice);row(item.name,item.desc,quote.quotedUnitPrice,item.id,view.active==='buy'?'Buy':view.active==='craft'?'Forge':'Use',item.gear||item.item||item.icon||serviceIcon(item.id),quote,restriction,serviceDetails(item))}}
  else for(const entry of view.rows){const {key:id,count:qty}=entry,price=sellPrice(id);if(price===null)continue;row(stackLabel(gearInfo(id)?.name||ITEMS[id]?.name||id,qty),'Sales use the regular price',price,'sell:'+id,'Sell',id,null,merchantSaleRestriction(p,id))}
  content.scrollTop=scroll;
 }
 function purchase(id,quote,expectedSite){if(busy||shop.hidden||location().room?.id!==expectedSite)return;busy=true;shopKey='';renderShop();rpc('custom-world',{action:'service',id,revision:world.revision,...quote,expectedSite},r=>{busy=false;updateOpenButton();if(r?.profile){onProfile(r.profile);tell(r.message);const tier=itemRarity(r.gear||r.item);sound(tier&&tier!=='common'?'loot-'+tier:'join')}shopKey='';renderShop()})}
 $('custom-service-close').onclick=()=>{shop.hidden=true;shopKey='';resetShopBrowser()};$('custom-atlas-close').onclick=()=>{atlas.hidden=true;$('custom-atlas-search-input')?.blur()};
 function openAtlas(quest=null,{refresh=false,keyboard=false}={}){
  if(!active||!world)return;
  if(!quest&&!atlas.hidden&&!refresh){atlas.hidden=true;$('custom-atlas-search-input')?.blur();return}
  const oldTop=atlas.scrollTop,oldLeft=atlas.scrollLeft;const body=$('custom-atlas-content'),[,questZone,questRoom]=quest?.id.split(':')||[],info=el('p',quest?(quest.kind||'Quest')+' destination: '+quest.label+' · '+customQuestDirections(world,me.zone,me.room||undefined,questZone,questRoom):'Select a map location to view its route.');
  info.setAttribute('role','status');body.replaceChildren(info);
  const dmOpen=isDM()?dmAtlasContext:null,actionArea=dmOpen?el('div'):null;
  function selectLocation(z,b=null){info.textContent=(b?z.name+' / '+b.name:z.name)+' · '+z.biome+' · '+(z.portals.map(p=>p.name).join(' ↔ ')||'No connected zones');if(actionArea)actionArea.replaceChildren(atlasActionsButton({id:'custom:'+z.id+(b?':'+b.id:''),label:b?z.name+' / '+b.name:z.name},dmOpen))}
  const searchRoot=$('custom-atlas-search'),searchInput=$('custom-atlas-search-input'),places=customAtlasEntries(world),searchLabel=id=>places.find(p=>p.id===id)?.name;
  if(!refresh)resetAtlasSearch(searchInput);
  bindAtlasSearch(searchRoot,places,searchLabel,e=>{const z=world.zones.find(p=>p.id===e.zone);if(z)selectLocation(z,z.buildings.find(b=>b.id===e.room)||null)},dmOpen);
  if(searchInput)searchInput.placeholder='Search campaign towns and buildings…';
  if(actionArea){actionArea.className='atlas-dm-selection';body.append(actionArea);const here=world.zones.find(z=>z.id===me.zone);if(here){actionArea.append(atlasActionsButton({id:'custom:'+here.id,label:here.name},dmOpen))}}

  if(world.atlas){
   const mapHost=el('div');body.append(mapHost);
   const show=src=>renderCampaignAtlas(mapHost,world,me.zone,src,selectLocation,questZone,dmOpen);
   if(hosted())show('/api/custom-world/map/'+world.atlas.mapId);else rpc('custom-world-image',{id:world.atlas.mapId},r=>{if(mapHost.isConnected)show(r?.image)});
  }
  for(const z of world.zones){const row=el('div');row.className='custom-route-row';row.append(el('strong',z.name+(z.id===me.zone?' · You are here':'')+(z.id===questZone?' · '+(quest.kind||'Quest')+' destination':'')),el('small',z.biome+' · '+z.buildings.length+' buildings'),el('p',z.portals.map(v=>v.name).join(' ↔ ')||'No connected zones'));if(dmOpen){bindAtlasContext(row,{id:'custom:'+z.id,label:z.name},dmOpen);row.append(atlasActionsButton({id:'custom:'+z.id,label:z.name},dmOpen));for(const b of z.buildings){const building=el('div');building.className='custom-atlas-building';building.append(el('small',b.name),atlasActionsButton({id:'custom:'+z.id+':'+b.id,label:z.name+' / '+b.name},dmOpen));row.append(building)}}body.append(row)}
  atlas.hidden=false;if(refresh){atlas.scrollTop=oldTop;atlas.scrollLeft=oldLeft}else{resetPanelScroll(atlas,body);resetAtlasSearch(searchInput,{focus:keyboard});resetPanelScroll(atlas,body)}
 }
 function refreshAtlasDM(){if(active&&!atlas.hidden)openAtlas(null,{refresh:true})}
 let lastFishingBite=null,fishingPending=false;
 function fish(){
  if(!active||busy||fishingPending||blocked()||location().room)return;const cast=activeFishingAt(me,customFishLocation(me),realmNow(socket)),now=realmNow(socket);if(cast&&now<cast.biteAt){tell('Wait for the bobber to dip.');return}
  fishingPending=true;me.moving=false;sendPosition(true);
  rpc('custom-world',{action:'fishing',kind:cast?'reel':'start',id:cast?.id,revision:world.revision},r=>{fishingPending=false;if(!r)return;if(r.explorer)me.fishing=r.explorer.fishing||null;if(r.profile)onProfile(r.profile);if(r.caught)sound(itemRarity(r.caught)==='common'?'fish-catch':'loot-'+itemRarity(r.caught));else if(r.cast&&!r.replay)sound('fish-cast');else if(r.escaped)sound('error');tell(r.message||'Wait for a bite.')});
 }
 function drawFishing(z,room,t,visual){
  const button=$('fish-interact'),profile=getProfile(),now=realmNow(socket);if(room){button.hidden=true;return}
  const own=activeFishingAt(me,customFishLocation(me),now),spot=customFishingSpot(z,me.x,me.y),wait=Math.max(0,Math.ceil(((profile?.fishingNextAt||0)-now)/1000));
  button.hidden=!own&&!spot;button.disabled=fishingPending||!!own&&now<own.biteAt||!own&&wait>0;const label=own?(now>=own.biteAt?'Reel in!':'Waiting for a bite…'):fishingRod(profile||{})?wait?'Cast again in '+wait+'s':'Cast line':'Fishing rod required';const span=button.querySelector('span');if(span.textContent!==label)span.textContent=label;button.classList.toggle('fish-bite',!!own&&now>=own.biteAt);
  if(own&&now>=own.biteAt&&lastFishingBite!==own.id){lastFishingBite=own.id;sound('fish-bite')}
  for(const p of [me,...visual]){const f=activeFishingAt(p,customFishLocation(p),now);if(!f)continue;const x=p.x*WORLD_W,y=p.y*WORLD_H,sign=f.x>=x?1:-1,bite=now>=f.biteAt,bob=reduced?0:bite?Math.sin(t*.025)*3:Math.sin(t*.004)*1.3;ctx.save();ctx.strokeStyle='#795538';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+sign*4,y-9);ctx.lineTo(x+sign*11,y-18);ctx.stroke();ctx.strokeStyle='#e0ca9a';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+sign*11,y-18);ctx.lineTo(f.x,f.y+bob);ctx.stroke();ctx.globalAlpha=bite?.85:.35;ctx.strokeStyle='#d6f1dc';ctx.beginPath();ctx.arc(f.x,f.y,3+(reduced?0:(t*.012)%5),0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;ctx.fillStyle='#f5e9d3';ctx.fillRect(f.x-1,f.y+bob-2,3,2);ctx.fillStyle='#d76a53';ctx.fillRect(f.x-1,f.y+bob,3,2);if(bite){ctx.fillStyle='#ffe29c';ctx.fillRect(f.x,f.y-10,2,4);ctx.fillRect(f.x,f.y-4,2,2)}ctx.restore()}
 }
 function tick(t){
  if(!active)return;frame=requestAnimationFrame(tick);if(!me||!world)return;const {z,room}=location();if(!z)return;
  const dt=Math.min(50,last?t-last:16)/1000;last=t;
  const held=getHeld?.()||new Set(),input=(a,b,d)=>Number(keys.has(a)||keys.has(b)||held.has(d));
  const dx=!socket.connected||blocked()||busy?0:input('d','arrowright','right')-input('a','arrowleft','left'),dy=!socket.connected||blocked()||busy?0:input('s','arrowdown','down')-input('w','arrowup','up');
  // Real map speed, constant in both axes; slide only along collision-free edges.
  if(document.getElementById("encounter-wait")?.hidden===false)return;
  const speed=80*(getProfile()?.maim?.modifiers?.speedFactor||1),mag=Math.hypot(dx,dy)||1,stepX=dx/mag*speed/WORLD_W*dt,stepY=dy/mag*speed/WORLD_H*dt,oldX=me.x,oldY=me.y;
  const safe=(a,b)=>room?roomPath(room,a,b):clearWorldPath(z,a,b);
  const a={x:me.x+stepX,y:me.y};if(safe(me,a))me.x=a.x;const b={x:me.x,y:me.y+stepY};if(safe(me,b))me.y=b.y;
  me.moving=oldX!==me.x||oldY!==me.y;if(me.fishing&&!activeFishingAt(me,customFishLocation(me),realmNow(socket)))me.fishing=null;if(dx)me.facing=dx>0?'right':'left';if(dy)me.facing=dy>0?'down':'up';
  if(me.moving&&t-transitAt>650){const automatic=customAutoTransit(z,room,{x:oldX,y:oldY},me);if(automatic){interact(automatic);return}}
  if(me.moving&&t-lastStep>270){lastStep=t;sound('step-'+(room?'wood':z.biome==='desert'?'sand':z.biome==='snow'?'snow':z.biome==='swamp'?'mud':z.biome==='city'||z.biome==='dungeon'?'stone':'grass'))}
  if(t-sendAt>=110){sendAt=t;sendPosition()}
  const climate=localClimate(getEnvironment(),z,Date.now(),!!room),layers=document.body.dataset.board==='true'?[]:climate.localeLayers,key=JSON.stringify([climate.ambient,climate.volume,layers]);if(key!==ambientKey){ambientKey=key;ambientSound(climate.ambient,climate.volume);ambientLocaleSound(layers,climate.volume)}
  const ids=new Set(peers.map(p=>p.id));for(const id of peerVisual.keys())if(!ids.has(id))peerVisual.delete(id);
  const visual=peers.map(p=>{let v=peerVisual.get(p.id);if(!v){v={...p};peerVisual.set(p.id,v)}else{const blend=1-Math.exp(-dt*8),x=v.x+(p.x-v.x)*blend,y=v.y+(p.y-v.y)*blend;Object.assign(v,p,{x,y})}return v});
  const jumpHeight=jumpPending?Math.sin(Math.min(1,(t-jumpAt)/450)*Math.PI)*.035:0;
  renderCustomWorld(ctx,base,z,room,world,{...me,y:me.y-jumpHeight,equipment:equipmentFor(getProfile()||{}),ghost:!!getProfile()?.ghost,victoryAuraUntil:getProfile()?.victoryAuraUntil||0},visual,t,imageReady,reduced,window.realmCacheClaims?.()||getProfile()?.claimedLoot||[],realmNow(socket));
  if(!reduced){ctx.save();for(const p of climateParticles(climate,t,WORLD_W,WORLD_H)){ctx.globalAlpha=p.alpha;ctx.fillStyle='#'+p.color.toString(16).padStart(6,'0');ctx.fillRect(p.x,p.y,p.w,p.h)}ctx.restore()}
  drawFishing(z,room,t,visual);updateInteract();renderShop()
 }
 document.addEventListener('keydown',e=>{if(!active||typing()||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();keys.add(k)}},true);
 document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()),true);window.addEventListener('blur',()=>keys.clear());
 socket.on('realm-resume',()=>{const latest=socket.resumeCustom?.me;if(active&&latest&&me?.zone===latest.zone&&me?.room===latest.room){me={...latest,moving:false};keys.clear();lastSent='';tell('Reconnected. Your position is synchronized.')} });
 socket.on('custom-world-state',receive);socket.on('custom-world-correction',p=>{if(active&&p&&me?.zone===p.zone&&me?.room===p.room&&me?.teleportId===p.teleportId){me={...p};lastSent=''}});
 socket.on('custom-world-recoil',d=>{if(active&&d?.zone===me?.zone&&d?.room===me?.room)npcScaredVoices(d.npcs?.length||1)});
 socket.on('disconnect',()=>{keys.clear();if(active)tell('Connection lost. Your last saved location is safe.',true)});
 return {isActive:()=>active,interact,fish,openAtlas,refreshAtlasDM,jump,joined:()=>{updateOpenButton();if(summary?.me?.active&&world)show(summary.me);else if(summary)fetchLayout()},closeLocal:()=>{if(active)hide()}}
}
