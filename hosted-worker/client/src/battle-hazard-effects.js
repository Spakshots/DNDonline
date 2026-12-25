import {BATTLE_HAZARDS} from '../../shared/battle-hazards.js';
const typeStyles={Fire:'fire',Cold:'frost',Lightning:'storm',Poison:'venom',Acid:'venom',Bludgeoning:'blunt',Piercing:'arrow',Necrotic:'shadow',Force:'arcane'};
export function hazardSound(type){return 'combat-fx-impact-'+(typeStyles[type]||'blunt')}
const clamp=n=>Math.max(0,Math.min(1,n));
export function createBattleHazardEffects({now=()=>performance.now(),reduced=()=>false}={}){
 let current=[];
 function add(r){if(!r?.encounterId||!Array.isArray(r.rows))return;const preset=Object.values(BATTLE_HAZARDS).find(v=>v.name===r.name);current.push({...r,at:now(),color:preset?.color||'#e9cc92'});if(current.length>4)current.shift()}
 function draw(c,w,h,objects,encounterId,t){
  current=current.filter(r=>t-r.at<2000&&r.encounterId===encounterId);
  const unit=Math.min(w,h);
  for(const r of current){
   const age=Math.max(0,t-r.at),p=clamp(age/1700),alpha=Math.min(1,age/100)*(1-p);if(!alpha)continue;
   const targets=r.rows.map(row=>objects.find(o=>o.id===row.id&&!o.hidden)).filter(Boolean);if(!targets.length)continue;
   c.save();for(const o of targets){const x=o.x*w,y=o.y*h,rad=unit*(.03+.10*p);
    c.strokeStyle=r.color;c.globalAlpha=alpha*.95;c.lineWidth=3;c.beginPath();c.ellipse(x,y,rad,rad*.55,0,0,Math.PI*2);c.stroke();
    if(!reduced())for(let i=0;i<16;i++){const a=i*2.39996,rr=rad*(.5+i%4*.16),xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr*.6;c.fillStyle=r.color;c.fillRect(xx,yy-age*.014*(i%3+1),2+i%3,3+i%4)}
   }
   const bx=w*.27,bw=w*.46,by=h*.10,bh=Math.max(35,unit*.07);c.globalAlpha=alpha;c.fillStyle='#121b18ed';c.fillRect(bx,by,bw,bh);c.strokeStyle=r.color;c.lineWidth=1.4;c.strokeRect(bx,by,bw,bh);c.fillStyle='#f8e7c1';c.font='bold '+Math.max(13,unit*.024)+'px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText(r.name+' · '+r.type,w/2,by+bh*.5,bw-10);c.restore()
  }
 }
 return {add,draw,clear(){current=[]}}
}
