import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {REGIONS,interactions,canStand,TILE} from '../shared/map.js';
import {settlementArchitecturePlan,paintSettlementBuilding} from '../client/src/settlement-architecture.js';
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const styles=new Set(),plans=new Set(),allArt=new Set();let buildings=0;
for(const z of Object.values(REGIONS)){
 const zoneStyles=new Set(),zoneArt=new Set();
 for(const [i,b] of z.buildings.entries()){
  const plan=settlementArchitecturePlan(z.id,b,i);assert(plan,z.id+' missing building '+b.name);
  styles.add(plan.style);plans.add(plan.style+':'+plan.tone);zoneStyles.add(plan.style);buildings++;
  // Every artistic primitive remains inside the exact existing solid
  // collision footprint; no extra awning or decorative obstacle can collide
  // with a saved player standing on a road beside these buildings.
  const x0=b.x*TILE,y0=b.y*TILE,x1=x0+b.w*TILE,y1=y0+b.h*TILE;
  const ops=[],points=[];
  const check=(x,y)=>{assert(Number.isFinite(x)&&Number.isFinite(y));assert(x>=x0&&x<=x1&&y>=y0&&y<=y1,b.name+' draws outside solid footprint')};
  const ctx={fillStyle:'',
   fillRect(x,y,w,h){check(x,y);check(x+w,y+h);assert(w>=0&&h>=0);ops.push([this.fillStyle,x-x0,y-y0,w,h])},
   beginPath(){points.length=0},moveTo(x,y){check(x,y);points.push([x-x0,y-y0])},lineTo(x,y){check(x,y);points.push([x-x0,y-y0])},closePath(){},
   fill(){assert(points.length>=3);ops.push([this.fillStyle,...points.map(p=>p.slice())])}
  };
  assert(paintSettlementBuilding(ctx,b,z.biome,z.id,i));assert(ops.length>=45,b.name+' too little architectural detail');
  // A foundation covers the authoritative rectangle, while a centre doorway
  // or stair threshold remains legible at the actual south-facing entrance.
  assert(ops.some(v=>v[1]===0&&v[2]===0&&v[3]===b.w*TILE&&v[4]===b.h*TILE));
  const gate=interactions(z.id).find(q=>q.building?.id===b.id);
  assert(gate&&gate.x===(b.x+b.w/2)*TILE&&gate.y===(b.y+b.h)*TILE+9&&canStand(gate.x,gate.y,z.id));
  const dx=(b.w*TILE)/2,dy=b.h*TILE;
  assert(ops.some(v=>typeof v[1]==='number'&&v[1]<=dx&&v[1]+v[3]>=dx&&v[2]+v[4]===dy&&v[2]>dy*.75&&v[3]<b.w*TILE*.55),b.name+' missing south-centre threshold');
  const hash=digest(ops);assert(!zoneArt.has(hash),z.id+' repeated identical artwork '+b.name);zoneArt.add(hash);allArt.add(hash);
 }
 if(z.buildings.length>=8)assert(zoneStyles.size>=5,z.id+' still has homogeneous architectural forms');
 const raw=settlementArchitecturePlan(z.id,{...z.buildings[0],id:undefined},0);
 assert(raw.style===settlementArchitecturePlan(z.id,z.buildings[0],0).style);
 console.log(z.id,zoneStyles.size+' authored silhouette styles for '+z.buildings.length+' buildings, footprint-bounded art and real south doors intact');
}
assert(buildings>=65&&styles.size>=35&&plans.size>=45&&allArt.size===buildings);
assert.equal(paintSettlementBuilding({}, {x:0,y:0,w:6,h:4},'forest',''),false);
assert.equal(paintSettlementBuilding({}, {x:0,y:0,w:6,h:4},'jungle','trail:0:2'),false);
console.log('PASS '+buildings+' unique permanent building artworks, '+styles.size+' structural silhouette styles, '+plans.size+' regional style combinations, bounds and door alignment. Unnamed campaign structures and waysides retain their fallback.');
