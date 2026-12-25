import {sound} from './audio.js';
const el=(tag,value)=>{const n=document.createElement(tag);if(value!==undefined)n.textContent=value;return n};
const btn=(name,callback)=>{const n=el('button',name);n.type='button';n.onclick=callback;return n};
const selection=(options,label)=>{const n=el('select');n.setAttribute('aria-label',label);for(const row of options)n.add(new Option(row.name||row.label,row.id));return n};
export function mountPlayablePlacements(box,socket,isCurrent,afterRally){
 const section=el('details'),body=el('div'),status=el('p');section.className='world-preview-box';status.setAttribute('role','status');
 section.append(el('summary','Activate saved quests, bosses and items'),el('p','Activate a travel objective, stage a boss rally, or place a cache with the reward you select. Extra notes remain private. Publish an imported location before using it.'),status,body);box.append(section);
 let busy=false;
 function send(d,then){if(busy)return;busy=true;socket.timeout(8000).emit('dm-world-placement',d,(err,r)=>{busy=false;if(!isCurrent())return;if(err||r?.error){status.textContent=r?.error||'Could not load the placement. Try again.';sound('error');return}then(r)})}
 function editor(r){
  if(!r.liveRows?.length)return;
  const group=el('section');group.className='world-live-manage';group.append(el('h3','Manage live placements'),el('p','Move or pause a cache without granting it twice, or revise a travel quest without resetting completed visits.'));
  for(const data of r.liveRows){
   const card=el('details');card.className='world-live-card';card.append(el('summary',data.name+(data.paused?' · Paused':data.closed?' · Archived':'')));
   group.append(card);
   if(data.closed){card.append(el('p','This quest is archived in Campaign objectives.'));continue}
   const name=el('input');name.value=data.name;name.maxLength=70;name.setAttribute('aria-label','Name for '+data.name);
   const site=selection([{id:'',label:'Choose a playable location'},...r.sites],'Live location for '+data.name);
   site.value=data.siteId||'';card.append(name,site);
   let description,paused;
   if(data.type==='quest'){
    description=el('textarea');description.value=data.description||'';description.maxLength=400;description.rows=3;description.placeholder='Quest briefing for players';description.setAttribute('aria-label','Public quest briefing for '+data.name);card.append(description)
   } else {
    paused=el('input');paused.type='checkbox';paused.checked=data.paused;
    const label=el('label',' Pause this cache');label.prepend(paused);
    card.append(el('p',data.reward+' · '+data.claimed+' claimed'),label)
   }
   const save=btn('Save live placement',()=>{
    if(!name.value.trim()||!site.value){status.textContent='Enter a name and choose a playable location.';return}
    send({action:'edit-live',id:data.id,name:name.value,siteId:site.value,...(paused?{paused:paused.checked}:{description:description.value})},res=>{status.textContent=res.message;sound('join');refresh()})
   });card.append(save)
  }
  body.append(group)
 }
 function refresh(){send({action:'list'},r=>{
  body.replaceChildren();
  editor(r);
  if(!r.rows?.length){if(!r.liveRows?.length)body.append(el('p','Save a placement plan first.'));return}
  for(const row of r.rows){
   const card=el('section');card.className='world-live-card';card.append(el('strong',row.name),el('small',row.kind[0].toUpperCase()+row.kind.slice(1)+' · '+row.location));body.append(card);
   if(row.used){card.remove();continue}
   if(!row.choices.length){card.append(el('p','No matching playable site. Use the exact name or Town / Building. Imported sites must be published first.'));continue}
   const site=selection(row.choices,'Location for '+row.name),pick=row.kind==='quest'?null:selection([{id:'',name:row.kind==='item'?'Choose reward':'Choose creature'},...(row.kind==='item'?r.items:r.enemies)],row.kind==='item'?'Cache reward':'Boss creature');
   if(row.choices.length>1){site.prepend(new Option('Choose matching location',''));site.value=''}
   card.append(site);
   if(pick){const matching=(row.kind==='item'?r.items:r.enemies).find(v=>v.name.toLowerCase()===row.name.toLowerCase());if(matching)pick.value=matching.id;card.append(pick)}
   const briefing=el('textarea');if(row.kind==='quest'){briefing.placeholder='Quest briefing for players (optional)';briefing.maxLength=400;briefing.rows=2;briefing.setAttribute('aria-label','Public quest briefing');card.append(briefing)}
   const include=el('input');if(row.kind==='boss'){include.type='checkbox';const label=el('label',' Include my DM character');label.prepend(include);card.append(label)}
   let armed=false;const title={quest:'Activate quest',boss:'Open boss rally',item:'Place cache'}[row.kind];
   const go=btn(title,()=>{
    if(!site.value){status.textContent='Choose a matching location.';return}
    if(pick&&!pick.value){status.textContent='Choose '+(row.kind==='item'?'a reward.':'a creature.');return}
    if(!armed){armed=true;go.textContent='Confirm '+title.toLowerCase();return}
    send({action:'activate',ref:row.ref,siteId:site.value,item:row.kind==='item'?pick.value:undefined,preset:row.kind==='boss'?pick.value:undefined,includeHost:include.checked,description:row.kind==='quest'?briefing.value:undefined},res=>{status.textContent=res.message;sound('join');if(row.kind==='boss')afterRally?.();else refresh()})
   });
   const reset=()=>{armed=false;go.textContent=title};site.onchange=reset;if(pick)pick.onchange=reset;include.onchange=reset;card.append(go)
  }
 })}
 section.ontoggle=()=>{if(section.open)refresh()};return {refresh}
}
export function setupPlacementCaches(socket,onProfile){
 const hud=el('aside'),status=el('p');hud.className='panel placement-cache-hud';hud.hidden=true;document.body.append(hud);const rows=el('div');status.setAttribute('role','status');hud.append(rows,status);
 let selected=[],busy=false,timer,key='';
 function draw(){
  rows.replaceChildren();hud.hidden=!selected.length&&!status.textContent;
  for(const cache of selected){
   if(!cache.near){rows.append(el('p',cache.name+' · '+cache.direction));continue}
   const b=btn('Open '+cache.name,()=>{
    if(busy)return;busy=true;b.disabled=true;
    socket.timeout(8000).emit('claim-placement-cache',{id:cache.id},(err,r)=>{
     busy=false;if(err||r?.error){status.textContent=r?.error||'Could not open cache.';sound('error')}
     else{status.textContent=r.message;sound('discover');if(r.profile)onProfile?.(r.profile);selected=selected.filter(x=>x.id!==cache.id)}
     clearTimeout(timer);timer=setTimeout(()=>{status.textContent='';draw()},2600);draw()
    })
   });b.disabled=busy;rows.append(b)
  }
 }
 socket.on('board-state',view=>{const next=view?.placementCaches||[],n=JSON.stringify(next);if(n===key)return;key=n;selected=next;draw()});
 socket.on('disconnect',()=>{key='';selected=[];status.textContent='';draw()});
}
