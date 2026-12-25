// Defeat effects are purely visual, distinct from ordinary postures and
// applied only after the authoritative final damage or DM ruling.
const clamp=n=>Math.max(0,Math.min(1,n)),TAU=Math.PI*2;
const durations={crash:1650,collapse:1350,shatter:1350,frost:1200,dissolve:1450,melt:1600,shell:1450,fade:850};
export function defeatStyle(o){
 const key=o?.enemyPreset;
 if(key==='slime')return 'melt';
 if(['crab','scorpion','spider'].includes(key))return 'shell';
 if(key==='drake')return 'crash';
 if(key==='crystal')return 'shatter';
 if(key==='frostzombie')return 'frost';
 if(['spirit','icewraith','mystic','ghost','wraith','ghoul'].includes(key))return 'dissolve';
 return o?.boss||['guardian','sentinel','brute','yeti'].includes(key)?'collapse':'fade';
}
export const defeatDuration=style=>durations[style]||durations.fade;
export const defeatSound=(style,boss=false)=>'enemy-'+(boss?'boss-':'')+(style==='fade'?'defeat':style==='melt'?'collapse':style==='shell'?'shatter':Object.hasOwn(durations,style)?style:'defeat');
export function defeatPose(style,age,reduced=false){
 if(reduced)return {alpha:.4,dy:0,angle:0,sy:1};
 const p=clamp(age/defeatDuration(style)),fall=clamp((p-.20)/.80);
 if(style==='crash')return {alpha:1-.64*fall,dy:-20*Math.sin(Math.PI*clamp(p/.45)),angle:fall*fall*.86,sy:1-.58*fall};
 if(style==='shatter')return {alpha:1-clamp((p-.12)/.84),dy:-8*Math.sin(Math.PI*p),angle:Math.sin(p*9)*.045*(1-p),sy:1-.17*p};
 if(style==='frost')return {alpha:1-.79*fall,dy:0,angle:.20*fall,sy:1-.22*fall};
 if(style==='dissolve')return {alpha:1-p,dy:-40*p,angle:0,sy:1+.16*p};
 if(style==='melt'){const collapse=clamp((p-.18)/.82);return {alpha:1-.76*collapse,dy:-5*Math.sin(Math.PI*clamp(p/.35)),angle:0,sy:Math.max(.055,1-.945*collapse*collapse)}}
 if(style==='shell')return {alpha:1-.78*fall,dy:-9*Math.sin(Math.PI*clamp(p/.4)),angle:(fall*fall)*.83,sy:1-.53*fall};
 if(style==='collapse')return {alpha:1-.60*p,dy:0,angle:p*p*.60,sy:1-.54*p};
 return {alpha:1-.60*p,dy:0,angle:p*.24,sy:1-.25*p};
}
const colors={
 crash:['#ffc87a','#9b7060','#ffebbc'],collapse:['#c4ac90','#886f61','#f1dfbc'],
 shatter:['#b9b1ff','#776ab7','#e5f3ff'],frost:['#e8fcff','#9ccfdc','#ffffff'],
 dissolve:['#d6caff','#8d84c5','#eaf7ed'],melt:['#c7e7a2','#335b47','#d9f2b2'],shell:['#f0c39c','#825c56','#ffe6b7']
};
function ring(c,x,y,r,s,color,alpha,width){
 c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.ellipse(x,y,r,r*s,0,0,TAU);c.stroke();
}
function shard(c,x,y,z,angle,color,alpha){
 const a=Math.cos(angle),b=Math.sin(angle);c.globalAlpha=alpha;c.fillStyle=color;c.beginPath();c.moveTo(x+z*a,y+z*b);c.lineTo(x-z*.64*b,y+z*.64*a);c.lineTo(x-z*.58*a,y-z*.58*b);c.closePath();c.fill();
}
export function drawDefeatBurst(c,w,h,defeat,age,themeColors=[],reduced=false){
 if(reduced||!defeat||!Number.isFinite(age)||age<0||age>=defeatDuration(defeat.style)||!(w>0&&h>0))return;
 const style=defeat.style,p=clamp(age/defeatDuration(style)),unit=Math.min(w,h),x=defeat.x*w,y=defeat.y*h,boss=!!defeat.boss;
 const [light,base,bright]=colors[style]||[themeColors[0]||'#eadbb4',themeColors[1]||'#956e56','#fff0ce'];
 const r=unit*(boss?.26:.092),scale=Math.max(.65,unit/550);
 c.save();
 try{
  if(style==='crash'||style==='collapse'){
   const impact=clamp((p-(style==='crash'?.30:.16))/.70);
   if(impact>0){
    ring(c,x,y,Math.max(1,r*impact),.32,bright,(1-impact)*.60,Math.max(1,3*scale));
    ring(c,x,y+5,Math.max(1,r*impact*.76),.25,base,(1-impact)*.45,4*scale);
   }
   for(let i=0;i<(boss?54:18);i++){
    const a=i*2.39996,rr=r*impact*(.42+i%7/9),bounce=Math.sin(impact*Math.PI)*(10+i%6*9)*scale,s=(boss?3+i%5:2+i%2)*scale,xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr*.43-bounce;
    c.globalAlpha=(1-impact)*(.30+.38*(i%3)/3)*clamp(impact*12);c.fillStyle=i%5===0?bright:i%2?base:light;
    if(i%4===0&&style==='crash')c.fillRect(xx,yy-4*scale,s*.6,s*1.6);else c.fillRect(xx,yy,s,s*.70);
   }
  }else if(style==='shatter'||style==='frost'){
   const explode=clamp((p-.09)/.91);
   ring(c,x,y,Math.max(1,r*explode),.56,bright,(1-explode)*.36,2*scale);
   for(let i=0;i<(boss?46:22);i++){
    const a=i*2.39996,rr=r*explode*(.46+i%7/8),z=(boss?3+i%5:2+i%3)*scale,xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr*.66-Math.sin(Math.PI*explode)*(10+i%3*8)*scale;
    shard(c,xx,yy,z,a+explode*3,i%3===0?bright:i%2?light:base,(1-explode)*(.40+.45*(i%4)/4));
    if(style==='frost'&&i%4===0){c.globalAlpha=(1-explode)*.52;c.fillStyle=bright;c.fillRect(xx-z*.6,yy,z*1.2,1);c.fillRect(xx,yy-z*.6,1,z*1.2)}
   }
  }else if(style==='melt'){
   // A gelatinous boss slumps into a wide, shrinking luminous puddle.
   const puddle=clamp((p-.18)/.82),spread=Math.max(1,r*(.24+.7*puddle)),alpha=(1-puddle)*.58;
   if(puddle>0){
    c.globalAlpha=alpha;c.fillStyle=base;c.beginPath();c.ellipse(x,y+5*scale,spread,spread*.28,0,0,TAU);c.fill();
    ring(c,x,y+5*scale,spread,.28,light,alpha*.76,2*scale);
    ring(c,x,y+3*scale,Math.max(1,spread*.65),.21,bright,alpha*.40,scale)
   }
   for(let i=0;i<(boss?42:17);i++){
    const a=i*2.39996,rr=r*puddle*(.22+i%8/9),xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr*.35-Math.sin(Math.PI*puddle)*(8+i%5*7)*scale,s=(boss?3+i%4:2+i%3)*scale;
    const a2=(1-puddle)*(.28+.25*(i%3)/3)*clamp(puddle*11);c.globalAlpha=a2;c.fillStyle=i%3===0?bright:light;c.fillRect(xx,yy,s,s*.86);
    if(i%3===0){c.globalAlpha=a2*.55;c.fillStyle=base;c.fillRect(xx+1,yy+s*.65,s+1,2)}
   }
  }else if(style==='shell'){
   // Heavily armored creatures crack, roll aside and scatter angular plates.
   const impact=clamp((p-.17)/.83);
   ring(c,x,y,Math.max(1,r*impact),.38,bright,(1-impact)*.42,2*scale);
   for(let i=0;i<(boss?40:16);i++){
    const a=i*2.39996,rr=r*impact*(.36+i%7/8),xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr*.48-Math.sin(Math.PI*impact)*(9+i%5*6)*scale,z=(boss?4+i%5:2+i%3)*scale;
    shard(c,xx,yy,z,a+impact*2.5,i%3?base:light,(1-impact)*.75*clamp(impact*12));
    if(i%4===0)shard(c,xx-z*.4,yy-z*.2,z*.55,a+impact*2.5,bright,(1-impact)*.45*clamp(impact*12))
   }
  }else if(style==='dissolve'){
   for(let i=0;i<(boss?46:24);i++){
    const a=i*2.39996+p*2,rr=r*(.22+.67*p)*(i%6)/6,xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr*.38-p*unit*(boss?.26:.14),s=(boss?3+i%4:2+i%3)*scale;
    c.globalAlpha=(1-p)*.16;c.fillStyle=base;c.fillRect(xx-s,yy-s,s*3,s*2);
    c.globalAlpha=(1-p)*(.35+.4*(i%3)/3);c.fillStyle=i%4?light:bright;c.fillRect(xx,yy,s,s);
   }
  }else{
   for(let i=0;i<(boss?30:14);i++){
    const a=i*2.39996,rr=r*p*(.5+i%5/7);c.globalAlpha=(1-p)*.6;c.fillStyle=i%3?base:light;c.fillRect(x+Math.cos(a)*rr,y+Math.sin(a)*rr*.4-Math.sin(Math.PI*p)*10,2*scale,2*scale)
   }
  }
 }finally{c.restore()}
}
export function defeatShake(defeat,age,w,h,reduced=false){
 if(reduced||!defeat?.boss||!['crash','collapse'].includes(defeat.style))return {x:0,y:0};
 const impact=defeatDuration(defeat.style)*(defeat.style==='crash'?.30:.16),d=age-impact;
 if(d<0||d>360||!Number.isFinite(d))return {x:0,y:0};
 const scale=Math.min(w,h)/600,decay=(1-d/360)**2;
 return {x:Math.sin(d*.086)*8*scale*decay,y:Math.sin(d*.117)*5*scale*decay};
}
