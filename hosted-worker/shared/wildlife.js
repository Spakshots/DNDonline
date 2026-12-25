// A quiet, deterministic woodland Easter egg. It is scenery only: no combat,
// rewards, collision, tracked player identity, or network calls.
import {zoneInfo,canStand,interactions,TILE,COLS,ROWS} from './map.js';
const WINDOW=60000,DURATION=8500;
const h=s=>{let n=2166136261;for(const c of s)n=Math.imul(n^c.charCodeAt(0),16777619);n^=n>>>16;n=Math.imul(n,0x7feb352d);n^=n>>>15;return n>>>0};
const inside=(a,x,y)=>a.some(([x0,y0,w,k])=>x>=x0&&x<x0+w&&y>=y0&&y<y0+k);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const memo=new Map();
export function woodlandSightingPaths(zone){
 if(memo.has(zone))return memo.get(zone);
 const z=zoneInfo(zone);if(!z?.trail||!['pine','jungle','mediterranean'].includes(z.biome)||z.mountain){memo.set(zone,[]);return []}
 const gates=interactions(zone,{legacy:true}),paths=[],seen=new Set();
 const safePoint=p=>canStand(p.x,p.y,zone)&&gates.every(g=>distance(g,p)>75);
 const onRoad=p=>inside(z.paths,Math.floor(p.x/TILE),Math.floor(p.y/TILE));
 const offRoad=p=>!onRoad(p),nearRoad=p=>z.paths.some(([x,y,w,k])=>p.x>=x*TILE-64&&p.x<=(x+w)*TILE+64&&p.y>=y*TILE-64&&p.y<=(y+k)*TILE+64);
 const test=(a,b)=>{if(!offRoad(a)||!offRoad(b)||!nearRoad(a)||!nearRoad(b)||!safePoint(a)||!safePoint(b))return;const n=Math.ceil(distance(a,b)/4);let roadSeen=false;for(let i=0;i<=n;i++){const p={x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n};if(!safePoint(p))return;if(onRoad(p))roadSeen=true}if(!roadSeen)return;const k=JSON.stringify([a,b]);if(!seen.has(k)){seen.add(k);paths.push([a,b])}};
 for(let y=6;y<ROWS-6;y++)for(let x=6;x<COLS-6;x++){
  const a={x:x*TILE+8,y:y*TILE+12};test(a,{x:(x+8)*TILE+8,y:a.y});test(a,{x:a.x,y:(y+7)*TILE+12});
 }
 // If trees leave no full crossing, permit a short silhouette moving along
 // the road shoulder. It still uses legal ground and never teleports.
 if(!paths.length)for(let y=4;y<ROWS-4;y++)for(let x=4;x<COLS-4;x++){
  const a={x:x*TILE+8,y:y*TILE+12};for(const [dx,dy] of [[4,0],[0,4]]){const b={x:a.x+dx*TILE,y:a.y+dy*TILE};if(!offRoad(a)||!nearRoad(a)||!nearRoad(b)||!safePoint(a)||!safePoint(b))continue;let good=true;for(let i=0;i<=16;i++)if(!safePoint({x:a.x+(b.x-a.x)*i/16,y:a.y+(b.y-a.y)*i/16})){good=false;break}if(good)paths.push([a,b])}
 }
 memo.set(zone,paths);return paths
}
export function woodlandSighting(zone,now=Date.now()){
 if(!Number.isFinite(now))return null;const info=zoneInfo(zone);if(!info?.trail||info.mountain||!['pine','jungle','mediterranean'].includes(info.biome))return null;
 const window=Math.floor(now/WINDOW),seed=h(zone+':woodland:'+window);
 // Roughly one in 64 one-minute windows, visible for only 8.5 seconds.
 if(seed%64!==0)return null;
 const start=window*WINDOW+9000+h('start:'+zone+':'+window)%34000,t=now-start;if(t<0||t>DURATION)return null;
 const paths=woodlandSightingPaths(zone);if(!paths.length)return null;let [a,b]=paths[h('route:'+zone+':'+window)%paths.length];if(seed&128)[a,b]=[b,a];
 const k=t/DURATION,dx=b.x-a.x,dy=b.y-a.y;return {id:zone+':'+window,x:a.x+dx*k,y:a.y+dy*k,facing:Math.abs(dx)>Math.abs(dy)?dx<0?'left':'right':dy<0?'up':'down',frame:Math.floor(t/125)%4,alpha:Math.min(1,t/850,(DURATION-t)/900),nearEnd:k>.85}
}

