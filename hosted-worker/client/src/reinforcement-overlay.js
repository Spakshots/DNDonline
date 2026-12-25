// Private DM spawn markers; no map manipulation or player projection.
export function paintReinforcementDraft(c,w,h,plan){
 if(!plan?.additions?.length)return false;c.save();c.strokeStyle='#e9b18c';c.fillStyle='#e9b18c';c.lineWidth=2;c.globalAlpha=.95;c.setLineDash([5,4]);const unit=Math.min(w,h);
 for(const [i,o] of plan.additions.entries()){const x=o.x*w,y=o.y*h,r=unit*.033;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.save();c.setLineDash([]);c.lineWidth=5;c.strokeStyle='#11211a';c.stroke();c.restore();c.stroke();c.font='bold '+Math.max(12,unit*.022)+'px monospace';c.textAlign='center';c.textBaseline='middle';c.save();c.setLineDash([]);c.lineWidth=3;c.strokeStyle='#101d18';c.strokeText('+'+(i+1),x,y);c.fillText('+'+(i+1),x,y);c.restore()}
 c.restore();return true
}
