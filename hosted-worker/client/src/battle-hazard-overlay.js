import {BATTLE_HAZARDS} from '../../shared/battle-hazards.js';
// This is DM-only draft geometry; nothing is sent to the party until
// the Dungeon Master actually confirms the server-validated hazard.
export function drawHazardDraft(c,w,h,draft,objects){
 if(!draft)return false;
 const preset=BATTLE_HAZARDS[draft.preset],color=preset?.color||'#e5c896',unit=Math.min(w,h);
 c.save();
 if(draft.area){const {grid,cx,cy,radius}=draft.area,n=radius/5,x1=Math.max(0,cx-n-.5)*w/grid,x2=Math.min(grid,cx+n+.5)*w/grid,y1=Math.max(0,cy-n-.5)*h/grid,y2=Math.min(grid,cy+n+.5)*h/grid;
  c.fillStyle=color;c.globalAlpha=.10;c.fillRect(x1,y1,x2-x1,y2-y1);c.globalAlpha=.75;c.strokeStyle=color;c.lineWidth=Math.max(1.5,unit*.004);c.setLineDash([6,5]);c.strokeRect(x1,y1,x2-x1,y2-y1);c.setLineDash([]);
 }
 for(const t of objects.filter(o=>!o.hidden&&draft.ids.includes(o.id))){
  const x=t.x*w,y=t.y*h,r=unit*.036;c.strokeStyle=color;c.lineWidth=2.5;c.globalAlpha=.88;c.beginPath();c.ellipse(x,y,r,r*.46,0,0,Math.PI*2);c.stroke()
 }
 c.restore();return true
}
