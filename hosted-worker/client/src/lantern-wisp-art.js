// Small pixel lantern shrine and a luminous, moving marsh spirit.
export function paintWispShrine(g,x,y,active=false){
 g.fillStyle(0x213b34,.6);g.fillEllipse(x,y+3,22,7);g.fillStyle(0x6b7562,1);g.fillRect(x-8,y-4,16,5);g.fillStyle(0x718275,1);g.fillRect(x-6,y-13,12,10);g.fillStyle(0x31443b,1);g.fillRect(x-3,y-26,6,14);
 g.fillStyle(0x9b7c54,1);g.fillRect(x-7,y-31,14,3);g.fillStyle(0x554638,1);g.fillRect(x-5,y-28,10,13);g.fillStyle(active?0x87dce1:0xe2c87e,1);g.fillRect(x-3,y-27,6,8);g.fillStyle(0xe9efd0,.9);g.fillRect(x-1,y-26,2,5);
}
export function paintLanternWisp(g,x,y,now,{active=true,reduced=false,night=false}={}){
 const t=reduced?0:now/450,cy=y-13+(reduced?0:Math.sin(t)*3),a=night?.21:.12;
 g.fillStyle(0x7cebc9,a);g.fillEllipse(x,cy,40,35);g.fillStyle(0x98edce,a+.08);g.fillEllipse(x,cy,26,23);g.fillStyle(0xa3fff0,.35);g.fillEllipse(x,cy,14,14);g.fillStyle(0x72cbb9,1);g.fillRect(x-4,cy-4,8,8);g.fillStyle(0xc4ffe6,1);g.fillRect(x-3,cy-5,6,6);g.fillStyle(0xfff9c2,1);g.fillRect(x-1,cy-3,3,3);
 if(active)for(let i=0;i<6;i++){const q=t+i*1.047,rx=12+i%3*4,ry=9+i%2*4;g.fillStyle(i%2?0xc0ffbc:0x76decb,.6+.2*Math.sin(q));g.fillRect(Math.round(x+Math.cos(q)*rx),Math.round(cy+Math.sin(q)*ry),i%3===0?2:1,2)}
}
