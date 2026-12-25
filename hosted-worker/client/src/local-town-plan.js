import {packAtlas,atlasTransform,markerLeader} from './atlas-layout.js';
// A north-up plan of the actual town: use authored terrain instead of a
// second imaginary map. Players see only labels of buildings they entered.
import {REGIONS,zoneInfo,worldInteractions,COLS,ROWS,TILE} from '/shared/map.js';
import {paintZone} from './art.js';
import {knownLocationRoute,townBearing} from './atlas-waypoint.js';
import {bindAtlasContext} from './atlas-context.js';
const W=COLS*TILE,H=ROWS*TILE,NS='http://www.w3.org/2000/svg';
const title=(id,names)=>names[id]||zoneInfo(id)?.name||id;
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
export function localTownPlan(profile,current,names={},position=null,dm=false,requestedTown=null){
 const now=zoneInfo(current),home=REGIONS[current]?current:now?.parent,id=requestedTown||home,z=REGIONS[id];
 if(!z?.streetIdentity)return null;
 const known=new Set([...(profile?.visited||[]),...(profile?.seenLocations||[]),current,home]);
 if(!dm&&!known.has(id))return null;
 const doors=new Map(worldInteractions(id).filter(q=>q.building).map(q=>[q.destination,q]));
 let origin=null,indoors=false;
 if(id===current&&finite(position||profile))origin={x:(position||profile).x,y:(position||profile).y};
 else if(id===home&&now?.biome==='interior'){
  let base=now;const seen=new Set();
  while(base?.floorParent&&!seen.has(base.id)){seen.add(base.id);base=zoneInfo(base.floorParent)}
  const door=doors.get(base?.id)||doors.get(current);
  if(door){origin={x:door.x,y:door.y};indoors=true}
 }
 const inBounds=p=>finite(p)&&p.x>=0&&p.x<=W&&p.y>=0&&p.y<=H;
 if(!inBounds(origin))origin=null;
 const district=z.streetIdentity.districts.map((d,i)=>({id:d.kind,label:d.name,letter:String.fromCharCode(65+i),x:d.center[0]*TILE+8,y:d.center[1]*TILE+8}));
 const buildings=z.buildings.map(b=>{
  const dest='interior:'+b.id,door=doors.get(dest),found=dm||known.has(dest);
  if(!door||!found)return null;
  return {id:dest,label:title(dest,names),kind:b.kind,x:door.x,y:door.y,here:current===dest};
 }).filter(Boolean).map((b,i)=>({...b,number:i+1}));
 return {id,name:title(id,names),style:z.streetIdentity.name,district,buildings,origin,indoors,remote:id!==home,total:z.buildings.length};
}
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const svg=(tag,attrs={},text)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;return n};
const text=(x,y,label,extra={})=>svg('text',{x,y,'text-anchor':'middle','font-size':12,'font-weight':700,fill:'#f8ebc3','paint-order':'stroke','stroke-width':2,stroke:'#213b2d',...extra},label);
function marker(p,label,number,kind,choose,dmContext=null,id=null){
 const g=svg('g',{transform:atlasTransform(p),class:'local-plan-marker '+kind,role:'button',tabindex:0,'aria-label':label});
 g.append(svg('title',{},label),svg('circle',{cx:0,cy:0,r:13,fill:kind==='district'?'#243e35':'#473c29',stroke:kind==='district'?'#e7c97b':'#a7e1c3','stroke-width':2}),text(0,4,number,{'font-size':13,stroke:'none'}));
 if(id&&bindAtlasContext(g,{id,label},dmContext))return g;
 g.addEventListener('click',choose);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose()}});
 return g;
}
export function renderLocalTownPlan(profile,current,names,position,onPin,dmContext,open=false,requestedTown=null){
 const plan=localTownPlan(profile,current,names,position,!!dmContext,requestedTown);if(!plan)return null;
 const box=el('details','atlas-town-plan'),summary=el('summary','', (plan.remote?'Town plan preview · ':'Local town plan · ')+plan.name);
 box.id='local-town-plan';box.open=!!open;box.append(summary);
 let built=false;
 const draw=()=>{
  if(built||!box.open)return;built=true;
  const caption=el('p','local-plan-caption',plan.style+' · '+(dmContext?plan.total+' buildings':plan.buildings.length+' / '+plan.total+' buildings visited'));
  const frame=el('div','local-plan-frame'),canvas=el('canvas','local-plan-terrain');canvas.width=W;canvas.height=H;canvas.setAttribute('aria-hidden','true');
  const canvasContext=canvas.getContext?.('2d');if(canvasContext)paintZone(canvasContext,plan.id,true);
  const map=svg('svg',{viewBox:'0 0 '+W+' '+H,role:'group','aria-label':'Local map of '+plan.name,class:'local-plan-overlay'});
  const legend=el('div','local-plan-legend'),note=el('p','local-plan-note','Gold letters mark the town’s districts. Green circles mark buildings you can identify.'),status=el('p','local-plan-status',plan.origin?(plan.indoors?'Your current building is marked at its entrance.':'Your position is marked in white.'):plan.remote?'Previewing '+plan.name+' from afar.':'Choose a landmark to inspect its location.'),action=el('div','local-plan-actions');status.setAttribute('role','status');
  function choose(entry,building=false){
   action.replaceChildren();const direction=townBearing(plan.origin,entry);
   status.textContent=entry.label+(entry.here?' · You are here':direction?' · '+(plan.indoors?'From your building entrance: ':'')+direction: '')+'.';
   if(building&&!entry.here&&onPin){
    const route=knownLocationRoute(profile,current,entry.id,names);
    if(route?.available){const b=el('button','local-plan-track','Track route to '+entry.label);b.type='button';b.onclick=()=>onPin(entry.id);action.append(b)}
   }
  }
  const rows=(heading,entries,isBuilding)=>{
   const list=el('section','local-plan-list'),label=el('h4','',heading);list.append(label);
   if(!entries.length)list.append(el('small','','Enter buildings to record their names.'));
   for(const e of entries){
    const button=el('button','local-plan-label'),badge=el('span','local-plan-index',isBuilding?e.number:e.letter);button.type='button';button.append(badge,el('span','',e.label));
    if(!isBuilding||!bindAtlasContext(button,{id:e.id,label:e.label},dmContext))button.onclick=()=>choose(e,isBuilding);
    list.append(button);
   }
   legend.append(list)
  };
  const reserved=[{x:W-50,y:0,w:46,h:52}];
  const location=plan.origin;
  let pos=null;
  if(location){
   pos={x:Math.max(30,Math.min(W-30,location.x)),y:Math.max(31,Math.min(H-13,location.y)),scale:1,anchorX:location.x,anchorY:location.y};
   reserved.push({x:pos.x-30,y:pos.y-28,w:60,h:39});
  }
  const entries=[...plan.district.map(d=>({...d,id:'district:'+d.id})),...plan.buildings].map(e=>({...e,footprint:{x:-15,y:-15,w:30,h:30}}));
  const layout=packAtlas(entries,{x:0,y:0,w:W,h:H},{reserved});
  if(layout)for(const p of layout.values())markerLeader(svg,map,p);
  for(const d of plan.district){const p=layout?.get('district:'+d.id);if(p)map.append(marker(p,d.label,d.letter,'district',()=>choose(d)))}
  for(const b of plan.buildings){const p=layout?.get(b.id);if(p)map.append(marker(p,b.label,b.number,'service',()=>choose(b,true),dmContext,b.id))}
  if(pos){markerLeader(svg,map,pos);const {x,y}=pos;const you=svg('g',{class:'local-plan-you',transform:'translate('+x+' '+y+')','pointer-events':'none','aria-label':plan.indoors?'Your building entrance':'Your position',role:'img'});you.append(svg('circle',{cx:0,cy:0,r:8,stroke:'#fdf4bf','stroke-width':2,fill:'#1c382e'}),svg('circle',{cx:0,cy:0,r:3,fill:'#fff9da'}),text(0,-13,plan.indoors?'ENTRANCE':'YOU',{'font-size':12}));map.append(you)}
  const north=svg('g',{transform:'translate('+(W-30)+' 26)','aria-hidden':'true'});north.append(svg('circle',{cx:0,cy:0,r:17,fill:'#1a362d',stroke:'#e7c97b','stroke-width':1.5}),svg('path',{d:'M0 -10L-5 5 0 2 5 5Z',fill:'#f8e0a1'}),text(0,-22,'N'));map.append(north);
  frame.append(canvas,map);rows('Town districts',plan.district,false);rows(dmContext?'Buildings':'Visited buildings',plan.buildings,true);
  box.append(caption,status,action,frame,note,legend);
 };
 box.addEventListener('toggle',draw);
 summary.addEventListener('click',()=>requestAnimationFrame(()=>{if(box.open)box.scrollIntoView?.({block:'start',behavior:'instant'})}));
 draw();return box;
}
