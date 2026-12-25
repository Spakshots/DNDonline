import {maimProtected} from '../../shared/maim.js';
import {stampCombatIntent} from '../../shared/combat-intent.js';
import {paintZone,drawCharacter,FRAME_W,FRAME_H} from './art.js';
import {RACES} from '/shared/races.js';
import {zoneInfo,COLS,ROWS,TILE} from '/shared/map.js';
import {sound} from './audio.js';
const $=id=>document.getElementById(id),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const keydir={w:'up',arrowup:'up',a:'left',arrowleft:'left',s:'down',arrowdown:'down',d:'right',arrowright:'right'};

export function setupPossession({socket,self,names,onOpen,onClose}){
 const panel=$('possession-panel'),choice=$('possession-actor'),target=$('possession-target'),canvas=$('possession-canvas'),ctx=canvas.getContext('2d'),status=$('possession-status');
 const terrain=document.createElement('canvas');terrain.width=COLS*TILE;terrain.height=ROWS*TILE;const bg=terrain.getContext('2d');
 const sprite=document.createElement('canvas');sprite.width=FRAME_W;sprite.height=FRAME_H;const sc=sprite.getContext('2d');
 let host=false,board={},npcs=[],selection='',busy=false,zone=null,seq=0,lastStep=0,targetTurn='',suggestedTarget='';
 const actor=()=>selection.startsWith('npc:')?npcs.find(n=>n.id===selection.slice(4)):selection.startsWith('enemy:')?(board.objects||[]).find(o=>o.id===selection.slice(6)&&o.type==='token'&&!o.ownerId&&!o.hidden):null;
 function render(){
  const o=actor();ctx.fillStyle='#142f25';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingEnabled=false;
  $('possession-name').textContent=o?(o.name||o.label||'Actor'):'Choose an actor';$('possession-speech').hidden=!o||!selection.startsWith('npc:');$('possession-combat').hidden=!o||!selection.startsWith('enemy:');
  for(const b of panel.querySelectorAll('[data-possess-dir]'))b.disabled=!o||busy;
  if(!o){$('possession-location').textContent='';ctx.fillStyle='#e6cf91';ctx.font='11px monospace';ctx.textAlign='center';ctx.fillText('Create an NPC or open a battle map.',160,90);return}
  if(selection.startsWith('npc:')){
   $('possession-location').textContent=names()[o.zone]||zoneInfo(o.zone)?.name||o.zone;
   if(zone!==o.zone){zone=o.zone;bg.clearRect(0,0,terrain.width,terrain.height);paintZone(bg,o.zone,true)}
   const x=clamp(Math.round(o.x-canvas.width/2),0,terrain.width-canvas.width),y=clamp(Math.round(o.y-canvas.height/2),0,terrain.height-canvas.height);
   ctx.drawImage(terrain,x,y,canvas.width,canvas.height,0,0,canvas.width,canvas.height);
   const face=o.facing||'down',dir=face==='left'||face==='right'?'side':face;sc.clearRect(0,0,FRAME_W,FRAME_H);drawCharacter(sc,RACES[o.race]||RACES[0],dir,0,0,true);
   ctx.save();ctx.translate(Math.round(o.x-x),Math.round(o.y-y));ctx.strokeStyle='#ffe08d';ctx.beginPath();ctx.ellipse(0,-1,11,5,0,0,Math.PI*2);ctx.stroke();if(face==='left')ctx.scale(-1,1);ctx.drawImage(sprite,-14,-28,28,31);ctx.restore();
  }else{
   $('possession-location').textContent=board.active?(board.round?'Round '+board.round+(board.activeTurn===o.id?' · Its turn':' · Waiting'):'Battle map'):'Battle map not open';
   const w=canvas.width,h=canvas.height,n=board.grid||24;ctx.strokeStyle='#73916b44';for(let k=0;k<=n;k++){ctx.beginPath();ctx.moveTo(k*w/n,0);ctx.lineTo(k*w/n,h);ctx.stroke();ctx.beginPath();ctx.moveTo(0,k*h/n);ctx.lineTo(w,k*h/n);ctx.stroke()}
   for(const t of board.objects||[]){if(t.hidden)continue;if(['wall','building','rect'].includes(t.type)){ctx.fillStyle='#76947770';ctx.fillRect(Math.min(t.x,t.x2)*w,Math.min(t.y,t.y2)*h,Math.abs(t.x-t.x2)*w,Math.abs(t.y-t.y2)*h)}else if(t.type==='token'){ctx.fillStyle=t.ownerId?'#accc9e':'#bd7f6e';ctx.beginPath();ctx.arc(t.x*w,t.y*h,5,0,Math.PI*2);ctx.fill();if(t.id===o.id){ctx.strokeStyle='#ffe095';ctx.lineWidth=2;ctx.beginPath();ctx.arc(t.x*w,t.y*h,9,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#f6e3b1';ctx.font='10px monospace';ctx.textAlign='center';ctx.fillText(t.label||'Enemy',clamp(t.x*w,45,w-45),clamp(t.y*h-12,10,h-5))}}}
   $('possession-attack').disabled=busy||!board.round||board.activeTurn!==o.id||!target.value;$('possession-dash').disabled=$('possession-dodge').disabled=busy||!board.round||board.activeTurn!==o.id;
  }
 }
 function options(){
  const before=selection;choice.replaceChildren(new Option('Choose a controllable actor',''));
  const group1=document.createElement('optgroup');group1.label='Authored world NPCs';for(const n of npcs)group1.append(new Option(n.name+' · '+(names()[n.zone]||zoneInfo(n.zone)?.name||n.zone),'npc:'+n.id));choice.append(group1);
  const group2=document.createElement('optgroup');group2.label='Unowned visible battle enemies';for(const o of board.objects||[])if(o.type==='token'&&!o.ownerId&&!o.hidden)group2.append(new Option(o.label||'Enemy','enemy:'+o.id));choice.append(group2);
  selection=[...choice.options].some(o=>o.value===before)?before:'';choice.value=selection;targets();render()
 }
 function targets(){
  const bossTurn=selection==='enemy:'+board.activeTurn&&Object.hasOwn(board,'bossDefaultTarget'),turn=JSON.stringify([selection,board.encounter?.id,board.turnSequence]),before=target.value;
  const wasSuggested=targetTurn===turn&&suggestedTarget&&before===suggestedTarget;
  const current=bossTurn&&(targetTurn!==turn||wasSuggested&&before!==board.bossDefaultTarget)?'':before;
  target.replaceChildren(new Option(bossTurn&&board.bossDefaultTarget?'Random eligible target':'Choose a combat target',''));for(const o of board.objects||[])if(o.type==='token'&&!o.hidden&&!maimProtected(o)&&o.id!==selection.slice(6))target.add(new Option(o.label||'Token',o.id));
  if(current&&[...target.options].some(o=>o.value===current))target.value=current;
  else if(bossTurn&&[...target.options].some(o=>o.value===board.bossDefaultTarget))target.value=board.bossDefaultTarget;
  suggestedTarget=bossTurn&&(!current||wasSuggested)&&target.value===board.bossDefaultTarget?target.value:'';targetTurn=turn;
 }
 function command(action,extra={}){
  const o=actor();if(!host||!o||busy||panel.hidden)return;if(action==='step'){const now=performance.now();if(now-lastStep<120)return;lastStep=now}busy=true;choice.disabled=true;const ticket=seq;
  const event=selection.startsWith('npc:')?'dm-npc-control':'dm-enemy-control';socket.timeout(4500).emit(event,stampCombatIntent(board,event,{id:o.id,action,...extra}),(err,r)=>{busy=false;choice.disabled=false;if(ticket!==seq||panel.hidden)return;if(err||r?.error){status.textContent=r?.error||'Connection timed out.';sound('error');render();return}
   if(r.npc)npcs=npcs.map(n=>n.id===r.npc.id?r.npc:n);if(r.enemy)board={...board,objects:board.objects.map(t=>t.id===r.enemy.id?r.enemy:t)};
   status.textContent=r.message||'Actor updated.';if(action==='speak')$('possession-line').value='';sound(action==='step'?'step-grass':'choose');render()
  })
 }
 choice.onchange=()=>{selection=choice.value;seq++;status.textContent='';targets();render()};target.onchange=()=>{suggestedTarget='';if(!target.value&&board.bossDefaultTarget)targets();render()};
 for(const b of panel.querySelectorAll('[data-possess-dir]'))b.onclick=()=>command('step',{direction:b.dataset.possessDir});
 $('possession-speech').onsubmit=e=>{e.preventDefault();const message=$('possession-line').value.trim();if(message)command('speak',{message})};
 $('possession-attack').onclick=()=>command('attack',{targetId:target.value});$('possession-dash').onclick=()=>command('dash');$('possession-dodge').onclick=()=>command('dodge');
 function open(){if(!host||!self())return;onOpen();panel.hidden=false;status.textContent='Loading actors…';selection='';options();const ticket=++seq;socket.timeout(5000).emit('dm-npcs-list',{},(err,r)=>{if(panel.hidden||seq!==ticket)return;status.textContent=err||r?.error?'Could not load NPCs. Try reopening.':'';if(r?.editor)npcs=r.editor;options()})}
 function close(){panel.hidden=true;seq++;onClose()}
 function handleKey(e){if(e.key==='Escape'){close();return}if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||document.activeElement?.matches('input,textarea,select'))return;const dir=keydir[e.key.toLowerCase()];if(dir){e.preventDefault();command('step',{direction:dir})}}
 $('dm-possession-open').onclick=open;$('possession-close').onclick=close;
 socket.on('board-state',s=>{host=s.dm===true&&(!s.campaign||s.campaign.role==='host');board=s;if(s.npcEditor)npcs=s.npcEditor;if(!host&&!panel.hidden){panel.hidden=true;seq++}else if(!panel.hidden){if(!actor()&&selection)selection='';options()}});
 socket.on('custom-npcs',s=>{if(Array.isArray(s.editor)){npcs=s.editor;if(!panel.hidden)options()}});
 return {open,close,isOpen:()=>!panel.hidden,handleKey}
}