// Ordinary fauna adds biome-specific life without spawning enemies, loot,
// tracked discoveries, collision, or additional network events.
const ambientSpecies={mediterranean:['rabbit','squirrel'],pine:['rabbit','squirrel'],jungle:['bird','lizard','toucan'],desert:['lizard','fennec'],swamp:['frog','bird','otter'],snow:['snowhare','ermine']};
const ambientKinds=z=>z?.trail&&(z.mountain?['ibex',...(ambientSpecies[z.biome]||[])]:ambientSpecies[z.biome]);
const ambientPaths=new Map(),AMBIENT_WINDOW=18000,AMBIENT_DURATION=6200;
export function wildlifeRoutes(zone){
 if(ambientPaths.has(zone))return ambientPaths.get(zone);
 const z=zoneInfo(zone),routes=[];
 if(!z?.trail||!ambientSpecies[z.biome])return [];
 const gates=interactions(zone,{legacy:true});
 // Sample near the shoulder of the walking path, rather than deep behind
 // tree canopies. Only retain segments with a fully traversable sweep.
 const safe=(x,y)=>canStand(x,y,zone)&&gates.every(g=>Math.hypot(g.x-x,g.y-y)>65);
 const road=(x,y)=>inside(z.paths,Math.floor(x/TILE),Math.floor(y/TILE));
 for(let y=4;y<ROWS-4;y+=2)for(let x=4;x<COLS-4;x+=2){
  const a={x:x*TILE+8,y:y*TILE+10};if(!road(a.x,a.y)||!safe(a.x,a.y))continue;
  for(const [dx,dy] of [[4,0],[-4,0],[0,4],[0,-4],[3,2],[-3,2]]){
   const b={x:a.x+dx*TILE,y:a.y+dy*TILE};if(!safe(b.x,b.y)||road(b.x,b.y))continue;
   let clear=true;for(let i=1;i<16;i++)if(!safe(a.x+(b.x-a.x)*i/16,a.y+(b.y-a.y)*i/16)){clear=false;break}
   if(clear)routes.push([a,b])
  }
 }
 // Narrow cliff corridors may have no clear shoulder. A short sweep within
 // the trail itself is safe and preferable to an impossible crossing.
 if(!routes.length)for(let y=4;y<ROWS-4;y+=2)for(let x=4;x<COLS-4;x+=2){
  const a={x:x*TILE+8,y:y*TILE+10};if(!road(a.x,a.y)||!safe(a.x,a.y))continue;
  for(const [dx,dy] of [[0,2],[2,0]]){const b={x:a.x+dx*TILE,y:a.y+dy*TILE};if([.25,.5,.75,1].every(k=>safe(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k)))routes.push([a,b])}
 }
 ambientPaths.set(zone,routes);return routes;
}
// A continuous monotone gait along the already collision-checked segment.
// Bounded speed variation mimics hops, little darts and heavier strides
// without changing arrival time, sighting ID, interaction radius or route.
const gaitProfiles=Object.freeze({
 rabbit:[6,.44,0,115],snowhare:[5,.42,.4,120],frog:[4,.45,-.35,160],
 squirrel:[4,.40,-.6,105],lizard:[3,.43,.5,100],ermine:[4,.36,.9,100],
 otter:[2,.30,-.8,140],bird:[3,.27,1.2,105],toucan:[2,.35,.1,120],
 fennec:[3,.25,.3,140],ibex:[3,.26,1.1,175],deer:[3,.24,.2,180],
 bear:[2,.27,.7,220],wolf:[4,.23,.2,135],boar:[3,.32,-.4,155],fox:[4,.25,.8,120]
});
export function wildlifeGait(kind,progress){
 const p=Math.max(0,Math.min(1,Number.isFinite(progress)?progress:0));if(!p||p===1)return p;
 const [waves,strength,offset]=gaitProfiles[kind]||[2,.18,0];
 const w=Math.PI*2*waves;
 return Math.max(0,Math.min(1,p+strength/w*(Math.sin(w*p+offset)-Math.sin(offset))));
}
function gaitFrame(kind,t){return Math.floor(t/(gaitProfiles[kind]?.[3]||150))%4}
export function ambientWildlife(zone,now=Date.now()){
 const z=zoneInfo(zone),species=ambientKinds(z);
 if(!species||!Number.isFinite(now))return null;
 const shifted=now+h('ambient:'+zone)%AMBIENT_WINDOW,window=Math.floor(shifted/AMBIENT_WINDOW),t=shifted%AMBIENT_WINDOW-2500,seed=h(zone+':fauna:'+window);
 if(seed%3===0||t<0||t>AMBIENT_DURATION)return null;
 const routes=wildlifeRoutes(zone);if(!routes.length)return null;
 let [a,b]=routes[h('fauna-route:'+zone+':'+window)%routes.length];if(seed&8)[a,b]=[b,a];
 const kind=species[h('fauna-kind:'+zone+':'+window)%species.length];
 // A route is still authoritative and collision-safe, but small animals
 // sometimes stop to forage or listen. Each species has its own pause length.
 const pauseTime={rabbit:1250,squirrel:1550,bird:1400,lizard:1850,toucan:1000,fennec:1100,frog:1800,otter:800,snowhare:1250,ermine:800,ibex:1300}[kind]||1000;
 const pause=seed%5===1?0:pauseTime,travel=AMBIENT_DURATION-pause,at=.25+(seed%41)/100,before=travel*at;
 const resting=pause>0&&t>=before&&t<before+pause;
 const movingTime=t-(t>=before+pause?pause:0);
 // Split the curve at the exact foraging/perching location; entering and
 // leaving an idle never shifts the animal or invalidates an observation.
 const k=resting?at:movingTime<before?at*wildlifeGait(kind,movingTime/before):at+(1-at)*wildlifeGait(kind,(movingTime-before)/(travel-before));
 const dx=b.x-a.x,dy=b.y-a.y;
 return {id:zone+':fauna:'+window,kind,x:a.x+dx*k,y:a.y+dy*k,facing:Math.abs(dx)>=Math.abs(dy)?dx<0?'left':'right':dy<0?'up':'down',frame:resting?0:gaitFrame(kind,t),moving:!resting,idleFrame:Math.floor(t/450)%4,alpha:Math.min(1,t/350,(AMBIENT_DURATION-t)/500)};
}

