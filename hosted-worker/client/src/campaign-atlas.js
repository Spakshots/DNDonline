import {atlasLabel,labelWidth,packAtlas,atlasTransform,markerLeader} from './atlas-layout.js';
import {bindAtlasContext} from './atlas-context.js';
// Campaign-specific atlas with the DM's actual map, animated roads and local
// illustrated location markers. Uses only authenticated campaign map assets.
const NS='http://www.w3.org/2000/svg',svg=(tag,attrs={},text)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text)n.textContent=text;return n};
const icons={coast:'M-10 6H11L7 11H-6Z M0-12V6M0-11L9 2H0',pine:'M0-13L-10 4H-5L-13 11H13L5 4H10Z',jungle:'M-2 10V-5M-2-5Q-9-14-15-7M-2-5Q6-14 13-7M-2-5Q-12-8-14 3M-2-5Q7-8 13 3',snow:'M-14 11L-3-15 7 4 12-4 20 11Z M-7-5L-3-15 2-5',desert:'M-13 11L0-12 13 11Z M-5 11V3H5V11',swamp:'M-10 10L-13-9M-5 10L-2-15M1 10L5-7M8 10L12-11M-15 11H15',city:'M-13 12V-2L-3-9 4-2V12M4 12V-7L12-13 19-7V12M-9 12V5H-4V12',dungeon:'M-15 12L-8-7 0-13 12-6 16 12Z M-5 12V4Q0-4 5 4V12',mediterranean:'M-13 12V-2L0-12 13-2V12M-4 12V3H4V12'};
export function customAtlasEntries(world){
 return (world?.zones||[]).flatMap(z=>[
  {id:'custom:'+z.id,name:z.name,kind:z.trail?'Trail':'Location',zone:z.id,room:null},
  ...(z.buildings||[]).map(b=>({id:'custom:'+z.id+':'+b.id,name:b.name,kind:z.name,zone:z.id,room:b.id}))
 ]);
}
export function renderCampaignAtlas(container,world,current,src,onSelect=()=>{},questZone=null,dmContext=null){
 if(!world?.atlas)return false;const a=world.atlas,points=new Map(a.markers.map(m=>[m.id,{x:m.x*760,y:m.y*500}])),map=svg('svg',{viewBox:'0 0 760 500',class:'world-atlas campaign-import-atlas',role:'group','aria-label':'Imported campaign atlas'});
 map.append(svg('rect',{width:760,height:500,fill:'#203d32'}));
 if(src)map.append(svg('image',{href:src,x:0,y:0,width:760,height:500,preserveAspectRatio:'none',opacity:.9}));
 map.append(svg('rect',{x:1,y:1,width:758,height:498,fill:'#102a20',opacity:.12,stroke:'#e0c990','stroke-width':2}));
 for(const route of a.routes){const p=points.get(route.a),q=points.get(route.b),m=points.get(route.id);if(!p||!q||!m)continue;const c={x:2*m.x-(p.x+q.x)/2,y:2*m.y-(p.y+q.y)/2},d='M'+p.x+' '+p.y+' Q'+c.x+' '+c.y+' '+q.x+' '+q.y;
  map.append(svg('path',{d,fill:'none',stroke:'#19352b','stroke-width':7,'stroke-linecap':'round'}),svg('path',{d,fill:'none',stroke:'#97774d','stroke-width':4.7,'stroke-linecap':'round'}),svg('path',{d,fill:'none',stroke:'#ffe0a0','stroke-width':2.4,'stroke-dasharray':'5 8',class:'atlas-route-glow','stroke-linecap':'round'}))}
 const entries=world.zones.filter(z=>points.has(z.id)).map(z=>{
  const p=points.get(z.id),trail=!!z.trail,active=z.id===current,quest=z.id===questZone,l=atlasLabel(z.name),w=(!trail||active)?Math.max(56,labelWidth(l,11)+4):24,half=Math.max(w/2,active?28:trail?11:23),top=quest?35:active?28:trail?11:23,bottom=trail&&!active?11:trail?33:44;
  return {id:z.id,...p,priority:trail?0:1,footprint:{x:-half,y:-top,w:half+Math.max(half,quest?32:0),h:top+bottom}}
 });
 const layout=packAtlas(entries,{x:0,y:0,w:760,h:500});
 if(layout)for(const p of layout.values())markerLeader(svg,map,p);
 for(const z of world.zones){const p=layout?.get(z.id);if(!p)continue;const trail=!!z.trail,g=svg('g',{transform:atlasTransform(p),class:'atlas-marker'+(z.id===current?' atlas-current':''),role:'button',tabindex:0,'aria-label':z.name});
  g.append(svg('title',{},z.name));
  if(z.id===current)g.append(svg('circle',{r:24,fill:'none',stroke:'#ffeb9d','stroke-width':2,class:'atlas-here-ring'}));
  if(trail){g.append(svg('circle',{r:7,fill:'#213e2e',stroke:'#e0bf80','stroke-width':2}));g.append(svg('circle',{r:2.5,fill:'#f0e7c1'}))}
  else{g.append(svg('circle',{r:19,fill:'#18382d',stroke:'#e3c68c','stroke-width':2}),svg('path',{d:icons[z.biome]||icons.mediterranean,fill:'#a1bd8a',stroke:'#e7ce97','stroke-width':1.6,'stroke-linejoin':'round','stroke-linecap':'round'}))}
  const label=atlasLabel(z.name);
  if(!trail||z.id===current){const w=labelWidth(label,11);g.append(svg('rect',{x:-w/2,y:trail?12:23,width:w,height:18,rx:5,fill:'#163329',stroke:'#e6cf96','stroke-opacity':.48}),svg('text',{x:0,y:trail?25:36,'text-anchor':'middle',fill:'#fff0c7','font-size':11,'font-weight':600,textLength:Math.min(w-12,Array.from(label).length*7),lengthAdjust:'spacingAndGlyphs'},label))}
  if(z.id===questZone)g.append(svg('path',{d:'M12-32V-10M12-31H29L25-26 29-21H12',fill:'#f8cd73',stroke:'#17392e','stroke-width':1.6,'aria-hidden':'true'}));
  const choose=()=>onSelect(z);if(!bindAtlasContext(g,{id:'custom:'+z.id,label:z.name},dmContext)){g.addEventListener('click',choose);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose()}})};map.append(g)
 }
 container.append(map);return true
}
