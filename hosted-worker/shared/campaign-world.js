// Deterministic campaign world compiler. Reviewed maps and outlines become playable,
// collision-aware zones. This does not replace the built-in world or alter characters.
import {BUILDING_KINDS,DRAFT_BIOMES,validateDraftGeometry} from './world-draft.js';
import {expandAtlasDraft} from './world-atlas.js';
const W=64,H=44,M=.018;
const normalized=s=>String(s||'').toLowerCase().trim().replace(/[^a-z0-9]+/g,' ');
const between=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
const within=(p,r,m=0)=>p.x>=r.x-m&&p.x<=r.x2+m&&p.y>=r.y-m&&p.y<=r.y2+m;
const rectOverlap=(a,b,m=0)=>a.x-m<=b.x2&&a.x2+m>=b.x&&a.y-m<=b.y2&&a.y2+m>=b.y;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const seed=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const inferKind=s=>/inn|tavern|lodge|hotel/i.test(s)?'inn':/market|shop|trader|smith|forge/i.test(s)?'shop':/shrine|sanctuary|chapel|temple/i.test(s)?'temple':/hall|guild|palace|keep/i.test(s)?'hall':/library|study|archive/i.test(s)?'study':'home';
const points=Array.from({length:W*H},(_,i)=>({x:(i%W+.5)/W,y:(Math.floor(i/W)+.5)/H,i}));
export function canWalkZone(zone,x,y,r=M){
 if(!between(x,r,1-r)||!between(y,r,1-r))return false;
 return !(zone.buildings||[]).some(o=>within({x,y},o,r))&&!(zone.blocks||[]).some(o=>within({x,y},o,r));
}
// Swept segment / expanded obstacle intersection catches narrow clipped corners
// between the old fixed samples, especially during the faster avoidance motion.
export function segmentHitsRect(a,b,r,margin=M){
 let low=0,high=1;
 for(const [k,min,max] of [['x',r.x-margin,r.x2+margin],['y',r.y-margin,r.y2+margin]]){
  const d=b[k]-a[k];if(Math.abs(d)<1e-12){if(a[k]<min||a[k]>max)return false;continue}
  const t1=(min-a[k])/d,t2=(max-a[k])/d;low=Math.max(low,Math.min(t1,t2));high=Math.min(high,Math.max(t1,t2));if(low>high)return false;
 }
 return true
}
export function clearWorldPath(zone,a,b){return canWalkZone(zone,a.x,a.y)&&canWalkZone(zone,b.x,b.y)&&![...(zone.buildings||[]),...(zone.blocks||[])].some(o=>segmentHitsRect(a,b,o,M))}
const getFree=z=>points.filter(p=>canWalkZone(z,p.x,p.y));
function flood(z,origin){
 const free=new Set(getFree(z).map(p=>p.i)),seen=new Set(),q=[origin.i];seen.add(origin.i);
 for(let j=0;j<q.length;j++){const i=q[j],x=i%W,y=Math.floor(i/W);for(const k of [x>0?i-1:-1,x<W-1?i+1:-1,y>0?i-W:-1,y<H-1?i+W:-1])if(free.has(k)&&!seen.has(k)&&clearWorldPath(z,points[i],points[k])){seen.add(k);q.push(k)}}
 return q.map(i=>points[i])
}
const closest=(p,list)=>list.reduce((a,b)=>!a||dist(p,b)<dist(p,a)?b:a,null);
const pCopy=p=>({x:p.x,y:p.y});
const stationaryRole=role=>/merchant|shopkeeper|innkeeper|priest|scholar|guard|blacksmith/i.test(role||'');
const pointSegment=(p,a,b=a)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return dist(p,{x:a.x+t*dx,y:a.y+t*dy})};
function spacedRoute(a,b,routes){const steps=Math.max(1,Math.ceil(dist(a,b)/.005));for(let i=0;i<=steps;i++){const q={x:a.x+(b.x-a.x)*i/steps,y:a.y+(b.y-a.y)*i/steps};if(routes.some(([c,d])=>pointSegment(q,c,d)<.052))return false}return true}
function npcRoute(z,start,salt,routes){
 const nearby=z._connected||getFree(z),choices=nearby.filter(p=>dist(p,start)>.045&&dist(p,start)<.13&&clearWorldPath(z,start,p)&&spacedRoute(start,p,routes));
 if(!choices.length)return [pCopy(start)];const end=choices[seed(salt)%choices.length];
 // A patrol is a continuous segment, visited in both directions. Never cut through buildings.
 return [pCopy(start),pCopy(end)];
}
const pxDist=(a,b)=>Math.hypot((a.x-b.x)*640,(a.y-b.y)*440);
function face(a,b){const dx=(b.x-a.x)*640,dy=(b.y-a.y)*440;return Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up'}
function betweenPose(a,b,t,moving){const k=Math.max(0,Math.min(1,t));return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,facing:face(a,b),moving:!!moving&&pxDist(a,b)>.1}}
function patrolPose(a,b,time,offset=0){if(!a||!b)return {...a,facing:'down',moving:false};const t=Math.max(100,pxDist(a,b)/22*1000),period=2*t+2600,phase=((time+offset)%period+period)%period;if(phase<t)return betweenPose(a,b,phase/t,true);if(phase<t+1300)return {...b,facing:face(a,b),moving:false};if(phase<2*t+1300)return betweenPose(b,a,(phase-t-1300)/t,true);return {...a,facing:face(b,a),moving:false}}
export function customNpcPosition(n,world,now=Date.now()){
 let m=world?.motions?.[n.id];if(m&&now<m.at&&world?.priorMotions&&Object.hasOwn(world.priorMotions,n.id))m=world.priorMotions[n.id];
 if(m){
  if(now<m.until)return betweenPose(m.from,m.to,(now-m.at)/(m.until-m.at||1),true);
  if(now<m.hold)return {...m.to,facing:face(m.from,m.to),moving:false};
  if(m.stationary){if(now<m.returnEnd)return betweenPose(m.to,m.from,(now-m.hold)/(m.returnEnd-m.hold||1),true);return {...m.from,facing:'down',moving:false}}
  return m.patrolEnd?patrolPose(m.to,m.patrolEnd,now-m.hold):{...m.to,facing:face(m.from,m.to),moving:false}
 }
 const [a,b]=n.route||[];if(!b||!a)return {x:n.x,y:n.y,facing:'down',moving:false};
 return patrolPose(a,b,now-(world.generatedAt||0),seed(n.id)%5000);
}
// All route segments are reserved: a fleeing citizen may not cut across another
// citizen's patrol path. A new escape starts from the exact interpolated pose.
function occupiedRoutes(n,world,now){const m=world?.motions?.[n.id];if(!m)return [n.route?.length?n.route:[n]];if(m.stationary&&now>=m.returnEnd)return [[m.from]];if(!m.stationary&&now>=m.hold)return [[m.to,...(m.patrolEnd?[m.patrolEnd]:[])]];return [[m.from,m.to],...(m.patrolEnd?[[m.to,m.patrolEnd]]:[])]}
function candidateDirections(x,y){const a=Math.atan2(y,x);return [0,.38,-.38,.75,-.75,1.13,-1.13,1.55,-1.55,2.1,-2.1,3.14].map(d=>({x:Math.cos(a+d),y:Math.sin(a+d)}))}
export function applyCustomConductMotion(world,explorer,mode='avoid',now=Date.now()){
 if(!world||!explorer?.active||explorer.room)return [];
 const z=world.zones.find(z=>z.id===explorer.zone);if(!z)return [];world.motions??={};const changed=[],panic=mode==='panic';
 for(const n of z.npcs){
  const stationary=stationaryRole(n.role);if(stationary&&!panic)continue;const from=customNpcPosition(n,world,now),d=pxDist(from,explorer);
  if(d>(panic?120:112)||!clearWorldPath(z,explorer,from))continue;
  const strength=Math.max(0,Math.min(1,1-d/(panic?120:112))),speed=(panic?74:42)+(panic?42:158)*strength,old=world.motions[n.id];
  if(old&&stationary&&now<old.returnEnd)continue;
  if(old&&now<old.until){
   const progress=pxDist(old.to,explorer)-d,away=progress>6;
   if(away){if(speed>old.speed*1.2&&now-old.at>=250){const until=now+Math.max(150,pxDist(from,old.to)/speed*1000);world.motions[n.id]={...old,from:pCopy(from),at:now,until,hold:until+1600,speed};changed.push(n.id)}continue}
   if(now-old.at<350)continue;
  }
  if(old&&now-old.at<350)continue;
  const routes=z.npcs.filter(q=>q.id!==n.id).flatMap(q=>occupiedRoutes(q,world,now)),dx=(from.x-explorer.x)*640,dy=(from.y-explorer.y)*440,dirs=candidateDirections(dx||.1,dy),candidates=[];
  for(const len of [96,72,50,32,19])for(const u of dirs){const to={x:from.x+u.x*len/640,y:from.y+u.y*len/440};if(!canWalkZone(z,to.x,to.y,.022)||!clearWorldPath(z,from,to)||!spacedRoute(from,to,routes))continue;const gain=pxDist(to,explorer)-d;if(gain<6)continue;const score=gain+.16*len;candidates.push({to,score})}
  candidates.sort((a,b)=>b.score-a.score);const chosen=candidates[0];if(!chosen)continue;const to=chosen.to,until=now+Math.max(150,pxDist(from,to)/speed*1000),hold=until+(panic?3600:1000);
  let patrolEnd=null;if(!stationary){const options=[];for(const len of [36,25,18])for(const u of candidateDirections((to.x-explorer.x)*640,(to.y-explorer.y)*440)){const q={x:to.x+u.x*len/640,y:to.y+u.y*len/440};if(!canWalkZone(z,q.x,q.y,.022)||!clearWorldPath(z,to,q)||!spacedRoute(to,q,routes)||pxDist(q,from)<16)continue;options.push(q)}patrolEnd=options.find(q=>pxDist(q,explorer)>pxDist(to,explorer)-5)||options[0]||null}
  world.motions[n.id]={id:n.id,zone:z.id,from:pCopy(from),to,at:now,until,hold,speed,stationary,returnEnd:hold+Math.max(150,pxDist(from,to)/34*1000),patrolEnd};changed.push(n.id)
 }
 return changed
}