// Larger, encounterable trail wildlife use the same deterministic, collision-safe
// routes as ambient fauna. The server recomputes IDs and positions, never trusting
// the species, coordinates, or clock supplied by the client.
export const WILD_ANIMALS=Object.freeze({
 deer:{name:'Deer',preset:'deer',difficulty:2},bear:{name:'Brown bear',preset:'bear',difficulty:4},bird:{name:'Wild bird',preset:'bird',difficulty:1},
 fox:{name:'Fox',preset:'fox',difficulty:1},rabbit:{name:'Rabbit',preset:'hare',difficulty:1},snowhare:{name:'Snow hare',preset:'hare',difficulty:1},
 lizard:{name:'Wild lizard',preset:'lizard',difficulty:1},frog:{name:'Marsh frog',preset:'frog',difficulty:1},
 wolf:{name:'Greywood wolf',preset:'wolf',difficulty:3},boar:{name:'Wild boar',preset:'boar',difficulty:3}
});
// Only the exact generated wildlife headings (not arbitrary DM titles)
 // have an associated preset. Multiple regional names may share a preset.
export function wildlifeEncounterPreset(title){
 const name=/^Wildlife\s*·\s*(.+)$/i.exec(String(title??'').trim())?.[1]?.trim().toLowerCase();
 return Object.values(WILD_ANIMALS).find(animal=>animal.name.toLowerCase()===name)?.preset??null;
}
const huntSpecies={mediterranean:['deer','fox','fox','rabbit','bird','boar','wolf'],pine:['deer','bear','fox','fox','wolf','wolf'],jungle:['deer','boar','bird','bird','lizard'],desert:['lizard','bird','fox'],swamp:['frog','bird','boar','deer'],snow:['snowhare','snowhare','wolf','bear']};
const SIGHT_WINDOW=48000,SIGHT_DWELL=28000;
export function encounterWildlife(zone,now=Date.now(),claims=[]){
 const z=zoneInfo(zone),species=z?.trail&&huntSpecies[z.biome];if(!species||!Number.isFinite(now))return null;
 const shifted=now+h('wild-epoch:'+zone)%SIGHT_WINDOW,window=Math.floor(shifted/SIGHT_WINDOW),t=shifted%SIGHT_WINDOW-2500,seed=h(zone+':wild:'+window),id=zone+':wild:'+window;
 if(seed%4===0||t<0||t>SIGHT_DWELL||claims.includes(id)||woodlandSighting(zone,now))return null;
 const routes=wildlifeRoutes(zone);if(!routes.length)return null;
 let [a,b]=routes[h('wild-path:'+zone+':'+window)%routes.length];if(seed&16)[a,b]=[b,a];
 // A watchful pause near the path before walking away gives a real chance to approach.
 const kind=species[h('wild-kind:'+zone+':'+window)%species.length],k=t<6500?0:t>21500?1:wildlifeGait(kind,(t-6500)/15000),dx=b.x-a.x,dy=b.y-a.y;
 return {id,zone,kind,name:WILD_ANIMALS[kind].name,x:a.x+dx*k,y:a.y+dy*k,facing:Math.abs(dx)>=Math.abs(dy)?dx<0?'left':'right':dy<0?'up':'down',frame:k>0&&k<1?gaitFrame(kind,t):0,moving:k>0&&k<1,idleFrame:Math.floor(t/850)%4,alpha:Math.min(1,t/400,(SIGHT_DWELL-t)/600),encounterable:true};
}
export const tameableWildlife=kind=>kind==='wolf'||kind==='fox';
export function nearbyEncounterWildlife(zone,x,y,now=Date.now(),claims=[]){
 if(!Number.isFinite(x)||!Number.isFinite(y))return null;
 const p=encounterWildlife(zone,now,claims);if(!p||distance({x,y},p)>68)return null;
 const steps=Math.max(1,Math.ceil(distance({x,y},p)/4));
 for(let i=0;i<=steps;i++)if(!canStand(x+(p.x-x)*i/steps,y+(p.y-y)*i/steps,zone))return null;
 return p
}

