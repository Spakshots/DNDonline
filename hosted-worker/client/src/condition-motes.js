import {tokenConditions} from '../../shared/conditions.js';
// Persistent pixel effects are derived only from the currently visible token.
// They are visual cues, not damage, hidden identities, or new game mechanics.
const EFFECTS=[
 ['Petrified','stone'],['Stunned','stun'],['Paralyzed','paralysis'],['Incapacitated','stun'],
 ['Restrained','bind'],['Grappled','bind'],['Poisoned','venom'],['Frightened','fear'],
 ['Invisible','veil'],['Blinded','blind'],['Charmed','charm'],['Exhaustion','tired']
];
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n)),fract=x=>x-Math.floor(x);
const hash=id=>{let v=0;for(const ch of String(id||''))v=(Math.imul(v,31)+ch.charCodeAt(0))>>>0;return v%1024/1024};
export function visibleConditionMotes(token){
 if(!token||token.hidden||token.hp===0)return [];
 const active=new Set(tokenConditions(token));
 // At most three different motifs keep stacked conditions readable. Prone
 // and Unconscious have their own pose, not a duplicate ambient effect.
 return [...new Set(EFFECTS.filter(([name])=>active.has(name)).map(([,kind])=>kind))].slice(0,3)
}
export function paintConditionMotes(c,token,{x,y,size,t=0,reduced=false,posture=0}={}){
 const effects=visibleConditionMotes(token);if(!effects.length||![x,y,size,t,posture].every(Number.isFinite)||size<10)return;
 const base=clamp(size*.046,2,5),phase=reduced?.25:fract(t/2000+hash(token.id)),top=y-size*(.79-.32*clamp(posture,0,1)),side=size*((size>90?.47:.43)+.13*clamp(posture,0,1)),inherit=Number.isFinite(c.globalAlpha)?c.globalAlpha:1;
 c.save();
 const pixel=(xx,yy,color,alpha=.76,m=1)=>{c.fillStyle=color;c.globalAlpha=inherit*alpha;const n=Math.max(1,Math.round(base*m));c.fillRect(Math.round(xx),Math.round(yy),n,n)};
 const sparkle=(xx,yy,color,alpha=.8)=>{pixel(xx,yy,color,alpha,1.15);pixel(xx-base,yy,color,alpha*.65,.8);pixel(xx+base,yy,color,alpha*.65,.8);pixel(xx,yy-base,color,alpha*.65,.8);pixel(xx,yy+base,color,alpha*.65,.8)};
 for(const [index,kind] of effects.entries()){
  const p=fract(phase+index*.21),wide=side+index*base*1.6,alt=index%2===0?1:-1;
  if(kind==='venom'){
   for(let i=0;i<5;i++){const f=fract(p+i*.19),sign=i%2?1:-1,xx=x+sign*(wide+base*(1.4+Math.sin((f+i)*4))),yy=y-size*(.13+.57*f);pixel(xx,yy,'#92e488',.54+.26*(1-f),i%2?.7:1.2);if(i%2===0)pixel(xx+base,yy-base,'#d8ffb4',.64,.6)}
  }else if(kind==='fear'){
   for(let i=0;i<4;i++){const sign=i%2?1:-1,a=.58+.22*Math.sin((p+i*.25)*Math.PI)**2,xx=x+sign*(wide+base*1.9),yy=top+size*.25+base*2*(i>>1);pixel(xx,yy,'#edc5ff',a);pixel(xx+sign*base,yy-base,'#d0a1ef',a*.95,.9);pixel(xx+sign*base*2,yy-base*2,'#b58bd0',a*.70,.8)}
  }else if(kind==='stun'){
   for(let i=0;i<3;i++){const a=(p+i/3)*Math.PI*2;const xx=x+Math.cos(a)*wide,yy=top+size*.12+Math.sin(a)*base*1.4;sparkle(xx,yy,'#f9d98b',.70)}
  }else if(kind==='stone'){
   for(let i=0;i<5;i++){const sign=i%2?1:-1,xx=x+sign*(wide+base*(1+i%2)),yy=y-size*(.05+.13*i);pixel(xx,yy,'#c3c4b6',.76,1.2);pixel(xx+base,yy+base,'#747f7f',.75)}
  }else if(kind==='paralysis'){
   for(let i=0;i<3;i++){const a=(p+i/3)*Math.PI*2,xx=x+Math.cos(a)*(side+base*2),yy=top+size*.36+Math.sin(a)*size*.14;pixel(xx,yy,'#a893df',.72);pixel(xx+base,yy-base,'#d9c9fc',.48,.65)}
  }else if(kind==='bind'){
   for(const sign of [-1,1])for(let i=0;i<3;i++){const xx=x+sign*(side*.78+base*i),yy=y-base*(2.5+i%2);pixel(xx,yy,'#cdaa6b',.74);pixel(xx,yy+base,'#916946',.56)}
  }else if(kind==='veil'){
   for(let i=0;i<4;i++){const f=fract(p+i*.25),sign=i%2?1:-1;pixel(x+sign*(wide+base*1.5),top+size*.1+f*size*.5,'#91dfe9',.28+.28*Math.sin(f*Math.PI),.9)}
  }else if(kind==='blind'){
   for(const sign of [-1,1]){const xx=x+sign*(wide+base),yy=top+size*.19;pixel(xx,yy,'#cbd6ec',.56);pixel(xx+sign*base,yy-base,'#7789b0',.65);pixel(xx-sign*base,yy+base,'#7789b0',.58)}
  }else if(kind==='charm'){
   const xx=x+alt*(wide+base),yy=top+size*.25-base*(reduced?1:1+Math.sin(p*Math.PI));for(const [dx,dy] of [[0,0],[2,0],[-1,1],[0,1],[1,1],[2,1],[3,1],[0,2],[1,2],[2,2],[1,3]])pixel(xx+dx*base*.75,yy+dy*base*.75,'#f1a1ba',.72,.7)
  }else if(kind==='tired'){
   for(let i=0;i<2;i++){const f=fract(p+i*.5);pixel(x+alt*(wide+base),top+size*(.3+.2*f),'#b6b4a1',.55*(1-f),.9)}
  }
 }
 c.restore()
}
