import {marketQuote,validPriceMultiplier,itemRarity} from '/shared/rules.js';
import {NPC_ROLES,NPC_ITEMS,itemName,npcSpots} from '/shared/custom-npcs.js';
import {worldLocations} from '/shared/map.js';
import {RACES} from '/shared/races.js';
import {drawCharacter,FRAME_W,FRAME_H} from './art.js';
import {itemLabel,itemDisclosure} from './item-icons.js';
import {sound} from './audio.js';
const $=id=>document.getElementById(id);
const el=(tag,text='',cls='')=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
const btn=(text,fn,cls='')=>{const b=el('button',text,cls);b.type='button';b.onclick=fn;return b};
function lab(title,field){const l=el('label',title);l.append(field);return l}
function input(value='',type='text',min,max){const i=el('input');i.type=type;i.value=value;if(min!==undefined)i.min=min;if(max!==undefined)i.max=max;return i}
function select(options,value){const s=el('select');for(const [val,label] of options)s.add(new Option(label,val));s.value=String(value??options[0]?.[0]);return s}
function textarea(value,max){const a=el('textarea');a.value=value||'';a.maxLength=max;a.rows=3;return a}
function heading(title){return el('h3',title)}
export function setupCustomNpcs({socket,scene,onProfile,getPosition,onClose}){
 let editor=[],dm=false,selected=null,publicList=[],talked=null,priceMultiplier=1,talkBusy=false;
 const panel=$('npc-editor-panel'),box=$('npc-editor-content'),talk=$('custom-npc-panel'),talkContent=$('custom-npc-content'),status=$('custom-npc-status');
 function receive(list){const next=Array.isArray(list)?list:[];if(JSON.stringify(next)===JSON.stringify(publicList))return;publicList=next;window.realmCustomNpcs=next;scene()?.population?.setCustom(next)}
 socket.on('board-state',s=>{const next=validPriceMultiplier(s.priceMultiplier)?s.priceMultiplier:1;if(next!==priceMultiplier){priceMultiplier=next;if(talked&&!talk.hidden)renderTalk()}dm=s.dm===true;if(Array.isArray(s.customNpcs))receive(s.customNpcs);if(dm&&Array.isArray(s.npcEditor))editor=s.npcEditor;if(!dm&&!panel.hidden)panel.hidden=true});
 socket.on('custom-npcs',s=>{if(Array.isArray(s.editor))editor=s.editor;receive(s.public)});
 function rpc(event,payload,done){socket.timeout(6000).emit(event,payload,(err,r)=>done(err?r?.error||'Request timed out.':r?.error||null,r))}
 function open(){if(!dm)return;panel.hidden=false;$('dm-advanced-panel').hidden=true;selected=null;render();rpc('dm-npcs-list',{},(err,r)=>{if(!err&&Array.isArray(r.editor)){editor=r.editor;render()}})}
 $('dm-npc-open').onclick=open;$('npc-editor-close').onclick=()=>{panel.hidden=true;onClose()};
 const itemOptions=[['','None'],...NPC_ITEMS.map(k=>[k,itemName(k)])];
 function render(){
  box.replaceChildren();const menu=select([['','New NPC'],...editor.map(n=>[n.id,n.name+' · '+(worldLocations().find(z=>z.id===n.zone)?.name||n.zone)])],selected?.id||'');menu.onchange=()=>{selected=editor.find(n=>n.id===menu.value)||null;render()};
  box.append(lab('Campaign NPC',menu));const n=selected||{},name=input(n.name||''),role=select(NPC_ROLES.map(x=>[x,x]),n.role||'Resident'),race=select(RACES.map((x,i)=>[i,x.name]),n.race||0),loc=select(worldLocations().map(z=>[z.id,z.name]),n.zone||getPosition()?.zone||'emberhaven');
  name.maxLength=60;const dialogue=textarea(n.dialogue||'',600),reposition=input('','checkbox'),spot=select([],0);reposition.checked=!selected;
  const portrait=el('canvas');portrait.width=FRAME_W;portrait.height=FRAME_H;portrait.className='npc-preview';const draw=()=>{const c=portrait.getContext('2d');c.clearRect(0,0,FRAME_W,FRAME_H);drawCharacter(c,RACES[Number(race.value)]||RACES[0],'down',0,0,true)};race.onchange=draw;draw();
  const places=()=>{let arr=npcSpots(loc.value,editor,n.id);spot.replaceChildren(...arr.map((p,i)=>new Option('Spot '+(i+1)+' · '+p.x+', '+p.y,i)));if(n.zone!==loc.value)reposition.checked=true;spot.disabled=!reposition.checked};loc.onchange=places;reposition.onchange=places;places();
  const grid=el('div','','npc-grid');grid.append(lab('Name',name),lab('Role',role),lab('Ancestry / appearance',race),portrait,lab('Location',loc),lab('Placement spot',spot));box.append(grid,lab('Move to selected placement (otherwise keep existing position)',reposition),lab('Dialogue',dialogue));
  const stockBox=el('div','','npc-stock');box.append(heading('Merchant inventory'),el('p','Optional finite stock shared by all players. Set exact unit price and count.','dm-help'),stockBox);
  let rows=[];function addLine(s={key:'ration',price:2,count:5}){if(rows.length>=8)return;const item=select(itemOptions.slice(1).filter(([k])=>!k.endsWith(':mythic')),s.key),price=input(s.price,'number',0,5000),count=input(s.count,'number',0,99),line=el('div','','npc-stock-line');const entry={item,price,count,line};rows.push(entry);line.append(lab('Item',item),lab('GP',price),lab('Stock',count),btn('×',()=>{rows=rows.filter(v=>v!==entry);line.remove()}));stockBox.append(line)}(n.stock||[]).forEach(addLine);box.append(btn('Add stock item',()=>addLine()));
  const active=input('','checkbox');active.checked=!!n.quest;const q=n.quest||{},title=input(q.title||''),detail=textarea(q.description||'',450),wanted=select(itemOptions,q.requiredItem||''),quantity=input(q.requiredCount||1,'number',1,20),gold=input(q.gold||0,'number',0,500),xp=input(q.xp||0,'number',0,5000),reward=select(itemOptions.filter(([key])=>!key?.endsWith(':mythic')||key===q.rewardItem),q.rewardItem||'');title.maxLength=75;
  const questBox=el('div','','npc-grid');questBox.append(lab('Quest title',title),lab('Quest description',detail),lab('Required item (optional)',wanted),lab('Required quantity',quantity),lab('Gold reward',gold),lab('XP reward',xp),lab('Item reward (optional)',reward));questBox.hidden=!active.checked;active.onchange=()=>questBox.hidden=!active.checked;
  box.append(heading('One-time character quest'),lab('Enable quest',active),questBox,el('p','Accept, deliver items if required, then claim a reward once per character. Editing this NPC does not reset completed quests.','dm-help'));
  const msg=el('p','','npc-result');msg.setAttribute('role','status');const save=btn('Save NPC',()=>{const draft={name:name.value,role:role.value,race:Number(race.value),zone:loc.value,slot:Number(spot.value),reposition:reposition.checked,dialogue:dialogue.value,stock:rows.map(r=>({key:r.item.value,price:Number(r.price.value),count:Number(r.count.value)})),quest:active.checked?{title:title.value,description:detail.value,requiredItem:wanted.value||null,requiredCount:Number(quantity.value),gold:Number(gold.value),xp:Number(xp.value),rewardItem:reward.value||null}:null};
   save.disabled=true;rpc('dm-npc',{action:'save',id:n.id||null,npc:draft},(err,result)=>{save.disabled=false;if(err){msg.textContent=err;sound('error');return}selected=result.npc;editor=[...editor.filter(x=>x.id!==selected.id),selected];render();box.querySelector('.npc-result').textContent=result.message;sound('join')})},'primary');box.append(save);
  if(n.id){let confirmed=false;const remove=btn('Remove NPC',()=>{if(!confirmed){confirmed=true;remove.textContent='Confirm remove';return}rpc('dm-npc',{action:'remove',id:n.id},(err,r)=>{if(err){msg.textContent=err;return}editor=editor.filter(x=>x.id!==n.id);selected=null;render();box.querySelector('.npc-result').textContent=r.message})});box.append(remove)}
  box.append(msg);
 }
 function renderTalk(){if(!talked)return;const n=talked;$('custom-npc-name').textContent=n.name+' · '+n.role;talkContent.replaceChildren();const taxNote=window.realmTaxNote?.();if(taxNote&&n.stock.length){const tax=el('p',taxNote,'merchant-tax');tax.dataset.taxNote='';talkContent.append(tax)}talkContent.append(el('p',n.dialogue,'npc-dialogue'));
  talkContent.append(btn('Request encounter',()=>{if(window.openNpcEncounter?.({id:n.id,name:n.name,role:n.role,message:n.dialogue,resume:()=>window.openCustomNpc?.(n)}))talk.hidden=true}));
  if(n.stock.length){talkContent.append(heading('Merchant inventory'),itemLabel('gold','Your gold: '+(window.realmGold?.()||0)+' GP'));for(const s of n.stock){const quote=marketQuote(s.basePrice??s.price,priceMultiplier,window.realmTaxFactor?.()||1),price=quote.quotedUnitPrice;const row=el('div','','item-row'),label=itemDisclosure(s.key,s.name+' · '+s.count+' left','npc-stock:'+n.id),buy=btn('Buy · '+price+' GP',()=>act('buy',s.key,quote,n.id));buy.disabled=talkBusy||s.count<1||price>(window.realmGold?.()||0);if(buy.disabled)buy.title=talkBusy?'Transaction in progress':s.count<1?"Sold out":"Not enough gold";row.append(label,buy);talkContent.append(row)}}
  if(n.quest){const q=n.quest;talkContent.append(heading(q.title),el('p',q.description));if(q.requiredItem)talkContent.append(el('p','Bring '+q.requiredCount+' × '+itemName(q.requiredItem)));talkContent.append(el('p','Reward: '+q.gold+' GP · '+q.xp+' XP'+(q.rewardItem?' · '+itemName(q.rewardItem):''),'dm-help'));const action=btn(q.completed?'Completed':q.accepted?'Complete quest':'Accept quest',()=>act(q.accepted?'complete':'accept',undefined,undefined,n.id),'primary');action.disabled=talkBusy||q.completed;talkContent.append(action)}
 }
 function act(action,key,quote,npcId){
  if(!talked||talked.id!==npcId||talkBusy)return;
  talkBusy=true;status.textContent='Completing transaction…';renderTalk();
  rpc('custom-npc-action',{id:npcId,action,key,...quote},(err,r)=>{
   const same=()=>talked?.id===npcId&&!talk.hidden;
   if(err){
    if(!same()){talkBusy=false;if(talked&&!talk.hidden)renderTalk();return}
    status.textContent=err;sound('error');
    // Refresh authored stock/price after changed or sold-out offers; never retry
    // the purchase on the player's behalf.
    if(action==='buy'){rpc('talk-npc',{id:npcId},(refreshError,latest)=>{talkBusy=false;if(same()){if(!refreshError&&latest?.customNpc)talked=latest.customNpc;renderTalk();status.textContent=err+(refreshError?' Reopen the merchant to refresh.':' Review current stock and price.')}else if(talked&&!talk.hidden)renderTalk()});return}
    talkBusy=false;renderTalk();return
   }
   talkBusy=false;
   if(r?.profile)onProfile(r.profile);
   if(same()&&r?.customNpc){talked=r.customNpc;renderTalk();status.textContent=r.message}
   else if(talked&&!talk.hidden)renderTalk();
   const tier=action==='buy'?itemRarity(key):null;sound(tier&&tier!=='common'?'loot-'+tier:'join')
  })
 }
 window.refreshCustomNpcPrices=()=>{if(talked&&!talk.hidden)renderTalk()};
 window.openCustomNpc=n=>{talked=n;status.textContent='';renderTalk();talk.hidden=false};
 $('custom-npc-close').onclick=()=>{talk.hidden=true;talked=null};
}
