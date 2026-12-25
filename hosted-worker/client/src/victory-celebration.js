// Victory is celebratory without a full-screen flash. The pixel-art crest,
// leaves and sparkles are drawn at the same coordinate scale as the arena.
const clamp=v=>Math.max(0,Math.min(1,v)),TAU=Math.PI*2;
function poly(c,points,color,stroke=null){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}
}
function diamond(c,x,y,r,color){poly(c,[[x,y-r],[x+r,y],[x,y+r],[x-r,y]],color)}
export function drawVictoryCelebration(c,w,h,age,name,reduced=false){
 if(!Number.isFinite(age)||age<0||age>=4300||!(w>0&&h>0))return;
 const p=clamp(age/4300),alpha=Math.min(1,age/280)*(1-clamp((age-3400)/900)),u=Math.min(w,h),x=w/2,y=h*.40,wide=Math.min(w*.88,u*1.27),height=u*.31;
 const left=x-wide/2,right=x+wide/2,top=y-height/2,bottom=y+height/2,cut=u*.025;
 c.save();
 try{
  // Subtle dimming, not a bright overlay; the party remains visible below.
  c.globalAlpha=alpha*.24;c.fillStyle='#0b1512';c.fillRect(0,0,w,h);
  if(!reduced){
   for(let i=0;i<66;i++){
    const q=((i*.618+p*.70)%1),xx=(i*.381%1)*w+Math.sin(i+age*.0017)*u*.026,yy=(1-q)*h,sz=Math.max(1,u*.0035*(1+i%3));
    c.globalAlpha=alpha*(.24+.48*Math.sin(q*Math.PI)**2)*(1-p*.45);
    c.fillStyle=i%3?'#e5bb64':'#fff1b5';c.fillRect(xx,yy,sz,sz);
   }
  }
  c.globalAlpha=alpha;
  poly(c,[[left+cut,top],[right-cut,top],[right,top+cut],[right,bottom-cut],[right-cut,bottom],[left+cut,bottom],[left,bottom-cut],[left,top+cut]],'#101c17','#d8ae58');
  c.strokeStyle='#735a31';c.lineWidth=Math.max(1,u*.002);
  c.strokeRect(left+cut,top+cut,right-left-cut*2,bottom-top-cut*2);
  // Laurels framing an engraved title, not a generic rectangular toast.
  for(const side of [-1,1]){
   const baseX=x+side*wide*.35;
   for(let i=0;i<7;i++){
    const a=(i/6)*Math.PI*.66,xx=baseX+side*Math.sin(a)*wide*.075,yy=y+height*.28-i*height*.083,sz=u*.011;
    poly(c,[[xx,yy],[xx-side*sz*1.5,yy-sz*.8],[xx-side*sz*.4,yy-sz*2],[xx+side*sz*.4,yy-sz*.7]],i%2?'#aa8647':'#e2bc70');
   }
   diamond(c,x+side*wide*.41,y,u*.012,'#f8dfa0');
  }
  const crestY=top+height*.11,crestR=u*.045;
  diamond(c,x,crestY,crestR,'#b98b43');diamond(c,x,crestY,crestR*.74,'#21372a');diamond(c,x,crestY,crestR*.39,'#ffe7a6');
  if(!reduced){c.globalAlpha=alpha*.36;c.strokeStyle='#ffdda0';c.lineWidth=Math.max(1,u*.002);c.beginPath();c.arc(x,crestY,crestR*(1+clamp(age/1100)*.70),0,TAU);c.stroke();c.globalAlpha=alpha}
  c.textAlign='center';c.textBaseline='middle';
  c.fillStyle='#f0d79a';c.font='bold '+Math.max(10,u*.023)+'px monospace';c.fillText('THE PARTY PREVAILS',x,y-height*.21,wide*.65);
  c.fillStyle='#322a1a';c.font='bold '+Math.max(23,u*.095)+'px monospace';c.fillText('VICTORY',x+u*.003,y+u*.003,wide*.72);
  c.fillStyle='#fff0c4';c.fillText('VICTORY',x,y,wide*.72);
  c.fillStyle='#d8b978';c.font='bold '+Math.max(10,u*.024)+'px monospace';c.fillText(String(name||'Encounter'),x,y+height*.29,wide*.67)
 }finally{c.restore()}
}
