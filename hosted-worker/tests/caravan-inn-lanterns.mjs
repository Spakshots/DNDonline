import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
import {zoneInfo,interactions,canStand,TILE,REGIONS} from '../shared/map.js';
import {CARAVAN_LANTERNS,settlementArchitecturePlan,settlementWindowAnchors,paintSettlementBuilding} from '../client/src/settlement-architecture.js';
const {townExteriorPlan,townExteriorFrame}=await import('../client/src/town-exterior-motion.js');
const z=zoneInfo('lanternrest'),b=z.buildings[0],plan=settlementArchitecturePlan(z.id,b,0);
assert.equal(plan.style,'caravan-inn');assert.equal(settlementArchitecturePlan('juniper',zoneInfo('juniper').buildings[0],0).style,'wood-lodge');
assert.equal(settlementWindowAnchors(b,z.biome,z.id,0).length,4);
const lights=townExteriorPlan(z).filter(p=>p.kind==='caravan-lamp');
assert.equal(lights.length,CARAVAN_LANTERNS.length);
const pixels=[],canvas={fillStyle:'',fillRect(x,y,w,h){pixels.push({color:this.fillStyle,x,y,w,h})},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){}};
assert(paintSettlementBuilding(canvas,b,z.biome,z.id,0));
for(const [i,a] of lights.entries()){
 const [x,y]=CARAVAN_LANTERNS[i];
 assert.equal(a.id,b.id);assert.equal(a.x,(b.x+b.w*x/96)*TILE);assert.equal(a.y,(b.y+b.h*(y+4)/96)*TILE);
 assert(pixels.some(p=>p.color==='#fff0b1'&&a.x>=p.x-.75&&a.x<=p.x+p.w+.75&&a.y>=p.y-.75&&a.y<=p.y+p.h+.75),'glow must match brass lantern core');
}
for(const other of Object.values(REGIONS))if(other.id!==z.id)assert(!townExteriorPlan(other).some(q=>q.kind==='caravan-lamp'));
assert.equal(townExteriorFrame(lights,3000,'day').length,0);
const night=townExteriorFrame(lights,3000,'night'),storm=townExteriorFrame(lights,3000,'night','storm');
assert.equal(night.length,12);assert(storm.every((p,i)=>p.alpha<night[i].alpha));
assert.notDeepEqual(night,townExteriorFrame(lights,7000,'night'));
assert.deepEqual(townExteriorFrame(lights,3000,'night','clear',true),townExteriorFrame(lights,7000,'night','clear',true));
const gate=interactions(z.id).find(q=>q.building?.id===b.id);assert(gate&&canStand(gate.x,gate.y,z.id));assert.equal(gate.x,(b.x+b.w/2)*TILE);
console.log('PASS unique Wayfarer Lantern Inn courtyard arch, four facade-matched lanterns, day/night/weather animation and original walkable entrance.');
