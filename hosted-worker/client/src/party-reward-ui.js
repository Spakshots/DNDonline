import {rewardCatalog} from '/shared/party-rewards.js';
import {RARITIES} from '/shared/equipment.js';
import {sound} from './audio.js';
const $=id=>document.getElementById(id),el=(tag,text)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x},btn=(text,fn)=>{const b=el('button',text);b.type='button';b.onclick=fn;return b},field=(label,x)=>{const l=el('label',label);l.append(x);return l};
const catalog=rewardCatalog(),uid=()=>globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);
export function setupPartyRewards({socket,onOpen,onClose}){
 const panel=$('dm-reward-panel'),body=$('dm-reward-content'),status=$('dm-reward-status');let host=false,epoch=0,busy=false,request=null;
 const rpc=(name,data,done)=>socket.timeout(8000).emit(name,data,(err,r)=>{if(err||r?.error){status.textContent=r?.error||'Connection timed out. Retry safely.';sound('error');done(null);return}done(r)});
 function show(roster){
  body.replaceChildren();const selected=new Set(),people=el('div');people.className='reward-roster';const help=el('p','Select the characters to receive the same reward. Adjustments are atomic and only the DM and affected characters see them.');help.className='dm-help';
  const mode=el('select');mode.add(new Option('Grant reward','grant'));mode.add(new Option('Remove items or gold','revoke'));
  const gold=el('input'),xp=el('input');for(const [x,max] of [[gold,9999],[xp,20000]]){x.type='number';x.min='0';x.max=String(max);x.step='1';x.value='0'}
  const selectAll=btn('Select all',()=>{const all=selected.size===roster.length;selected.clear();for(const c of people.querySelectorAll('input')){c.checked=!all;if(!all)selected.add(c.value)}changed()});
  for(const player of roster){const row=el('label');row.className='reward-player';const check=el('input');check.type='checkbox';check.value=player.id;check.onchange=()=>{if(check.checked)selected.add(player.id);else selected.delete(player.id);changed()};const name=el('span',player.name+(player.active?' · online':' · offline')),info=el('small',player.gold+' GP · '+player.xp+' XP');row.append(check,name,info);people.append(row)}
  const rows=el('div');rows.className='reward-items';let itemRows=[];
  const add=btn('Add item',()=>{if(itemRows.length>=6)return;const row=el('div');row.className='reward-item';const select=el('select');select.add(new Option('Choose item',''));for(const rarity of Object.keys(RARITIES)){const group=el('optgroup');group.label=RARITIES[rarity].label;for(const i of catalog.filter(i=>i.rarity===rarity)){const o=new Option(i.name,i.key);o.style.color=RARITIES[rarity].color;group.append(o)}select.append(group)}const qty=el('input');qty.type='number';qty.min='1';qty.max='100';qty.value='1';qty.setAttribute('aria-label','Item quantity');select.setAttribute('aria-label','Reward item');const remove=btn('Remove',()=>{itemRows=itemRows.filter(r=>r.row!==row);row.remove();changed()});select.onchange=qty.oninput=changed;row.append(select,qty,remove);itemRows.push({row,select,qty});rows.append(row);changed()});
  const reason=el('input');reason.maxLength=120;reason.placeholder='Optional context for the players';
  const major=el('input');major.type='checkbox';const majorLabel=el('label','Major encounter / story victory');majorLabel.className='reward-major';majorLabel.prepend(major);
  const detail=el('p');detail.className='dm-help';const preview=btn('Review reward',()=>apply(false)),confirm=btn('Confirm reward',()=>apply(true));confirm.className='primary';confirm.hidden=true;confirm.disabled=true;
  function payload(){return {mode:mode.value,recipients:[...selected],gold:Number(gold.value),xp:mode.value==='grant'?Number(xp.value):0,items:itemRows.filter(r=>r.select.value).map(r=>({key:r.select.value,quantity:Number(r.qty.value)})),reason:reason.value,majorEncounter:major.checked}}
  function changed(){request=null;detail.textContent=selected.size+' character'+(selected.size===1?'':'s')+' selected';confirm.hidden=true;confirm.disabled=true;xp.disabled=mode.value==='revoke';if(xp.disabled)xp.value=0;majorLabel.hidden=mode.value==='revoke';add.disabled=itemRows.length>=6;selectAll.textContent=selected.size===roster.length?'Clear selection':'Select all';preview.textContent=mode.value==='grant'?'Review reward':'Review removal';preview.disabled=!selected.size||busy;if(!busy)status.textContent=''}
  mode.onchange=gold.oninput=xp.oninput=reason.oninput=major.onchange=changed;
  function apply(approved){
   if(busy)return;const data=payload(),serialized=JSON.stringify(data);
   if(approved&&(!request||request.fingerprint!==serialized))return changed();
   const ticket=epoch;busy=true;preview.disabled=confirm.disabled=true;
   if(!approved){request={fingerprint:serialized,id:uid()};rpc('dm-party-reward',{...data,preview:true},r=>{busy=false;if(ticket!==epoch)return;preview.disabled=false;if(!r){request=null;return}if(serialized!==JSON.stringify(payload()))return changed();detail.textContent=(mode.value==='grant'?'Grant ':'Remove ')+r.message+' · '+r.names.join(', ');confirm.textContent=mode.value==='grant'?'Confirm reward':'Confirm removal';confirm.hidden=false;confirm.disabled=false;status.textContent='Review the amounts and recipients before confirming.'});return}
   rpc('dm-party-reward',{...data,requestId:request.id,confirm:'APPLY'},r=>{busy=false;if(ticket!==epoch)return;preview.disabled=false;confirm.disabled=false;if(!r)return;request=null;confirm.hidden=true;confirm.disabled=true;detail.textContent=r.message;status.textContent='Saved. Players received their private notices.';sound('join')})
  }
  const controls=el('div');controls.className='reward-fields';controls.append(field('Action',mode),field('Gold per character',gold),field('XP per character',xp));
  body.append(help,selectAll,people,controls,el('h3','Items per character'),rows,add,field('Reason',reason),majorLabel,detail,preview,confirm);changed()
 }
 function open(){if(!host)return;onOpen();panel.hidden=false;epoch++;const ticket=epoch;status.textContent='Loading party…';body.replaceChildren();rpc('dm-party-reward-roster',{},r=>{if(ticket===epoch&&!panel.hidden&&r){show(r.players||[]);status.textContent=''}})}
 function close(){epoch++;request=null;busy=false;panel.hidden=true;onClose()}
 $('dm-reward-open').onclick=open;$('dm-reward-close').onclick=close;
 socket.on('board-state',s=>{host=s.dm===true&&(!s.campaign||s.campaign.role==='host');if(!host&&!panel.hidden){epoch++;panel.hidden=true;busy=false;request=null}});
 return {isOpen:()=>!panel.hidden,close}
}