// A peaceful way to learn about the small fauna actually visible on the trail.
// Distinct species, not repeated spawns, count toward a personal field guide.
export const NATURALIST_SPECIES=Object.freeze({
 rabbit:{name:'Woodland rabbit',note:'The rabbit freezes under cover, then bounds between roots with its long hind feet.'},
 squirrel:{name:'Red squirrel',note:'A bright tail balances its quick leaps. It caches seeds beside pine roots for colder days.'},
 bird:{name:'Trail songbird',note:'A small bird searches the shoulder of the path for insects and fallen seeds.'},
 lizard:{name:'Sun lizard',note:'It pauses on warm stone to gather heat before darting into the shade.'},
 toucan:{name:'Canopy toucan',note:'Its oversized bill reaches fruit on narrow branches without weighing the tree limbs down.'},
 fennec:{name:'Dune fennec',note:'Wide ears disperse desert heat and detect small movements under the sand.'},
 frog:{name:'Reedwater frog',note:'The little amphibian waits beside damp reeds for insects, then returns to its wetland shelter.'},
 otter:{name:'Moonfen otter',note:'This playful swimmer follows the watercourse, investigating stones and reed beds for food.'},
 snowhare:{name:'Snow hare',note:'A white winter coat conceals its outline, and broad feet help it skip across powder.'},
 ermine:{name:'Winter ermine',note:'Its white winter coat and dark tail-tip blend into alternating snow and stone.'},
 ibex:{name:'Mountain ibex',note:'Hard outer hooves and soft inner pads let it traverse steep cliffs with astonishing balance.'}
});
export const NATURALIST_XP=15,NATURALIST_BONUS=60;
export function naturalistEntries(p){
 const book=p?.naturalistJournal;
 return Object.entries(NATURALIST_SPECIES).flatMap(([kind,v])=>typeof book?.[kind]==='string'&&zoneInfo(book[kind])?.trail?[{kind,zone:book[kind],...v}]:[]);
}
export function naturalistNear(p,sight){
 if(!p||p.ghost||!(p.hp>0)||!sight||!NATURALIST_SPECIES[sight.kind]||sight.alpha<.12||!sight.id.startsWith(p.zone+':fauna:')||!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;
 const d=distance(p,sight);if(d>76)return null;
 for(let i=0;i<=Math.ceil(d/4);i++){const k=d?Math.min(1,4*i/d):0;if(!canStand(p.x+(sight.x-p.x)*k,p.y+(sight.y-p.y)*k,p.zone))return null}
 const v=NATURALIST_SPECIES[sight.kind],known=naturalistEntries(p).some(e=>e.kind===sight.kind);
 return {...sight,...v,known,label:'Observe '+v.name.toLowerCase()};
}
export function visibleAmbientSighting(p,now,claims=[]){
 if(!p||woodlandSighting(p.zone,now)||encounterWildlife(p.zone,now,claims))return null;
 return naturalistNear(p,ambientWildlife(p.zone,now));
}
export function recordNaturalistSighting(p,id,now,claims,awardXP){
 // A small latency allowance is server-clock based and still requires an
 // actual nearby visible animal; never accept client kind, position or time.
 const sight=[now,now-600,now-1200].map(t=>visibleAmbientSighting(p,t,claims)).find(s=>s?.id===id);
 if(!sight)return {error:'The animal has slipped away. Watch for another sighting.'};
 if(sight.known)return {replay:true,name:sight.name,note:sight.note,message:sight.name+' is already recorded.'};
 p.naturalistJournal=Object.fromEntries(naturalistEntries(p).map(e=>[e.kind,e.zone]));p.naturalistJournal[sight.kind]=p.zone;
 const count=naturalistEntries(p).length,total=Object.keys(NATURALIST_SPECIES).length,complete=count===total,reward=NATURALIST_XP+(complete?NATURALIST_BONUS:0);awardXP(p,reward);
 return {name:sight.name,note:sight.note,count,total,reward,complete,message:(complete?'Naturalist guide complete!':sight.name+' recorded')+' · '+count+'/'+total+' · +'+reward+' XP'};
}
