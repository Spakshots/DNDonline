import {sound} from './audio.js';
const $=id=>document.getElementById(id),el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n},btn=(text,fn)=>{const b=el('button',text);b.type='button';b.onclick=fn;return b},field=(text,x)=>{const l=el('label',text);l.append(x);return l};
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);
export function setupCampaignObjectives({socket,onOpen,onClose}){
 const panel=$('dm-objectives-panel'),body=$('dm-objectives-content'),status=$('dm-objectives-status');let host=false,epoch=0,busy=false,mapOrigin=false;
 const rpc=(data,cb)=>socket.timeout(8000).emit('dm-campaign-objectives',data,(err,r)=>{busy=false;if(err||r?.error){status.textContent=r?.error||'Connection timed out. Try again.';sound('error');cb?.(null);return}cb?.(r)});
 function load(seed=null){const t=epoch;rpc({action:'list'},r=>{if(r&&epoch===t&&!panel.hidden)draw(r,seed)})}
 function action(data){if(busy)return;busy=true;const t=epoch;rpc(data,r=>{if(!r||epoch!==t)return;status.textContent=r.message;sound('join');load()})}
 function draw({objectives=[],locations=[],players=[]},seed=null){
  body.replaceChildren();const create=el('details');create.className='objective-create';create.append(el('summary','Create campaign objective'));
  const title=el('input');title.maxLength=80;title.placeholder='Find the lost expedition';const description=el('textarea');description.rows=3;description.maxLength=400;description.placeholder='Public objective details for assigned adventurers';
  const scope=el('select');scope.add(new Option('Whole party, including future members','party'));scope.add(new Option('Selected characters only','selected'));
  const select=el('div');select.className='objective-players';select.hidden=true;scope.onchange=()=>select.hidden=scope.value!=='selected';
  for(const p of players){const checkbox=el('input');checkbox.type='checkbox';checkbox.value=p.id;const label=el('label',p.name+(p.active?'':' · offline'));label.prepend(checkbox);select.append(label)}
  const rows=el('div');rows.className='objective-steps';let steps=[],requestId=uid();
  function changed(){requestId=uid()}
  function addStep(){if(steps.length>=6)return;const r=el('div');r.className='objective-step-editor';const label=el('input');label.maxLength=80;label.placeholder='Describe this step';label.setAttribute('aria-label','Objective step');const location=el('select');location.add(new Option('Manual DM completion',''));for(const l of locations)location.add(new Option('Visit '+l.name,l.id));location.setAttribute('aria-label','Automatic location step');const remove=btn('Remove',()=>{steps=steps.filter(s=>s.r!==r);r.remove();add.disabled=steps.length>=6;changed()});label.oninput=location.onchange=changed;r.append(label,location,remove);steps.push({r,label,location});rows.append(r);add.disabled=steps.length>=6;changed()}
  const add=btn('Add objective step',addStep);addStep();
  const submit=btn('Assign objective',()=>{if(!title.value.trim()){status.textContent='A title is required.';return}if(!steps.length||steps.some(s=>!s.label.value.trim())){status.textContent='Name every step.';return}const recipients=[...select.querySelectorAll('input:checked')].map(x=>x.value);action({action:'create',id:requestId,title:title.value,description:description.value,scope:scope.value,recipients,steps:steps.map(s=>({label:s.label.value,location:s.location.value||null}))})});submit.className='primary';
  title.oninput=description.oninput=changed;scope.addEventListener('change',changed);select.addEventListener('change',changed);
  create.append(field('Title',title),field('Description',description),field('Audience',scope),select,el('p','Manual steps are completed by the DM; a Visit step completes separately when each assigned character physically reaches that place.'),rows,add,submit);
  body.append(create,el('h3','Active objectives'));
  if(seed){
   create.open=true;const match=locations.find(l=>l.id===seed.id);
   if(match){const name=(typeof seed.label==='string'&&seed.label.trim()?seed.label.trim():match.name).replace(/[\u0000-\u001f\u007f]/g,' ');title.value=('Travel to '+name).slice(0,80);steps[0].label.value=('Visit '+name).slice(0,80);steps[0].location.value=match.id;changed();title.setAttribute('aria-label','Objective title');title.focus?.({preventScroll:true});status.textContent='Review the destination and audience, then assign when ready.'}
   else{status.textContent='That location is no longer available. Choose a valid objective location.'}
  }
  const cards=el('div');cards.className='objective-list';body.append(cards);
  function card(q,where){const a=el('article');a.className='objective-card';a.append(el('strong',q.title),el('small',q.scope==='party'?'Whole party':q.targets.map(p=>p.name).join(', ')));if(q.description)a.append(el('p',q.description));
   for(const [i,s] of q.steps.entries()){const row=el('div');row.className='objective-step';const text=el('div');text.append(el('strong',(i+1)+'. '+s.label),el('small',(s.location?'Visit '+(locations.find(l=>l.id===s.location)?.name||'unavailable location'):'Manual step')+' · '+q.stepCounts[i]+'/'+q.targets.length+' complete'));row.append(text);if(!q.closed){const toggle=btn(s.done?'Undo override':s.location?'Complete for all':'Mark complete',()=>action({action:'step',id:q.id,stepId:s.id,done:!s.done}));toggle.setAttribute('aria-pressed',String(s.done));row.append(toggle)}a.append(row)}
   const progress=el('details');progress.append(el('summary','Individual progress'));for(const p of q.targets){const row=el('div');row.className='objective-progress';const bar=el('div');bar.className='quest-progress';const f=el('span');f.style.width=(100*p.progress/Math.max(1,p.total))+'%';bar.append(f);row.append(el('span',p.name+' · '+p.progress+'/'+p.total),bar);progress.append(row)}a.append(progress);
   if(!q.closed){const archive=btn('Archive objective',()=>{if(archive.dataset.confirm==='yes'){action({action:'close',id:q.id});return}archive.dataset.confirm='yes';archive.textContent='Confirm archive';setTimeout(()=>{archive.dataset.confirm='';archive.textContent='Archive objective'},3500)});a.append(archive)}where.append(a)}
  for(const q of objectives.filter(o=>!o.closed))card(q,cards);if(!cards.children.length)cards.append(el('p','No active campaign objectives.'));
  const archived=objectives.filter(o=>o.closed);if(archived.length){const section=el('details');section.append(el('summary','Archived objectives · '+archived.length));for(const q of archived)card(q,section);body.append(section)}
 }
 function open(seed=null){if(!host)return false;mapOrigin=!!seed;onOpen();panel.hidden=false;epoch++;body.replaceChildren();status.textContent='';load(seed);return true}
 function close(){const fromMap=mapOrigin;mapOrigin=false;epoch++;busy=false;panel.hidden=true;onClose(fromMap)}
 $('dm-objectives-open').onclick=()=>open();$('dm-objectives-close').onclick=close;
 socket.on('board-state',s=>{host=s.dm===true&&(!s.campaign||s.campaign.role==='host');if(!host&&!panel.hidden){epoch++;panel.hidden=true;busy=false}});
 return {isOpen:()=>!panel.hidden,close,openAt:location=>location?.id&&open({id:location.id,label:location.label})}
}
