// Explicit host-only control of authored world NPCs and unowned battle enemies.
// No action here can impersonate or move a player-owned character or token.
import {canStand} from './map.js';
import {moveToken,tokenAction,resolveAttack} from './tabletop-tokens.js';
const dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const clean=(s,n)=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):'';
export function controlNpc(list,players,online,dm,d,now=Date.now()){
 if(!dm)return {error:'Dungeon Master permission required.'};
 const npc=list.find(n=>n.id===d?.id);if(!npc)return {error:'Choose an authored NPC in this campaign.'};
 if(d.action==='step'){
  if(!Object.hasOwn(dirs,d.direction))return {error:'Choose a direction.'};
  if(now-(npc._possessAt||0)<90)return {error:'Wait a moment before moving again.'};
  const [dx,dy]=dirs[d.direction],x=npc.x+dx*8,y=npc.y+dy*8;
  for(let k=1;k<=8;k++)if(!canStand(npc.x+dx*k,npc.y+dy*k,npc.zone))return {error:'The path is blocked.'};
  if(list.some(n=>n.id!==npc.id&&n.zone===npc.zone&&Math.hypot(n.x-x,n.y-y)<10))return {error:'Another NPC is in the way.'};
  Object.assign(npc,{x,y,facing:d.direction,_possessAt:now});return {npc,message:'Moved '+npc.name+'.'}
 }
 if(d.action==='speak'){
  const message=clean(d.message,300);if(!message)return {error:'Enter dialogue for this NPC.'};
  if(now-(npc._lastSpeech||0)<800)return {error:'Wait a moment before speaking again.'};
  npc._lastSpeech=now;const recipients=Object.values(players).filter(p=>online.has(p.id)&&!p.ghost&&p.zone===npc.zone&&Math.hypot(p.x-npc.x,p.y-npc.y)<=110).map(p=>p.id);
  return {npc,speech:{npcId:npc.id,name:npc.name,message},recipients,message:npc.name+' spoke to '+recipients.length+' nearby player'+(recipients.length===1?'':'s')+'.'}
 }
 return {error:'Unknown NPC command.'}
}
const box=(o,x,y)=>x>=Math.min(o.x,o.x2)&&x<=Math.max(o.x,o.x2)&&y>=Math.min(o.y,o.y2)&&y<=Math.max(o.y,o.y2);
export function controlEnemy(board,players,actor,dm,d,roll,options={}){
 if(!dm)return {error:'Dungeon Master permission required.'};
 const enemy=board.objects.find(o=>o.id===d?.id&&o.type==='token'&&!o.ownerId&&!o.hidden);
 if(!enemy)return {error:'Choose a visible unowned enemy token. Player tokens cannot be possessed.'};
 if(!board.active)return {error:'Open the battle map first.'};
 if(board.encounter&&(board.encounter.phase!=='active'||!board.encounter.tokenIds.includes(enemy.id)))return {error:'Start the encounter before controlling its enemies.'};
 if(d.action==='step'){
  if(!Object.hasOwn(dirs,d.direction))return {error:'Choose a direction.'};
  const n=board.grid||24,[dx,dy]=dirs[d.direction],x=(Math.round(enemy.x*n)+dx)/n,y=(Math.round(enemy.y*n)+dy)/n;
  if(board.objects.some(o=>o.id!==enemy.id&&!o.hidden&&(['building','wall'].includes(o.type)&&[.25,.5,.75,1].some(t=>box(o,enemy.x+(x-enemy.x)*t,enemy.y+(y-enemy.y)*t))||o.type==='token'&&Math.hypot(o.x-x,o.y-y)<.5/n)))return {error:'The path is blocked.'};
  const err=moveToken(board,enemy,enemy.ownerId,{x,y});if(err)return {error:err};return {enemy,message:'Moved '+(enemy.label||'enemy')+'.'}
 }
 if(['dash','dodge'].includes(d.action)){const r=tokenAction(board,enemy,actor,true,d.action);if(r.error)return r;return {enemy,actionResult:r,message:(enemy.label||'Enemy')+' uses '+d.action+'.'}}
 if(d.action==='attack'){
  const target=board.objects.find(o=>o.id===d.targetId&&o.type==='token'&&!o.hidden&&!players[o.ownerId]?.ghost);
  if(!target||target.id===enemy.id||board.encounter&&!board.encounter.tokenIds.includes(target.id))return {error:'Choose a visible combat target.'};
  const r=resolveAttack(board,enemy,target,actor,true,null,roll,null,options);if(r.error)return r;
  return {enemy,attackResult:r,message:r.awaitingDamage?'Hit confirmed. Roll damage in the combat bar.':r.hit?(enemy.label||'Enemy')+' hit '+(target.label||'target')+' for '+r.damage+'.':(enemy.label||'Enemy')+' missed.'}
 }
 return {error:'Unknown enemy command.'}
}
