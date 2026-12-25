// Salt-eroded limestone arch, cut into strata rather than a rectangular
// obstacle. The open center leaves the underlying water visible.
export function paintSeaArch(c,cx,base,scale=1,night=false){
 const rock=night?['#394b59','#52636d','#75838a','#9dada8']:['#546c6b','#84928a','#aab3a1','#d3c5a6'];
 const r=(color,x,y,w,h)=>{const a=Math.round(cx+x*scale),b=Math.round(base+y*scale),right=Math.round(cx+(x+w)*scale),bottom=Math.round(base+(y+h)*scale);if(right<=a||bottom<=b)return;c.fillStyle=color;c.fillRect(a,b,right-a,bottom-b)};
 // The two legs grow separately out of the sea. Each row follows an
 // uneven envelope while an elliptical cutout opens beneath the crown.
 for(let y=-58;y<0;y+=2){
  const u=(y+58)/58,outer=23+Math.round(21*Math.sqrt(u))+Math.round(2*Math.sin(y*.36)),inner=y<-43?0:Math.round(25*Math.sqrt(Math.max(0,1-((-y)/43)**2)));
  const skew=Math.round(4*Math.sin(u*2.7));
  const left=-outer+skew,right=outer+skew+Math.round(4*u);
  if(!inner){r(rock[1],left,y,right-left,2);r(rock[2],left+3,y,right-left-9,2);if(y<-50)r(rock[3],left+5,y,right-left-18,1);continue;}
  r(rock[0],left,y,-inner-left,2);r(rock[1],left+2,y,-inner-left-4,2);r(rock[2],left+4,y,Math.max(2,(-inner-left)*.43),2);
  r(rock[0],inner,y,right-inner,2);r(rock[1],inner+3,y,right-inner-5,2);r(rock[2],inner+4,y,Math.max(2,(right-inner)*.40),2);
  if(y%10===0){r(rock[3],left+2,y,Math.max(2,-inner-left-4),1);r(rock[3],inner+3,y,Math.max(2,right-inner-6),1);}
 }
 // Fine seams, diagonal weathering, salt-wash, and foam around each foot.
 r(rock[0],-29,-49,12,2);r(rock[2],8,-52,13,2);r(rock[0],-42,-18,11,2);r(rock[0],35,-10,7,2);r(rock[2],-38,-30,6,2);
 const foam=night?'#a2c4c2':'#d4e4cc',shadow=night?'#385e6d':'#559591';
 for(const [x,w] of [[-43,20],[28,24]]){r(shadow,x-5,0,w+10,4);r(foam,x-4,1,w+8,1);r(foam,x-1,4,w-4,1);r(foam,x+4,6,7,1)}
}
