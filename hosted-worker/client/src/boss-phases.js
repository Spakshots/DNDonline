import {bossFlavor,isBoss} from './boss-effects.js';
// Cinematic thresholds are presentation only. A real revealed HP loss is the
// trigger: snapshots, healing, temporary HP, and reconnects cannot replay it.
const clamp=n=>Math.min(1,Math.max(0,n));
const duration=3000;
const words={
 storm:['The storm gathers','Eye of the tempest'],ice:['Frost deepens','Winter’s last fury'],
 crystal:['Crystalline resonance','The core fractures'],venom:['Corrosive fury','Venom unleashed'],water:['The tide rises','Riptide’s edge'],wind:['The winds turn','The final gale'],shadow:['The shadows gather','Darkness closes in'],fire:['Embers awaken','Inferno rising'],radiant:['Light fractures','The final radiance'],earth:['The ground trembles','Last stand']
};
export function bossPhaseCrossing(previous,remaining,max){
 if(![previous,remaining,max].every(Number.isFinite)||max<=0||remaining<=0||previous<=remaining||previous>max)return 0;
 if(previous/max>.25&&remaining/max<=.25)return 2;
 if(previous/max>.5&&remaining/max<=.5)return 1;
 return 0
}
export function phaseCaption(preset,phase){const f=bossFlavor(preset);return (words[f.key]||words.earth)[phase-1]||''}
export function makeBossPhases({now=()=>performance.now(),reduced=()=>false,sound=()=>{},onPhase=()=>{}}={}){
 let encounterId=null,cue=null;const fired=new Map();
 function sync(objects,e){
  const id=e?.phase==='active'?e.id:null;
  if(id!==encounterId){encounterId=id;cue=null}
  if(cue&&!objects.some(o=>o.id===cue.id&&!o.hidden&&o.hp>0))cue=null;
 }
 function reveal(r,objects,e){
  if(e?.phase!=='active'||e.id!==encounterId||Object.hasOwn(r||{},'encounterId')&&r.encounterId!==e.id||!r?.hit||r.private||r.awaitingDamage||!(r.hpLost>0))return false;
  const o=objects.find(o=>o.id===r.targetId&&!o.hidden&&o.hp>0&&isBoss(o,e)&&e.participants?.includes(o.id));
  if(!o)return false;
  const stage=bossPhaseCrossing(r.remaining+r.hpLost,r.remaining,o.maxHp);
  if(!stage||o.hp/o.maxHp>(stage===2?.25:.5))return false;
  const key=e.id+':'+o.id,last=fired.get(key)||0;
  if(stage<=last)return false;
  // One strongest cue if a single hit crosses both thresholds. Healing and
  // repeated damage below a previously announced threshold never retrigger.
  fired.set(key,stage);
  if(fired.size>160)fired.delete(fired.keys().next().value);
  const flavor=bossFlavor(o.enemyPreset);
  cue={id:o.id,name:o.label||'Boss',caption:phaseCaption(o.enemyPreset,stage),stage,flavor,at:now(),x:o.x,y:o.y};
  sound(flavor,stage===2?'phase-desperate':'phase-wounded');onPhase({name:cue.name,caption:cue.caption,stage});
  return true
 }
 function current(t){if(cue&&t-cue.at>=duration)cue=null;return cue&&t>=cue.at?cue:null}
 function floor(c,t,w,h,objects){
  const p=current(t);if(!p||reduced())return;
  const o=objects.find(o=>o.id===p.id&&!o.hidden&&o.hp>0);if(!o)return;
  const age=t-p.at,u=Math.min(w,h),k=clamp(age/duration),x=o.x*w,y=o.y*h,r=u*(.055+.29*k),f=p.flavor;
  c.save();c.globalAlpha=(1-k)*.38;c.strokeStyle=f.main;c.lineWidth=p.stage===2?4:2;
  for(let i=0;i<2;i++){c.beginPath();c.ellipse(x,y,r*(1-i*.33),r*(.42-i*.12),0,0,Math.PI*2);c.stroke()}
  // Distinct secondary particles, confined to the boss's footprint.
  c.globalAlpha=(1-k)*.8;
  for(let i=0;i<(p.stage===2?34:22);i++){
   const phi=i*2.39996,xx=x+Math.cos(phi)*r*(.6+i%5*.09),yy=y+Math.sin(phi)*r*.48-age*.009*(i%3);
   c.fillStyle=i%3?f.main:f.light;
   if(f.key==='storm'){c.fillRect(xx,yy,2,8);c.fillRect(xx-2,yy+5,6,2)}
   else if(f.key==='ice'||f.key==='crystal'){c.beginPath();c.moveTo(xx,yy-6);c.lineTo(xx+4,yy);c.lineTo(xx,yy+6);c.lineTo(xx-4,yy);c.closePath();c.fill()}
   else c.fillRect(xx,yy,3+i%4,3+i%3);
  }
  c.restore()
 }
 function overlay(c,t,w,h){
  const p=current(t);if(!p)return;
  const age=t-p.at,alpha=Math.min(1,age/180)*(1-clamp((age-2300)/700)),unit=Math.min(w,h),boxW=Math.min(w*.83,380),x=(w-boxW)/2,y=h*.63,hh=Math.max(40,unit*.095);
  c.save();c.globalAlpha=alpha;c.fillStyle='#141916ed';c.fillRect(x,y,boxW,hh);c.strokeStyle=p.flavor.main;c.lineWidth=1.5;c.strokeRect(x,y,boxW,hh);
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=p.flavor.light;c.font='bold '+Math.max(10,unit*.018)+'px monospace';c.fillText(p.name+' · '+(p.stage===2?'CRITICAL':'WOUNDED'),w/2,y+hh*.29,boxW-16);
  c.fillStyle='#fff1ce';c.font='bold '+Math.max(13,unit*.027)+'px monospace';c.fillText(p.caption,w/2,y+hh*.72,boxW-16);c.restore()
 }
 return {sync,reveal,floor,overlay,current,clear(){cue=null;encounterId=null}};
}
