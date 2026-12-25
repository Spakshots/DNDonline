// Client-only presentation: companions follow the owner's position, not their
// facing or input. A loose leash allows the animal to keep its own direction.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const hash=id=>Array.from(String(id)).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,0);
const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const seededAngle=id=>(hash(id)%8)*Math.PI/4;
export function companionInitialFacing(id){return Math.cos(seededAngle(id))<0?'left':'right'}
export function companionTarget(owner,id,time,stand,reduced=false,current=null,neighbors=[]){
 // An animal should pause and settle between its small idle walks.
 // Individually seeded 7.8–11s intervals avoid constant synchronized pacing.
 const seed=hash(id),cadence=7800+seed%3200,phase=Math.floor((time+seed%cadence)/cadence);
 const gap=valid(current)?dist(current,owner):Infinity;
 // Do not orbit or race around an owner who changes direction. Stay in the
 // current lane while walking within the loose leash; close the gap only
 // when genuinely separated. Keep a smaller exit radius to prevent jitter.
 if(owner.moving&&valid(current)&&gap>=22&&gap<=(current.moving?35:46)&&stand(current.x,current.y))return {x:current.x,y:current.y};
 const idleAngle=reduced?seededAngle(id):(seed%8+phase*3)*Math.PI/4;
 const offset=owner.moving?(valid(current)&&gap>.1?Math.atan2(current.y-owner.y,current.x-owner.x):seededAngle(id)):idleAngle;
 const radius=owner.moving?32:reduced?30:28+(seed%3+phase%3)*4;
 const candidates=[0,1,-1,2,-2,3,-3,4].flatMap(i=>[radius,24,42].map(r=>({x:owner.x+Math.cos(offset+i*Math.PI/4)*r,y:owner.y+Math.sin(offset+i*Math.PI/4)*r})));
 // When a party stops together, pets seek separate parking spots instead of
 // piling on a single character. Treat this as a soft idle preference, not
 // a new blocking hitbox: moving pets still use the existing loose leash.
 if(!owner.moving&&neighbors.length){
  const clear=p=>neighbors.every(n=>!valid(n)||dist(p,n)>=(n.clearance||32));
  const open=candidates.find(p=>clear(p)&&stand(p.x,p.y));if(open)return open;
  // Tight indoor/crowded passages fall back to any reachable spot rather
  // than trapping the pet or expanding the leash beyond its normal radius.
 }
 return candidates.find(p=>stand(p.x,p.y))||(valid(current)&&stand(current.x,current.y)?{x:current.x,y:current.y}:null)
}
// A companion must sometimes move *away* from the owner to round a wall.
// Search a bounded 8px navigation lattice with real collision checks between
// samples; keep the route until it finishes or the owner changes destination.
const GRID=8;
function clearSegment(a,b,stand){
 const n=Math.max(1,Math.ceil(dist(a,b)/3));
 for(let i=1;i<=n;i++){const t=i/n;if(!stand(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false}
 return true;
}
export function companionPath(start,goal,stand){
 if(!valid(start)||!valid(goal)||!stand(start.x,start.y)||!stand(goal.x,goal.y))return null;
 if(clearSegment(start,goal,stand))return [goal];
 const key=(x,y)=>x+','+y,origin={x:start.x,y:start.y},minX=Math.min(start.x,goal.x)-192,maxX=Math.max(start.x,goal.x)+192,minY=Math.min(start.y,goal.y)-192,maxY=Math.max(start.y,goal.y)+192;
 const heap=[],cost=new Map(),prev=new Map(),coords=new Map();
 const push=n=>{let i=heap.push(n)-1;while(i){const p=(i-1)>>1;if(heap[p].f<=n.f)break;heap[i]=heap[p];i=p}heap[i]=n};
 const pop=()=>{const first=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;if(heap[j].f>=last.f)break;heap[i]=heap[j];i=j}heap[i]=last}return first};
 const begin=key(0,0);cost.set(begin,0);coords.set(begin,origin);push({i:0,j:0,k:begin,g:0,f:dist(start,goal)});
 const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
 let visits=0;
 while(heap.length&&visits++<6200){
  const node=pop();if(node.g!==cost.get(node.k))continue;
  const p=coords.get(node.k);
  if(dist(p,goal)<=GRID*2&&clearSegment(p,goal,stand)){
   const path=[goal];let k=node.k;while(k!==begin){path.push(coords.get(k));k=prev.get(k)}path.reverse();
   // Skip intermediate points where the straight line is already clear.
   const smooth=[];let current=start;for(let i=0;i<path.length;){let j=i;while(j+1<path.length&&clearSegment(current,path[j+1],stand))j++;smooth.push(path[j]);current=path[j];i=j+1}return smooth;
  }
  for(const [di,dj] of dirs){
   const i=node.i+di,j=node.j+dj,k=key(i,j),q={x:origin.x+i*GRID,y:origin.y+j*GRID};
   if(q.x<minX||q.x>maxX||q.y<minY||q.y>maxY||!stand(q.x,q.y)||!clearSegment(p,q,stand))continue;
   const g=node.g+GRID*Math.hypot(di,dj);if(g>=(cost.get(k)??Infinity))continue;
   cost.set(k,g);prev.set(k,node.k);coords.set(k,q);push({i,j,k,g,f:g+dist(q,goal)});
  }
 }
 return null;
}
export function companionStep(current,goal,owner,dt,stand){
 if(!goal)return {...current,moving:false};
 if(!valid(current))return {...goal,facing:'right',moving:false};
 const d=dist(current,goal),gap=dist(current,owner);if(d<2)return {...current,moving:false};
 const ms=Math.min(50,Math.max(0,dt)),speed=Math.min(112,(owner.moving?Math.min(78,46+Math.max(0,gap-28)*1.3):36)+Math.max(0,gap-52)*1.6);
 let route=current.route,routeGoal=current.routeGoal,retry=Math.max(0,(current.routeRetry||0)-ms),blocked=current.routeBlocked||0;
 const direct=clearSegment(current,goal,stand);
 if(direct){route=null;routeGoal=null;retry=0;blocked=0}
 else{
  if(route?.length&&dist(current,route[0])<1.8)route=route.slice(1);
  if(route?.length&&(!clearSegment(current,route[0],stand)||dist(routeGoal||goal,goal)>48))route=null;
  if(!route?.length&&retry<=0){route=companionPath(current,goal,stand);routeGoal={...goal};retry=route?.length?0:550}
  blocked+=ms;
 }
 let target=route?.[0]||goal,td=dist(current,target);
 const step=Math.min(td,speed*ms/1000),theta=Math.atan2(target.y-current.y,target.x-current.x);
 // Follow cached detours even when they temporarily increase distance to owner.
 const next=[0,1,-1,2,-2,3,-3].map(i=>({x:current.x+Math.cos(theta+i*Math.PI/4)*step,y:current.y+Math.sin(theta+i*Math.PI/4)*step})).find(p=>clearSegment(current,p,stand)&&dist(p,target)<td-.05);
 const extra=direct&&!current.route&&!current.routeRetry&&!current.routeBlocked?{}:{route,routeGoal,routeRetry:retry,routeBlocked:blocked};
 if(!next){
  // Last resort only for a truly disconnected path: regain the owner's side
  // after prolonged separation, never on ordinary turns or near obstacles.
  if(gap>230&&blocked>3000&&!route?.length&&stand(goal.x,goal.y))return {...goal,moving:false,facing:current.facing||'right',route:null,routeGoal:null,routeRetry:0,routeBlocked:0};
  return {...current,...extra,moving:false};
 }
 const dx=next.x-current.x,dy=next.y-current.y;
 return {...next,...extra,moving:step>.05,facing:Math.abs(dx)>Math.max(.1,Math.abs(dy)*.35)?(dx<0?'left':'right'):current.facing||'right'};
}
