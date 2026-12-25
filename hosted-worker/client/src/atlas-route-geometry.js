// The world chart is a view of the authoritative movement graph. All painted
// edges have two displayed endpoints, not the pre-packing map coordinates.
export const edgeKey=(a,b)=>[a,b].sort().join('|');
export function atlasGraphEdges(ids,neighbors){
 const known=new Set(ids),edges=new Map();
 for(const a of known)for(const q of neighbors(a)||[]){
  const b=q.destination;if(!known.has(b)||a===b)continue;const k=edgeKey(a,b);if(!edges.has(k))edges.set(k,[a,b]);
 }
 return edges;
}
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const dist=(a,b,c)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?clamp(((c.x-a[0])*dx+(c.y-a[1])*dy)/l,0,1):0;return Math.hypot(a[0]+dx*t-c.x,a[1]+dy*t-c.y)};
function clearLine(a,b,obstacles){return obstacles.every(o=>dist(a,b,o)>=o.radius)}
function samples(s,c,e,n=24){return Array.from({length:n+1},(_,i)=>{const t=i/n,r=1-t;return [r*r*s[0]+2*r*t*c[0]+t*t*e[0],r*r*s[1]+2*r*t*c[1]+t*t*e[1]]})}
function clearCurve(s,c,e,obstacles){const pts=samples(s,c,e);return pts.slice(1).every((p,i)=>clearLine(pts[i],p,obstacles))}
const number=n=>Number(n.toFixed(3)),pair=p=>p.map(number).join(' ');
export function anchorAtlasRoute(shape,start,end,obstacles=[],bounds={x:7,y:-193,w:946,h:686}){
 const s=[start.x,start.y],e=[end.x,end.y],m=mid(s,e),origMid=shape?mid(shape.start,shape.end):m;
 const initial=shape?[m[0]+shape.control[0]-origMid[0],m[1]+shape.control[1]-origMid[1]]:m;
 const inside=p=>[clamp(p[0],bounds.x+5,bounds.x+bounds.w-5),clamp(p[1],bounds.y+5,bounds.y+bounds.h-5)];
 // Retain the authored bend where possible, then find the smallest detour
 // that does not pass through an unrelated map marker.
 const dx=e[0]-s[0],dy=e[1]-s[1],len=Math.max(1,Math.hypot(dx,dy)),normal=[-dy/len,dx/len],dir=[dx/len,dy/len];
 const candidates=[initial,m];for(let d=12;d<=144;d+=12)for(const sign of [-1,1]){
  candidates.push([initial[0]+normal[0]*d*sign,initial[1]+normal[1]*d*sign]);
  candidates.push([m[0]+normal[0]*d*sign,m[1]+normal[1]*d*sign]);
  candidates.push([initial[0]+normal[0]*d*sign+dir[0]*d*.4,initial[1]+normal[1]*d*sign+dir[1]*d*.4]);
 }
 for(const candidate of candidates){const c=inside(candidate);if(clearCurve(s,c,e,obstacles))return {d:'M'+pair(s)+'Q'+pair(c)+' '+pair(e),points:samples(s,c,e),clear:true}}
 // In a packed cluster, a two-bend path can get around a marker that blocks
 // any one quadratic. Use nearby tangent points around the obstructing icons.
 const waypoints=[];for(const o of obstacles){if(dist(s,e,o)>o.radius+100)continue;for(let i=0;i<8;i++){const a=i*Math.PI/4;waypoints.push(inside([o.x+Math.cos(a)*(o.radius+5),o.y+Math.sin(a)*(o.radius+5)]))}}
 waypoints.sort((a,b)=>Math.hypot(a[0]-s[0],a[1]-s[1])+Math.hypot(e[0]-a[0],e[1]-a[1])-Math.hypot(b[0]-s[0],b[1]-s[1])-Math.hypot(e[0]-b[0],e[1]-b[1]));
 const startable=waypoints.filter(p=>clearLine(s,p,obstacles)),endable=waypoints.filter(p=>clearLine(p,e,obstacles));let best=null,cost=Infinity;
 const consider=(a,b)=>{const c=Math.hypot(a[0]-s[0],a[1]-s[1])+Math.hypot(b[0]-a[0],b[1]-a[1])+Math.hypot(e[0]-b[0],e[1]-b[1]);if(c<cost&&clearLine(a,b,obstacles)){cost=c;best=[s,a,b,e]}};
 for(const a of startable.slice(0,36))for(const b of endable.slice(0,36))consider(a,b);
 if(best)return {d:'M'+pair(s)+best.slice(1).map(p=>'L'+pair(p)).join(''),points:best,clear:true};
 const c=inside(initial);return {d:'M'+pair(s)+'Q'+pair(c)+' '+pair(e),points:samples(s,c,e),clear:false};
}
