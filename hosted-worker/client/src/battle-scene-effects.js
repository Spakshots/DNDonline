import {BATTLE_SCENE_CUES} from '../../shared/battle-scene-cues.js';
const clamp=n=>Math.max(0,Math.min(1,n)),frac=n=>((n%1)+1)%1;
function lines(c,s,max){
 const out=[];let line='';for(const word of s.split(/\s+/)){if(line&&c.measureText(line+' '+word).width>max){out.push(line);line=word}else line+=(line?' ':'')+word}if(line)out.push(line);return out.slice(0,3)
}
export function createBattleSceneEffects({reduced=()=>false,serverNow=()=>Date.now(),play=()=>{}}={}){
 let current=null,seen=new Set();
 function add(r,encounterId){
  const p=Object.hasOwn(BATTLE_SCENE_CUES,r?.preset)?BATTLE_SCENE_CUES[r.preset]:null;if(!p||!r.cueId||!r.encounterId||r.encounterId!==encounterId||seen.has(r.cueId)||!Number.isFinite(r.startedAt)||![4,6,10].includes(r.duration))return false;
  const age=Math.max(0,serverNow()-r.startedAt);if(age>=r.duration*1000)return false;
  seen.add(r.cueId);if(seen.size>32)seen.delete(seen.values().next().value);current={...r};play(p.sound);return true
 }
 function draw(c,w,h,encounterId){
  if(!current||current.encounterId!==encounterId)return false;
  const age=Math.max(0,serverNow()-current.startedAt),duration=current.duration*1000;if(age>=duration){current=null;return false}
  const p=BATTLE_SCENE_CUES[current.preset],u=Math.min(w,h),t=age/1000,alpha=reduced()?1:Math.min(1,age/300,(duration-age)/500);
  if(!(u>0))return false;c.save();c.fillStyle=p.color;c.strokeStyle=p.color;
  // Only the perimeter receives opaque motion; the tactical center and tokens stay readable.
  if(!reduced()){
   if(current.preset==='fog'){
    c.globalAlpha=.16*alpha;for(let i=0;i<9;i++){const left=i%2===0,x=left?frac(t*.12+i*.47)*w*.15:w-frac(t*.12+i*.47)*w*.15,y=(.10+i*.095)*h;c.fillRect(x-w*.08,y,w*.16,h*.025);c.globalAlpha=.08*alpha;c.fillRect(x-w*.11,y+h*.012,w*.2,h*.035);c.globalAlpha=.16*alpha}
   }else if(current.preset==='quake'){
    for(let i=0;i<34;i++){const x=frac(i*.618)*w,y=h-(frac(i*.381+t*.27)*h*.14);c.globalAlpha=alpha*(.1+.3*Math.sin(i+t*8)**2);c.fillRect(x,y,2+i%4,3+i%3)}
   }else if(current.preset==='arcane'){
    c.globalAlpha=.64*alpha;c.lineWidth=2;for(let i=0;i<4;i++){const x=(i%2?.93:.07)*w,y=(i<2?.11:.89)*h,rad=u*(.024+.006*Math.sin(t*2+i));c.beginPath();for(let j=0;j<6;j++){const a=j*Math.PI/3+t*.35,xx=x+Math.cos(a)*rad,yy=y+Math.sin(a)*rad;j?c.lineTo(xx,yy):c.moveTo(xx,yy)}c.closePath();c.stroke();c.beginPath();c.arc(x,y,rad*.62,0,Math.PI*2);c.stroke();for(let j=0;j<6;j++){const a=j*Math.PI/3-t*.20;const xx=x+Math.cos(a)*rad*1.4,yy=y+Math.sin(a)*rad*1.4;c.fillRect(xx-1,yy-1,3,3)}}
   }else{
    for(let i=0;i<36;i++){const left=i%2===0,x=left?frac(i*.61+t*.035)*w*.14:w-frac(i*.61+t*.035)*w*.14,dir=current.preset==='frost'?1:-1,y=frac(i*.37+t*.09*dir)*h;
     c.globalAlpha=alpha*(.18+.35*Math.sin(i+t*1.5)**2);c.fillRect(x,y,2+i%3,2+i%3);if(current.preset==='rally'&&i%4===0)c.fillRect(x-2,y+2,7,1)
    }
   }
  }
  const bw=Math.min(w*.78,u*1.25),x=(w-bw)/2,top=h*.026,fs=Math.max(15,u*.027);c.font=Math.round(fs*.78)+'px monospace';const copy=lines(c,current.message,bw-22),bh=fs*1.32+copy.length*fs*.98+16;
  c.globalAlpha=alpha;c.fillStyle='#0f1917ee';c.fillRect(x,top,bw,bh);c.strokeStyle=p.color;c.lineWidth=1.5;c.strokeRect(x,top,bw,bh);
  c.textAlign='center';c.textBaseline='top';c.font='bold '+Math.round(fs)+'px monospace';c.fillStyle=p.color;c.fillText(current.title,w/2,top+7,bw-16);
  c.fillStyle='#f6ecd8';c.font=Math.round(fs*.78)+'px monospace';copy.forEach((v,i)=>c.fillText(v,w/2,top+fs*1.45+i*fs*.98,bw-18));c.restore();return true
 }
 function shake(encounterId){if(reduced()||!current||current.encounterId!==encounterId||current.preset!=='quake')return {x:0,y:0};const age=Math.max(0,serverNow()-current.startedAt),a=Math.max(0,1-age/900)*3.8;return {x:Math.sin(age*.065)*a,y:Math.cos(age*.08)*a*.65}}
 return {add,draw,shake,clear(){current=null}}
}
