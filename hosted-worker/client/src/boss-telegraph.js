import {bossAttackFlavor,isBoss,bossTokenSize} from './boss-effects.js';
// A server-confirmed hit is still not damage. This stays on the arena while
// the DM or acting player decides when to roll damage, and never changes HP.
export function bossTelegraphModel(board,objects,now){
 const p=board?.pendingDamage,e=board?.encounter;
 if(e?.phase!=='active'||!p?.id||!Number.isFinite(p.availableAt)||now<p.availableAt||!e.participants?.includes(p.attackerId)||!e.participants?.includes(p.targetId))return null;
 const a=objects.find(o=>o.id===p.attackerId&&o.type==='token'&&!o.hidden),b=objects.find(o=>o.id===p.targetId&&o.type==='token'&&!o.hidden);
 if(!a||!b||a.hp===0||b.hp===0)return null;
 const incoming=isBoss(a,e),targetBoss=isBoss(b,e);
 if(!incoming&&!targetBoss)return null;
 return {a,b,incoming,targetBoss,flavor:incoming?bossAttackFlavor(a.enemyPreset,a.attackDamageType):null,critical:!!p.critical}
}
export function drawBossTelegraph(c,w,h,board,objects,serverNow,t,reduced=false){
 const v=bossTelegraphModel(board,objects,serverNow);if(!v)return false;
 const {a,b,incoming,targetBoss,flavor,critical}=v,unit=Math.min(w,h);
 const ax=a.x*w,ay=a.y*h,bx=b.x*w,by=b.y*h,dx=bx-ax,dy=by-ay,hyp=Math.hypot(dx,dy);
 const color=critical?'#ffe4a2':flavor?.main||'#dfc47f',light=critical?'#fff1ca':flavor?.light||'#f6e2ab';
 const pulse=reduced?0:(1+Math.sin(t*.005))/2,rr=targetBoss?bossTokenSize(b,w,h)*.34:unit*.044;
 c.save();c.strokeStyle=color;c.lineWidth=Math.max(1.5,unit*.004);c.globalAlpha=.33+pulse*.14;
 // A narrow translucent warning lane, not an actual damage area or range.
 if(hyp>unit*.035){const nx=-dy/hyp,ny=dx/hyp,r=unit*(incoming?.036:.021);
  c.fillStyle=color;c.globalAlpha=.09+pulse*.04;c.beginPath();c.moveTo(ax+nx*r,ay+ny*r);c.lineTo(bx+nx*r,by+ny*r);c.lineTo(bx-nx*r,by-ny*r);c.lineTo(ax-nx*r,ay-ny*r);c.closePath();c.fill();
  c.strokeStyle=light;c.globalAlpha=.45+pulse*.20;c.lineWidth=Math.max(1,unit*.003);c.setLineDash([unit*.015,unit*.012]);c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.stroke();c.setLineDash([]);
 }
 c.strokeStyle=color;c.globalAlpha=.72+pulse*.20;c.lineWidth=Math.max(2,unit*.005);c.beginPath();c.ellipse(bx,by,rr,rr*.48,0,0,Math.PI*2);c.stroke();
 c.strokeStyle=light;c.globalAlpha=.42+pulse*.25;c.lineWidth=1.3;c.beginPath();c.ellipse(bx,by,rr*(1.14+pulse*.08),rr*.58,0,0,Math.PI*2);c.stroke();
 if(!reduced){for(let i=0;i<6;i++){const a=i*Math.PI/3+t*.0007;const xx=bx+Math.cos(a)*rr*1.25,yy=by+Math.sin(a)*rr*.65;c.fillStyle=light;c.fillRect(xx,yy,Math.max(2,unit*.005),Math.max(2,unit*.005))}}
 c.restore();return true
}
