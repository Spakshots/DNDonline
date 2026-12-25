import {paintZone,drawCharacter,drawEquipment,FRAME_W,FRAME_H} from './art.js';
import {RACES} from '/shared/races.js';
import {zoneInfo,COLS,ROWS,TILE} from '/shared/map.js';
import {populationFor,npcPosition} from '/shared/population.js';
const $=id=>document.getElementById(id);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const sizeW=COLS*TILE,sizeH=ROWS*TILE;

export function setupSpectator({socket,self,roster,names,onOpen,onClose}){
 const panel=$('spectator-panel'),choice=$('spectator-player'),canvas=$('spectator-canvas'),ctx=canvas.getContext('2d');
 const terrain=document.createElement('canvas');terrain.width=sizeW;terrain.height=sizeH;const bg=terrain.getContext('2d');
 const frame=document.createElement('canvas');frame.width=sizeW;frame.height=sizeH;const f=frame.getContext('2d');
 const sprite=document.createElement('canvas');sprite.width=FRAME_W;sprite.height=FRAME_H;const sc=sprite.getContext('2d');
 let host=false,selected=null,view=null,zone=null,stamp=0,timer=0,animation=0,serial=0,pending=false;
 const rendered=new Map();
 function avatar(p,t,label,emphasized=false){
  const race=RACES[p.race]||RACES[0],side=p.facing==='left'||p.facing==='right',dir=side?'side':p.facing==='up'?'up':'down',step=Math.floor(t/(p.moving?160:420))%4;
  sc.clearRect(0,0,FRAME_W,FRAME_H);drawCharacter(sc,race,dir,step,0,!p.moving);drawEquipment(sc,p.equipment,dir,step,0,!p.moving);
  const scale=(race.size||1)*.82,w=FRAME_W*scale,h=FRAME_H*scale;
  f.save();f.translate(Math.round(p.x),Math.round(p.y));if(emphasized){f.strokeStyle='#f7d991';f.lineWidth=1.3;f.beginPath();f.ellipse(0,-1,11,4,0,0,Math.PI*2);f.stroke()}
  if(p.facing==='left')f.scale(-1,1);f.imageSmoothingEnabled=false;f.drawImage(sprite,-w/2,-h*.95,w,h);f.restore();
  if(label){f.font='8px monospace';f.textAlign='center';f.strokeStyle='#152b23';f.lineWidth=2;f.strokeText(label,p.x,p.y-h-3);f.fillStyle=emphasized?'#ffdfa0':'#fff3d6';f.fillText(label,p.x,p.y-h-3)}
 }
 function draw(t=performance.now()){
  if(panel.hidden)return;
  if(view){
   const target=view.target;if(zone!==target.zone){zone=target.zone;bg.clearRect(0,0,sizeW,sizeH);paintZone(bg,zone,true);rendered.clear()}
   f.clearRect(0,0,sizeW,sizeH);f.drawImage(terrain,0,0);
   const now=view.at+(performance.now()-stamp),pop=populationFor(zone);
   for(const npc of pop.npcs||[]){const p=npcPosition(npc,now);avatar({...p,race:npc.race},t,null)}
   for(const n of view.npcs||[])avatar({...n,facing:n.facing||'down',moving:!!n.moving},t,null);
   for(const p of [...view.peers].sort((a,b)=>(a.id===target.id?1:0)-(b.id===target.id?1:0)||a.y-b.y)){
    let pos=rendered.get(p.id);if(!pos||Math.hypot(p.x-pos.x,p.y-pos.y)>100)pos={x:p.x,y:p.y};pos.x+=(p.x-pos.x)*.12;pos.y+=(p.y-pos.y)*.12;rendered.set(p.id,pos);avatar({...p,...pos},t,p.name,p.id===target.id)
   }
   const pos=rendered.get(target.id)||target,w=canvas.width,h=canvas.height,x=clamp(Math.round(pos.x-w/2),0,sizeW-w),y=clamp(Math.round(pos.y-h/2),0,sizeH-h);
   ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,w,h);ctx.drawImage(frame,x,y,w,h,0,0,w,h);
  }else{ctx.fillStyle='#142d24';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#dfca93';ctx.textAlign='center';ctx.font='11px monospace';ctx.fillText('Choose an online player to watch.',canvas.width/2,canvas.height/2)}
  animation=requestAnimationFrame(draw)
 }
 function poll(){if(panel.hidden||!host||!selected||pending)return;pending=true;const gen=serial;
  socket.timeout(3500).emit('dm-spectate',{id:selected},(err,r)=>{pending=false;if(panel.hidden||gen!==serial)return;
   if(err||r?.error||!r?.view){view=null;$('spectator-live').textContent='Not available';$('spectator-status').textContent=r?.error||'Waiting for a connection…';return}
   view=r.view;stamp=performance.now();$('spectator-location').textContent=names()[view.target.zone]||zoneInfo(view.target.zone)?.name||'Exploring';$('spectator-live').textContent='● LIVE · '+view.target.name;$('spectator-status').textContent=''
  })
 }
 function select(){selected=choice.value||null;serial++;view=null;rendered.clear();$('spectator-location').textContent='Connecting…';$('spectator-live').textContent='';$('spectator-status').textContent=selected?'Waiting for player position…':'No online players to watch.';poll()}
 function open(id){if(!host||!self())return;onOpen();panel.hidden=false;choice.replaceChildren(new Option('Choose an online player',''));for(const p of roster().filter(p=>p.id!==self()&&p.active))choice.add(new Option(p.name,p.id));if(id&&[...choice.options].some(o=>o.value===id))choice.value=id;select();clearInterval(timer);timer=setInterval(poll,1000);cancelAnimationFrame(animation);draw()}
 function close(){panel.hidden=true;serial++;clearInterval(timer);cancelAnimationFrame(animation);view=null;rendered.clear();onClose()}
 $('dm-spectator-open').onclick=()=>open();$('spectator-close').onclick=close;choice.onchange=select;
 socket.on('board-state',state=>{host=state.dm===true&&(!state.campaign||state.campaign.role==='host');if(!host&&!panel.hidden)close()});
 return {open,close,isOpen:()=>!panel.hidden};
}
