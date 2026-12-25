import {sound} from './audio.js';
import {itemLabel} from './item-icons.js';
import {inventoryMatches} from './inventory-view.js';
import {createGiftReadGuard,reconcileGiftSelection} from './gift-selection.js';
import {giftItems} from '../../shared/item-transfer.js';
const $=id=>document.getElementById(id);
export function setupGift({socket,onProfile,onNotice,onClose}){
 const panel=$('gift-panel'),open=$('give-item-open'),close=$('gift-close'),list=$('inventory-list'),recipient=$('gift-recipient'),send=$('gift-send'),message=$('gift-status'),search=$('gift-item-search'),clearSearch=$('gift-clear-search'),matchCount=$('gift-match-count');
 let items=[],people=[],target='',busy=false,loading=false,pending=null,latestItems=null,latestPeople=null,availabilityKey='',query='';
 const amounts=new Map(),rows=new Map(),recipientRows=new Map(),reads=createGiftReadGuard();
 function applyFilter(){
  let visible=0,hiddenSelected=0;
  for(const i of items){const r=rows.get(i.key);if(!r)continue;const match=inventoryMatches(i.key,query,'all',i.name);r.row.hidden=!match;if(match)visible++;else if((amounts.get(i.key)||0)>0)hiddenSelected++}
  clearSearch.hidden=!query;matchCount.textContent=(query?visible+' of '+items.length+' entries':items.length+' entries')+(hiddenSelected?' · '+hiddenSelected+' selected hidden by search':'');
 }
 function resetSearch(){query='';search.value='';applyFilter()}
 search.oninput=()=>{query=search.value;list.scrollTop=0;applyFilter()};
 clearSearch.onclick=()=>{resetSearch();list.scrollTop=0;search.focus?.()};
 function update(){
  const locked=busy||loading||!!pending;let selected=0;for(const i of items){const q=amounts.get(i.key)||0;if(q>0)selected++;const r=rows.get(i.key);if(!r)continue;r.minus.disabled=locked||q<=0;r.plus.disabled=locked||q>=i.count;r.input.disabled=locked||i.count===0;r.all.disabled=locked||i.count===0||!target;r.all.title=target?'Give all '+i.count+' available to the selected adventurer':'Choose a recipient first';}
  for(const b of recipient.querySelectorAll('button')){b.disabled=locked;b.setAttribute('aria-pressed',String(b.dataset.key===target))}
  send.disabled=busy||loading||(!pending&&(!target||selected===0));send.textContent=pending?'Retry same gift':selected?'Give '+selected+(selected===1?' item type':' item types'):'Give selected items';applyFilter()
 }
 function setQuantity(key,value){const info=items.find(i=>i.key===key);if(!info)return;const n=Math.max(0,Math.min(info.count,Math.trunc(Number(value)||0)));amounts.set(key,n);const r=rows.get(key);if(r)r.input.value=String(n);update()}
 function button(text,label,fn){const b=document.createElement('button');b.type='button';b.textContent=text;b.setAttribute('aria-label',label);b.onclick=fn;return b}
 function makeRow(i){
  const row=document.createElement('div');row.className='item-row gift-item-row';row.dataset.giftKey=i.key;const title=document.createElement('div');title.append(itemLabel(i.key,i.name));const stock=document.createElement('small');title.append(stock);const controls=document.createElement('div');controls.className='gift-qty-controls';
  const minus=button('−','Decrease '+i.name,()=>setQuantity(i.key,(amounts.get(i.key)||0)-1)),plus=button('+','Increase '+i.name,()=>setQuantity(i.key,(amounts.get(i.key)||0)+1)),input=document.createElement('input');input.type='number';input.min='0';input.step='1';input.inputMode='numeric';input.setAttribute('aria-label',i.name+' quantity');input.oninput=()=>{const raw=input.value;if(raw===''){amounts.set(i.key,0);update();return}setQuantity(i.key,raw)};input.onblur=()=>setQuantity(i.key,input.value);const all=button('Give all','Give all available '+i.name+' to the selected adventurer',()=>{const count=items.find(x=>x.key===i.key)?.count||0;if(!busy&&!loading&&!pending&&target&&count>0)sendGift([{key:i.key,quantity:count}])});controls.append(minus,input,plus,all);row.append(title,controls);return {row,stock,minus,plus,input,all}
 }
 function render(){
  const existing=new Set([...rows.values()].map(r=>r.row));if(Array.from(list.children).some(e=>!existing.has(e))||!rows.size)list.replaceChildren();
  const itemKeys=new Set(items.map(i=>i.key)),personKeys=new Set(people.map(p=>p.id));
  for(const [id,r] of rows)if(!itemKeys.has(id)){r.row.remove();rows.delete(id)}
  for(const [id,b] of recipientRows)if(!personKeys.has(id)){b.remove();recipientRows.delete(id)}
  if(!recipientRows.size)recipient.replaceChildren();
  const ordered=[...items];if(list.contains(document.activeElement)){const before=new Map(Array.from(list.children,(n,i)=>[n.dataset.giftKey,i]));ordered.sort((a,b)=>(before.get(a.key)??Infinity)-(before.get(b.key)??Infinity))}
  for(const [index,i] of ordered.entries()){
   let r=rows.get(i.key);if(!r){r=makeRow(i);rows.set(i.key,r)}
   r.stock.textContent=i.count?i.count+' available':'Unequip to give';r.input.max=String(i.count);
   const quantity=String(amounts.get(i.key)||0),emptyDraft=r.input===document.activeElement&&r.input.value===''&&quantity==='0';
   if(!emptyDraft&&r.input.value!==quantity)r.input.value=quantity;
   if(list.children[index]!==r.row)list.insertBefore(r.row,list.children[index]||null)
  }
  for(const [index,p] of people.entries()){
   let b=recipientRows.get(p.id);if(!b){b=button(p.name,'Give to '+p.name,()=>{target=p.id;sound('choose');update()});b.dataset.key=p.id;recipientRows.set(p.id,b)}
   if(b.textContent!==p.name){b.textContent=p.name;b.setAttribute('aria-label','Give to '+p.name)}
   if(recipient.children[index]!==b)recipient.insertBefore(b,recipient.children[index]||null)
  }
  if(!items.length)list.textContent='No items to give';if(!people.length)recipient.textContent='No other online adventurers';update()
 }
 function applyAvailability(newItems,newPeople,status='',force=false){
  const key=JSON.stringify([newItems,newPeople]);if(!force&&key===availabilityKey)return;availabilityKey=key;
  const oldTarget=target,previous=new Map(amounts),selection=reconcileGiftSelection(newItems,newPeople,previous,target);
  amounts.clear();for(const [k,q] of selection.quantities)amounts.set(k,q);
  const changed=[...previous].some(([k,q])=>q>(amounts.get(k)||0)),left=!!oldTarget&&!selection.target;
  items=newItems;people=newPeople;target=selection.target;render();
  if(status)message.textContent=status+' Review your updated quantities and recipient.';
  else if(left)message.textContent='That adventurer went offline. Choose another recipient.';
  else if(changed)message.textContent='Your available items changed. Review the updated quantities.';
  else if(force)message.textContent='Choose quantities, then select who receives them.';
 }
 function refreshFromSnapshot(){if(!panel.hidden&&!loading&&!busy&&!pending&&latestItems&&latestPeople)applyAvailability(latestItems,latestPeople)}
 // Presence and item availability are from the same campaign-scoped authoritative
 // snapshots used by the game. No extra polling or inference from nearby sprites.
 socket.on('profile',p=>{latestItems=giftItems(p,{includeUnavailable:true});refreshFromSnapshot()});
 socket.on('gift-recipients',p=>{latestPeople=Array.isArray(p)?p:null;refreshFromSnapshot()});
 function load({preserve=false,status=''}={}){
  if(pending){render();update();return}
  const generation=reads.start();loading=true;
  if(!preserve){amounts.clear();target='';items=[];people=[];availabilityKey='';rows.clear();recipientRows.clear();list.replaceChildren();recipient.replaceChildren()}
  update();message.textContent=status?status+' Updating available items…':'Loading…';
  socket.timeout(5000).emit('gift-options',{},(err,r)=>{
   if(!reads.current(generation,!panel.hidden))return;
   loading=false;
   if(err||r?.error||!r){message.textContent=(status?status+' ':'')+(r?.error||'Unable to load items. Close and reopen to try again.');update();return}
   applyAvailability(latestItems||r.items||[],latestPeople||r.recipients||[],status,true)
  })
 }
 function hide(){resetSearch();reads.cancel();loading=false;panel.hidden=true;open.textContent='Give item';$('inventory-panel').classList.remove('gift-mode');if(!pending){amounts.clear();target='';availabilityKey=''}onClose?.()}
 function resetGiftScroll(){for(const e of [$('inventory-panel'),panel,list,recipient]){e.scrollTop=0;e.scrollLeft=0}}
 open.onclick=()=>{if(!panel.hidden){hide();return}panel.hidden=false;resetSearch();open.textContent='Cancel gift';$('inventory-panel').classList.add('gift-mode');resetGiftScroll();load();resetGiftScroll()};close.onclick=hide;
 function sendGift(gift){if(busy||loading||!pending&&(!target||!gift.length))return;if(!pending)pending={giftId:crypto.randomUUID(),recipientId:target,items:gift};busy=true;message.textContent='Sending gift…';update();socket.timeout(6000).emit('give-item',pending,(err,r)=>{busy=false;if(err||!r){message.textContent='Connection interrupted. Retry this same gift safely.';update();return}pending=null;if(r.error){message.textContent=r.error;sound('error');if(!panel.hidden)load({preserve:true,status:r.error});else update();return}hide();if(r.profile)onProfile(r.profile);onNotice(r.message||'Gift sent.');sound('join')})}
 $('gift-form').onsubmit=e=>{e.preventDefault();if(send.disabled)return;sendGift(items.filter(i=>(amounts.get(i.key)||0)>0).map(i=>({key:i.key,quantity:amounts.get(i.key)})))};
 socket.on('gift-received',r=>{if(r?.message){onNotice(r.message);sound('join')}});
 return {isOpen:()=>!panel.hidden,close:hide}
}
