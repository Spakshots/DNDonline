import {embeddedPdfFlate,jpegArea} from './pdf-raster.js';
// Image-only PDFs commonly contain a full-page JPEG DCT image. Extract locally,
// without exposing document contents or executing PDF actions. Other PDFs need a
// PNG/JPEG export until a full PDF rendering engine is available.
export function embeddedPdfJpeg(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length>20*1024*1024||new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')return null;
 let best=null,bestArea=0;
 for(let i=0;i<bytes.length-4;i++){
  if(bytes[i]!==255||bytes[i+1]!==216||bytes[i+2]!==255)continue;
  let e=i+2;while(e<bytes.length-1&&!(bytes[e]===255&&bytes[e+1]===217))e++;
  if(e>=bytes.length-1)break;let width=0,height=0;
  for(let k=i+2;k<Math.min(e,i+65536)-9;){if(bytes[k++]!==255)break;while(bytes[k]===255)k++;const marker=bytes[k++];if(marker===218||marker===217)break;if(marker===1||marker>=208&&marker<=215)continue;const len=bytes[k]*256+bytes[k+1];if(len<2||k+len>e)break;if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)){height=bytes[k+3]*256+bytes[k+4];width=bytes[k+5]*256+bytes[k+6];break}k+=len}
  const area=width*height;if(width>=150&&height>=150&&area<=48000000&&area>bestArea){best=bytes.slice(i,e+2);bestArea=area}i=e+1;
 }return best
}
export async function atlasRasterFile(file){
 if(!file||file.size>20*1024*1024)throw Error('Choose a map image or image-based PDF under 20 MB.');
 if(file.type!=='application/pdf'&&!/\.pdf$/i.test(file.name||''))return {raster:file,pdfBytes:null};
 const bytes=new Uint8Array(await file.arrayBuffer());if(/\/Encrypt\b/.test(new TextDecoder('latin1').decode(bytes)))throw Error('Encrypted PDF: export the intended map page as PNG or JPG.');
 const jpg=embeddedPdfJpeg(bytes),bitmap=await embeddedPdfFlate(bytes,{minimumArea:Math.max(22500,jpg?jpegArea(jpg)+1:0)});
 if(bitmap){
  const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;const ctx=c.getContext('2d'),image=ctx.createImageData(bitmap.width,bitmap.height);image.data.set(bitmap.rgba);ctx.putImageData(image,0,0);
  const ratio=Math.min(1,1600/Math.max(c.width,c.height)),out=document.createElement('canvas');out.width=Math.max(1,Math.round(c.width*ratio));out.height=Math.max(1,Math.round(c.height*ratio));const crop=out.getContext('2d');crop.drawImage(c,0,0,out.width,out.height);c.width=c.height=1;
  const raster=await new Promise((resolve,reject)=>out.toBlob(b=>b?resolve(b):reject(Error('Could not convert embedded map.')),'image/png'));return {raster,pdfBytes:bytes}
 }
 if(jpg)return {raster:new Blob([jpg],{type:'image/jpeg'}),pdfBytes:bytes};
 throw Error('No supported full-size raster image found in this PDF. Export the page as PNG or JPG (vector-only, complex and encrypted PDFs are not rendered).');
}
