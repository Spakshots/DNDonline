import {itemLabel,stackLabel,itemDetails} from './item-icons.js';
import {inventoryMatches} from './inventory-view.js';
import {SPECIES,companionSpeed,companionCapacity,companionPackLevel,PACK_UPGRADES_PER_VENDOR} from '/shared/companions.js';
import {tameableWildlife} from '/shared/wildlife.js';
import {ITEMS} from '/shared/rules.js';
import {gearInfo} from '/shared/equipment.js';
import {createCompanionDraft,companionQuantity} from './companion-draft.js';
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
const itemName=k=>ITEMS[k]?.name||gearInfo(k)?.name||k;
export function companionTravelBenefit(p,zone=p?.zone){
 const own=p?.companion,species=SPECIES[own?.species];
 if(!species||species.speed<=1)return null;
 const speed=companionSpeed(p,zone),active=speed>1;
 const terrain={horse:'outdoor trails',camel:'desert trails',husky:'snowy trails'}[own.species];
 return {active,text:active?'Travel bonus active · +'+Math.round((speed-1)*100)+'% speed':p?.ghost?'Travel bonus paused in ghost mode':'Travel bonus on '+terrain+' · +'+Math.round((species.speed-1)*100)+'% speed'}
}
export function setupCompanions({socket,position,profile,refresh,notify,findUpgradeVendors}){
 const panel=document.getElementById('companion-panel'),body=document.getElementById('companion-content'),status=document.getElementById('companion-status'),dmButton=document.getElementById('dm-animal-requests');
 let selected=null,requests=[],wildlifeRequests=[],wildlifePending=null,wildlifeSelection=null,npcSelection=null,npcRequests=[],npcPending=null,host=false,dmMode=false,busy=false,lastKey='',epoch=0,ownView=null;const drafts=createCompanionDraft(),observed=new Set();let upgradeTicket=null,packDetailSerial=0;
 function submit(data){
  if(busy)return;
  const ticket=epoch;busy=true;status.textContent='Working…';draw();
  const p=position();if(p)socket.emit('move',{x:p.x,y:p.y,zone:p.zone,facing:p.facing,moving:false});
  socket.timeout(6000).emit('companion-action',data,(err,r)=>{busy=false;
   if(err||r?.error||!r){if(ticket===epoch&&!panel.hidden)status.textContent=r?.error||'Action timed out. Check your pack before trying again.';lastKey='';draw();return}
   if(ticket===epoch){
    if(data.action==='rename'&&r.profile?.companion?.id===data.id)drafts.acceptName(r.profile.companion.name);
    if(['deposit','withdraw'].includes(data.action))drafts.clearQuantity(data.action+':'+data.key);
   }
   if(r.profile)refresh(r.profile);if(r.companions)window.realmCompanions=r.companions;
   if(ticket===epoch&&!panel.hidden){status.textContent=r.message;if(data.action==='praise')panel.hidden=true}
   notify(r.message);lastKey='';draw();
  })
 }
 function submitWildlife(data){
  if(busy)return;const ticket=epoch;busy=true;status.textContent='Working…';draw();const p=position();if(p&&['request','observe'].includes(data.action))socket.emit('move',{x:p.x,y:p.y,zone:p.zone,facing:p.facing,moving:false});
  socket.timeout(6000).emit('wildlife-encounter',data,(err,r)=>{busy=false;if(err||r?.error||!r){if(ticket===epoch&&!panel.hidden)status.textContent=r?.error||'Action timed out. Try again.';lastKey='';draw();return}if(data.action==='observe'){observed.add(data.sightingId);if(observed.size>256)observed.delete(observed.values().next().value);if(r.profile)refresh(r.profile)}if(ticket===epoch&&!panel.hidden)status.textContent=r.message;notify(r.message);lastKey='';draw();if(data.action==='queue'&&ticket===epoch)panel.hidden=true;})
 }
 function submitNpc(data){
  if(busy)return;const ticket=epoch;busy=true;status.textContent='Working…';draw();
  socket.timeout(6000).emit('npc-encounter',data,(err,r)=>{busy=false;
   if(err||r?.error||!r){if(ticket===epoch&&!panel.hidden)status.textContent=r?.error||'Action timed out. Try again.';lastKey='';draw();return}
   if(data.action==='request'&&r.request)npcPending=r.request;
   if(data.action==='withdraw')npcPending=null;
   if(ticket===epoch&&!panel.hidden)status.textContent=r.message;
   notify(r.message);lastKey='';draw();if(data.action==='queue'&&ticket===epoch)panel.hidden=true;
  })
 }
 function button(text,action,primary=false){const b=el('button',text,primary?'primary':'');b.type='button';b.onclick=action;b.disabled=busy;return b}
 function showUpgradeVendors(){if(findUpgradeVendors?.())panel.hidden=true}
 function resetDraft(){epoch++;ownView=null;drafts.reset();lastKey='';status.textContent='';panel.scrollTop=0;panel.scrollLeft=0}
 function openFresh(){resetDraft();panel.hidden=false;panel.scrollTop=0;panel.scrollLeft=0;draw();panel.scrollTop=0;panel.scrollLeft=0}
 function renderOwned(p,own){
  const species=SPECIES[own.species];if(!species)return;
  if(!ownView||ownView.id!==own.id||!body.contains(ownView.root)){
   body.replaceChildren();
   const root=el('div',undefined,'companion-own-grid'),description=el('p',species.description,'dm-help'),perk=el('p',undefined,'companion-travel-perk'),form=el('form',undefined,'companion-actions'),input=el('input');
   input.type='text';input.dataset.companionField='name';input.maxLength=24;input.setAttribute('aria-label','Companion name');
   const save=el('button','Rename');save.type='submit';form.append(input,save);
   const pet=button('Pet '+own.name,()=>{if(ownView?.id===own.id&&!busy)submit({action:'praise',id:own.id})});pet.className='companion-praise-button';
   const conflict=el('p','','dm-help'),accept=button('Use current name',()=>{drafts.acceptName(ownView.current.name);lastKey='';draw()}),storage=el('strong'),capacity=el('div',undefined,'companion-capacity'),meter=el('progress'),remaining=el('small',undefined,'companion-capacity-remaining'),packList=el('div',undefined,'companion-pack-list'),inventoryList=el('div',undefined,'companion-pack-list');
   meter.setAttribute('aria-label','Companion pack capacity');capacity.append(storage,meter,remaining);if(findUpgradeVendors)capacity.append(button('Find pack upgrades',showUpgradeVendors));
   const filter=el('div',undefined,'companion-pack-filter'),searchRow=el('div',undefined,'inventory-search-row'),search=el('input'),clear=button('Clear',()=>{search.value='';applyPackFilter();search.focus?.()}),count=el('small',undefined,'companion-filter-count'),categoryRow=el('label',undefined,'inventory-filter-row'),category=el('select');
   search.type='search';search.placeholder='Find item in either pack…';search.autocomplete='off';search.setAttribute('aria-label','Find companion pack item');clear.setAttribute('aria-label','Clear companion pack search');count.setAttribute('role','status');
   searchRow.append(search,clear);category.setAttribute('aria-label','Show pack item category');for(const [value,label] of [['all','All items'],['gear','Equipment'],['healing','HP recovery'],['combat-healing','Combat healing'],['consumables','Food & healing'],['supplies','Tools & materials']]){const option=el('option',label);option.value=value;category.append(option)}category.value='all';categoryRow.append(el('span','Show'),category);filter.append(searchRow,categoryRow,count);
   search.oninput=category.onchange=()=>applyPackFilter();
   root.append(description,perk,form,pet,conflict,accept,capacity,filter,el('h3','In the pack'),packList,el('h3','Your inventory'),inventoryList);body.append(root);
   ownView={id:own.id,root,description,perk,input,save,pet,conflict,accept,storage,meter,remaining,capacity,search,category,clear,count,packList,inventoryList,packRows:new Map(),inventoryRows:new Map(),current:own,name:null};
   input.oninput=()=>{drafts.setName(input.value);validateOwnedName()};
   form.onsubmit=e=>{e.preventDefault();if(!save.disabled){submit({action:'rename',id:ownView.id,name:input.value,expectedName:ownView.name.base})}};
  }
  const v=ownView;v.current=own;const benefit=companionTravelBenefit(p,position()?.zone||p?.zone);v.perk.hidden=!benefit;v.perk.textContent=benefit?.text||'';v.perk.dataset.active=String(!!benefit?.active);
  v.name=drafts.name(own.name);if(v.input.value!==v.name.value)v.input.value=v.name.value;
  document.getElementById('companion-title').textContent=own.name;
  v.input.disabled=busy;v.pet.textContent='Pet '+own.name;v.pet.disabled=busy||p.hp===0||!!p.ghost||document.body?.dataset?.board==='true';validateOwnedName();
  v.conflict.hidden=!v.name.conflict;v.accept.hidden=!v.name.conflict;v.accept.disabled=busy;
  v.conflict.textContent=v.name.conflict?'The saved name changed to '+own.name+'. Review it before renaming.':'';
  const used=Object.values(own.inventory||{}).reduce((a,b)=>a+b,0),capacity=p.companionPack?.id===own.id?p.companionPack.capacity:companionCapacity(own);v.description.textContent=species.description.replace(/\d+ pack items/,capacity+' pack items');v.storage.textContent='Pack storage · '+used+' / '+capacity;v.meter.max=capacity;v.meter.value=Math.min(used,capacity);const free=Math.max(0,capacity-used);v.remaining.textContent=free===0?'Pack full · take an item out to make room':free+' item'+(free===1?'':'s')+' of free space';v.capacity.dataset.full=String(free===0);
  updatePackRows(v.packList,v.packRows,Object.entries(own.inventory||{}).map(([key,count])=>({key,count,name:itemName(key)})),'withdraw',Infinity);
  updatePackRows(v.inventoryList,v.inventoryRows,p.companionPack?.available||[],'deposit',capacity-used);applyPackFilter();
 }
 function applyPackFilter(){
  const v=ownView;if(!v)return;const query=v.search.value||'',category=v.category.value||'all';
  const show=map=>{let count=0;for(const [key,row] of map){const match=inventoryMatches(key,query,category,row.entry.name);row.root.hidden=!match;if(match)count++}return count};
  const pack=show(v.packRows),inventory=show(v.inventoryRows);v.clear.hidden=!query;v.count.textContent='Pack '+pack+'/'+v.packRows.size+' · Inventory '+inventory+'/'+v.inventoryRows.size+(!pack&&!inventory&&(query||category!=='all')?' · No matches':'');
 }
 function validateOwnedName(){
  const v=ownView;if(!v)return;
  const value=v.input.value.trim();v.save.disabled=busy||v.name.conflict||!value||value.length>24||value===v.current.name;v.input.setAttribute('aria-invalid',String(v.name.conflict||!value))
 }
 function updatePackRows(container,map,list,action,remaining){
  const keys=new Set(list.map(r=>r.key));for(const [key,row] of map)if(!keys.has(key)){row.root.remove();map.delete(key)}
  let empty=container.querySelector('.companion-empty');
  if(!list.length){if(!empty)container.append(el('small','Empty','companion-empty dm-help'));return}
  empty?.remove();
  for(const entry of list){
   let row=map.get(entry.key);
   if(!row){
    const field=action+':'+entry.key,root=el('div',undefined,'companion-item'),label=el('button',undefined,'item-title companion-item-inspect'),detail=el('div',undefined,'companion-item-detail item-detail'),input=el('input');label.type='button';detail.id='companion-item-detail-'+(++packDetailSerial);detail.hidden=true;label.setAttribute('aria-expanded','false');label.setAttribute('aria-controls',detail.id);for(const line of itemDetails(entry.key))detail.append(el('p',line));label.onclick=()=>{detail.hidden=!detail.hidden;label.setAttribute('aria-expanded',String(!detail.hidden))};input.type='number';input.min=1;input.dataset.companionField=field;input.setAttribute('aria-label','Quantity of '+entry.name);
    row={root,label,input,entry,remaining,field,action,animalId:ownView.id,transfer:null,all:null};
    row.transfer=button(action==='deposit'?'Pack':'Take',()=>{const value=validatePackRow(row);if(value.valid&&!busy&&ownView?.id===row.animalId)submit({action:row.action,id:row.animalId,key:row.entry.key,quantity:value.count})});
    input.oninput=()=>{drafts.setQuantity(field,input.value);validatePackRow(row)};
    row.all=button(action==='deposit'?'Pack all':'Take all',()=>{const limit=companionQuantity('1',row.entry.count,row.remaining).limit;if(limit>0&&!busy&&ownView?.id===row.animalId)submit({action:row.action,id:row.animalId,key:row.entry.key,quantity:limit})});
    root.append(label,input,row.transfer,row.all,detail);container.append(root);map.set(entry.key,row)
   }
   const text=stackLabel(entry.name,entry.count);if(row.text!==text){row.label.replaceChildren(itemLabel(entry.key,text));row.text=text}
   row.entry=entry;row.remaining=remaining;row.input.max=Math.max(0,Math.min(entry.count,remaining,999));row.input.disabled=busy;
   const draft=drafts.quantity(row.field);if(row.input.value!==draft)row.input.value=draft;
   validatePackRow(row);
  }
 }
 function validatePackRow(row){
  const value=companionQuantity(row.input.value,row.entry.count,row.remaining);row.input.setAttribute('aria-invalid',String(value.limit>0&&!value.valid));row.input.disabled=busy||value.limit===0;row.input.title=value.limit===0?'No free pack space':'';row.transfer.disabled=busy||!value.valid;row.transfer.title=value.valid?'':value.limit===0?'No free pack space':'Choose a quantity up to '+value.limit;row.all.disabled=busy||value.limit<1;row.all.textContent=row.action==='deposit'?(value.limit<row.entry.count?'Pack max':'Pack all'):'Take all';row.all.title=value.limit?'Transfer '+value.limit+' × '+row.entry.name:'No free pack space';return value
 }
 function draw(){
  if(panel.hidden)return;
  const p=profile(),own=p?.companion;if(wildlifeSelection&&own?.id===wildlifeSelection.id){selected=own.id;wildlifeSelection=null;lastKey=''}const animal=(window.realmCompanions||[]).find(a=>a.id===selected&&a.zone===position()?.zone);
  const key=JSON.stringify(dmMode?['dm',host,requests,wildlifeRequests,npcRequests,busy]:npcSelection?['npc',npcSelection.id,npcPending,host,busy]:wildlifeSelection?['wildlife',wildlifeSelection.id,wildlifePending,p?.companionRequest,own?.id,host,busy,observed.has(wildlifeSelection.id)]:own?.id===selected?['own',own.id,own.name,own.species,own.packLevel,own.inventory,p?.companionPack?.capacity,p?.companionPack?.available,position()?.zone||p?.zone,!!p?.ghost,p?.hp===0,document.body?.dataset?.board==='true',busy]:['handler',animal?.id,animal?.name,animal?.price,animal?.ownerId,animal?.reserved,animal?.mine,animal?.packUpgrade,animal?.packUpgradeRemaining,own?.id,own?.name,own?.packLevel,p?.companionRequest,p?.gold,p?.hp,!!p?.ghost,busy]);
  if(key===lastKey)return;lastKey=key;
  if(!dmMode&&!npcSelection&&!wildlifeSelection&&own?.id===selected){renderOwned(p,own);return}
  ownView=null;
  const focused=body.contains(document.activeElement)?document.activeElement:null,focusedKey=focused?.dataset.companionField,selection=focused?.type==='text'?[focused.selectionStart,focused.selectionEnd]:null,scroll=panel.scrollTop;
  // Restore focus/scroll only if a live refresh replaces the same active field.
  body.replaceChildren();
  const restore=()=>{panel.scrollTop=scroll;if(!focusedKey||busy)return;const input=[...body.querySelectorAll('[data-companion-field]')].find(e=>e.dataset.companionField===focusedKey&&!e.disabled);if(input){input.focus({preventScroll:true});if(selection&&input.type==='text')input.setSelectionRange(...selection)}};

  if(dmMode){
   document.getElementById('companion-title').textContent='Pending rulings';
   if(!host){panel.hidden=true;return}
   if(!requests.length&&!wildlifeRequests.length&&!npcRequests.length){body.append(el('p','No pending animal checks or encounter requests.','dm-help'));return}
   for(const r of requests){const card=el('section',undefined,'companion-card');card.append(el('strong',r.playerName+' · '+r.action+' '+SPECIES[r.species]?.name),el('small',r.skill+' · suggested DC '+r.dc+(r.roll?' · rolled '+r.roll.total:''),'dm-help'));
    const actions=el('div',undefined,'companion-actions');const base={playerId:r.playerId,requestId:r.id};
    if(!r.roll)actions.append(button('Roll for player',()=>submit({...base,action:'dm-roll'}),true));
    else actions.append(button('Failure',()=>submit({...base,action:'dm-rule',outcome:'failure'})),button('Success',()=>submit({...base,action:'dm-rule',outcome:'success'}),true));actions.append(button('Dismiss',()=>submit({...base,action:'dm-dismiss'})));card.append(actions);body.append(card)}
   if(wildlifeRequests.length){body.append(el('h3','Wildlife encounters'));for(const r of wildlifeRequests){const card=el('section',undefined,'companion-card');card.append(el('strong',r.playerName+' · '+r.name),el('small',r.location+' · verified trail sighting','dm-help'));
    const actions=el('div',undefined,'companion-actions'),include=el('label',' Include DM');const check=el('input');check.type='checkbox';check.checked=drafts.checked(r.id,r.playerId===profile()?.id);check.disabled=busy;check.onchange=()=>drafts.setChecked(r.id,check.checked);include.prepend(check);actions.append(include,button('Queue encounter',()=>submitWildlife({action:'queue',requestId:r.id,includeHost:check.checked}),true),button('Dismiss',()=>submitWildlife({action:'dismiss',requestId:r.id})));card.append(actions);body.append(card)}}
   if(npcRequests.length){body.append(el('h3','NPC encounters'));for(const r of npcRequests){const card=el('section',undefined,'companion-card');card.append(el('strong',r.playerName+' · '+r.name),el('small',r.role+' · '+r.location,'dm-help'));
    const actions=el('div',undefined,'companion-actions'),include=el('label',' Include DM'),check=el('input');check.type='checkbox';check.checked=drafts.checked(r.id,r.playerId===profile()?.id);check.disabled=busy;check.onchange=()=>drafts.setChecked(r.id,check.checked);include.prepend(check);actions.append(include,button('Queue encounter',()=>submitNpc({action:'queue',requestId:r.id,includeHost:check.checked}),true),button('Dismiss',()=>submitNpc({action:'dismiss',requestId:r.id})));card.append(actions);body.append(card)}}
   restore();return
  }
  if(npcSelection){
   const n=npcSelection;document.getElementById('companion-title').textContent=n.name+' · '+n.role;
   if(n.message)body.append(el('p',n.message,'npc-dialogue'));
   if(n.resident)body.append(button('Open services',()=>{panel.hidden=true;window.openBuildingService?.()},true));
   if(n.resume)body.append(button('Return to conversation',()=>{panel.hidden=true;n.resume()}));
   if(npcPending){body.append(el('p','Waiting for the DM to review your encounter with '+npcPending.name+'.','dm-help'),button('Withdraw request',()=>submitNpc({action:'withdraw',requestId:npcPending.id})))}
   else{body.append(el('p','Ask the DM to start an encounter with this person.','dm-help'),button('Request encounter',()=>submitNpc({action:'request',npcId:n.id})))}
   if(host&&npcPending)body.append(button('Review encounter requests',()=>{dmMode=true;npcSelection=null;resetDraft();draw()}));restore();return
  }
  if(wildlifeSelection){
   const pending=wildlifePending;document.getElementById('companion-title').textContent=pending?.name||wildlifeSelection.name;
   if(pending){body.append(el('p','Waiting for your Dungeon Master to review the '+pending.name.toLowerCase()+' sighting at '+pending.location+'.','dm-help'),button('Withdraw request',()=>submitWildlife({action:'withdraw',requestId:pending.id})));if(host)body.append(button('Review wildlife requests',()=>{dmMode=true;wildlifeSelection=null;resetDraft();draw()}));restore();return}
   const tameable=tameableWildlife(wildlifeSelection.kind),check=p?.companionRequest;
   if(check?.action==='tame'&&check.animalId===wildlifeSelection.id){body.append(el('p',check.roll?'Animal Handling: '+check.roll.total+' · awaiting the DM’s ruling.':'Waiting for the DM to roll Animal Handling.'),button('Cancel taming',()=>submit({action:'cancel'})));if(host)body.append(button('Review animal checks',()=>{dmMode=true;wildlifeSelection=null;resetDraft();draw()}));restore();return}
   body.append(el('p','A '+wildlifeSelection.name.toLowerCase()+' is nearby.'+(tameable?' You can try to tame them, record your sighting or request an encounter.':' Record it in your creature journal without disturbing it, or ask the DM to start an encounter.'),'dm-help'));

   const recorded=observed.has(wildlifeSelection.id),actions=el('div',undefined,'companion-actions'),observe=button(recorded?'Sighting recorded':'Record sighting',()=>submitWildlife({action:'observe',sightingId:wildlifeSelection.id}),true);observe.disabled=busy||recorded;
   if(tameable&&!own&&!check)actions.append(button('Tame · Animal Handling',()=>submit({action:'tame',id:wildlifeSelection.id}),true));actions.append(observe,button('Request encounter',()=>submitWildlife({action:'request',sightingId:wildlifeSelection.id})));body.append(actions);
   if(host)body.append(button('Review wildlife requests',()=>{dmMode=true;wildlifeSelection=null;resetDraft();draw()}));
   restore();return
  }
  if(!animal){body.append(el('p','This animal is no longer nearby.','dm-help'));return}
  document.getElementById('companion-title').textContent=own&&animal.handler?'Stable handler':animal.name;
  if(!animal.handlerOnly&&!(own&&animal.handler))body.append(el('p',SPECIES[animal.species]?.description,'dm-help'));else body.append(el('p','I fit sturdy travelling packs for adventurers and their companions.','dm-help'));
  if(animal.ownerId){body.append(el('p','Travelling with another adventurer.'));return}
  if(animal.wild&&animal.reserved){const check=p?.companionRequest;body.append(el('p',animal.mine&&check?(check.roll?'Animal Handling: '+check.roll.total+' · awaiting DM ruling.':'Waiting for the DM to roll Animal Handling.'):'Someone is already trying to tame this animal.','dm-help'));if(animal.mine&&check)body.append(button('Cancel taming',()=>submit({action:'cancel'})));if(host)body.append(button('Review animal checks',()=>{dmMode=true;resetDraft();draw()}));return}
  body.append(el('p','Speak to the handler. You have '+(p?.gold||0)+' GP.'));
  if(own){
   const box=el('section',undefined,'companion-card'),offer=animal.packUpgrade;
   const remaining=animal.packUpgradeRemaining;
   box.append(el('strong',own.name+' · Travel pack'),el('p','Current storage: '+companionCapacity(own)+' items.','dm-help'));
   if(animal.handler&&Number.isSafeInteger(remaining))box.append(el('p',remaining===0?'Both upgrades purchased from this handler. Visit another stable handler for more storage.':remaining+' of '+PACK_UPGRADES_PER_VENDOR+' upgrades remaining from this handler.','dm-help'));
   if(animal.handler&&offer&&offer.level===companionPackLevel(own)){
    box.append(el('p','Expand storage from '+offer.capacity+' to '+offer.nextCapacity+' items · '+offer.price+' GP','dm-help'));
    const buyPack=button('Upgrade storage · '+offer.price+' GP',()=>{
     const fingerprint=JSON.stringify([own.id,animal.id,offer.level,offer.price]);
     if(!upgradeTicket||upgradeTicket.fingerprint!==fingerprint)upgradeTicket={fingerprint,id:globalThis.crypto?.randomUUID?.()||'pack-'+Date.now()+'-'+Math.random().toString(36).slice(2)};
     submit({action:'upgrade-pack',id:own.id,handlerId:animal.id,expectedLevel:offer.level,price:offer.price,upgradeId:upgradeTicket.id});
    },true);
    buyPack.disabled=busy||(p?.gold||0)<offer.price||p?.hp===0||!!p?.ghost;if(buyPack.disabled)buyPack.title=busy?'Transaction in progress':p?.ghost?'Cannot upgrade in ghost mode':p?.hp===0?'You must be alive':'Not enough gold';box.append(buyPack)
   }
   if(animal.handler){box.append(el('p','Two upgrades per handler, with no total upgrade limit.','dm-help'));if(remaining===0&&findUpgradeVendors)box.append(button('Find other pack upgrades',showUpgradeVendors))}
   box.append(button('Manage '+own.name+'’s pack',()=>open({id:own.id})));body.append(box);return
  }
  if(animal.handlerOnly){body.append(el('p','The animals have all found travelling companions. Bring your own companion to upgrade its pack.','dm-help'));return}
  const pending=p?.companionRequest;
  if(pending){body.append(el('p',pending.roll?'Check rolled '+pending.roll.total+' · waiting for DM ruling.':'Waiting for the DM to roll.'),button('Cancel request',()=>submit({action:'cancel'})));return}
  const actions=el('div',undefined,'companion-actions'),buy=button('Buy · '+animal.price+' GP',()=>submit({action:'buy',id:animal.id,price:animal.price}),true);buy.disabled=busy||(p?.gold||0)<animal.price;if(buy.disabled)buy.title=busy?'Transaction in progress':'Not enough gold';actions.append(buy,button('Adopt · Animal Handling',()=>submit({action:'adopt',id:animal.id})),button('Steal · Sleight of Hand',()=>submit({action:'steal',id:animal.id})));body.append(actions,el('small','Roll a skill check and let your DM decide the outcome.','dm-help'));
 }
 function open(a){if(!a)return;if(profile()?.ghost){notify('Cannot open animal interactions while in ghost mode.');return}selected=a.id;wildlifeSelection=null;npcSelection=null;dmMode=false;openFresh()}
 window.openCompanion=open;window.openWildlife=w=>{if(!w)return;if(profile()?.ghost){notify('Cannot open animal interactions while in ghost mode.');return}wildlifeSelection=w;npcSelection=null;selected=null;dmMode=false;openFresh()};
 window.openNpcEncounter=n=>{if(!n?.id)return false;if(profile()?.ghost){notify('Cannot request an encounter while in ghost mode.');return false}npcSelection=n;wildlifeSelection=null;selected=null;dmMode=false;openFresh();return true};
 dmButton.onclick=()=>{if(!host||!(requests.length+wildlifeRequests.length+npcRequests.length))return;dmMode=true;wildlifeSelection=null;npcSelection=null;document.getElementById('dm-party-panel').hidden=true;document.getElementById('dm-party-toggle')?.setAttribute('aria-expanded','false');openFresh()};
 socket.on('board-state',s=>{window.realmCompanions=s.companions||[];host=!!s.dm;requests=s.animalRequests||[];wildlifeRequests=s.wildlife?.requests||[];wildlifePending=s.wildlife?.pending||null;npcRequests=s.npcEncounters?.requests||[];npcPending=s.npcEncounters?.pending||null;window.realmWildlifeClaims=s.wildlife?.claims||[];window.wildlifeEncounterBlocked=!!s.round||!!s.encounter?.phase&&s.encounter.phase!=='idle';const count=requests.length+wildlifeRequests.length+npcRequests.length;dmButton.hidden=!host||count===0;const label=npcRequests.length?'Pending rulings':'Animal rulings';dmButton.textContent=count?label+' ('+count+')':label;draw()});
 socket.on('npc-encounter-notice',r=>{notify(r.message);lastKey='';draw()});
 socket.on('wildlife-notice',r=>{notify(r.message);lastKey='';draw()});
 socket.on('companion-notice',r=>{notify(r.message);lastKey='';draw()});
 return {refresh:draw}
}
