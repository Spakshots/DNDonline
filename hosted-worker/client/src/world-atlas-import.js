import {atlasLabel,packAtlas} from './atlas-layout.js';
import {parseWorldOutline,formatOutline,inferWorldOutline,replaceWorldPlan} from '/shared/world-draft.js';
import {proposeAtlasMarkers,atlasRoads} from '/shared/world-atlas.js';
import {extractPDFText} from '/shared/world-pdf-text.js';
import {atlasRasterFile} from './atlas-image.js';
import {prepareUpload} from './map-builder.js';
const el=(tag,text)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x},btn=(text,fn)=>{const b=el('button',text);b.type='button';b.onclick=fn;return b};
const defaults=[['Briarhaven','mediterranean'],['Silverwood','pine'],['Saltmere','coast'],['Dawnspire','city'],['Moonwater','swamp'],['Amber Reach','desert']];
export function atlasImportEditor({box,source,draft,loadMap,rpc,status,onChange,onSaved,isCurrent,onImported=()=>{},planValid=()=>true}){
 const wrap=el('section');wrap.className='world-atlas-import';const head=el('h3','2 · World map importer'),help=el('p','Choose a full-world JPG, PNG or PDF with an embedded JPEG or lossless image map. Existing outline names are preserved. Suggested locations and trails are editable; raster-only maps use proposed names, not automatic text recognition.');help.className='dm-help';
 const input=el('input');input.type='file';input.accept='image/png,image/jpeg,image/webp,application/pdf,.pdf';input.setAttribute('aria-label','Full world map image or PDF');
 const canvas=el('canvas');canvas.width=760;canvas.height=500;canvas.setAttribute('aria-label','Atlas marker placement');const ctx=canvas.getContext('2d'),rows=el('div'),note=el('small');
 let img=null,pending=null,markers=draft?.atlas?.markers?.map(p=>({...p}))||[],selected='',dirty=false,detected=[];
 const outline=()=>parseWorldOutline(source.value);let busy=false;
 function sync(){
  const zs=outline().zones,prev=new Map(markers.map(m=>[m.id,m])),proposal=proposeAtlasMarkers(zs,detected);
  const next=proposal.map(m=>prev.get(m.id)||m);if(JSON.stringify(markers)!==JSON.stringify(next)){markers=next;if(img)dirty=true}
  if(!markers.some(m=>m.id===selected))selected=markers[0]?.id||'';
  rows.replaceChildren();for(const z of zs){const m=markers.find(m=>m.id===z.id),row=el('div');row.className='world-draft-building-row';const pick=btn(z.name,()=>{selected=z.id;sync();paint()});pick.className=z.id===selected?'primary':'';const xy=el('small',Math.round(m.x*100)+'%, '+Math.round(m.y*100)+'%');row.append(pick,xy);rows.append(row)}paint()
 }
 function paint(){
  canvas.hidden=!img;rows.hidden=!img;save.disabled=!img||!markers.length||busy;
  note.textContent=img?'Select a location, then click its position on the map. '+markers.length+' locations · '+atlasRoads(outline().zones,markers).length+' proposed trails.':'Upload an overview map to generate named locations and walkable connections.';
  if(!img)return;ctx.clearRect(0,0,760,500);ctx.drawImage(img,0,0,760,500);ctx.fillStyle='rgba(12,33,25,.15)';ctx.fillRect(0,0,760,500);const zs=outline().zones,points=new Map(markers.map(m=>[m.id,m]));
  ctx.lineCap='round';for(const r of atlasRoads(zs,markers)){const p=points.get(r.a),q=points.get(r.b);if(!p||!q)continue;ctx.beginPath();ctx.moveTo(p.x*760,p.y*500);ctx.lineTo(q.x*760,q.y*500);ctx.setLineDash([]);ctx.strokeStyle='#253b2c';ctx.lineWidth=7;ctx.stroke();ctx.setLineDash([6,7]);ctx.strokeStyle='#f3d69a';ctx.lineWidth=3;ctx.stroke()}ctx.setLineDash([]);
  ctx.font='bold 14px sans-serif';ctx.textAlign='center';
  const entries=markers.map(m=>{const z=zs.find(z=>z.id===m.id),label=atlasLabel(z.name),w=Math.max(40,ctx.measureText(label).width+12);return {id:m.id,label,w,x:m.x*760,y:m.y*500,priority:m.id===selected?1:0,footprint:{x:-w/2-2,y:-15,w:w+4,h:52}}});
  const layout=packAtlas(entries,{x:0,y:0,w:760,h:500});
  if(layout)for(const p of layout.values()){if(Math.hypot(p.x-p.anchorX,p.y-p.anchorY)<3)continue;ctx.beginPath();ctx.moveTo(p.anchorX,p.anchorY);ctx.lineTo(p.x,p.y);ctx.setLineDash([2,3]);ctx.strokeStyle='#e1c58e';ctx.lineWidth=1.5;ctx.stroke()}ctx.setLineDash([]);
  for(const e of entries){const p=layout?.get(e.id);if(!p)continue;ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.scale,p.scale);ctx.beginPath();ctx.arc(0,0,12,0,2*Math.PI);ctx.fillStyle=e.id===selected?'#f6d48e':'#244f39';ctx.fill();ctx.strokeStyle='#f9e3a9';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#183528ee';ctx.fillRect(-e.w/2,15,e.w,20);ctx.fillStyle='#fff2c8';ctx.fillText(e.label,0,30);ctx.restore()}
 }
 async function load(src){const i=new Image();i.src=src;await i.decode();if(!isCurrent())return;img=i;sync()}
 const save=btn('Save atlas and proposed trails',()=>{if(!img||busy)return;if(!planValid()){status.textContent='Complete both name and location for each planned entry.';return}const o=outline();if(!o.zones.length)return;busy=true;paint();rpc(pending?'dm-world-atlas-map':'dm-world-atlas-layout',{source:source.value,markers,...(pending?{image:pending}:{})},r=>{if(!isCurrent())return;dirty=false;pending=null;status.textContent=r.message;onSaved(r)},()=>{busy=false;paint()})});
 input.onchange=async()=>{const f=input.files?.[0];if(!f)return;if(!planValid()){input.value='';status.textContent='Complete or remove the incomplete placement first.';return}status.textContent='Reading map image…';input.disabled=true;try{
  const {raster,pdfBytes}=await atlasRasterFile(f),p=await prepareUpload(raster);if(!isCurrent())return;pending=p.image;detected=p.buildings;dirty=true;const plan=outline().plan;
  if(!outline().zones.length&&pdfBytes){try{const parsed=await extractPDFText(pdfBytes);const suggested=inferWorldOutline(parsed.text);if(suggested.zones.length)source.value=formatOutline(suggested)}catch{}}
  if(!outline().zones.length){const n=Math.min(6,Math.max(3,detected.length));source.value='World: '+String(f.name||'Imported realm').replace(/\.[^.]+$/,'').replace(/[^a-zA-Z0-9 _-]/g,' ').slice(0,70)+'\n'+defaults.slice(0,n).map(([name,biome])=>'\nZone: '+name+' | '+biome).join('\n')}
  source.value=replaceWorldPlan(source.value,plan);markers=proposeAtlasMarkers(outline().zones,detected);onChange();await load(p.image);status.textContent='Map ready. Add placements, then review the location pins and save the atlas.';onImported()
 }catch(e){if(isCurrent())status.textContent=e.message||'Map could not be read.'}finally{input.disabled=false}};
 canvas.onclick=e=>{if(!img||!selected)return;const r=canvas.getBoundingClientRect(),m=markers.find(m=>m.id===selected);if(!m)return;m.x=Math.max(.03,Math.min(.97,(e.clientX-r.left)/r.width));m.y=Math.max(.03,Math.min(.97,(e.clientY-r.top)/r.height));dirty=true;sync()};
 source.addEventListener('input',sync);wrap.append(head,help,input,note,canvas,rows,save);box.append(wrap);sync();
 if(draft?.atlas?.mapId)loadMap(draft.atlas.mapId,src=>load(src).catch(()=>{if(isCurrent())status.textContent='Saved atlas image unavailable.'}));
 return {dirty:()=>dirty}
}
