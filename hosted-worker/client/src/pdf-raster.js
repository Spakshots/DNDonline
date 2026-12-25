// Bounded raster XObject decoder for image-based PDFs. Supports common lossless
// Flate 8-bit RGB, grayscale, CMYK and Indexed hex palettes, PNG/TIFF predictors,
// and simple grayscale alpha masks. No PDF code/actions are executed, no network.
const MAX_PIXELS=12_000_000,MAX_OBJECTS=100,MAX_BYTES=20*1024*1024,latin=new TextDecoder('latin1');
const int=(d,k,def=0)=>Number(new RegExp('/'+k+'\\s+(\\d+)\\b').exec(d)?.[1]??def);
function jpegDims(bytes){
 for(let k=2;k<Math.min(bytes.length,65536)-9;){if(bytes[k++]!==255)break;while(bytes[k]===255)k++;const m=bytes[k++];if(m===218||m===217)break;if(m===1||m>=208&&m<=215)continue;const len=bytes[k]*256+bytes[k+1];if(len<2||k+len>bytes.length)break;if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(m))return {width:bytes[k+5]*256+bytes[k+6],height:bytes[k+3]*256+bytes[k+4]};k+=len}return null
}
export function jpegArea(bytes){const d=jpegDims(bytes);return d?d.width*d.height:0}
export function rasterPdfObjects(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length>MAX_BYTES||latin.decode(bytes.slice(0,5))!=='%PDF-')return [];
 const all=latin.decode(bytes);if(/\/Encrypt\b/.test(all))return [];
 const out=[],objects=/\b(\d+)\s+(\d+)\s+obj\b/g;let m,count=0;
 while((m=objects.exec(all))&&count++<500){const start=objects.lastIndex,head=all.slice(start,start+8192),end=head.search(/\bendobj\b/),stream=/\bstream(?:\r\n|\n|\r)/.exec(head);if(!stream||end>=0&&end<stream.index)continue;
  const dict=head.slice(0,stream.index),filter=/\/Filter\s*(?:\[([^\]]+)\]|\/([A-Za-z0-9]+))/.exec(dict),filters=filter?(filter[1]?(filter[1].match(/\/[A-Za-z0-9]+/g)||[]).map(f=>f.slice(1)):[filter[2]]):[];if(!/\/Subtype\s*\/Image\b/.test(dict)||!['FlateDecode','ASCII85Decode,FlateDecode','ASCIIHexDecode,FlateDecode'].includes(filters.join(','))||/\/ImageMask\s+true/.test(dict))continue;
  const width=int(dict,'Width'),height=int(dict,'Height'),area=width*height;if(!width||!height||area>MAX_PIXELS||int(dict,'BitsPerComponent')!==8)continue;
  const index=/\/ColorSpace\s*\[\s*\/Indexed\s*\/DeviceRGB\s+(\d+)\s*<([0-9a-fA-F\s]+)>\s*\]/.exec(dict);
  const color=index?'indexed':/\/ColorSpace\s*\/DeviceGray\b/.test(dict)?'gray':/\/ColorSpace\s*\/DeviceRGB\b/.test(dict)?'rgb':/\/ColorSpace\s*\/DeviceCMYK\b/.test(dict)?'cmyk':null;if(!color)continue;
  const palette=index?Uint8Array.from((index[2].replace(/\s/g,'').match(/../g)||[]),hex=>parseInt(hex,16)):null;
  if(palette&&palette.length<(Number(index[1])+1)*3)continue;
  const channels=color==='rgb'?3:color==='cmyk'?4:1,predictor=int(dict,'Predictor',1),cols=int(dict,'Columns',width),colors=int(dict,'Colors',channels);if(cols!==width||colors!==channels||![1,2,10,11,12,13,14,15].includes(predictor))continue;
  const offset=start+stream.index+stream[0].length,decl=/\/Length\s+(\d+)(?!\d)(?!\s+\d+\s+R)/.exec(dict),length=decl?Number(decl[1]):null;
  let endAt=length!==null?offset+length:all.indexOf('endstream',offset);if(endAt<=offset||endAt>bytes.length||endAt-offset>MAX_BYTES)continue;
  if(length===null){if(all[endAt-1]==='\n')endAt--;if(all[endAt-1]==='\r')endAt--}
  objects.lastIndex=endAt;
  const mask=/\/SMask\s+(\d+)\s+(\d+)\s+R/.exec(dict);out.push({id:m[1]+':'+m[2],width,height,area,channels,color,palette,predictor,filters,offset,endAt,mask:mask?mask[1]+':'+mask[2]:null,inverted:color==='gray'&&/\/Decode\s*\[\s*1\s+0\s*\]/.test(dict)});
  if(out.length>=MAX_OBJECTS)break;
 }return out
}
async function boundedInflate(bytes,limit){
 try{const r=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader(),out=new Uint8Array(limit);let n=0;
  while(true){const {value,done}=await r.read();if(done)break;if(n+value.length>limit){await r.cancel();return null}out.set(value,n);n+=value.length}return out.subarray(0,n)
 }catch{return null}
}
const paeth=(a,b,c)=>{const p=a+b-c,aa=Math.abs(p-a),bb=Math.abs(p-b),cc=Math.abs(p-c);return aa<=bb&&aa<=cc?a:bb<=cc?b:c};
export function undoPdfPredictor(data,width,height,channels,predictor){
 const stride=width*channels,total=stride*height;
 if(predictor===1)return data.length===total?data:null;
 const out=new Uint8Array(total);
 if(predictor===2){if(data.length!==total)return null;for(let y=0;y<height;y++)for(let x=0;x<stride;x++){const i=y*stride+x;out[i]=(data[i]+(x>=channels?out[i-channels]:0))&255}return out}
 const hasTag=data.length===(stride+1)*height;if(!hasTag&&(predictor===15||data.length!==total))return null;
 let at=0;for(let y=0;y<height;y++){const filter=hasTag?data[at++]:predictor-10;if(filter>4)return null;for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=channels?out[i-channels]:0,b=y?out[i-stride]:0,c=y&&x>=channels?out[i-stride-channels]:0;const v=filter===0?0:filter===1?a:filter===2?b:filter===3?Math.floor((a+b)/2):paeth(a,b,c);out[i]=(data[at++]+v)&255}}
 return out
}
function asciiWrapper(bytes,filter){
 if(filter==='ASCIIHexDecode'){const str=latin.decode(bytes).replace(/\s/g,'').replace(/>$/,'');if(!/^[0-9a-f]*$/i.test(str))return null;const hex=str.length%2?str+'0':str,out=new Uint8Array(hex.length/2);for(let i=0;i<out.length;i++)out[i]=parseInt(hex.slice(i*2,i*2+2),16);return out}
 if(filter!=='ASCII85Decode')return bytes;
 const out=new Uint8Array(Math.min(MAX_BYTES,bytes.length*4)),group=[];let at=0;
 const emit=(n,k)=>{if(at+k>out.length)return false;for(let i=0;i<k;i++)out[at++]=(n>>>(24-i*8))&255;return true};
 const src=latin.decode(bytes).replace(/\s/g,'').replace(/^<~/,'').replace(/~>$/,'');for(const ch of src){if(ch==='z'&&!group.length){if(!emit(0,4))return null;continue}const c=ch.charCodeAt(0)-33;if(c<0||c>84)return null;group.push(c);if(group.length===5){let n=0;for(const v of group)n=n*85+v;if(n>0xffffffff||!emit(n,4))return null;group.length=0}}
 if(group.length){const k=group.length;if(k===1)return null;while(group.length<5)group.push(84);let n=0;for(const v of group)n=n*85+v;if(n>0xffffffff||!emit(n,k-1))return null}return out.subarray(0,at)
}
async function pixels(bytes,o){const wrapped=asciiWrapper(bytes.subarray(o.offset,o.endAt),o.filters[0]);if(!wrapped)return null;const data=await boundedInflate(wrapped,o.area*o.channels+o.height+16);return data&&undoPdfPredictor(data,o.width,o.height,o.channels,o.predictor)}
export async function embeddedPdfFlate(bytes,{minimumArea=22500}={}){
 const objects=rasterPdfObjects(bytes),maskIds=new Set(objects.map(o=>o.mask).filter(Boolean));
 for(const o of objects.filter(o=>!maskIds.has(o.id)&&o.area>=minimumArea&&o.width>=150&&o.height>=150).sort((a,b)=>b.area-a.area).slice(0,8)){
  const raw=await pixels(bytes,o);if(!raw)continue;let alpha=null;const mask=objects.find(m=>m.id===o.mask&&m.width===o.width&&m.height===o.height&&m.channels===1);
  if(mask){alpha=await pixels(bytes,mask);if(!alpha)continue}
  const rgba=new Uint8ClampedArray(o.area*4);
  for(let i=0;i<o.area;i++){const j=i*o.channels,k=4*i;if(o.color==='rgb'){rgba[k]=raw[j];rgba[k+1]=raw[j+1];rgba[k+2]=raw[j+2]}else if(o.color==='gray'){const g=o.inverted?255-raw[j]:raw[j];rgba[k]=rgba[k+1]=rgba[k+2]=g}else if(o.color==='indexed'){const p=raw[j]*3;if(p+2>=o.palette.length){rgba[k]=rgba[k+1]=rgba[k+2]=0}else{rgba[k]=o.palette[p];rgba[k+1]=o.palette[p+1];rgba[k+2]=o.palette[p+2]}}else{const black=raw[j+3]/255;rgba[k]=Math.round(255*(1-raw[j]/255)*(1-black));rgba[k+1]=Math.round(255*(1-raw[j+1]/255)*(1-black));rgba[k+2]=Math.round(255*(1-raw[j+2]/255)*(1-black))}rgba[k+3]=alpha?(mask.inverted?255-alpha[i]:alpha[i]):255}
  return {width:o.width,height:o.height,rgba}
 }return null
}
