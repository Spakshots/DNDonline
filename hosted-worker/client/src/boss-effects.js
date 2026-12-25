import {bossPostureScale} from './battle-posture.js';
import {paintEnemy} from './enemy-art.js';
import {paintColossalCreature} from './colossal-creatures.js';
import {presetDamageType} from '../../shared/damage-affinities.js';
// Battle-only presentation. The authoritative token position and resolved attack never change.
const FOREST={key:'earth',main:'#dfac76',light:'#fff1c8',deep:'#977052',fog:'#b9a58b'};
const CRYSTAL={key:'crystal',main:'#a9b5ff',light:'#e9efff',deep:'#5a61a2',fog:'#a4aeff'};
const ICE={key:'ice',main:'#a8e5f1',light:'#e5fcff',deep:'#5d899d',fog:'#b9e3ed'};
const STORM={key:'storm',main:'#ecbf77',light:'#fff1ab',deep:'#517c8c',fog:'#a4b7c3'};
const VENOM={key:'venom',main:'#9bbf68',light:'#e3f4b1',deep:'#496b3b',fog:'#78975e'};
const WATER={key:'water',main:'#79c7c9',light:'#d6f7ef',deep:'#427582',fog:'#8ab0ae'};
const WIND={key:'wind',main:'#d2dcb9',light:'#f2f8e0',deep:'#769178',fog:'#b2c4ad'};
const SHADOW={key:'shadow',main:'#bea0df',light:'#f1d6ff',deep:'#6b4b84',fog:'#9f83ad'};
const FIRE={key:'fire',main:'#f0a05a',light:'#fff0bd',deep:'#9e423a',fog:'#c17a58'};
const RADIANT={key:'radiant',main:'#e8cf83',light:'#fff7d9',deep:'#9c7848',fog:'#dcc79d'};
const LEGACY=new Set(['drake','yeti','crystal']);
export function isBoss(o,encounter){
 return o?.type==='token'&&!o.ownerId&&!o.reinforcement&&(o.boss===true||(!encounter?.bossId&&encounter?.phase==='active'&&encounter.participants?.includes(o.id)&&LEGACY.has(o.enemyPreset)));
}
const signatures={
 drake:{...STORM,move:'swoop',voice:62,caption:'Storm breath'},yeti:{...ICE,move:'slam',voice:47,caption:'Avalanche slam'},
 crystal:{...CRYSTAL,move:'cast',voice:220,caption:'Crystal surge'},knight:{...FOREST,move:'lunge',voice:111,caption:'Crown cleave',main:'#ee997f',light:'#ffe1db'},
 sentinel:{...FOREST,move:'slam',voice:57,caption:'Sandstone tremor',main:'#e9c072',light:'#ffebad'},guardian:{...FOREST,move:'slam',voice:41,caption:'Stonebreaker stomp',main:'#d0b292',light:'#fff0db'},
 icewraith:{...ICE,move:'cast',voice:310,caption:'Glacier hex',main:'#b5c9ff',light:'#e9ecff'},mystic:{...CRYSTAL,move:'cast',voice:277,caption:'Shrine hex',main:'#e5a7e5',light:'#ffe3fc'},
 spirit:{...SHADOW,move:'swoop',voice:294,caption:'Mist rush',main:'#addfcb',light:'#ebfff6'},
 frostzombie:{...ICE,move:'lunge',voice:84,caption:'Frozen grasp',main:'#8bc6db',light:'#e5faff'},
 scout:{...WIND,move:'cast',voice:183,caption:'Volley from the wilds',effect:'arrow'},
 brute:{...FOREST,move:'slam',voice:39,caption:'Crushing fists'},
 beast:{...FOREST,move:'lunge',voice:76,caption:'Rending jaws'},
 wolf:{...FOREST,move:'lunge',voice:89,caption:'Pack leader’s bite',effect:'fang'},
 deer:{...FOREST,move:'lunge',voice:133,caption:'Antler charge'},
 bear:{...FOREST,move:'slam',voice:35,caption:'Thunderous paw'},
 bird:{...WIND,move:'swoop',voice:341,caption:'Talon dive'},
 fox:{...FOREST,move:'lunge',voice:157,caption:'Quickfang strike',effect:'fang'},
 hare:{...FOREST,move:'swoop',voice:392,caption:'Leaping kick'},
 lizard:{...FOREST,move:'lunge',voice:145,caption:'Scale-snap bite',effect:'fang'},
 frog:{...WATER,move:'swoop',voice:104,caption:'Marsh leap'},
 boar:{...FOREST,move:'lunge',voice:53,caption:'Bristleback rush'},
 serpent:{...VENOM,move:'cast',voice:171,caption:'Canopy venom'},
 spider:{...VENOM,move:'lunge',voice:136,caption:'Silken fang'},
 crocodile:{...WATER,move:'lunge',voice:49,caption:'Death roll'},
 scorpion:{...VENOM,move:'cast',voice:153,caption:'Dune stinger'},
 raider:{...FOREST,move:'lunge',voice:118,caption:'Sandblade sweep'},
 slime:{...VENOM,move:'slam',voice:69,caption:'Corrosive wave'},
 crab:{...WATER,move:'slam',voice:97,caption:'Breakwater crush'},
 pirate:{...WATER,move:'lunge',voice:123,caption:'Corsair cutlass'},
 bat:{...WIND,move:'swoop',voice:421,caption:'Echo dive'},
 bandit:{...FOREST,move:'lunge',voice:147,caption:'Roadside ambush'}
};
function hashString(s){let h=0;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))>>>0;return h}
const accent=['#eaa874','#cab2ed','#aecf96','#92c5d0','#dfa4a6','#c0b997'];
export function bossFlavor(key){
 if(Object.hasOwn(signatures,key))return signatures[key];
 const id=hashString(key);
 return {...FOREST,main:accent[id%accent.length],move:['lunge','slam','swoop','cast'][id%4],voice:69+id%120,caption:['Raking strike','Ground crush','Rushing strike','Wild surge'][id%4],variant:id%17}
}
// Respect a DM's custom damage type rather than keeping a misleading
// lightning/ice attack caption or visual when they configure another element.
const damageFlavors={Fire:[FIRE,'Flame surge','cast'],Cold:[ICE,'Frost surge','cast'],Lightning:[STORM,'Lightning surge','cast'],Thunder:[STORM,'Thunderclap','slam'],Force:[CRYSTAL,'Arcane surge','cast'],Psychic:[SHADOW,'Mind pulse','cast'],Necrotic:[SHADOW,'Withering grasp','cast'],Poison:[VENOM,'Venom strike','cast'],Acid:[VENOM,'Acid wave','cast'],Radiant:[RADIANT,'Radiant burst','cast'],Slashing:[FOREST,'Raking strike','lunge'],Piercing:[FOREST,'Piercing strike','lunge'],Bludgeoning:[FOREST,'Ground crush','slam']};
export function bossAttackFlavor(preset,damageType){
 const f=bossFlavor(preset),override=Object.hasOwn(damageFlavors,damageType)?damageFlavors[damageType]:null;
 if(!override||damageType===presetDamageType(preset))return f;
 const [palette,caption,move]=override;return {...f,...palette,caption,move,effect:null};
}
const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
const sine=n=>Math.sin(Math.PI*clamp(n));
const nose=(x,y)=>Math.hypot(x,y)||1;
export function bossAttackPose(age,dx,dy,reduced=false,move="lunge"){
 if(reduced||age<0||age>=1020)return {x:0,y:0,sx:1,sy:1,flare:0,wind:0};
 const length=nose(dx,dy),u=dx/length,v=dy/length;
 const wind=age<275?sine(age/550):1-clamp((age-275)/145);
 const rush=age<270?0:age<435?clamp((age-270)/165):1-clamp((age-435)/540);
 const distance=move==='cast'?-4*wind+5*rush:move==='slam'?-6*wind+15*rush:move==='swoop'?-14*wind+47*rush:-16*wind+37*rush;
 const lift=move==='slam'?24*wind+5*rush:move==='swoop'?27*rush:move==='cast'?11*wind+9*rush:7*rush;
 return {x:u*distance,y:v*distance-lift,sx:1+.13*rush-.09*wind,sy:1+.11*wind-.06*rush,flare:Math.max(wind*.5,rush),wind};
}
function poly(c,col,...points){
 c.fillStyle=col;c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.closePath();c.fill();
}
function line(c,col,width,pts){
 c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.stroke();
}
// The boss silhouettes are bespoke 64 px art, not a scaled ordinary roster sprite.
function paintBoss(c,o,f,t,pose){
 const ink='#161d27',armor=f.deep,light=f.main,eye=f.light,step=Math.floor(t/420)%2,fl=pose.flare||0;
 const rect=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const P=(col,...pts)=>poly(c,col,...pts);
 if(o.enemyPreset==='drake'){
  const lift=step*2-Math.round(fl*7);
  for(const flip of [1,-1]){c.save();c.translate(flip<0?64:0,0);c.scale(flip,1);
   P(ink,[29,25],[16,11+lift],[5,6+lift],[0,13+lift],[2,35],[8,29],[11,37],[15,31],[24,42]);
   P(armor,[27,27],[14,14+lift],[5,9+lift],[3,13+lift],[5,30],[9,26],[12,32],[15,27],[23,37]);
   P('#658793',[25,28],[12,15+lift],[6,12+lift],[8,23],[10,21],[13,28],[15,24],[23,34]);
   line(c,'#37394b',1.3,[[5,13+lift],[14,24],[24,32]]);
   line(c,light,1,[[5,9+lift],[13,13+lift],[20,20+lift]]);c.restore()
  }
  P(ink,[22,36],[12,44],[6,44],[1,49],[13,52],[25,47],[39,51],[49,49],[50,44],[43,39],[43,26],[38,14],[33,12],[27,14],[21,26]);
  P(armor,[22,37],[11,46],[4,48],[14,49],[25,44],[38,47],[47,46],[43,41],[40,26],[37,17],[28,16],[24,25]);
  P('#73929b',[25,26],[29,16],[35,16],[39,26],[37,39],[31,45],[26,40]);
  P(light,[27,27],[33,24],[37,27],[36,40],[31,44],[27,39]);
  for(let j=0;j<4;j++)line(c,'#8e775e',1,[[27,30+j*3],[33,29+j*3],[36,30+j*3]]);
  P(ink,[22,15],[21,7],[26,10],[27,15],[36,15],[38,8],[44,6],[43,18],[44,26],[39,32],[24,31],[20,25]);
  P(armor,[22,16],[27,16],[30,12],[35,13],[39,17],[42,17],[42,25],[38,29],[25,29],[22,25]);
  P(light,[23,15],[22,8],[26,11],[27,17]);P(light,[37,17],[39,9],[43,7],[41,17]);
  rect(eye,25,21,4,2);rect(eye,35,21,4,2);rect(ink,28,21,1,2);rect(ink,36,21,1,2);
  rect(ink,29,25,7,3+Math.round(fl*3));if(fl>.2)rect(eye,30,26,5,2);
  for(const x of [23,37]){rect(ink,x-3,43,8,8);rect(armor,x-2,44,6,5);for(let i=0;i<3;i++)rect(light,x-2+i*2,48,1,2)}
 }else if(['icewraith','mystic','spirit'].includes(o.enemyPreset)){
  const t1=step*2,sw=Math.round(fl*6);
  P(ink,[32,1+t1],[47,7+t1],[51,22],[49,32],[57,42],[49,37],[52,49],[43,43],[42,56],[36,49],[32,58],[27,47],[19,55],[21,44],[11,50],[15,37],[5,43],[14,30],[13,19],[18,8]);
  P(armor,[31,5+t1],[43,8+t1],[47,20],[46,33],[53,43],[45,39],[47,47],[39,43],[39,51],[33,45],[29,53],[26,44],[22,48],[23,40],[15,45],[19,34],[11,37],[17,27],[17,18],[21,10]);
  P(light,[31,9+t1],[41,12+t1],[43,20],[38,30],[37,39],[32,45],[27,35],[25,29],[21,22],[24,14+t1]);
  P(ink,[24,16+t1],[31,12+t1],[40,17+t1],[39,23],[34,29],[29,29],[23,23]);
  rect(eye,26,20+t1,4,2);rect(eye,34,20+t1,4,2);
  for(let j=0;j<6;j++){const i=j%3,width=4+j%2,x=j<3?7+i*4-sw:50+i*3+sw;rect(j%2?eye:light,x,21+i*5-t1,width,width)}
  if(o.enemyPreset==='mystic'){rect('#554353',46,14,3,35);rect(eye,44,10-sw,7,7);rect(light,40,5-sw,3,3)}
 }else if(!['yeti','crystal','sentinel','guardian','knight'].includes(o.enemyPreset)){
  if(paintColossalCreature(c,o.enemyPreset,t,pose))return;
  c.save();c.translate(0,-5);c.scale(2,2);
  if(!paintEnemy(c,o.enemyPreset,t))paintEnemy(c,'brute',t);
  c.restore()
 }else{
  const giant=o.enemyPreset==='yeti',crystal=o.enemyPreset==='crystal'||o.enemyPreset==='sentinel', knight=o.enemyPreset==='knight';
  const claw=Math.round(fl*5),head=5+step;
  P(ink,[16,17],[21,10],[21,head],[29,head-3],[37,head-2],[44,head+5],[44,11],[49,18],[56,21],[61,41],[54,47],[48,44],[46,53],[34,55],[32,48],[30,55],[18,53],[16,44],[9,46],[3,39],[8,21]);
  P(armor,[16,20],[23,13],[44,13],[47,20],[54,23],[58,38],[53,44],[47,42],[44,51],[35,52],[32,45],[29,52],[20,51],[18,42],[11,43],[6,38],[10,25]);
  P(giant?'#dfe7df':light,[22,23],[26,16],[39,16],[44,24],[42,34],[37,40],[27,40],[22,34]);rect(armor,26,29,12,6);
  const arm=giant?'#cbdedb':armor;
  P(arm,[7,24],[15,19],[21,23],[19,32],[15,39-claw],[10,42-claw],[6,36-claw]);P(arm,[44,24],[53,19],[58,25],[61,37-claw],[55,43-claw],[48,40-claw]);
  for(const x of [11,48]){rect(light,x,23,5,2);rect(light,x+1,40-claw,4,2)}
  P(ink,[21,head+4],[26,head],[39,head],[44,head+6],[43,head+17],[37,head+21],[27,head+21],[22,head+15]);
  P(armor,[24,head+4],[28,head+2],[38,head+2],[42,head+7],[41,head+16],[36,head+19],[28,head+19],[25,head+15]);
  rect(light,27,head+3,11,2);rect(eye,27,head+10,4,2);rect(eye,35,head+10,4,2);
  if(giant){for(const [x,y] of [[9,26],[13,21],[16,33],[47,26],[51,22],[54,32],[28,24],[34,27],[38,23]])P(eye,[x,y],[x+5,y],[x+4,y+6],[x+2,y+4]);rect('#f6e3c7',27,head+15,2,3);rect('#f6e3c7',38,head+15,2,3)}
  if(crystal){for(const [x,y,h] of [[9,16,17],[18,12,13],[30,9,12],[42,14,14],[52,17,17]]){P(ink,[x-3,y+2],[x,y-h+3],[x+4,y-h+8],[x+5,y+2],[x,y+6]);P(light,[x-1,y+2],[x,y-h+4],[x+3,y-h+9],[x+3,y+3],[x,y+4]);rect(eye,x,y-h+9,1,6)}}
  if(knight){rect(ink,23,head+9,20,5);rect(eye,27,head+11,12,1);rect('#d8ddd3',52,20-claw,4,25);rect(light,49,42-claw,11,3)}
  if(!crystal&&!giant&&!knight){line(c,ink,1.4,[[25,24],[28,27],[26,30],[30,33]]);line(c,ink,2,[[43,31],[39,35],[42,38]])}
  rect(ink,18,50,13,5);rect(ink,33,50,13,5);rect(light,19,49,7,3);rect(light,39,49,6,3);
 }
}
function pulse(c,x,y,r,f,opacity){
 if(opacity<=0)return;
 const glow=c.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,f.light+'5f');glow.addColorStop(.45,f.main+'30');glow.addColorStop(1,f.main+'00');
 c.save();c.globalAlpha=opacity;c.fillStyle=glow;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
}
export function bossTokenSize(_o,w,h){
 // Normal tabletop characters are rendered at 7.5% of the short edge.
 return Math.min(w,h)*.075*(Number.isInteger(_o?.bossScale)&&_o.bossScale>=1&&_o.bossScale<=5?_o.bossScale:5);
}
export function bossTokenLayout(o,w,h){
 const size=bossTokenSize(o,w,h),x=o.x*w,y=o.y*h,cap=Math.max(15,w*.017);
 // Keep the whole silhouette visible after a DM moves the anchor against
 // an edge. The shadow, HP, range and target ring still mark the real cell.
 return {size,x:clamp(x,size*.54,w-size*.54),footY:clamp(y,size*.865+cap+5,h-size*.165-5)};
}
export function makeBossEffects({reduced=()=>false,now=()=>performance.now(),sound=()=>{},active=()=>true,cinematicIntro=false}={}){
 let entrance=null,attack=null,seen=new Set();
 function watch(objects,encounter){
  if(!active()||encounter?.phase!=='active')return;
  const boss=objects.find(o=>!o.hidden&&isBoss(o,encounter)&&o.hp!==0);if(!boss)return;
  const id=encounter.id+':'+boss.id;if(seen.has(id))return;
  if(seen.size>=75)seen.delete(seen.values().next().value);seen.add(id);
  entrance={id:boss.id,label:boss.label||'A boss awakens',at:now(),x:boss.x,y:boss.y,flavor:bossFlavor(boss.enemyPreset)};
  if(!cinematicIntro)sound(entrance.flavor,'entrance')
 }
 function onAttack(r,objects,encounter){
  if(!active()||r?.kind==='heal'||Object.hasOwn(r||{},'encounterId')&&r.encounterId!==encounter?.id)return false;
  const boss=objects.find(o=>o.id===r?.attackerId&&!o.hidden&&isBoss(o,encounter)),target=objects.find(o=>o.id===r?.targetId&&!o.hidden);
  if(!boss||!target)return false;
  attack={id:boss.id,at:now(),x:boss.x,y:boss.y,tx:target.x,ty:target.y,flavor:bossAttackFlavor(boss.enemyPreset,r.damageType),land:false,hit:!!r.hit&&r.affinity!=='immune'};
  sound(attack.flavor,'attack');return true
 }
 function drawToken(c,o,w,h,t,posture=0,showLabel=true){
  const x=o.x*w,y=o.y*h,f=bossFlavor(o.enemyPreset);
  const motion=reduced(),a=attack?.id===o.id?bossAttackPose(t-attack.at,(attack.tx-attack.x)*w,(attack.ty-attack.y)*h,motion,attack.flavor.move):bossAttackPose(-1,0,0,motion);
  const arriving=!motion&&entrance?.id===o.id?clamp((t-entrance.at)/520):1;
  const {size,x:artX,footY}=bossTokenLayout(o,w,h);
  const stance=bossPostureScale(posture),bob=motion?0:Math.sin(t/320)*2*(1-posture),yVisual=footY+Math.min(0,bob)-36*(1-arriving)+a.y*(1-.5*posture);
  c.save();const alpha=c.globalAlpha;c.globalAlpha=alpha*(.88+.12*arriving);
  c.fillStyle='#1419249e';c.beginPath();c.ellipse(x,y-1,size*.30,size*.095,0,0,Math.PI*2);c.fill();
  c.translate(clamp(artX+a.x,size*.51,w-size*.51),clamp(yVisual,size*.80+4,h-size*.15));c.rotate(stance.tilt);c.scale(size/64*a.sx*stance.sx,size/64*a.sy*stance.sy);c.translate(-32,-54);paintBoss(c,o,f,motion||posture>.65?0:t,a);c.restore();
  if(!showLabel)return;const name=labelText(o,t),font=Math.max(12,w*.013);
  c.save();c.textAlign='center';c.textBaseline='bottom';c.font='bold '+font+'px monospace';c.lineWidth=4;c.strokeStyle='#181923';c.fillStyle='#ffe4ad';const labelY=Math.max(font+4,yVisual-size*.86*stance.sy-6);c.strokeText(name,artX,labelY);c.fillText(name,artX,labelY);c.restore()
 }
 function labelText(o,t){return attack?.id===o.id&&t-attack.at<900?attack.flavor.caption:'BOSS · '+(o.label||'Boss')}
 function beginFrame(c,t,w,h){
  c.save();if(reduced()||!attack)return;
  const age=t-attack.at-390;if(age>=0&&age<=450){const scale=Math.min(w,h)/600,decay=(1-age/450)**2;c.translate(Math.sin(age*.093)*6*decay*scale,Math.sin(age*.115)*3.7*decay*scale)}
 }
 function floor(c,t,w,h){
  if(entrance){const age=t-entrance.at;if(age>=2100)entrance=null;else{
    const f=entrance.flavor,x=entrance.x*w,y=entrance.y*h,unit=Math.min(w,h),p=clamp(age/1400),r=unit*(.10+p*.22);
    pulse(c,x,y,r,f,(1-p)*.76);
    c.save();c.globalAlpha=(1-p)*.52;c.strokeStyle=f.main;c.lineWidth=2;c.setLineDash([8,5]);
    c.beginPath();c.ellipse(x,y,r,r*.42,0,0,Math.PI*2);c.stroke();c.restore()
  }}
  if(!attack)return;const age=t-attack.at;
  if(age>=395&&!attack.land){attack.land=true;if(active())sound(attack.flavor,attack.hit?'impact':'miss')}
  if(age>1490){attack=null;return}
  const {x:nx,y:ny,tx,ty,flavor:f}=attack,x=nx*w,y=ny*h,toX=tx*w,toY=ty*h,unit=Math.min(w,h),reduce=reduced();
  const charge=clamp(age/360),size=unit*(.09+charge*.085);
  if(age<390){
   pulse(c,x,y,size,f,.22+charge*.33);
   c.save();c.globalAlpha=.58;c.strokeStyle=f.light;c.lineWidth=2;c.setLineDash([7,7]);c.beginPath();c.ellipse(toX,toY,unit*.052,unit*.026,0,0,Math.PI*2);c.stroke();c.restore();return
  }
  const impact=clamp((age-390)/470),r=unit*(.10+impact*.18);
  pulse(c,toX,toY,r,f,(1-impact)*.78);
  c.save();c.globalAlpha=.39*(1-impact);c.strokeStyle=f.light;c.lineWidth=3;c.beginPath();c.ellipse(toX,toY,r,r*.53,0,0,Math.PI*2);c.stroke();
  if(!reduce){
   // Fog slides over terrain only; grid, tokens and labels are rendered above.
   const fog=clamp((age-390)/1100);
   for(let i=0;i<10;i++){const a=i*2.39996,x1=toX+Math.cos(a)*r*.76,y1=toY+Math.sin(a)*r*.38;c.globalAlpha=(1-fog)*.12;c.fillStyle=f.fog;c.fillRect(x1-fog*52,y1,36+i*9,4+i%3*4)}
  }
  c.restore()
 }
 function overlay(c,t,w,h){
  const unit=Math.min(w,h);
  if(entrance&&!cinematicIntro){
   const age=t-entrance.at,p=clamp(age/1800);if(p<1){
    c.save();c.globalAlpha=Math.min(1,age/190)*(1-clamp((age-1200)/600));c.textAlign='center';c.textBaseline='middle';const y=.53*h;
    c.fillStyle='#151822ed';c.fillRect(w*.17,y-34,w*.66,67);line(c,entrance.flavor.main,1.7,[[w*.17,y-34],[w*.83,y-34]]);line(c,entrance.flavor.main,1.7,[[w*.17,y+33],[w*.83,y+33]]);
    c.font='bold '+Math.max(10,unit*.022)+'px monospace';c.fillStyle=entrance.flavor.main;c.fillText('BOSS ENCOUNTER',w*.5,y-13,w*.60);
    c.font='bold '+Math.max(17,unit*.044)+'px monospace';c.fillStyle='#fff1c8';c.fillText(entrance.label,w*.5,y+12,w*.62);c.restore()
   }
  }
  if(!attack||reduced())return;
  const age=t-attack.at;if(age<390||age>940)return;const p=(age-390)/550,{flavor:f}=attack,sx=attack.x*w,sy=attack.y*h-unit*.065,x=attack.tx*w,y=attack.ty*h;
  c.save();c.globalAlpha=(1-p)**2;
  if(f.key==='storm'){
   const bolt=[[sx,sy]];for(let i=1;i<8;i++){const a=i/8,j=(i%2?1:-1)*Math.sin(Math.PI*a)*unit*.027;bolt.push([sx+(x-sx)*a+j,sy+(y-sy)*a-j*.6])}bolt.push([x,y]);
   line(c,f.deep,9*(1-p)+2,bolt);line(c,f.main,5*(1-p)+1,bolt);line(c,f.light,1.9,bolt)
  }else if(f.key==='ice'){
   for(let i=-3;i<=3;i++)line(c,i%2?f.main:f.light,2.5,[[sx,sy],[sx*.45+x*.55+i*8,sy*.45+y*.55-i*4],[x+i*18,y+i*7]]);
  }else if(f.key==='crystal'){
   for(let i=0;i<9;i++){const a=i*2*Math.PI/9,rr=unit*.17*p,xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr*.6;poly(c,i%2?f.main:f.light,[xx,yy-14],[xx+6,yy-4],[xx+3,yy+10],[xx-4,yy+6])}
  }else if(f.effect==='arrow'){
   const dx=x-sx,dy=y-sy,a=Math.atan2(dy,dx);
   for(let i=-2;i<=2;i++){const k=.88+p*.12,px=sx+dx*k+i*8*Math.sin(a),py=sy+dy*k-i*8*Math.cos(a);line(c,f.main,2,[[px-28*Math.cos(a),py-28*Math.sin(a)],[px,py]]);poly(c,f.light,[px+5*Math.cos(a),py+5*Math.sin(a)],[px-4*Math.sin(a),py+4*Math.cos(a)],[px+4*Math.sin(a),py-4*Math.cos(a)])}
  }else if(f.key==='venom'||f.key==='fire'){
   for(let i=0;i<15;i++){const q=i/15,xx=sx+(x-sx)*q,yy=sy+(y-sy)*q-Math.sin(Math.PI*q)*unit*.10;const rad=2+i%5*1.8;c.fillStyle=i%3?f.main:f.light;c.fillRect(xx+(i%3-1)*7,yy,rad*1.5,rad*2)}
   for(let i=0;i<7;i++){const a=i*2.39996,rr=unit*.12*p;poly(c,i%2?f.main:f.light,[x+Math.cos(a)*rr,y+Math.sin(a)*rr*.45-6-i%3*4],[x+Math.cos(a)*rr+4,y+Math.sin(a)*rr*.45+4],[x+Math.cos(a)*rr-4,y+Math.sin(a)*rr*.45+4])}
  }else if(f.key==='water'||f.key==='wind'){
   for(let j=0;j<3;j++){const rr=unit*(.04+.12*p+j*.018);c.strokeStyle=j%2?f.light:f.main;c.lineWidth=3-j*.6;c.beginPath();c.ellipse(x,y,rr,rr*(f.key==='water'?.45:.72),p*.7+j*.3,-Math.PI*.8+j*.6,Math.PI*.6+j*.6);c.stroke()}
   for(let j=0;j<8;j++){const q=j/8;line(c,j%2?f.main:f.light,1.5,[[sx+(x-sx)*q,sy+(y-sy)*q],[sx+(x-sx)*Math.min(1,q+.12),sy+(y-sy)*Math.min(1,q+.12)-unit*.035*Math.sin(j+p*3)]])}
  }else if(f.key==='shadow'||f.key==='radiant'){
   for(let j=0;j<9;j++){const a=j*Math.PI*2/9+p*.7,rr=unit*(.04+.10*p),xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr*.6;line(c,j%2?f.main:f.light,f.key==='shadow'?4:2,[[x,y],[xx,yy],[xx+Math.cos(a)*12,yy+Math.sin(a)*7]])}
  }else if(f.effect==='fang'){
   for(let flip of [-1,1])poly(c,f.light,[x+flip*unit*.06,y-unit*.07],[x+flip*unit*.10,y-unit*.045],[x+flip*unit*.025,y+unit*.06]);
  }else if(f.move==='slam'){
   const q=.06+p*.18;
   for(let i=0;i<6;i++){const a=i*Math.PI/3+.33,xx=x+unit*q*Math.cos(a),yy=y+unit*q*Math.sin(a)*.55;
    line(c,i%2?f.main:f.light,2.8,[[x,y],[x*.52+xx*.48+6,y*.52+yy*.48-5],[xx,yy]])
   }
  }else{
   line(c,f.light,6,[[x-unit*.10,y-unit*.07],[x-unit*.025,y-unit*.022],[x+unit*.052,y+unit*.011],[x+unit*.095,y-unit*.021]]);
   line(c,f.main,4,[[x-unit*.07,y-unit*.103],[x+unit*.025,y-unit*.034],[x+unit*.102,y-unit*.013]])
  }
  for(let i=0;i<22;i++){const phi=i*2.39996,r=unit*(.025+.18*p)*(i%5+3)/7;c.fillStyle=i%3?f.main:f.light;c.fillRect(x+Math.cos(phi)*r,y+Math.sin(phi)*r*.55,2+i%4,2+i%3)}
  c.restore()
 }
 return {watch,attack:onAttack,drawToken,labelText,beginFrame,floor,overlay,clear(){attack=null;entrance=null}};
}
