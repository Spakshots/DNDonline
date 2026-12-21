import {setupEncounters} from './encounter-ui.js';
import {prepareUpload} from './map-builder.js';
import {drawCharacter,drawEquipment,paintZone,FRAME_W,FRAME_H} from './art.js';
import {gearInfo} from '/shared/equipment.js';
import {ITEMS,sellPrice,marketPrice,validPriceMultiplier} from '/shared/rules.js';
import {RACES} from '/shared/races.js';
import {BUILDINGS,TILE,COLS,ROWS} from '/shared/map.js';
import {itemLabel,itemDisclosure,serviceDetails,serviceIcon} from './item-icons.js';
import {isBinding} from './keybindings.js';
import {sound} from './audio.js';
import {CONDITIONS,remainingMovement} from '/shared/tabletop-tokens.js';
import {boardNpcPosition} from '/shared/board-npc.js';
const $=id=>document.getElementById(id),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const colors={gold:'#e0b96f',red:'#d8665a',blue:'#73b6d9',green:'#79c89c',white:'#fff0d6',purple:'#b799de',black:'#101c19'};
export function setupTabletop(socket,getSelf){
 let dm=false,open=false,exploring=false,state={objects:[],active:false,grid:24,turns:[]},people=[],map=null,tool='select',selected=null,drag=null,zoom=1,measurement=null,frame=0,upload=null,lastSend=0,keys=new Set(),lastFrame=0,local=null,privateHint='',lastServiceOptions=[];
 const canvas=$('board-canvas'),ctx=canvas.getContext('2d'),vp=$('board-viewport');
 const sprite=document.createElement('canvas');sprite.width=FRAME_W;sprite.height=FRAME_H;const spriteCtx=sprite.getContext('2d');
 const tokenEditor=$('token-editor');for(const c of CONDITIONS){const option=document.createElement('option');option.value=c;option.textContent=c;$('token-condition').append(option)}
 const tell=(s,error=false)=>{$('board-hint').textContent=s;if(error)sound('error')};
 const request=(event,data,done)=>socket.timeout(7000).emit(event,data,(err,r)=>{if(err||r?.error){tell(r?.error||'Connection timeout',true);done?.(null);return}done?.(r)});
 const update=(data,done)=>request('board-update',data,done);
 const encounters=setupEncounters(socket,getSelf,show);
 $('dm-encounter-open').onclick=()=>{$('dm-party-panel').hidden=true;encounters.openEditor()};$('board-encounter-open').onclick=()=>encounters.openEditor();
 function dropdown(){const p=$('dm-dropdown');p.hidden=!p.hidden;$('dm-menu').setAttribute('aria-expanded',String(!p.hidden))}
 function hideCampaignInvite(){ $('campaign-code').hidden=true;$('campaign-copy').hidden=true;$('campaign-invite').setAttribute('aria-expanded','false') }
 $('dm-menu').onclick=()=>{dropdown();hideCampaignInvite()};
 $('campaign-invite').onclick=()=>{const open=$('campaign-code').hidden;if(!state.campaign?.code||!dm)return;$('campaign-code').hidden=$('campaign-copy').hidden=!open;$('campaign-invite').setAttribute('aria-expanded',String(open))};
 async function copyCampaignCode(button){const value=state.campaign?.code;if(!dm||state.campaign?.role!=='host'||!value)return;try{await navigator.clipboard.writeText(value);button.textContent='Copied!';sound('join');setTimeout(()=>{button.textContent='Copy join code'},1500)}catch{const box=$('campaign-code');if(button.id==='board-copy-code'){tell('Join code: '+value+' (Menu → Campaign account to select it)');return}const selection=getSelection(),range=document.createRange();range.selectNodeContents(box);selection.removeAllRanges();selection.addRange(range);button.textContent='Select & copy';setTimeout(()=>{button.textContent='Copy join code'},2000)}}
 for(const id of ['campaign-copy','board-copy-code'])$(id).onclick=()=>copyCampaignCode($(id));
 document.addEventListener('click',e=>{if(!e.target.closest('#dm-dropdown,#dm-menu')){$('dm-dropdown').hidden=true;$('dm-menu').setAttribute('aria-expanded','false')}});
 $('dm-login').onclick=()=>{$('dm-dropdown').hidden=true;if(dm)show();else tell('Only the campaign host can open DM tools.',true)};
 $('dm-close').onclick=()=>{$('dm-auth').hidden=true;$('dm-password').value=''};
 $('dm-form').onsubmit=e=>{e.preventDefault();$('dm-message').textContent='Checking…';const password=$('dm-password').value;$('dm-password').value='';socket.timeout(6000).emit('dm-auth',{password},(err,r)=>{if(err||!r?.ok){$('dm-message').textContent=r?.error||'Unable to connect';sound('error');return}dm=true;$('dm-auth').hidden=true;$('dm-login').textContent='Dungeon Master tools';$('board-open').hidden=false;sound('join');show()})};
 $('board-open').onclick=()=>{$('dm-dropdown').hidden=true;show()};
 $('board-close').onclick=()=>hide();
 function show(){if(open)return;open=true;$('board-shell').hidden=false;$('board-tools').hidden=!dm;$('board-explore').hidden=!state.active||!getSelf();$('board-title').textContent=dm?'Dungeon Master table':'The campaign table';$('board-explore').textContent='Explore map';document.body.dataset.board='true';socket.timeout(4000).emit('board-open',{},(e,r)=>{if(!e&&r)receive(r)});resize();frame=requestAnimationFrame(render)}
 function hide(){open=false;exploring=false;effects=[];keys.clear();socket.emit('board-leave');$('board-shell').hidden=true;document.body.dataset.board='false';cancelAnimationFrame(frame)}
 $('board-explore').onclick=()=>{if(exploring){exploring=false;socket.emit('board-leave');$('board-explore').textContent='Explore map';tell('Map view');combatControls();return}request('board-enter',{},r=>{if(r){exploring=true;tool='select';$('board-explore').textContent='Exit exploration';tell('WASD or arrow keys move. Click near a door or resident to interact.');canvas.focus();combatControls()}})};
 let attackPending=false,attackKey='',abilityKey='',effects=[];const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function combatControls(){
  const a=state.objects.find(o=>o.type==='token'&&o.id===state.activeTurn&&(dm||o.ownerId===getSelf()));
  const all=state.characterActions?.[a?.ownerId]||[],action=$('combat-ability');const abilityListKey=JSON.stringify([a?.id,all]);
  if(abilityListKey!==abilityKey){const previous=action.value;action.replaceChildren(new Option('Equipped weapon',''));for(const q of all)action.add(new Option(q.name+' · '+q.count+'d'+q.sides,q.id));if(all.some(q=>q.id===previous))action.value=previous;abilityKey=abilityListKey}
  const chosen=all.find(q=>q.id===action.value),healing=chosen?.type==='heal';
  const targets=state.objects.filter(o=>(state.encounter?.phase!=='active'||state.encounter.participants.includes(o.id))&&o.type==='token'&&(healing||o.id!==a?.id)&&(dm||!o.hidden)&&(healing||o.hp!==0));
  const section=$('combat-action'),hidden=!open||exploring||!state.active||!state.round||!a;
  if(section.hidden!==hidden){section.hidden=hidden;if(open)requestAnimationFrame(resize)}
  if(hidden)return;
  const spent=(a.attackRound||0)>=state.round,unavailable=a.hp===0||['Incapacitated','Paralyzed','Petrified','Stunned','Unconscious'].includes(a.condition);
  $('combat-actor').textContent=(a.label||'Token')+(spent?' · '+(a.lastAction==='dash'?'Dashed':a.lastAction==='dodge'?'Dodging':a.lastAction==='heal'?'Healed':'Action used'):unavailable?' · Cannot act':' · Action ready');
  const key=JSON.stringify(targets.map(o=>[o.id,o.label,o.ac]));
  if(key!==attackKey){const select=$('combat-target'),previous=select.value;select.replaceChildren(new Option('Choose a target',''));for(const o of targets)select.append(new Option((o.label||'Token')+' · AC '+(o.ac??10),o.id));if(targets.some(o=>o.id===previous))select.value=previous;attackKey=key}
  action.disabled=spent||unavailable||attackPending;action.title=chosen?chosen.description+' · '+chosen.count+'d'+chosen.sides+' '+chosen.damageType+' · '+chosen.range+' ft':'Attack using equipped weapon';$('combat-attack').textContent=healing?'Roll healing':'Roll attack';
  $('combat-target').disabled=spent||unavailable||attackPending;
  $('combat-attack').disabled=spent||unavailable||attackPending||!$('combat-target').value;
  $('combat-dash').disabled=$('combat-dodge').disabled=spent||unavailable||attackPending;
 }
 for(const action of ['dash','dodge'])$('combat-'+action).onclick=()=>{if(attackPending)return;attackPending=true;combatControls();request('board-action',{id:state.activeTurn,action},()=>{attackPending=false;combatControls()})};
 function addEffect(id,kind,amount){if(!open||exploring)return;effects.push({id,kind,amount,at:performance.now()});if(effects.length>24)effects.shift()}
 function logCombat(text,cls){const line=document.createElement('div');line.className='combat-result '+cls;line.textContent=text;$('board-roll-log').prepend(line);while($('board-roll-log').children.length>12)$('board-roll-log').lastChild.remove()}
 socket.on('board-action-result',r=>{logCombat(r.name+' · '+(r.action==='dash'?'Dash: extra movement':'Dodge: incoming attacks have disadvantage'),'action');addEffect(r.id,r.action);sound(r.action==='dash'?'dash':'dodge')});
 $('combat-target').onchange=$('combat-ability').onchange=combatControls;
 $('combat-attack').onclick=()=>{if(attackPending||!$('combat-target').value)return;attackPending=true;combatControls();request('board-attack',{attackerId:state.activeTurn,targetId:$('combat-target').value,abilityId:$('combat-ability').value||null},()=>{attackPending=false;combatControls()})};
 socket.on('board-attack-result',r=>{
  if(r.kind==='heal'){logCombat(r.attack+' → '+r.target+' · '+r.weapon+' · ['+r.damageDice.join(', ')+'] · +'+r.healing+' HP · '+r.remaining+' HP','action');addEffect(r.targetId,'heal',r.healing);sound('join');return}
  logCombat(r.attack+' → '+r.target+' · '+r.weapon+' · '+(r.critical?'CRITICAL':r.hit?'Hit':'Miss')+' · d20 ['+r.rolls.join(', ')+'] '+(r.bonus>=0?'+':'')+r.bonus+' = '+r.total+' vs AC '+r.ac+(r.hit?' · '+r.damage+' '+(r.damageType||'damage')+' · '+r.remaining+' HP':''),r.critical?'critical':r.hit?'hit':'miss');
  addEffect(r.targetId,r.critical?'critical':r.hit?'hit':'miss',r.damage);sound(r.critical?'critical':r.hit?'impact':'miss')
 });
 function receive(s){const oldPrice=state.priceMultiplier||1;const was=state.active;state=s;
 if(typeof s.dm==='boolean'){dm=s.dm;$('dm-login').hidden=!dm;$('dm-login').textContent='Dungeon Master tools';if(open)$('board-tools').hidden=!dm}
 if(s.campaign){$('campaign-badge').hidden=false;$('campaign-label').textContent=s.campaign.name||'Your campaign';const host=s.dm&&s.campaign.role==='host'&&/^[A-Z2-9]{8}$/.test(s.campaign.code||'');const text=host?'Join code: '+s.campaign.code:'';if($('campaign-code').textContent!==text||!host)hideCampaignInvite();$('campaign-code').textContent=text;$('campaign-invite').hidden=$('board-copy-code').hidden=!host;}if(oldPrice!==(state.priceMultiplier||1)&&lastServiceOptions.length&&!$('board-services').hidden)showServices(lastServiceOptions);if(!state.objects)state.objects=[];$('board-open').hidden=!(dm||s.active);$('board-explore').hidden=!s.active||!getSelf();$('board-share').textContent=s.active?'Close map to players':'Open map to players';$('board-grid').value=s.grid||24;if(dm&&typeof s.notes==='string'&&document.activeElement!==$('map-notes'))$('map-notes').value=s.notes;
 encounters.receive(s.encounter,typeof s.dm==='boolean'?s.dm:dm);
 const encounterBusy=['joining','active'].includes(s.encounter?.phase);
 for(const id of ['board-clear','board-share','board-generate','board-delete','board-init','assign-token'])$(id).disabled=encounterBusy;

 if(!s.active&&!dm&&open)hide();if(s.active&&!was&&!dm&&getSelf())tell('The DM opened a battle map. Use Menu → Open battle map.');if(selected&&!s.objects.some(o=>o.id===selected))selected=null;
 const active=s.activeTurn,round=s.round||0,order=s.turns||[];
 const tracker=$('turn-tracker'),nextHidden=!order.length&&!round;
 if(tracker.hidden!==nextHidden){tracker.hidden=nextHidden;if(open)requestAnimationFrame(resize)}
 $('turn-round').textContent=round?'Round '+round:'Initiative';
 $('turn-next').textContent=round?'Next turn':'Start combat';
 $('turn-next').disabled=!order.length||s.encounter?.phase==='joining';$('turn-reset').disabled=!round||s.encounter?.phase==='active';
 $('turn-prev').disabled=!round||(round===1&&order[0]?.id===active);
 $('turn-list').replaceChildren();for(const t of order){const row=document.createElement('div');row.className='initiative-chip';row.classList.toggle('current',t.id===active);if(t.id===active)row.setAttribute('aria-current','step');row.textContent=(state.objects.find(o=>o.id===t.id)?.label||'Token')+' · '+t.initiative;$('turn-list').append(row)}
 const own=state.objects.find(o=>o.type==='token'&&!o.hidden&&o.ownerId===getSelf());if(!dm&&own&&open&&!exploring&&s.active){const turn=round?(active===own.id?'Your turn · '+remainingMovement(own,round)+' ft remaining':'Waiting for your turn'):'Drag your token to move';tell(turn)}
 if(dm&&selected&&!s.objects.some(o=>o.id===selected))selected=null;if(!selected)tokenEditor.hidden=true;
 combatControls();
 if(round&&!active){const row=document.createElement('div');row.className='initiative-chip';row.textContent='Waiting for the DM';$('turn-list').append(row)}
 }
 socket.on('board-state',receive);socket.on('board-explorers',p=>{people=p;local=people.find(v=>v.id===getSelf())||null});socket.on('board-map',url=>{if(!url){map=null;resize();return}const i=new Image();i.onload=()=>{map=i;resize()};i.src=url});socket.on('board-roll',r=>{const report=()=>{const p=document.createElement('div');p.textContent=(r.private?'Private · ':'')+r.dice.length+'d'+r.sides+' ['+r.dice.join(', ')+'] '+(r.modifier>=0?'+':'')+r.modifier+' = '+r.total;$('board-roll-log').prepend(p);while($('board-roll-log').children.length>12)$('board-roll-log').lastChild.remove();};if(r.suspenseful&&!reduceMotion)setTimeout(report,2500);else report()});
 socket.on('disconnect',()=>{dm=false;hide();$('dm-login').hidden=true;hideCampaignInvite();$('campaign-invite').hidden=$('board-copy-code').hidden=true;$('campaign-code').textContent='';$('campaign-badge').hidden=true;$('dm-login').textContent='Dungeon Master';$('board-open').hidden=true});
 async function analyze(f,known=false){if(!f)return;$('map-analysis').textContent='Analyzing terrain…';try{upload=await prepareUpload(f);if(known)upload.buildings=BUILDINGS.map(b=>({label:b.name,x:b.x/COLS,y:b.y/ROWS,x2:(b.x+b.w)/COLS,y2:(b.y+b.h)/ROWS}));$('map-analysis').textContent=upload.buildings.length+' candidate buildings detected. Generate the interactive map, then refine missed buildings if needed.';sound('choose')}catch(e){upload=null;$('map-analysis').textContent=e.message;sound('error')}}
 $('board-upload').onchange=()=>analyze($('board-upload').files?.[0]);
 $('board-sample').onclick=()=>{const c=document.createElement('canvas');c.width=640;c.height=480;paintZone(c.getContext('2d'),'emberhaven');c.toBlob(blob=>{if(blob)analyze(new File([blob],'emberhaven.jpg',{type:'image/jpeg'}),true)},'image/jpeg',.95)};
 $('board-generate').onclick=()=>{if(!upload)return tell('Choose a map image first.',true);const names=$('map-names').value.split(/[,\n]+/).map(x=>x.trim()).filter(Boolean).slice(0,30);if(!names.length)names.push('Rowan','Mara','Aldric');update({action:'build-map',image:upload.image,buildings:upload.buildings,blocks:upload.blocks,names,notes:$('map-notes').value},r=>{if(r){sound('travel');tell('Interactive terrain generated: '+upload.buildings.length+' proposed buildings, '+names.length+' residents. Review the marked entrances.')}})};
 $('map-notes').onchange=()=>{if(dm)update({action:'notes',notes:$('map-notes').value})};
 $('board-share').onclick=()=>update({action:'active',value:!state.active});
 $('board-grid').onchange=()=>update({action:'grid',value:Number($('board-grid').value)});
 $('board-clear').onclick=()=>{if(!state.objects.length)return;const b=$('board-clear');if(b.dataset.confirm==='yes'){update({action:'clear'});b.textContent='Clear objects';b.dataset.confirm='';return}b.dataset.confirm='yes';b.textContent='Click again to clear';setTimeout(()=>{b.dataset.confirm='';b.textContent='Clear objects'},3000)};
 function editToken(){
  const o=state.objects.find(o=>o.id===selected&&o.type==='token');tokenEditor.hidden=!dm||!o;if(!o||!dm)return;
  const select=$('token-owner');select.replaceChildren(new Option('DM only',''));
  for(const p of state.roster||[])select.append(new Option(p.name+' · Lv. '+p.level+' '+p.className,p.id));
  if(o.ownerId&&!Array.from(select.options).some(p=>p.value===o.ownerId))select.append(new Option('Assigned character (offline)',o.ownerId));
  select.value=o.ownerId||'';
  $('token-hp').value=o.hp??10;$('token-maxhp').value=o.maxHp??10;$('token-ac').value=o.ac??10;$('token-speed').value=o.speed??30;$('token-condition').value=o.condition||'None';$('npc-attack-editor').hidden=!!o.ownerId;$('attack-bonus').value=o.attackBonus??3;$('attack-die').value=o.attackDie??6;$('attack-damage').value=o.attackDamage??1;$('attack-range').value=o.attackRange??5;
 }
 $('refresh-roster').onclick=()=>request('board-open',{},r=>{if(r){receive(r);editToken()}});
 $('assign-token').onclick=()=>{if(selected)update({action:'assign-token',id:selected,ownerId:$('token-owner').value||null},r=>{if(r){sound('join');const updated=state.objects.find(o=>o.id===selected);if(updated)$('board-label').value=updated.label;tell('Token controller updated.')}})};
 $('save-token-attack').onclick=()=>{if(selected)update({action:'token-attack-config',id:selected,bonus:Number($('attack-bonus').value),die:Number($('attack-die').value),damage:Number($('attack-damage').value),range:Number($('attack-range').value)},r=>{if(r){sound('choose');tell('Attack saved.')}})};
 $('save-token-stats').onclick=()=>{if(selected)update({action:'token-stats',id:selected,hp:Number($('token-hp').value),maxHp:Number($('token-maxhp').value),ac:Number($('token-ac').value),speed:Number($('token-speed').value),condition:$('token-condition').value},r=>{if(r){sound('choose');tell('Token statistics saved.')}})};
 $('board-delete').onclick=()=>{if(selected){update({action:'delete',id:selected});selected=null;editToken()}};
 $('board-save-object').onclick=()=>{const o=state.objects.find(o=>o.id===selected);if(o)update({action:'upsert',object:{...o,label:$('board-label').value,color:$('board-color').value,hidden:$('board-private').checked}})};
 for(const [id,step] of [['turn-prev','previous'],['turn-next','next'],['turn-reset','reset']])$(id).onclick=()=>update({action:'turn-step',step},r=>{if(r)sound('choose')});
 $('board-init').onclick=()=>{if(selected&&state.objects.some(o=>o.id===selected&&['npc','token'].includes(o.type)))update({action:'turns',turns:[...(state.turns||[]).filter(t=>t.id!==selected),{id:selected,initiative:Number($('initiative').value)}]})};
 $('dice-roll').onclick=()=>request('board-roll',{sides:Number($('dice-sides').value),count:Number($('dice-count').value),modifier:Number($('dice-mod').value),private:$('dice-private').checked});
 document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{tool=b.dataset.tool;document.querySelectorAll('[data-tool]').forEach(x=>x.classList.toggle('active',x===b));measurement=null;canvas.focus();tell(tool==='building'?'Drag a rectangle around a building; an entrance appears on its lower edge.':tool==='wall'?'Drag a rectangle over impassable terrain.':tool==='select'?'Click and drag an object to reposition it.': 'Click or drag on the map.')});
 const resize=()=>{const w=map?.naturalWidth||1000,h=map?.naturalHeight||700;canvas.width=w;canvas.height=h;const scale=Math.min((vp.clientWidth||800)/w,(vp.clientHeight||500)/h)*zoom;canvas.style.width=Math.max(200,w*scale)+'px';canvas.style.height=Math.max(140,h*scale)+'px'};
 $('board-zoom-out').onclick=()=>{zoom=Math.max(.5,zoom/1.25);resize()};$('board-zoom-in').onclick=()=>{zoom=Math.min(4,zoom*1.25);resize()};window.addEventListener('resize',()=>{if(open)resize()});
 const pos=e=>{const b=canvas.getBoundingClientRect();return{x:clamp((e.clientX-b.left)/b.width),y:clamp((e.clientY-b.top)/b.height)}};
 const snap=p=>{const n=state.grid||24;return{x:clamp(Math.round(p.x*n)/n),y:clamp(Math.round(p.y*n)/n)}};
 const rectTypes=['rect','line','fog','building','wall'];
 const hit=(p,o)=>o.type==='token'?(Math.abs(p.x-o.x)<.044&&p.y>=o.y-.09&&p.y<=o.y+.035):rectTypes.includes(o.type)?p.x>=Math.min(o.x,o.x2)-.012&&p.x<=Math.max(o.x,o.x2)+.012&&p.y>=Math.min(o.y,o.y2)-.012&&p.y<=Math.max(o.y,o.y2)+.012:Math.hypot(p.x-o.x,p.y-o.y)<Math.max(.022,o.size||.05);
 const object=(p,q)=>({id:crypto.randomUUID().replaceAll('-',''),type:tool,...p,label:$('board-label').value||({token:'Adventurer',marker:'Pin',building:'Building',npc:'Resident',text:'Note'}[tool]||''),color:$('board-color').value,hidden:$('board-private').checked,size:tool==='npc'?.036:.05,...(rectTypes.includes(tool)?{x2:q.x,y2:q.y}:{})});
 canvas.addEventListener('pointerdown',e=>{if(!open)return;const p=pos(e);canvas.setPointerCapture(e.pointerId);canvas.focus();if(exploring){const b=state.objects.find(o=>o.type==='building'&&hit(p,o));if(b){request('board-door',{id:b.id},r=>{if(r)sound('travel')});return}const n=state.objects.find(o=>o.type==='npc'&&hit(p,o));if(n){request('board-npc',{id:n.id},r=>{if(r)tell(r.message)});return}return}
 if(!dm){const own=[...state.objects].reverse().find(o=>o.type==='token'&&!o.hidden&&o.ownerId===getSelf()&&hit(p,o));if(own){if(state.round&&state.activeTurn!==own.id){tell('Wait for your turn.',true);return}drag={start:p,end:p,o:{...own},owned:true};return}}
 if(tool==='pan'||!dm){drag={pan:true,x:e.clientX,y:e.clientY,left:vp.scrollLeft,top:vp.scrollTop};return}
 if(tool==='select'){const o=[...state.objects].reverse().find(o=>hit(p,o));selected=o?.id||null;if(o){$('board-label').value=o.label||'';$('board-color').value=o.color||'gold';$('board-private').checked=!!o.hidden;drag={start:p,end:p,o:{...o}}}editToken();return}
 drag={start:p,end:p};});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;if(drag.pan){vp.scrollLeft=drag.left-(e.clientX-drag.x);vp.scrollTop=drag.top-(e.clientY-drag.y);return}drag.end=pos(e)});
 canvas.addEventListener('pointerup',e=>{if(!drag)return;const d=drag;drag=null;if(d.pan)return;const p=d.start,q=pos(e);if(tool==='measure'){measurement={p,q};tell('Distance: '+Math.round(Math.hypot(q.x-p.x,q.y-p.y)*(state.grid||24)*5)+' ft');return}
 if(d.o){const dx=q.x-p.x,dy=q.y-p.y;if(Math.hypot(dx,dy)<.004)return;if(d.owned){const dest=snap({x:clamp(d.o.x+dx),y:clamp(d.o.y+dy)});request('board-token-move',{id:d.o.id,...dest},r=>{if(r)sound('choose')});return}const o={...d.o,x:clamp(d.o.x+dx),y:clamp(d.o.y+dy)};if(rectTypes.includes(o.type)){o.x2=clamp(d.o.x2+dx);o.y2=clamp(d.o.y2+dy)}update({action:'upsert',object:o});return}
 let a=e.shiftKey?snap(p):p,b=e.shiftKey?snap(q):q;if(rectTypes.includes(tool)&&tool!=='line'){[a,b]=[{x:Math.min(a.x,b.x),y:Math.min(a.y,b.y)},{x:Math.max(a.x,b.x),y:Math.max(a.y,b.y)}];if(b.x-a.x<.012||b.y-a.y<.012)return}
 if(dm&&['token','marker','text','npc',...rectTypes].includes(tool)){const o=object(a,b);selected=o.id;update({action:'upsert',object:o},r=>{if(r)editToken()})}});
 canvas.addEventListener('pointercancel',()=>{drag=null});
 document.addEventListener('keydown',e=>{if(!open||encounters.isOpen()||!$('settings-panel').hidden||e.target.matches('input,textarea,select')||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;if(e.key==='Escape'){hide();return}if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase())){e.preventDefault();keys.add(e.key.toLowerCase())}if(!e.repeat&&isBinding(e,'interact')&&exploring){e.preventDefault();if(local?.inside){request('board-door',{},r=>{if(r)sound('travel')})}else{const b=nearestDoor();if(b)request('board-door',{id:b.id},r=>{if(r)sound('travel')})}}});
 document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
 function showServices(options){lastServiceOptions=options||[];const multiplier=validPriceMultiplier(state.priceMultiplier)?state.priceMultiplier:1,taxFactor=window.realmTaxFactor?.()||1;const box=$('board-services');box.replaceChildren();if(!options?.length){box.hidden=true;return}box.hidden=false;const taxNote=window.realmTaxNote?.();if(taxNote){const tax=document.createElement('p');tax.className='merchant-tax';tax.dataset.taxNote='';tax.textContent=taxNote;box.append(tax)}const balance=document.createElement('div');balance.id='board-service-gold';balance.className='merchant-wallet';balance.append(itemLabel('gold','Your gold: '+(window.realmGold?.()||0)+' GP'));box.append(balance);for(const o of options){const row=document.createElement('div');row.className='item-row board-service-row';row.append(itemDisclosure(serviceIcon(o.id),o.name,'board-service:'+o.id,serviceDetails(o)));const b=document.createElement('button');const price=marketPrice(o.price,multiplier,taxFactor);b.textContent=price?price+' GP':'Use';b.onclick=()=>request('board-service',{id:o.id,priceMultiplier:multiplier,taxFactor},r=>{if(r){tell(r.message);sound('join');if(r.profile)window.refreshProfile?.(r.profile);showServices(options)}});row.append(b);box.append(row)}
 if(options.some(o=>o.id==='buy-ration')){
  for(const [key,n] of Object.entries(window.realmInventory?.()||{})){const base=sellPrice(key);if(base===null)continue;const price=marketPrice(base,multiplier);const row=document.createElement('div');row.className='item-row board-service-row';row.append(itemDisclosure(key,(ITEMS[key]?.name||gearInfo(key)?.name||key)+' × '+n,'board-sell'));const b=document.createElement('button');b.textContent='Sell · '+price+' GP';b.onclick=()=>request('board-service',{id:'sell:'+key,priceMultiplier:multiplier,taxFactor},r=>{if(r){tell(r.message);if(r.profile)window.refreshProfile?.(r.profile);showServices(options)}});row.append(b);box.append(row)}
 }}
 function nearestDoor(){return local&&state.objects.filter(o=>o.type==='building'&&!o.hidden).find(b=>Math.hypot(local.x-(b.x+b.x2)/2,local.y-Math.max(b.y,b.y2))<.07)}
 $('board-door').onclick=()=>{const b=nearestDoor();if(local?.inside||b)request('board-door',{id:b?.id},r=>{if(r)sound('travel')})};
 $('board-talk').onclick=()=>{const n=local&&state.objects.find(o=>o.type==='npc'&&!o.hidden&&Math.hypot(local.x-o.x,local.y-o.y)<.12);request('board-npc',{id:n?.id},r=>{if(r){tell(r.message);showServices(r.options)}})};
 function character(p,label=true,t=0){const w=canvas.width,h=canvas.height,x=p.x*w,y=p.y*h,sz=Math.min(w,h)*.075;const r=RACES[p.race]||RACES[0];spriteCtx.clearRect(0,0,FRAME_W,FRAME_H);const dir=p.facing==='left'||p.facing==='right'?'side':p.facing||'down';const step=Math.floor(t/(p.moving&&(!p.at||Date.now()-p.at<350)?120:550))%4,idle=!p.moving||!!p.at&&Date.now()-p.at>=350;drawCharacter(spriteCtx,r,dir,step,0,idle);drawEquipment(spriteCtx,p.equipment,dir,step,0,idle);ctx.fillStyle='#10221f80';ctx.fillRect(x-sz*.22,y-2,sz*.44,sz*.13);ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,x-sz/2,y-sz,sz,sz*FRAME_H/FRAME_W);if(label){ctx.fillStyle='#fff0c8';ctx.font='bold '+Math.max(12,w*.014)+'px monospace';ctx.textAlign='center';ctx.strokeStyle='#152820';ctx.lineWidth=3;ctx.strokeText(p.name||p.label||'',x,y-sz-5);ctx.fillText(p.name||p.label||'',x,y-sz-5)}}
 function draw(o,dim=false){if(o.type==='wall'&&(!dm||exploring))return;const w=canvas.width,h=canvas.height,x=o.x*w,y=o.y*h,col=colors[o.color]||colors.gold;ctx.save();ctx.globalAlpha=dim?.55:o.hidden?.55:1;ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=Math.max(2,w*.0025);
 if(o.type==='token'){const r=(o.size||.05)*Math.min(w,h)/2;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle='#243b30';ctx.fill();ctx.stroke();ctx.save();if(o.hp===0){ctx.globalAlpha*=.40;ctx.filter='grayscale(1)'}character({...o,name:o.label,facing:'down',race:o.race??2},true,performance.now());ctx.restore();
 if(o.ownerId===getSelf()){ctx.strokeStyle='#85e8bb';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,r+5,0,Math.PI*2);ctx.stroke()}
 if(state.activeTurn===o.id){ctx.strokeStyle='#ffe19b';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,r+9,0,Math.PI*2);ctx.stroke()}
 if(state.round&&o.dashRound===state.round){ctx.strokeStyle='#8cdcc5';ctx.lineWidth=2;ctx.setLineDash([3,4]);ctx.beginPath();ctx.arc(x,y,r+13,0,Math.PI*2);ctx.stroke();ctx.setLineDash([])}
 if(state.round&&o.dodgeRound===state.round){ctx.strokeStyle='#b7e5ec';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r+13,0,Math.PI*2);ctx.stroke()}
 if(o.maxHp){const bw=Math.max(30,r*2.3),by=y+12;ctx.fillStyle='#162820';ctx.fillRect(x-bw/2,by,bw,6);ctx.fillStyle=o.hp===0?'#8d9b96':'#76ca86';ctx.fillRect(x-bw/2,by,bw*o.hp/o.maxHp,6);ctx.fillStyle='#fff0d6';ctx.font='bold '+Math.max(11,w*.011)+'px monospace';ctx.textAlign='center';ctx.fillText(o.hp+'/'+o.maxHp+' · AC '+o.ac,x,by+19);if(o.condition&&o.condition!=='None')ctx.fillText(o.condition,x,by+32)}
 }
 else if(o.type==='npc'){character({...boardNpcPosition(o,state.objects),name:o.label,race:6},false,performance.now());}
 else if(o.type==='marker'){ctx.beginPath();ctx.moveTo(x,y-12);ctx.lineTo(x+10,y);ctx.lineTo(x,y+12);ctx.lineTo(x-10,y);ctx.closePath();ctx.fill();ctx.strokeStyle='#1b3027';ctx.stroke()}
 else if(o.type==='text'){ctx.font='bold '+Math.max(13,w*.018)+'px monospace';ctx.textAlign='left';ctx.lineWidth=4;ctx.strokeStyle='#172a25';ctx.strokeText(o.label,x,y);ctx.fillText(o.label,x,y)}
 else if(o.type==='line'){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(o.x2*w,o.y2*h);ctx.stroke()}
 else if(rectTypes.includes(o.type)){const xx=o.x2*w,yy=o.y2*h;ctx.fillStyle=o.type==='fog'?(dm?'#101b1d99':'#101b1d'):o.type==='wall'?'#9e504a33':o.type==='building'?'#d6b36a26':col+'35';ctx.fillRect(x,y,xx-x,yy-y);if(dm||o.type==='rect'){ctx.strokeRect(x,y,xx-x,yy-y)}if(o.type==='building'){const bx=(x+xx)/2,by=yy;ctx.fillStyle='#e8bb71';ctx.fillRect(bx-6,by-4,12,8);ctx.fillStyle='#fff1cc';ctx.font='bold '+Math.max(10,w*.012)+'px monospace';ctx.textAlign='center';ctx.strokeStyle='#233a2d';ctx.strokeText(o.label,bx,by+15);ctx.fillText(o.label,bx,by+15)}}
 if(selected===o.id&&dm){ctx.strokeStyle='#fff0c8';ctx.setLineDash([5,5]);ctx.strokeRect(x-11,y-11,rectTypes.includes(o.type)?(o.x2-o.x)*w+22:22,rectTypes.includes(o.type)?(o.y2-o.y)*h+22:22)}ctx.restore()}
 function room(b){const w=canvas.width,h=canvas.height;ctx.fillStyle='#1b3029';ctx.fillRect(0,0,w,h);ctx.fillStyle='#a88a62';ctx.fillRect(w*.08,h*.08,w*.84,h*.84);for(let y=h*.08;y<h*.92;y+=h*.028){ctx.fillStyle='#776547';ctx.fillRect(w*.08,y,w*.84,2)}ctx.fillStyle='#724c37';ctx.fillRect(w*.1,h*.1,w*.8,h*.11);ctx.fillStyle='#a95d49';ctx.fillRect(w*.42,h*.23,w*.16,h*.58);for(const x of [.17,.72])for(const y of [.33,.63]){ctx.fillStyle='#604b38';ctx.fillRect(x*w,y*h,.11*w,.13*h);ctx.fillStyle='#c9a66c';ctx.fillRect(x*w+4,y*h+4,.11*w-8,8)}ctx.fillStyle='#e2bb77';ctx.fillRect(.44*w,.90*h,.12*w,5);ctx.font='bold '+Math.max(14,w*.02)+'px monospace';ctx.textAlign='center';ctx.fillText(b?.label||'Interior',w*.5,h*.16);character({x:.5,y:.28,race:5,facing:'down'},false,performance.now())}
 function drawCombatEffects(t){
  effects=effects.filter(e=>t-e.at<1200);
  for(const e of effects){const o=state.objects.find(x=>x.id===e.id);if(!o)continue;const w=canvas.width,h=canvas.height,x=o.x*w,y=o.y*h-Math.min(w,h)*.055,age=Math.max(0,t-e.at),p=age/1200,kind=e.kind;
   const color={critical:'#ffe18e',hit:'#ff937c',miss:'#c5d8cb',dash:'#8ddfc6',dodge:'#a6e8ff',heal:'#b4f3ad'}[kind]||'#fff0c8';
   const label=kind==='critical'?'CRIT −'+e.amount:kind==='hit'?'−'+e.amount:kind==='miss'?'MISS':kind==='heal'?'+'+e.amount+' HP':kind.toUpperCase();
   ctx.save();ctx.globalAlpha=1-p;ctx.fillStyle=color;ctx.strokeStyle='#10221f';ctx.lineWidth=3;ctx.font='bold '+Math.max(16,w*.019)+'px monospace';ctx.textAlign='center';const yy=y-(reduceMotion?18:18+p*42);ctx.strokeText(label,x,yy);ctx.fillText(label,x,yy);
   if(!reduceMotion&&age<650){const q=age/650,n=kind==='critical'?14:8;ctx.globalAlpha=(1-q)*.9;for(let i=0;i<n;i++){const angle=i*Math.PI*2/n+0.2;const radius=12+q*(kind==='critical'?55:36);ctx.fillRect(x+Math.cos(angle)*radius,y+Math.sin(angle)*radius,kind==='critical'?5:3,kind==='critical'?5:3)}}
   ctx.restore()
  }
 }
 function render(t){if(!open)return;const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);const inside=exploring&&local?.inside;
 if(inside)room(state.objects.find(o=>o.id===inside));else{ctx.fillStyle='#29473b';ctx.fillRect(0,0,w,h);if(map){ctx.imageSmoothingEnabled=false;ctx.drawImage(map,0,0,w,h)}
 if((dm||state.round)&&!exploring){ctx.strokeStyle='#e8debc28';ctx.lineWidth=1;const n=state.grid||24;ctx.beginPath();for(let i=1;i<n;i++){ctx.moveTo(i*w/n,0);ctx.lineTo(i*w/n,h);ctx.moveTo(0,i*h/n);ctx.lineTo(w,i*h/n)}ctx.stroke()}
 for(const o of state.objects)if(o.type!=='fog'){if(drag?.owned&&drag.o?.id===o.id){const dest=snap({x:clamp(o.x+drag.end.x-drag.start.x),y:clamp(o.y+drag.end.y-drag.start.y)});draw({...o,...dest},true)}else draw(o)}if(drag&&!drag.pan&&dm&&!exploring&&!drag.o&&rectTypes.includes(tool))draw({...object(drag.start,drag.end),id:'draft'},true);
 }
 for(const p of people)if((p.inside||null)===(inside||null))character(p,true,t);
 if(!inside){if(!exploring)drawCombatEffects(t);for(const o of state.objects)if(o.type==='fog')draw(o);if(measurement){ctx.strokeStyle='#f3d8a0';ctx.beginPath();ctx.moveTo(measurement.p.x*w,measurement.p.y*h);ctx.lineTo(measurement.q.x*w,measurement.q.y*h);ctx.stroke()}}
 if(!inside&&!reduceMotion){const weather=document.body.dataset.weather,intensity=Number(document.body.dataset.weatherIntensity||0)/100;if(weather&&weather!=='clear'&&intensity>0){
 const count=Math.round((weather==='mist'?14:weather==='snow'?45:100)*intensity),speed=weather==='storm'?.18:weather==='rain'?.12:weather==='snow'?.023:.006;
 for(let i=0;i<count;i++){const x=(i*137+t*speed*.36+Math.sin(t*.001+i)*4+w)%w,y=(i*73+t*speed)%h;ctx.fillStyle=weather==='mist'?'rgba(220,225,207,.06)':weather==='snow'?'rgba(246,245,220,.7)':'rgba(198,219,200,.44)';ctx.fillRect(x,y,weather==='mist'?40:weather==='snow'?3:1.5,weather==='mist'?6:weather==='snow'?3:weather==='storm'?10:6)}
 }}
 // Pixel fireflies and floating particles on every imported map, including empty terrain.
 for(let i=0;i<38;i++){const x=((i*137+t*.013)%w),y=((i*211+Math.sin(i+t*.001)*18)%h+h)%h;ctx.fillStyle='rgba(255,225,142,'+(.14+.35*(1+Math.sin(t*.002+i))/2)+')';ctx.fillRect(x,y,2,2)}
 if(exploring&&local){const dt=Math.min(45,t-(lastFrame||t));const dx=+(keys.has('d')||keys.has('arrowright'))-+(keys.has('a')||keys.has('arrowleft')),dy=+(keys.has('s')||keys.has('arrowdown'))-+(keys.has('w')||keys.has('arrowup'));if((dx||dy)&&t-lastSend>175){const d=.00014*Math.max(150,Math.min(220,t-lastSend))/(Math.hypot(dx,dy)||1);socket.emit('board-walk',{x:clamp(local.x+dx*d),y:clamp(local.y+dy*d),facing:dx?dx>0?'right':'left':dy>0?'down':'up'});lastSend=t}$('board-door').hidden=!(inside||nearestDoor());$('board-door').textContent=inside?'Leave building':'Enter building';$('board-talk').hidden=inside?Math.hypot(local.x-.5,local.y-.28)>.18:!state.objects.some(o=>o.type==='npc'&&Math.hypot(local.x-o.x,local.y-o.y)<.12)}
 else {$('board-door').hidden=true;$('board-talk').hidden=true}if($('board-talk').hidden)$('board-services').hidden=true;lastFrame=t;frame=requestAnimationFrame(render);
 }
 return {refreshPrices(){if(lastServiceOptions.length&&!$('board-services').hidden)showServices(lastServiceOptions)},setJoined(){encounters.refresh();if(state.active)$('board-open').hidden=false;if(open)$('board-explore').hidden=!state.active},isOpen:()=>open,close(){if(open)hide()}};
}
