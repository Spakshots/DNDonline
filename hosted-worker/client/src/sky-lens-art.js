// A small brass instrument in the Star Chamber, and an original pixel chart.
// The puzzle itself is readable by shape as well as by ring color.
const colors=['#e8c478','#84d6c8','#b5a4ec'];
const round=Math.round;
const px=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h))};
function line(c,color,x1,y1,x2,y2){
 const dx=x2-x1,dy=y2-y1,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)));
 for(let i=0;i<=n;i++)px(c,color,x1+dx*i/n,y1+dy*i/n,1,1)
}
const at=(r,a)=>[84+r*Math.sin(a),84-r*Math.cos(a)];
export function paintSkyChart(c,rings,complete=false){
 px(c,'#142333',0,0,168,168);
 for(let i=0;i<63;i++){const x=(i*71+9)%162+3,y=(i*41+17)%162+3;px(c,i%11?'#425970':'#899aaf',x,y,1,1)}
 for(const r of [62,43,24])for(let i=0;i<120;i++){const [x,y]=at(r,i*Math.PI/60);px(c,i%10?'#455d69':'#a69870',x,y,1,1)}
 for(let i=0;i<8;i++){const a=i*Math.PI/4,[x,y]=at(69,a);px(c,i%2?'#7a8d91':'#cbb37b',x-1,y-1,3,3)}
 const radii=[53,34,15];
 for(let i=0;i<3;i++){
  const r=radii[i],a=rings[i]*Math.PI/4,col=colors[i],points=[at(r,a),at(r-3,a+.24+i*.045),at(r-7,a-.29-i*.04)];
  if(i===1)points.push(at(r+2,a+.5));
  for(let j=1;j<points.length;j++)line(c,col,...points[j-1],...points[j]);
  for(let j=0;j<points.length;j++){const [x,y]=points[j];px(c,col,x-1,y-1,3,3);if(j===0){px(c,'#f8eed0',x,y,1,1);px(c,col,x-2,y,5,1);px(c,col,x,y-2,1,5)}}
 }
 px(c,complete?'#f9e7ae':'#bba87c',82,82,5,5);px(c,'#253a46',83,83,3,3);
}
export function paintLensStand(g,x,y){
 const R=(color,a,b,w,h)=>{g.fillStyle(color,1);g.fillRect(x+a,y+b,w,h)};
 R(0x364849,-10,0,20,4);R(0x72634a,-8,-3,16,4);R(0xa18d62,-3,-14,6,11);R(0xd8bd79,-2,-14,3,10);
 R(0x263646,-11,-24,22,13);R(0xb69a67,-10,-23,20,2);R(0xc3aa77,-10,-12,20,2);R(0x6e8c99,-8,-21,16,9);
 R(0x334d5c,-5,-20,10,6);R(0xe3c98d,-1,-20,2,7);R(0xafdeda,-4,-17,4,1);R(0xf2e4b4,4,-19,2,2);
}
