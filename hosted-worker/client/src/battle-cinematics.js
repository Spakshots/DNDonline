import {drawArenaEntrance} from './battle-entrance.js';
import {defeatStyle as styleFor,defeatPose as poseFor,defeatDuration,defeatSound,drawDefeatBurst,defeatShake} from './battle-defeat.js';
// Presentation only: never mutates authoritative tokens, turns, or rewards.
const clamp=n=>Math.max(0,Math.min(1,n));
const hash=s=>Array.from(String(s)).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
const palette={
 forest:['#d7eea6','#8abf6e','The forest falls silent'],jungle:['#f0df8e','#85d1ae','The wilds awaken'],desert:['#ffe2a3','#e99a5d','The sands begin to stir'],snow:['#e6faff','#9fd9f4','The mountain holds its breath'],cave:['#e6cfff','#a08aff','Something stirs beneath'],storm:['#ffe19e','#e47c64','Thunder tears the sky'],coast:['#c5f9dc','#60c8d5','The sea turns restless'],swamp:['#d4eeba','#85b98f','A shape rises from the mist'],city:['#ffe4b0','#d5a572','The streets fall silent'],ruins:['#ffba91','#b986a9','Ancient stones tremble'],map:['#e8d6a9','#9ebeaf','The encounter begins']
};
export function defeatStyle(o){return styleFor(o)}
export function defeatPose(style,age,reduced=false){return poseFor(style,age,reduced)}
export function makeBattleCinematics({now=()=>performance.now(),reduced=()=>false,sound=()=>{},onVictory=()=>{}}={}){
 let activeId=null,intro=null,finale=null,victorySeen=false;const defeats=new Map(),seen=new Set(),visibleHP=new Map(),pendingDefeats=new Set();
 const complete=e=>typeof e?.won==='boolean'?e.won:e?.victoryReady===true||e?.rewarded===true;
 function clearFight(){defeats.clear();visibleHP.clear();pendingDefeats.clear();finale=null;victorySeen=false}
 function scheduleVictory(e){
  if(e?.id!==activeId||!complete(e)||victorySeen||pendingDefeats.size)return;
  victorySeen=true;
  // The server decides whether ALL enemies are defeated, including private
  // tokens. Never infer a victory from only the subset visible to this player.
  const at=Math.max(now(),...Array.from(defeats.values(),d=>d.at+defeatDuration(d.style)+100));
  finale={name:e.name,at,played:false};
  // After the final defeat animation, go straight to the full-screen victory overlay.
  onVictory(at-now()+100);
 }
 function sync(objects,e){
  if(e?.phase!=='active'||e.id!==activeId)return;
  const next=new Map((objects||[]).filter(o=>o.type==='token'&&!o.ownerId&&!o.hidden&&e.participants?.includes(o.id)).map(o=>[o.id,o.hp]));
  for(const [id,hp] of next){
   const old=visibleHP.get(id);
   if(old>0&&hp===0&&!defeats.has(id))pendingDefeats.add(id);
   if(old===0&&hp>0){defeats.delete(id);pendingDefeats.delete(id)}
  }
  for(const id of pendingDefeats)if(!next.has(id))pendingDefeats.delete(id);
  visibleHP.clear();for(const [id,hp] of next)visibleHP.set(id,hp);
  if(!complete(e)){finale=null;victorySeen=false}
  // A visible HP transition waits for the corresponding damage-roll reveal
  // (or explicit DM-health event) before showing victory. Hidden enemies
  // add no visible animation; authoritative completion can still proceed.
  scheduleVictory(e);
 }
 function enter(e){
  if(e?.phase!=='active'){activeId=null;intro=null;clearFight();return}
  if(activeId===e.id)return;activeId=e.id;clearFight();victorySeen=complete(e);
  if(victorySeen||seen.has(e.id))return;seen.add(e.id);if(seen.size>50)seen.delete(seen.values().next().value);
  intro={at:now(),name:e.name,terrain:e.terrain};sound('encounter-'+(palette[e.terrain]?e.terrain:'forest'))
 }
 function defeat(r,objects,e){
  if(e?.phase!=='active'||e.id!==activeId||Object.hasOwn(r||{},'encounterId')&&r.encounterId!==e.id||!r?.hit||r.remaining!==0||!(r.damage>0)||!e.participants?.includes(r.targetId))return false;
  const target=objects.find(o=>o.id===r.targetId&&!o.hidden&&!o.ownerId&&o.type==='token');
  if(!target||target.hp!==0||defeats.has(target.id))return false;
  const style=defeatStyle(target);defeats.set(target.id,{at:now(),x:target.x,y:target.y,style,boss:!!target.boss});sound(defeatSound(style,!!target.boss));
  pendingDefeats.delete(target.id);scheduleVictory(e);
  return true
 }
 function pose(id,t){const d=defeats.get(id);return d?defeatPose(d.style,Math.max(0,t-d.at),reduced()):null}
 function transform(c,id,t,x,y){const p=pose(id,t);if(!p)return false;c.globalAlpha*=p.alpha;c.translate(x,y+p.dy);c.rotate(p.angle);c.scale(1,p.sy);c.translate(-x,-y);return true}
 function ambient(c,t,w,h,e){
  if(e?.phase!=='active'||reduced())return;
  const [light,base]=palette[e.terrain]||palette.forest,seed=hash(e.id)%997;
  c.save();for(let i=0;i<30;i++){const phi=i*2.4+seed,a=(t*.008*(i%3+1)+i*179+seed)%w,b=((i*151+seed)%h+Math.sin(t*.0014+phi)*17+h)%h,glow=.12+.30*(.5+.5*Math.sin(t*.002+phi));c.globalAlpha=glow*.28;c.fillStyle=base;c.fillRect(a-3,b-3,8,8);c.globalAlpha=glow;c.fillStyle=light;c.fillRect(a,b,i%5===0?3:2,i%5===0?3:2)}c.restore();
 }
 function overlay(c,t,w,h,e){
  if(e?.phase!=='active')return;
  const unit=Math.min(w,h),[light,base,subtitle]=palette[e.terrain]||palette.forest;
  for(const d of defeats.values())drawDefeatBurst(c,w,h,d,t-d.at,[light,base],reduced());
  const message=(alpha,title,detail,color)=>{const y=h*.38;c.save();c.globalAlpha=alpha;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#111815ea';c.fillRect(w*.13,y-50,w*.74,100);c.strokeStyle=color;c.lineWidth=2;c.strokeRect(w*.13,y-50,w*.74,100);c.font='bold '+Math.max(11,unit*.022)+'px monospace';c.fillStyle=color;c.fillText(detail,w*.5,y-21,w*.66);c.font='bold '+Math.max(23,unit*.056)+'px monospace';c.fillStyle='#fff1d3';c.fillText(title,w*.5,y+15,w*.66);c.restore()};
  if(intro){const age=t-intro.at;if(age>=2350)intro=null;else if(age>=0){const p=clamp(age/2350),a=Math.min(1,age/230)*(1-clamp((age-1550)/800));
   drawArenaEntrance(c,w,h,intro.terrain,p,reduced());
   message(a,intro.name||'Encounter',subtitle,light);
  }}
  if(finale&&t>=finale.at&&!finale.played){finale.played=true;sound('battle-victory')}
 }
 return {enter,sync,defeat,pose,transform,ambient,overlay,shake(t,w,h){let x=0,y=0;for(const d of defeats.values()){const p=defeatShake(d,t-d.at,w,h,reduced());x+=p.x;y+=p.y}return {x:Math.max(-10,Math.min(10,x)),y:Math.max(-7,Math.min(7,y))}},clear(){activeId=null;intro=null;clearFight()}};
}