function placeBuilding(z,def,i){
 const compact=(z.expectedBuildings||0)>7,slots=Array.from({length:42},(_,j)=>({x:.105+(j%7)*.132,y:.15+Math.floor(j/7)*.128}));
 const width=compact?.075:def.kind==='hall'?.13:def.kind==='temple'?.105:.105,height=compact?.069:def.kind==='temple'?.092:.085;
 const candidates=slots.map((p,j)=>({p,j,rect:{x:p.x-width/2,y:p.y-height/2,x2:p.x+width/2,y2:p.y+height/2}})).filter(({rect})=>rect.x>=.035&&rect.y>=.08&&rect.x2<=.965&&rect.y2<=.87&&!rectOverlap(rect,{x:.43,y:.39,x2:.57,y2:.61},.025)&&![...z.buildings,...z.blocks].some(o=>rectOverlap(rect,o,.025)));
 for(const c of candidates){const nearest=z.buildings.length?Math.min(...z.buildings.map(b=>dist(c.p,{x:(b.x+b.x2)/2,y:(b.y+b.y2)/2}))):.35,center=dist(c.p,{x:.5,y:.53});c.score=Math.min(.42,nearest)*1.3-Math.abs(center-.29)*.9+(seed(z.id+def.name+c.j)%1000)/10000}
 candidates.sort((a,b)=>b.score-a.score||a.j-b.j);const best=candidates[0];return best?{...best.rect,id:z.id+'-building-'+i,...def,generated:true}:null
}
function terrainFeatures(z){
 // Visible landscape obstacles are real collision geometry, not decorative traps.
 const candidates=[];
 const add=(kind,x,y,w,h)=>candidates.push({kind,x,y,x2:x+w,y2:y+h});
 if(z.biome==='coast'){add('shore',0,.89,1,.11);add('pool',.72,.7,.17,.14)}
 if(z.biome==='swamp'){add('pool',.12,.65,.18,.16);add('pool',.66,.19,.18,.15)}
 if(z.biome==='jungle'){add('pool',.68,.68,.19,.15)}
 if(z.biome==='snow'){add('ice',.67,.67,.19,.15)}
 if(z.biome==='desert'){add('pool',.67,.69,.14,.12)}
 const forest=['coast','mediterranean','jungle','pine','snow','swamp'].includes(z.biome),kind=forest?'tree':['desert','dungeon'].includes(z.biome)?'rock':'planter';
 const count=z.biome==='jungle'?32:forest?19:12;
 for(let i=0;i<count*3;i++){const a=seed(z.id+'feature-x'+i),b=seed(z.id+'feature-y'+i),x=.065+(a%1000)/1000*.865,y=.13+(b%1000)/1000*.72,w=kind==='tree'?.034:.043,h=kind==='tree'?.033:.035;add(kind,x,y,w,h)}
 let placed=0;
 for(const f of candidates){if(f.kind===kind&&placed>=count)continue;if(rectOverlap(f,{x:.42,y:.41,x2:.58,y2:.64},.025))continue;
  if([...z.buildings.map(b=>({...b,y2:b.y2+.06})),...z.blocks].some(b=>rectOverlap(f,b,.025)))continue;
  z.blocks.push(f);if(f.kind===kind)placed++
 }
}

