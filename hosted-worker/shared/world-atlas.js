// World overview geometry is authoritative reviewed map data, not gameplay collision.
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const clamp=n=>Math.max(.06,Math.min(.94,n));
const key=s=>String(s).trim().toLowerCase();
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function proposeAtlasMarkers(zones,detected=[]){
 const candidates=detected.filter(b=>[b.x,b.y,b.x2,b.y2].every(Number.isFinite)).map(b=>({x:clamp((b.x+b.x2)/2),y:clamp((b.y+b.y2)/2)}));
 const markers=[];
 for(let i=0;i<zones.length;i++){
  const p=candidates.find(q=>markers.every(m=>d(m,q)>.12))||{x:.5+.34*Math.cos(-Math.PI/2+i*2*Math.PI/zones.length),y:.5+.34*Math.sin(-Math.PI/2+i*2*Math.PI/zones.length)};
  markers.push({id:zones[i].id,x:clamp(p.x),y:clamp(p.y)});
 }return markers
}
export function validateWorldAtlas(zones,mapId,markers){
 if(!Array.isArray(zones)||!zones.length||zones.length>8||typeof mapId!=='string'||!(/^[a-f0-9]{64}$/.test(mapId))||!Array.isArray(markers)||markers.length!==zones.length)return null;
 const out=[];for(const z of zones){const m=markers.find(p=>p?.id===z.id);if(!m||!Number.isFinite(m.x)||!Number.isFinite(m.y)||m.x<.02||m.x>.98||m.y<.02||m.y>.98||out.some(p=>d(p,m)<.045))return null;out.push({id:z.id,x:Math.round(m.x*10000)/10000,y:Math.round(m.y*10000)/10000})}
 return {mapId,markers:out}
}
export function atlasRoads(zones,markers){
 const by=new Map(markers.map(p=>[p.id,p])),links=[],parent=new Map(zones.map(z=>[z.id,z.id]));const root=id=>{while(parent.get(id)!==id)id=parent.get(id);return id};
 function add(a,b){if(a===b||links.some(r=>r.a===a&&r.b===b||r.a===b&&r.b===a))return;const [x,y]=[a,b].sort();links.push({a:x,b:y,id:'zone-'+hash('atlas-road:'+x+':'+y).toString(16)});parent.set(root(a),root(b))}
 for(const z of zones)for(const label of z.links||[]){const other=zones.find(o=>key(o.name)===key(label));if(other&&other.id!==z.id)add(z.id,other.id)}
 const pairs=[];for(let i=0;i<zones.length;i++)for(let j=i+1;j<zones.length;j++){const a=zones[i].id,b=zones[j].id;pairs.push({a,b,length:d(by.get(a),by.get(b))})}
 pairs.sort((a,b)=>a.length-b.length||a.a.localeCompare(b.a)||a.b.localeCompare(b.b));for(const e of pairs)if(root(e.a)!==root(e.b))add(e.a,e.b);
 return links
}
export function expandAtlasDraft(draft){
 if(!draft.atlas)return {zones:draft.zones,atlas:null};
 const atlas=validateWorldAtlas(draft.zones,draft.atlas.mapId,draft.atlas.markers);
 if(!atlas)return {error:'Review all atlas locations. Each location needs a separate marker.'};
 const roads=atlasRoads(draft.zones,atlas.markers);if(roads.length>12)return {error:'An imported atlas supports up to 12 travel routes; simplify explicit portal connections.'};
 const zones=draft.zones.map(z=>({...z,links:[]})),markers=atlas.markers.map(m=>({...m})),routes=[];
 for(const road of roads){
  const a=zones.find(z=>z.id===road.a),b=zones.find(z=>z.id===road.b),p=markers.find(m=>m.id===a.id),q=markers.find(m=>m.id===b.id);
  if(zones.some(z=>z.id===road.id))return {error:'Conflicting route ID. Rename one location.'};
  let name=(a.name.slice(0,29)+' to '+b.name.slice(0,29)+' Trail').slice(0,70);if(zones.some(z=>key(z.name)===key(name)))name=name.slice(0,59)+' '+road.id.slice(-8);const biome=['city','dungeon'].includes(a.biome)?(['city','dungeon'].includes(b.biome)?'mediterranean':b.biome):a.biome;
  a.links.push(name);b.links.push(name);
  zones.push({id:road.id,name,biome,trail:true,description:'A scenic route between '+a.name+' and '+b.name,buildings:[],npcs:[],links:[a.name,b.name]});
  const dx=q.x-p.x,dy=q.y-p.y,length=Math.hypot(dx,dy)||1,bend=Math.min(.035,length*.09);markers.push({id:road.id,x:clamp((p.x+q.x)/2-dy/length*bend),y:clamp((p.y+q.y)/2+dx/length*bend),trail:true});routes.push({...road,name})
 }
 return {zones,atlas:{...atlas,markers,routes}}
}
