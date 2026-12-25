import {initiativeEligible} from '../../shared/initiative.js';
// The only persistent turn decoration in an authored encounter is a warm
// glow behind the active combatant. It follows the actual sprite, not the
// grid anchor, and never exposes a hidden or defeated token.
export function activeTurnAura(board,token,{exploring=false}={}){
 return !exploring&&board?.encounter?.phase==='active'&&!!board.round&&token?.type==='token'&&!token.hidden&&token.id===board.activeTurn&&initiativeEligible(token);
}
export function paintTurnAura(c,x,footY,size,t,reduced=false,{boss=false}={}){
 if(![x,footY,size,t].every(Number.isFinite)||size<=0)return;
 const pulse=reduced?.5:.5+.5*Math.sin(t*.0023),rx=size*(boss?.66:.69),ry=size*(boss?.68:.87),center=footY-size*(boss?.43:.49);
 c.save();c.translate(x,center);c.scale(rx,ry);
 const glow=c.createRadialGradient(0,0,.12,0,0,1);
 glow.addColorStop(0,'rgba(255,225,143,'+(.19+.07*pulse)+')');
 glow.addColorStop(.45,'rgba(255,221,130,'+(.42+.09*pulse)+')');
 glow.addColorStop(.71,'rgba(248,187,76,'+(.24+.08*pulse)+')');
 glow.addColorStop(1,'rgba(242,169,61,0)');
 c.fillStyle=glow;c.fillRect(-1,-1,2,2);c.restore();
}