function defaults(z){
 if(['city','mediterranean','coast'].includes(z.biome))return [{name:'Wayfarer Inn',kind:'inn'},{name:'Market Stall',kind:'shop'},{name:'Meeting Hall',kind:'hall'}];
 if(z.biome==='dungeon')return [{name:'Abandoned Chamber',kind:'home'}];
 return [{name:'Travelers’ Shelter',kind:'home'},{name:'Wayside Trading Post',kind:'shop'}]
}
function makeInterior(b){
 const furniture={
  shop:[{x:.16,y:.27,x2:.33,y2:.44,kind:'shelf'},{x:.67,y:.27,x2:.84,y2:.44,kind:'shelf'},{x:.15,y:.66,x2:.29,y2:.76,kind:'crate'}],
  inn:[{x:.16,y:.35,x2:.33,y2:.49,kind:'table'},{x:.67,y:.58,x2:.84,y2:.72,kind:'table'},{x:.73,y:.23,x2:.87,y2:.35,kind:'bed'}],
  temple:[...Array.from({length:4},(_,i)=>[{x:.17,y:.36+i*.105,x2:.37,y2:.41+i*.105,kind:'pew'},{x:.63,y:.36+i*.105,x2:.83,y2:.41+i*.105,kind:'pew'}]).flat(),{x:.4,y:.14,x2:.6,y2:.22,kind:'altar'}],
  study:[{x:.14,y:.26,x2:.31,y2:.64,kind:'shelf'},{x:.69,y:.26,x2:.86,y2:.64,kind:'shelf'},{x:.38,y:.5,x2:.62,y2:.62,kind:'table'}],
  hall:[{x:.16,y:.29,x2:.31,y2:.38,kind:'bench'},{x:.69,y:.29,x2:.84,y2:.38,kind:'bench'},{x:.38,y:.42,x2:.62,y2:.53,kind:'table'}],
  home:[{x:.16,y:.22,x2:.34,y2:.4,kind:'bed'},{x:.68,y:.28,x2:.86,y2:.43,kind:'table'},{x:.16,y:.64,x2:.28,y2:.77,kind:'crate'}]
 };
 return {id:b.id,kind:b.kind,name:b.name,description:b.description||'',spawn:{x:.5,y:.88},resident:{x:.5,y:.28,role:({shop:'Merchant',inn:'Innkeeper',temple:'Priest',study:'Scholar',hall:'Steward',home:'Resident'})[b.kind]},furniture:furniture[b.kind]||furniture.home};
}
export function compileCampaignWorld(draft,now=Date.now()){
 if(!draft||!Array.isArray(draft.zones)||!draft.zones.length||draft.zones.length>8)return {error:'Save one to eight named zones before generating the world.'};
 if(draft.unresolved?.length)return {error:'Resolve missing portal destinations first: '+draft.unresolved.map(x=>x.from+' → '+x.to).join(', ')};
 const expanded=expandAtlasDraft(draft);if(expanded.error)return expanded;const zones=[],warnings=[];
 for(const raw of expanded.zones){
  if(typeof raw.id!=='string'||!/^zone-[a-f0-9]+$/.test(raw.id)||zones.some(z=>z.id===raw.id)||!DRAFT_BIOMES.includes(raw.biome))return {error:'Invalid or duplicated zone.'};
  const z={id:raw.id,name:raw.name,biome:raw.biome,description:raw.description||'',...(raw.trail?{trail:true}:{}),buildings:[],blocks:[],npcs:[],portals:[],mapId:null,seed:seed(raw.id),expectedBuildings:raw.buildings?.length||3};
  if(raw.map){const geo=validateDraftGeometry(raw.map.buildings,raw.map.blocks);if(!geo||!(/^[a-f0-9]{64}$/.test(raw.map.mapId)))return {error:'Review the map geometry for '+raw.name+'.'};z.mapId=raw.map.mapId;z.blocks=geo.blocks;
   if(geo.buildings.some((r,i)=>geo.buildings.some((s,j)=>j<i&&rectOverlap(r,s,-.002))))return {error:'Overlapping building outlines in '+raw.name+'. Adjust the marked roofs.'};
   const used=new Set();
   for(const [i,r] of geo.buildings.entries()){const match=(raw.buildings||[]).find(b=>!used.has(b.name)&&normalized(b.name)===normalized(r.label));if(match)used.add(match.name);
    const name=match?.name||r.label;z.buildings.push({...r,id:z.id+'-building-'+i,name,kind:match?.kind||inferKind(name),description:match?.description||'',generated:false})}
   for(const def of (raw.buildings||[]).filter(b=>!used.has(b.name))){const b=placeBuilding(z,def,z.buildings.length);if(!b)return {error:'No safe space for '+def.name+' in '+z.name+'. Move or remove some markings.'};z.buildings.push(b);warnings.push('Placed '+def.name+' automatically in '+z.name)}
  }else{for(const def of (raw.trail?[]:raw.buildings?.length?raw.buildings:defaults(z))){const b=placeBuilding(z,def,z.buildings.length);if(!b)return {error:'No safe space for '+def.name+' in '+z.name};z.buildings.push(b)}terrainFeatures(z)}
  delete z.expectedBuildings;
  let start,connected;
  // A generated obstruction can never seal a required door: remove only
  // auto-generated features if needed; authored image blockers remain untouched.
  for(;;){
   const free=getFree(z);start=closest({x:.5,y:.54},free);if(!start)return {error:'No walkable ground in '+z.name};connected=flood(z,start);
   const doors=z.buildings.every(b=>{const access=closest({x:(b.x+b.x2)/2,y:b.y2+M+.012},connected);return access&&dist(access,{x:(b.x+b.x2)/2,y:b.y2+M+.012})<=.085});
   if((connected.length>=80&&doors)||z.mapId||!z.blocks.length)break;z.blocks.pop()
  }
  if(connected.length<80)return {error:'Walkable ground is too constrained in '+z.name+'. Review barriers and buildings.'};
  z.spawn=pCopy(start);
  for(const b of z.buildings){
   if(!BUILDING_KINDS.includes(b.kind))return {error:'Unsupported building type in '+z.name};
   const door={x:(b.x+b.x2)/2,y:b.y2+M+.012},access=closest(door,connected);
   if(!access||dist(door,access)>.085)return {error:'Door to '+b.name+' is blocked in '+z.name+'. Leave open ground below the roof.'};
   b.door=pCopy(access);b.interior=makeInterior(b);b.interior.serviceKey='custom:'+z.id+':'+seed(normalized(b.name)).toString(16);
  }
  const authored=raw.trail?(seed(raw.id)%3===0?[{name:'Wayfarer',role:'Traveler',dialogue:'A fine day to travel the roads.'}]:[]):raw.npcs?.length?raw.npcs:[{name:'Mara',role:'Traveler',dialogue:'Welcome to '+z.name+'. Stay on the paths.'},{name:'Rowan',role:'Resident',dialogue:'Have you explored the nearby buildings?'}];
  const reserved=[z.spawn,...z.buildings.map(b=>b.door)],routes=reserved.map(p=>[p,p]);z._connected=connected;
  for(const [i,n] of authored.entries()){const slots=connected.filter(p=>reserved.every(q=>dist(p,q)>.048)&&routes.every(([a,b])=>pointSegment(p,a,b)>.052));const p=slots[seed(z.id+n.name)%slots.length];if(!p)return {error:'No reachable space for '+n.name};reserved.push(p);const route=stationaryRole(n.role)?[pCopy(p)]:npcRoute(z,p,z.id+n.name,routes);routes.push(route);z.npcs.push({id:z.id+'-npc-'+i,name:n.name,role:n.role,dialogue:n.dialogue||'Safe travels, adventurer.',race:seed(n.name)%4,x:p.x,y:p.y,route})}
  z._connected=connected;zones.push(z)
 }
 // Links are bidirectional, so a player can always return from a destination.
 const links=new Map(zones.map(z=>[z.id,new Set()]));
 for(const raw of expanded.zones)for(const name of raw.links||[]){const dest=zones.find(z=>normalized(z.name)===normalized(name));if(!dest||dest.id===raw.id)return {error:'Unresolved portal '+name};links.get(raw.id).add(dest.id);links.get(dest.id).add(raw.id)}
 // No stranding independent authored zones: open a sensible route in outline order.
 for(let i=1;i<zones.length;i++){if(!links.get(zones[i].id).size){links.get(zones[i-1].id).add(zones[i].id);links.get(zones[i].id).add(zones[i-1].id);warnings.push('Connected '+zones[i-1].name+' and '+zones[i].name+' automatically')}}
 // Connect remaining disjoint components, including isolated link groups.
 const reach=new Set([zones[0].id]);function traverse(){const q=[...reach];for(let i=0;i<q.length;i++)for(const n of links.get(q[i]))if(!reach.has(n)){reach.add(n);q.push(n)}}traverse();
 for(const z of zones)if(!reach.has(z.id)){const first=zones.find(q=>reach.has(q.id));links.get(first.id).add(z.id);links.get(z.id).add(first.id);traverse();warnings.push('Linked '+z.name+' to the main route')}
 for(const z of zones){
  for(const destId of links.get(z.id)){const dest=zones.find(q=>q.id===destId),slots=z._connected.filter(p=>dist(p,z.spawn)>.1&&z.buildings.every(b=>dist(p,b.door)>.07)&&z.npcs.every(n=>dist(p,n)>.055)&&z.portals.every(n=>dist(p,n)>.09));const targets=[{x:.06,y:.5},{x:.94,y:.5},{x:.5,y:.06},{x:.5,y:.94}];const p=closest(targets[z.portals.length%4],slots);if(!p)return {error:'No reachable portal space in '+z.name};z.portals.push({id:z.id+'-to-'+dest.id,destination:destId,name:dest.name,x:p.x,y:p.y})}
  delete z._connected
 }
 const identity=expanded.atlas?[draft.title,draft.zones,draft.atlas]:[draft.title,draft.zones];
 const world={title:draft.title,zones,start:zones[0].id,generatedAt:now,...(expanded.atlas?{atlas:expanded.atlas}:{}),revision:seed(JSON.stringify(identity)).toString(16)+'-'+seed(JSON.stringify(expanded.atlas?[draft.zones,draft.title,draft.atlas]:[draft.zones,draft.title])).toString(16)};
 return {world,warnings,counts:{zones:zones.length,buildings:zones.reduce((n,z)=>n+z.buildings.length,0),npcs:zones.reduce((n,z)=>n+z.npcs.length,0),portals:zones.reduce((n,z)=>n+z.portals.length,0)}}
}
