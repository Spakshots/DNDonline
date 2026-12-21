// Conservative bounded PDF text extraction for development-review fallback.
// Never execute PDF actions, follow links, render scripts, or interpret instructions.
// This handles common unencrypted literal/hex text PDF operators and Flate streams;
// font encodings, images, scans and complex layout require the original PDF.
const MAX_STREAMS=80,MAX_EXPANDED=2*1024*1024,MAX_TEXT=24000;
const latin=new TextDecoder('latin1');
function decodeString(s){
 if(s[0]==='<'){const h=s.slice(1,-1).replace(/\s/g,'');if(!/^[0-9a-f]*$/i.test(h))return '';const b=Uint8Array.from((h.length%2?h+'0':h).match(/../g)||[],x=>parseInt(x,16));if(b[0]===0xfe&&b[1]===0xff)return new TextDecoder('utf-16be').decode(b.slice(2));return latin.decode(b)}
 let v=s.slice(1,-1);return v.replace(/\\([0-7]{1,3}|\r\n|\n|\r|.)/gs,(_,m)=>/^[0-7]+$/.test(m)?String.fromCharCode(parseInt(m,8)):({n:'\n',r:'\r',t:'\t',b:'\b',f:'\f','\n':'','\r':'','\r\n':''})[m]??m);
}
function extractOperators(content){
 const out=[];const textBlocks=content.matchAll(/\bBT\b([\s\S]*?)\bET\b/g);for(const match of textBlocks){
  const block=match[1],op=/(\((?:\\[\s\S]|[^\\()])*\)|<[0-9a-fA-F\s]+>|\[(?:[^\]\\]|\\[\s\S])*\])\s*(?:Tj|TJ|'|")/g;for(const q of block.matchAll(op)){
   const token=q[1];if(token.startsWith('[')){const strings=token.match(/\((?:\\[\s\S]|[^\\()])*\)|<[0-9a-fA-F\s]+>/g)||[];out.push(strings.map(decodeString).join(''))}
   else out.push(decodeString(token))
  }
 }return out.join('\n')
}
function ascii85(bytes){
 const out=[],group=[];let text=latin.decode(bytes).replace(/\s+/g,'').replace(/^<~/,'').replace(/~>$/,'');
 for(const c of text){if(c==='z'&&!group.length){out.push(0,0,0,0);continue}const value=c.charCodeAt(0)-33;if(value<0||value>84)return null;group.push(value);if(group.length===5){let n=0;for(const x of group)n=n*85+x;out.push((n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255);group.length=0}}
 if(group.length){const len=group.length;while(group.length<5)group.push(84);let n=0;for(const x of group)n=n*85+x;out.push(...[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255].slice(0,len-1))}return Uint8Array.from(out)
}
async function inflateBounded(bytes){
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader(),parts=[];let total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>MAX_EXPANDED){await reader.cancel();return ''}parts.push(value)}const out=new Uint8Array(total);let at=0;for(const v of parts){out.set(v,at);at+=v.length}return latin.decode(out)}catch{return ''}
}
export async function extractPDFText(bytes){
 const source=latin.decode(bytes);if(/\/Encrypt\b/.test(source))return {text:'',method:'encrypted'};
 const pieces=[];let total=0,n=0;const streams=/([^\r\n]{0,500}(?:<<[\s\S]{0,1400}?>>))\s*stream\r?\n/g;
 for(const m of source.matchAll(streams)){if(n++>=MAX_STREAMS||total>=MAX_TEXT)break;const start=m.index+m[0].length,end=source.indexOf('endstream',start);if(end<0||end-start>MAX_EXPANDED)continue;
  let stream=source.slice(start,end).replace(/\r?\n$/,'');if(/\/FlateDecode\b/.test(m[1])){let endAt=end;if(source[endAt-1]==='\n')endAt--;if(source[endAt-1]==='\r')endAt--;let raw=bytes.slice(start,endAt);if(/\/ASCII85Decode\b/.test(m[1]))raw=ascii85(raw);stream=raw?await inflateBounded(raw):''}
  else if(/\/Filter\b/.test(m[1]))continue;
  const text=extractOperators(stream);if(text){pieces.push(text);total+=text.length}
 }
 if(!pieces.length){const text=extractOperators(source.slice(0,MAX_EXPANDED));if(text)pieces.push(text)}
 const text=pieces.join('\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim().slice(0,MAX_TEXT);return {text,method:text.length>=12?'literal-text-best-effort':'no-readable-text'}
}
