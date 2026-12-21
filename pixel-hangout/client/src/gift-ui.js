import {sound} from './audio.js';
import {itemLabel} from './item-icons.js';
const $=id=>document.getElementById(id);
export function setupGift({socket,onProfile,onNotice,onClose}){
 const panel=$('gift-panel'),open=$('give-item-open'),close=$('gift-close'),list=$('inventory-list'),recipient=$('gift-recipient'),send=$('gift-send'),message=$('gift-status');
 let items=[],people=[],target='',busy=false,pending=null;const amounts=new Map(),rows=new Map();
 function update(){
  const locked=busy||!!pending;let selected=0;for(const i of items){const q=amounts.get(i.key)||0;if(q>0)selected++;const r=rows.get(i.key);if(!r)continue;r.minus.disabled=locked||q<=0;r.plus.disabled=locked||q>=i.count;r.input.disabled=locked||i.count===0;}
  for(const b of recipient.querySelectorAll('button')){b.disabled=locked;b.setAttribute('aria-pressed',String(b.dataset.key===target))}
  send.disabled=busy||(!pending&&(!target||selected===0));send.textContent=pending?'Retry same gift':selected?'Give '+selected+(selected===1?' item type':' item types'):'Give selected items'
 }
 function setQuantity(i,value){const n=Math.max(0,Math.min(i.count,Math.trunc(Number(value)||0)));amounts.set(i.key,n);const r=rows.get(i.key);if(r)r.input.value=String(n);update()}
 function button(text,label,fn){const b=document.createElement('button');b.type='button';b.textContent=text;b.setAttribute('aria-label',label);b.onclick=fn;return b}
 function render(){list.replaceChildren();recipient.replaceChildren();rows.clear();for(const i of items){
  const row=document.createElement('div');row.className='item-row gift-item-row';const title=document.createElement('div');title.append(itemLabel(i.key,i.name));const stock=document.createElement('small');stock.textContent=i.count?i.count+' available':'Unequip to give';title.append(stock);const controls=document.createElement('div');controls.className='gift-qty-controls';
  const minus=button('−','Decrease '+i.name,()=>setQuantity(i,(amounts.get(i.key)||0)-1)),plus=button('+','Increase '+i.name,()=>setQuantity(i,(amounts.get(i.key)||0)+1)),input=document.createElement('input');input.type='number';input.min='0';input.max=String(i.count);input.step='1';input.inputMode='numeric';input.value=String(amounts.get(i.key)||0);input.setAttribute('aria-label',i.name+' quantity');input.oninput=()=>{const raw=input.value;if(raw===''){amounts.set(i.key,0);update();return}setQuantity(i,raw)};input.onblur=()=>setQuantity(i,input.value);controls.append(minus,input,plus);row.append(title,controls);list.append(row);rows.set(i.key,{minus,plus,input})}
  for(const p of people){const b=button(p.name,'Give to '+p.name,()=>{target=p.id;sound('choose');update()});b.dataset.key=p.id;recipient.append(b)}
  if(!items.length)list.textContent='No items to give';if(!people.length)recipient.textContent='No other online adventurers';update()
 }
 function load(){if(pending){render();update();return}busy=true;update();message.textContent='Loading…';socket.timeout(5000).emit('gift-options',{},(err,r)=>{busy=false;if(err||r?.error||!r){message.textContent=r?.error||'Unable to load items.';update();return}items=r.items||[];people=r.recipients||[];amounts.clear();target='';message.textContent='Choose quantities, then select who receives them.';render()})}
 function hide(){panel.hidden=true;open.textContent='Give item';$('inventory-panel').classList.remove('gift-mode');if(!pending){amounts.clear();target=''}onClose?.()}
 open.onclick=()=>{if(!panel.hidden){hide();return}panel.hidden=false;open.textContent='Cancel gift';$('inventory-panel').classList.add('gift-mode');load()};close.onclick=hide;
 $('gift-form').onsubmit=e=>{e.preventDefault();if(busy||send.disabled)return;if(!pending)pending={giftId:crypto.randomUUID(),recipientId:target,items:items.filter(i=>(amounts.get(i.key)||0)>0).map(i=>({key:i.key,quantity:amounts.get(i.key)}))};busy=true;message.textContent='Sending gift…';update();socket.timeout(6000).emit('give-item',pending,(err,r)=>{busy=false;if(err||!r){message.textContent='Connection interrupted. Retry this same gift safely.';update();return}pending=null;if(r.error){message.textContent=r.error;sound('error');update();return}hide();if(r.profile)onProfile(r.profile);onNotice(r.message||'Gift sent.');sound('join')})};
 socket.on('gift-received',r=>{if(r?.message){onNotice(r.message);sound('join')}});
 return {isOpen:()=>!panel.hidden,close:hide}
}
