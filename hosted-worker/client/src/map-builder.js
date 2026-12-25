// Local raster analysis: identifies compact, roof-colored clusters as tentative structures.
// No external image uploads or API key. Every proposal can be moved or deleted by the DM.
function raster(img,w=160,h=Math.max(48,Math.min(200,Math.round(img.naturalHeight/img.naturalWidth*w)))){
 const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,w,h);return {W:w,H:h,pixels:ctx.getImageData(0,0,w,h).data};
}
const water=(r,g,b)=>g>r*1.24&&b>r*1.21&&b>=g*.84&&b>50;
function overlaps(a,b){const x=Math.max(0,Math.min(a.x2,b.x2)-Math.max(a.x,b.x)),y=Math.max(0,Math.min(a.y2,b.y2)-Math.max(a.y,b.y));return x*y/Math.min((a.x2-a.x)*(a.y2-a.y),(b.x2-b.x)*(b.y2-b.y))}
export function detectBuildings(img){
 const {W,H,pixels}=raster(img),out=[];
 // Multiple material passes preserve dark terracotta, golden tile, and gray slate.
 const passes=[
 (r,g,b)=>r>g*1.24&&r>b*1.34&&r-g>27&&r>62&&r<249,
 (r,g,b)=>r>g*1.09&&g>b*1.18&&r-g>20&&g-b>19&&r>90&&r<235,
 (r,g,b)=>Math.max(r,g,b)-Math.min(r,g,b)<25&&r>49&&r<127,
 ];
 for(const pass of passes){const mask=new Uint8Array(W*H),seen=new Uint8Array(W*H);
  for(let i=0;i<mask.length;i++)mask[i]=pass(pixels[i*4],pixels[i*4+1],pixels[i*4+2])?1:0;
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(!mask[i]&&((mask[i-1]&&mask[i+1])||(mask[i-W]&&mask[i+W])))mask[i]=1}
  for(let i=0;i<mask.length;i++){if(!mask[i]||seen[i])continue;const q=[i];seen[i]=1;let minX=W,maxX=0,minY=H,maxY=0;for(let k=0;k<q.length;k++){const p=q[k],x=p%W,y=p/W|0;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);for(const [nx,ny] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]])if(nx>=0&&nx<W&&ny>=0&&ny<H){const n=ny*W+nx;if(mask[n]&&!seen[n]){seen[n]=1;q.push(n)}}}
   const w=maxX-minX+1,h=maxY-minY+1,area=w*h,fill=q.length/area;
   if(w<6||h<4||w>W*.34||h>H*.35||fill<.45||area<30||w/h>5||h/w>1.9||minX<2||minY<2||maxX>W-3||maxY>H-3)continue;
   // A roof ought to have an exterior wall/ground edge; avoid water-surrounded piers.
   let wet=0,count=0,wall=0;for(let y=maxY+1;y<=Math.min(H-1,maxY+Math.max(3,Math.floor(h*.4)));y++)for(let x=minX;x<=maxX;x++){const j=(y*W+x)*4,[r,g,b]=pixels.subarray(j,j+3);wet+=water(r,g,b)?1:0;wall+=r>g*.98&&g>b*1.08&&r>110?1:0;count++}
   if(count&&wet/count>.38)continue;
   const extension=wall/Math.max(count,1)>.37?Math.max(2,Math.floor(h*.36)):1;
   out.push({x:Math.max(0,(minX-1)/W),y:Math.max(0,(minY-1)/H),x2:Math.min(1,(maxX+2)/W),y2:Math.min(.94,(maxY+1+extension)/H),score:area*fill*(1+wall/Math.max(1,count))});
  }
 }
 const chosen=[];for(const b of out.sort((a,b)=>b.score-a.score))if(!chosen.some(a=>overlaps(a,b)>.52)&&chosen.length<30)chosen.push(b);
 return chosen.map((b,i)=>({...b,label:'Building '+(i+1)}));
}
// Approximate water mask from image tiles. Bridges remain walkable when their own surface is not water.
export function detectWater(img){
 const {W,H,pixels}=raster(img,128,96),n=32,m=24,runs=[];
 for(let y=0;y<m;y++){let start=-1;for(let x=0;x<=n;x++){let waterCount=0;
  if(x<n)for(let j=0;j<4;j++)for(let i=0;i<4;i++){const p=((y*4+j)*W+x*4+i)*4;waterCount+=water(pixels[p],pixels[p+1],pixels[p+2])?1:0}
  if(waterCount>=10){if(start===-1)start=x}else if(start!==-1){const existing=runs.find(r=>r.x===start/n&&r.x2===x/n&&Math.abs(r.y2-y/m)<1e-9);if(existing)existing.y2=(y+1)/m;else runs.push({x:start/n,y:y/m,x2:x/n,y2:(y+1)/m});start=-1}
 }}
 return runs.sort((a,b)=>(b.x2-b.x)*(b.y2-b.y)-(a.x2-a.x)*(a.y2-a.y)).slice(0,120)
}
export async function prepareUpload(file){
 if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>20*1024*1024)throw Error('Choose a PNG, JPG or WebP under 20 MB.');
 const u=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=u;await img.decode();
  if(img.naturalWidth*img.naturalHeight>48000000)throw Error('Image dimensions are too large.');
  const buildings=detectBuildings(img),blocks=detectWater(img),c=document.createElement('canvas'),ratio=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));c.width=Math.max(1,Math.round(img.naturalWidth*ratio));c.height=Math.max(1,Math.round(img.naturalHeight*ratio));const ctx=c.getContext('2d');ctx.fillStyle='#253c32';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
  let image=c.toDataURL('image/jpeg',.9);if(image.length>1900000)image=c.toDataURL('image/jpeg',.65);if(image.length>2000000)throw Error('Map is too detailed. Please upload a smaller picture.');
  return {image,buildings,blocks};
 }finally{URL.revokeObjectURL(u)}
}
