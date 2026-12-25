import assert from 'node:assert/strict';import {deflateSync} from 'node:zlib';import {embeddedPdfFlate,rasterPdfObjects,undoPdfPredictor} from '../client/src/pdf-raster.js';import {atlasRasterFile} from '../client/src/atlas-image.js';
const W=160,H=150,C=3,pixels=new Uint8Array(W*H*C);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*3;pixels[i]=x%256;pixels[i+1]=y%256;pixels[i+2]=(x+y)%256}
const paeth=(a,b,c)=>{const p=a+b-c,aa=Math.abs(p-a),bb=Math.abs(p-b),cc=Math.abs(p-c);return aa<=bb&&aa<=cc?a:bb<=cc?b:c};
const stride=W*C,predicted=new Uint8Array((stride+1)*H);
for(let y=0;y<H;y++){const f=y%5;predicted[y*(stride+1)]=f;for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=C?pixels[i-C]:0,b=y?pixels[i-stride]:0,c=y&&x>=C?pixels[i-stride-C]:0;predicted[y*(stride+1)+x+1]=(pixels[i]-(f===0?0:f===1?a:f===2?b:f===3?Math.floor((a+b)/2):paeth(a,b,c)))&255}}
assert.deepEqual(undoPdfPredictor(predicted,W,H,3,15),pixels);
function a85(bytes){let s='';for(let i=0;i<bytes.length;i+=4){const k=Math.min(4,bytes.length-i);let n=0;for(let j=0;j<4;j++)n=n*256+(j<k?bytes[i+j]:0);if(!n&&k===4){s+='z';continue}let q='';for(let j=0;j<5;j++){q=String.fromCharCode(n%85+33)+q;n=Math.floor(n/85)}s+=q.slice(0,k+1)}return Buffer.from(s+'~>')}
const object=(id,dict,raw)=>Buffer.concat([Buffer.from(id+' 0 obj\n<< /Type /XObject /Subtype /Image '+dict+' /Length '+raw.length+' >>\nstream\n'),raw,Buffer.from('\nendstream\nendobj\n')]);
const pdf=(...objects)=>Buffer.concat([Buffer.from('%PDF-1.4\n'),...objects,Buffer.from('%%EOF\n')]);
const dims='/Width '+W+' /Height '+H+' /BitsPerComponent 8 ',mask=new Uint8Array(W*H).fill(255);mask[0]=120;
const bitmapPDF=pdf(object(3,dims+'/ColorSpace /DeviceRGB /Filter [/ASCII85Decode /FlateDecode] /DecodeParms << /Predictor 15 /Columns '+W+' /Colors 3 >> /SMask 4 0 R',a85(deflateSync(predicted))),object(4,dims+'/ColorSpace /DeviceGray /Filter /FlateDecode',deflateSync(mask)));
assert.equal(rasterPdfObjects(bitmapPDF).length,2);const bitmap=await embeddedPdfFlate(bitmapPDF);assert.equal(bitmap.width,W);assert.deepEqual([...bitmap.rgba.slice(0,4)],[0,0,0,120]);const i=(44*W+122)*4;assert.deepEqual([...bitmap.rgba.slice(i,i+4)],[122,44,166,255]);
const grayPDF=pdf(object(5,dims+'/ColorSpace /DeviceGray /Decode [1 0] /Filter /FlateDecode',deflateSync(mask)));const gray=await embeddedPdfFlate(grayPDF);assert.deepEqual([...gray.rgba.slice(0,4)],[135,135,135,255]);
const bomb=pdf(object(6,dims+'/ColorSpace /DeviceGray /Filter /FlateDecode',deflateSync(new Uint8Array(W*H+5000))));assert.equal(await embeddedPdfFlate(bomb),null);
assert.equal(await embeddedPdfFlate(pdf(Buffer.from('/Encrypt 9 0 R'),object(7,dims+'/ColorSpace /DeviceGray /Filter /FlateDecode',deflateSync(mask)))),null);
assert.equal(await embeddedPdfFlate(pdf(Buffer.from('BT (vector-only) Tj ET'))),null);
let rgba;globalThis.document={createElement(name){assert.equal(name,'canvas');return {width:0,height:0,getContext(){return {createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(img){rgba=img.data},drawImage(){}}},toBlob(cb,type){cb(new Blob(['fixture'],{type}))}}}};
const file=new Blob([bitmapPDF],{type:'application/pdf'});const prepared=await atlasRasterFile(file);assert.equal(prepared.raster.type,'image/png');assert.deepEqual([...rgba.slice(0,4)],[0,0,0,120]);
console.log('PASS: lossless PDF image extraction, 5 PNG row filters, ASCII85, soft mask alpha, inverted grayscale, bounded decompression, encrypted/vector refusal and browser PNG conversion.');
