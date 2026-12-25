import assert from 'node:assert/strict';import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';import {writeFileSync} from 'node:fs';
import {zoneInfo} from '../shared/map.js';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {hikeProjectionFor}=await import('../client/src/hike-projection.js');
const {paintSummitSky,paintSummitScene,summitSkyEffects,paintSummitFacade,summitFacadeBounds}=await import('../client/src/summit-art.js');
const makeCanvas=()=>{let ops=[],pts=[],ox=0,oy=0;return {ops,fillStyle:'',offset(x,y){ox=x;oy=y},fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));ops.push('<rect x="'+(x+ox)+'" y="'+(y+oy)+'" width="'+w+'" height="'+h+'" fill="'+this.fillStyle+'"/>')},beginPath(){pts=[]},moveTo(x,y){pts.push([x+ox,y+oy])},lineTo(x,y){pts.push([x+ox,y+oy])},closePath(){},fill(){ops.push('<polygon points="'+pts.map(p=>p.join(',')).join(' ')+'" fill="'+this.fillStyle+'"/>')}}};
for(const id of ['skywatch','lanternterrace']){
 const z=zoneInfo(id),p=hikeProjectionFor(z),skyArt=[],terrainArt=[];
 for(const phase of ['morning','day','evening','night']){
  const c=makeCanvas();paintSummitSky(c,z,p,phase);skyArt.push(c.ops.join(''));const fx=summitSkyEffects(z,p,phase,8400,false,'clear');
  assert(fx.length>20&&fx.every(q=>[q.x,q.y,q.w,q.h,q.color,q.alpha].every(Number.isFinite)&&q.alpha>=0&&q.alpha<=1));
  assert.notDeepEqual(fx,summitSkyEffects(z,p,phase,18400,false,'clear'));
  assert.deepEqual(summitSkyEffects(z,p,phase,1000,true),summitSkyEffects(z,p,phase,9000,true));
  // Paint the transparent terrain after the sky/effect layer; distant mountains
  // occlude the aurora naturally instead of neon bands drawn over buildings.
  const terrain=makeCanvas();paintSummitScene(terrain,z,p,{phase,includeSky:false});terrainArt.push(terrain.ops.join(''));
  assert(!terrain.ops[0].includes('width="'+p.width+'"'));
  if(process.env.SKY_QA_DIR){for(const q of fx)c.ops.push('<rect x="'+q.x+'" y="'+q.y+'" width="'+q.w+'" height="'+q.h+'" fill="#'+q.color.toString(16).padStart(6,'0')+'" opacity="'+q.alpha+'"/>');c.ops.push(...terrain.ops);for(const b of z.buildings){const box=summitFacadeBounds(p,b);c.offset(box.x,box.y);paintSummitFacade(c,p,b,box);c.offset(0,0)}
   writeFileSync(process.env.SKY_QA_DIR+'/'+id+'-'+phase+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+p.width+' '+p.height+'" width="'+p.width+'" height="'+p.height+'">'+c.ops.join('')+'</svg>')}
 }
 assert.equal(new Set(skyArt).size,4);assert.equal(new Set(terrainArt).size,4);
 const night=summitSkyEffects(z,p,'night',3000),blizzard=summitSkyEffects(z,p,'night',3000,false,'blizzard');
 if(id==='skywatch'){assert(night.length>800);assert(night.some((q,i)=>q.alpha>blizzard[i].alpha));}
 else assert(night.length<100);
}
console.log('PASS: distinct real-time summit panoramas, moon and stars, dynamic aurora/meteor, weather dimming, reduced-motion stability and separate transparent terrain occlusion.');
