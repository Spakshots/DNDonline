import {sound} from './audio.js';
const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e},button=(label,fn)=>{const b=el('button',label);b.type='button';b.onclick=fn;return b};
const uuid=()=>crypto.randomUUID().replaceAll('-','');
export function setupPartyRest(socket,{onProfile,notice,onRefreshSheet}){
 const pane=document.getElementById('dm-rest-tools'),content=document.getElementById('dm-rest-content');let generation=0,busy=false;const spendStates=new Map();
 function fetchDM(){
  const gen=++generation;content.replaceChildren(el('p','Loading rest status…'));
  socket.timeout(5000).emit('dm-party-rest',{action:'status'},(err,r)=>{if(gen!==generation||!pane.open)return;if(err||r?.error){content.replaceChildren(el('p',r?.error||'Rest status unavailable.'));return}renderDM(r)});
 }
 function renderDM(r){
  content.replaceChildren();const help=el('p','Advance one in-world hour for a short rest or eight for a long rest. Time is adjudicated by the DM, not a real-world wait.');help.className='dm-help';content.append(help);
  const status=el('p');status.setAttribute('role','status');const chosen=new Set();const eligible=r.players.filter(p=>!p.ghost&&p.hp>0);
  if(r.current){content.append(el('p','Short rest open · '+r.current.recipients.length+' adventurers. Players can spend their own Hit Dice.'));}
  else{
   const picks=el('div');picks.className='rest-roster';for(const p of eligible){const label=el('label'),box=el('input');box.type='checkbox';box.checked=p.active;box.onchange=()=>box.checked?chosen.add(p.id):chosen.delete(p.id);if(box.checked)chosen.add(p.id);label.append(box,el('span',p.name+' · '+p.hp+'/'+p.maxHp+' HP'+(p.active?'':' · Offline')));picks.append(label)}content.append(picks);
  }
  const ration=el('input');ration.type='checkbox';const label=el('label');label.className='rest-ration';label.append(ration,el('span','Long rest consumes one travel ration per selected adventurer'));if(!r.current)content.append(label);
  const controls=el('div');controls.className='rest-actions';
  function confirm(action){
   if(busy)return;const ids=action==='close'?[]:[...chosen];if(action!=='close'&&!ids.length){status.textContent='Choose at least one character.';return}
   const requestId=uuid(),review=el('p',action==='close'?'Close the current short rest?':(action==='short'?'Open a one-hour short rest for ':'Complete an eight-hour long rest for ')+ids.length+' adventurer(s)'+(action==='long'&&ration.checked?' and consume rations?':'?'));
   const cancel=button('Cancel',()=>{review.remove();yes.remove();cancel.remove();for(const b of controls.children)b.disabled=false});
   const yes=button('Confirm',()=>{if(busy)return;busy=true;yes.disabled=true;cancel.disabled=true;const req={action,recipients:ids,requestId,confirm:'REST',consumeRation:action==='long'&&ration.checked};
    socket.timeout(7000).emit('dm-party-rest',req,(err,result)=>{busy=false;if(err||result?.error){status.textContent=result?.error||'Request timed out. Check current rest status before retrying.';sound('error');cancel.disabled=false;yes.disabled=false;return}notice(result.message);sound('join');fetchDM()})});yes.className='primary';for(const b of controls.children)b.disabled=true;content.append(review,cancel,yes)
  }
  if(r.current)controls.append(button('Close short rest',()=>confirm('close')));else{controls.append(button('Open short rest',()=>confirm('short')),button('Complete long rest',()=>confirm('long')))}
  content.append(controls,status)
 }
 pane.ontoggle=()=>{if(pane.open)fetchDM();else generation++};
 socket.on('rest-notice',r=>{notice(r.message);sound('join');onRefreshSheet?.()});
 function render(box,p,dm,onCharacter){
  const body=el('div');body.className='rest-dice-list';box.append(body);const target=dm?{id:p.id}:{},key=(dm?'dm:':'self:')+p.id;
  let state=spendStates.get(key);if(!state){state={busy:false,pending:null,rest:null,view:null};spendStates.set(key,state)}
  let painted='';
  const locked=()=>!dm&&!!globalThis.window?.realmGlobalRollLock?.();
  function draw(){
   if(!body.isConnected||!state.rest)return;
   const rest=state.rest,k=JSON.stringify([rest,state.busy,state.pending,locked()]);if(k===painted)return;painted=k;
   body.replaceChildren(el('small',rest.blocked?'Finish the encounter before spending Hit Dice.':rest.open?(dm?'Short rest open. Roll to recover HP for '+p.name+'.':'Short rest open. Spend a Hit Die to recover HP.'):'Your Dungeon Master can open a short rest.'));
   let retryShown=false;
   for(const d of rest.dice||[]){
    const row=el('div'),text=el('span',d.className+' · '+d.remaining+'/'+d.total+' d'+d.die);row.className='rest-die-row';
    const retry=state.pending?.className===d.className;retryShown||=retry;
    const label=retry&&!state.busy?'Retry same d'+d.die+' roll':(dm?'Roll for player · d':'Spend d')+d.die,spend=button(label,()=>send(d));
    spend.disabled=state.busy||(!retry&&(!!state.pending||!rest.open||!!rest.blocked||d.remaining<1||rest.hp<1||rest.hp>=rest.maxHp||locked()));
    row.append(text,spend);body.append(row)
   }
   if(state.pending&&!state.busy&&!retryShown)body.append(button('Retry same Hit Die roll',()=>send({className:state.pending.className})));
  }
  state.view=draw;
  function update(rest){if(!rest)return;state.rest=rest;draw()}
  function send(d){
   const rest=state.rest;if(state.busy||!rest)return;
   if(!state.pending){if(!rest.open||rest.blocked||d.remaining<1||rest.hp<1||rest.hp>=rest.maxHp||locked())return;state.pending={...target,className:d.className,restId:rest.restId,requestId:uuid()}}
   if(state.pending.className!==d.className)return;
   const req=state.pending;state.busy=true;state.view?.();
   socket.timeout(5000).emit('rest-spend',req,(err,r)=>{
    state.busy=false;
    if(err||!r){notice('Connection interrupted. Retry the same Hit Die roll safely.');sound('error');state.view?.();return}
    state.pending=null;
    if(r.error){notice(r.error);sound('error');state.view?.();return}
    if(r.rest)state.rest=r.rest;
    if(dm)onCharacter?.(r.character,r.revision);else onProfile(r.profile);
    notice(r.message);state.view?.()
   })
  }
  body.append(el('small','Loading Hit Dice…'));
  if(p.restStatus)update(p.restStatus);
  else socket.timeout(5000).emit('rest-status',target,(err,r)=>{if(!body.isConnected)return;if(err||r?.error){body.textContent=r?.error||'Rest status unavailable.';return}update(r.rest)});
  return {update}
 }
 return {render,refresh:()=>{if(pane.open)fetchDM()}}
}
