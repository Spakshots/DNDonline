// Render-only battle feedback. No hit, movement, HP, or dice logic is changed.
// Real server result stages are the only entrypoints; a pending damage roll
// shows a targeting tell, never an early damage burst or second simulated roll.
const STYLES=Object.freeze({
 blade:{key:'blade',main:'#e6d8ae',light:'#fff7df',deep:'#8f7760',form:'slash'},
 arrow:{key:'arrow',main:'#d3b37b',light:'#fff1cd',deep:'#766043',form:'arrow'},
 blunt:{key:'blunt',main:'#e9a96f',light:'#ffe6ac',deep:'#89513e',form:'slam'},
 fire:{key:'fire',main:'#ff9b54',light:'#ffe8a3',deep:'#a84336',form:'orb'},
 frost:{key:'frost',main:'#a4e4ff',light:'#e8fcff',deep:'#5b91c3',form:'shard'},
 storm:{key:'storm',main:'#cbb8ff',light:'#fef5bc',deep:'#8578bc',form:'zig'},
 radiant:{key:'radiant',main:'#fae0a0',light:'#fff9e7',deep:'#bc935b',form:'ray'},
 arcane:{key:'arcane',main:'#c8a0f6',light:'#f9e4ff',deep:'#7752a5',form:'orb'},
 venom:{key:'venom',main:'#a6c975',light:'#e9f4b3',deep:'#476e43',form:'orb'},
 shadow:{key:'shadow',main:'#b19bd8',light:'#e5c9ff',deep:'#533e81',form:'veil'},
 healing:{key:'healing',main:'#84e1b0',light:'#edffdc',deep:'#427d64',form:'heal'},
 ward:{key:'ward',main:'#83cde1',light:'#d9f6ff',deep:'#437789',form:'shield'},
 mark:{key:'mark',main:'#ed9bd8',light:'#ffe1f2',deep:'#9c548b',form:'rune'},
 focus:{key:'focus',main:'#f2ce83',light:'#fff1c4',deep:'#927244',form:'rune'},
 evade:{key:'evade',main:'#92ddc2',light:'#d9fff1',deep:'#4e968a',form:'wind'}
});
export function combatStyle(r){
 if(r?.kind==='heal'||r?.damageType==='Healing')return STYLES.healing;
 const type=String(r?.damageType||'').toLowerCase();
 const map={fire:'fire',cold:'frost',lightning:'storm',thunder:'storm',radiant:'radiant',force:'arcane',psychic:'arcane',necrotic:'shadow',poison:'venom',acid:'venom',bludgeoning:'blunt',slashing:'blade',piercing:'arrow'};
 const name=String(r?.weapon||r?.name||'').toLowerCase();
 if(type==='piercing'&&!/bow|arrow|shot|bolt|ranged|lance|thrown/i.test(name))return STYLES.blade;
 if(map[type])return STYLES[map[type]];
 if(/bow|arrow|shot|bolt|ranged/i.test(name))return STYLES.arrow;
 if(/mace|hammer|staff|punch|fist|club|bite|claw|unarmed|slam/i.test(name))return STYLES.blunt;
 return STYLES.blade
}
export function talentStyle(kind){return STYLES[({veil:'shadow',ward:'ward',mark:'mark',focus:'focus',evade:'evade'})[kind]]||STYLES.arcane}
const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>1-(1-clamp(n))**3;
const wave=n=>Math.sin(Math.PI*clamp(n));
function line(c,color,width,points){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.stroke()}
function circle(c,x,y,r,color,width=2){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,Math.max(.1,r),0,Math.PI*2);c.stroke()}
function square(c,x,y,n,col){c.fillStyle=col;c.fillRect(Math.round(x-n/2),Math.round(y-n/2),Math.max(1,Math.round(n)),Math.max(1,Math.round(n)))}
const hash=s=>{let h=2166136261;for(const ch of String(s))h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0};
function shield(c,x,y,u,s,alpha){
 c.save();c.globalAlpha*=alpha;const w=18*u,h=24*u;c.fillStyle=s.deep+'38';c.beginPath();c.moveTo(x-w,y-h);c.lineTo(x+w,y-h);c.lineTo(x+w*.78,y+h*.4);c.lineTo(x,y+h);c.lineTo(x-w*.78,y+h*.4);c.closePath();c.fill();
 line(c,s.light,2*u,[[x-w,y-h],[x+w,y-h],[x+w*.78,y+h*.4],[x,y+h],[x-w*.78,y+h*.4],[x-w,y-h]]);
 line(c,s.main,1.5*u,[[x,y-h*.86],[x,y+h*.64]]);c.restore()
}
export function createCombatVfx({now=()=>performance.now(),sound=()=>{},reduced=()=>false}={}){
 let list=[],seen=new Set(),serial=0;
 const alive=t=>list.filter(e=>t-e.at<e.duration);
 const find=(objects,id)=>objects.find(o=>o.id===id&&o.type==='token');
 function add(event,r,objects,{boss=false,silent=false,encounterId=null}={}){
  if(!r)return false;const target=find(objects,r.targetId),actor=find(objects,r.attackerId||r.id);if(!target||!actor)return false;
  const mode=event==='talent'?'talent':r.awaitingDamage?'confirm':event==='board-damage-result'?'impact':r.kind==='heal'?'heal':'full';
  const seq=Number.isSafeInteger(r.eventSeq)?event+':'+r.eventSeq:null;if(seq&&seen.has(seq))return false;
  if(seq){seen.add(seq);if(seen.size>200)seen.delete(seen.values().next().value)}
  const style=event==='talent'?talentStyle(r.kind):combatStyle(r),duration=mode==='confirm'?650:mode==='talent'?1050:mode==='heal'?1100:boss?1200:mode==='impact'?1100:1000;
  const e={id:++serial,at:now(),duration,actor:actor.id,target:target.id,x:actor.x,y:actor.y,tx:target.x,ty:target.y,style,mode,targetScale:target.boss?Math.min(5,Math.max(1,target.bossScale||5)):0,hit:r.hit!==false&&r.affinity!=='immune',crit:!!r.critical,private:!!r.private||actor.hidden||target.hidden,boss,encounterId};
  list.push(e);if(list.length>20)list.shift();
  if(!silent&&!boss)sound('combat-fx-'+(mode==='confirm'?'confirm':!e.hit?'guard':mode==='impact'?'impact-'+style.key:style.key));
  if(mode==='confirm'&&boss&&!silent)sound('combat-fx-confirm');
  return true
 }
 const visible=(e,objects,preview,encounterId)=>e.encounterId===encounterId&&(!preview||!e.private)&&!!find(objects,e.actor)&&!!find(objects,e.target);
 function pose(id,objects,t,w,h,{preview=false,encounterId=null}={}){
  if(reduced())return {x:0,y:0};let x=0,y=0;const unit=Math.max(.65,Math.min(w,h)/560);
  for(const e of alive(t)){if(!visible(e,objects,preview,encounterId)||e.boss)continue;const age=t-e.at,dx=(e.tx-e.x)*w,dy=(e.ty-e.y)*h,n=Math.hypot(dx,dy)||1;
   if(id===e.actor&&['full','impact'].includes(e.mode)){const melee=['slash','slam'].includes(e.style.form),amount=(melee?22:-7)*wave(age/420)*unit;if(age<420){x+=dx/n*amount;y+=dy/n*amount}}
   if(id===e.target&&e.hit&&['impact','full'].includes(e.mode)){const at=350,q=age-at;if(q>=0&&q<360){const amount=7*Math.sin(q*.032)*(1-q/360)*unit;x+=dx/n*amount;y+=dy/n*amount}}
  }return {x,y}
 }
 function draw(c,objects,t,w,h,{preview=false,encounterId=null}={}){
  list=alive(t);const unit=Math.max(.65,Math.min(w,h)/560);
  for(const e of list){if(!visible(e,objects,preview,encounterId))continue;
   const age=Math.max(0,t-e.at),p=clamp(age/e.duration),s=e.style,x=e.tx*w,y=e.ty*h-(e.targetScale?20+12*e.targetScale:25)*unit,ax=e.x*w,ay=e.y*h-25*unit,dx=x-ax,dy=y-ay,angle=Math.atan2(dy,dx),motion=!reduced();
   c.save();c.globalAlpha=Math.min(1,(1-p)*2.2);
   if(e.mode==='confirm'){const r=(25+18*ease(p))*unit;c.setLineDash([5*unit,5*unit]);circle(c,x,y,r,s.light,2*unit);c.setLineDash([]);if(motion){for(let i=0;i<4;i++){const a=angle+i*Math.PI/2+p; square(c,x+Math.cos(a)*r,y+Math.sin(a)*r,4*unit,s.main)}}c.restore();continue}
   if(e.mode==='talent'||e.mode==='heal'){
    const r=(18+43*ease(p))*unit;
    if(s.form==='shield')shield(c,x,y,unit,s,1-p);
    else if(s.form==='veil'){c.fillStyle=s.deep+'70';c.beginPath();c.arc(x,y,(20+15*wave(p))*unit,0,Math.PI*2);c.fill()}
    circle(c,x,y,r,s.main,2*unit);circle(c,x,y,r*.66,s.light,unit);
    for(let i=0;i<(motion?8:4);i++){const a=i*Math.PI/4+(motion?p*1.4:0),px=x+Math.cos(a)*r,py=y+Math.sin(a)*r-(motion?p*20:0);square(c,px,py,4*unit,s.light);if(s.form==='heal'){c.fillStyle=s.main;c.fillRect(px-5*unit,py-unit,10*unit,2*unit);c.fillRect(px-unit,py-5*unit,2*unit,10*unit)}}
    c.restore();continue
   }
   const hitAt=e.boss?395:340;
   if(['full','impact'].includes(e.mode)&&!e.boss&&motion&&age<hitAt){
    const q=ease(age/hitAt),px=ax+dx*q,py=ay+dy*q,form=s.form;
    if(form==='zig'){const pts=[[ax,ay]];for(let j=1;j<7;j++){const k=q*j/7,xj=ax+dx*k,yj=ay+dy*k,off=(j%2?1:-1)*9*unit;pts.push([xj-Math.sin(angle)*off,yj+Math.cos(angle)*off])}pts.push([px,py]);line(c,s.main,3*unit,pts);line(c,s.light,unit,pts)}
    else if(form==='ray'){line(c,s.deep,7*unit,[[ax,ay],[px,py]]);line(c,s.light,2*unit,[[ax,ay],[px,py]])}
    else if(form==='slash'||form==='slam'){const r=(14+18*q)*unit;c.strokeStyle=s.main;c.lineWidth=(form==='slash'?5:7)*unit;c.beginPath();c.arc(px,py,r,angle-.95,angle+.95);c.stroke();c.strokeStyle=s.light;c.lineWidth=2*unit;c.beginPath();c.arc(px,py,r+3*unit,angle-.7,angle+.7);c.stroke()}
    else {for(let j=0;j<6;j++){const k=Math.max(0,q-j*.06),r=(form==='arrow'?3:7)*(1-j/8)*unit;square(c,ax+dx*k,ay+dy*k,r,j<1?s.light:s.main)}if(form==='arrow')line(c,s.light,2*unit,[[px-13*unit*Math.cos(angle),py-13*unit*Math.sin(angle)],[px,py]]);else circle(c,px,py,6*unit,s.light,2*unit)}
   }
   const impactAge=motion?age-hitAt:age;if(impactAge>=0){const q=clamp(impactAge/500),alpha=1-q; c.globalAlpha*=alpha;
    if(!e.hit)shield(c,x,y,unit,STYLES.ward,1);
    else{const radius=(9+(e.crit?58:39)*ease(q))*unit;circle(c,x,y,radius,s.main,e.crit?3*unit:2*unit);circle(c,x,y,radius*.55,s.light,unit);
     const n=motion?(e.crit?22:14):6,seed=hash(e.actor+e.target+e.style.key);
     for(let i=0;i<n;i++){const a=i*2*Math.PI/n+(seed%100)/100,d=radius*(.45+((i*7+seed)%10)/14);square(c,x+Math.cos(a)*d,y+Math.sin(a)*d,(e.crit?5:3)*unit,i%3===0?s.light:s.main)}
     if(s.form==='slash'||s.form==='slam'){const k=radius*.5;line(c,s.light,3*unit,[[x-k,y-k],[x+k,y+k]]);if(s.form==='slash')line(c,s.main,unit,[[x-k,y-k+5*unit],[x+k,y+k+5*unit]])}
    }
   }
   c.restore()
  }
 }
 return {add,draw,pose,clear(){list=[];seen.clear()},count:()=>list.length}
}
