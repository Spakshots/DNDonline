import assert from 'node:assert/strict';import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';import {TRAILS} from '../shared/map.js';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {hikeProjectionFor}=await import('../client/src/hike-projection.js');
const {paintHikeSky,paintHikeScene,hikeSkyEffects}=await import('../client/src/hike-art.js');
const canvas=()=>{let ops=[],points=[],geometry=[];return {ops,geometry,fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));geometry.push([x,y,w,h]);ops.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+this.fillStyle+'"/>')},beginPath(){points=[]},moveTo(x,y){points.push([x,y])},lineTo(x,y){points.push([x,y])},closePath(){},fill(){assert(points.flat().every(Number.isFinite));geometry.push(points);ops.push('<polygon points="'+points.map(p=>p.join(',')).join(' ')+'" fill="'+this.fillStyle+'"/>')}}};
const trails=Object.values(TRAILS).filter(z=>hikeProjectionFor(z));assert.equal(trails.length,17);
const signatures=new Set();
for(const z of trails){
 const p=hikeProjectionFor(z),skies=[],textures=[];let geometry=null;
 for(const phase of ['morning','day','evening','night']){
  const sky=canvas(),terrain=canvas();paintHikeSky(sky,z,p,phase);paintHikeScene(terrain,z,p,{phase,includeSky:false});
  skies.push(sky.ops.join(''));textures.push(terrain.ops.join(''));
  if(geometry)assert.deepEqual(terrain.geometry,geometry,'lighting must not change actual scenery geometry');else geometry=terrain.geometry;
  assert(sky.ops[0].includes('width="'+p.width+'"'));assert(terrain.ops[0].startsWith('<polygon'),'terrain must not obscure the entire sky');
  const fx=hikeSkyEffects(z,p,phase,8000),later=hikeSkyEffects(z,p,phase,18000),storm=hikeSkyEffects(z,p,phase,8000,false,'blizzard');
  assert(fx.length>=24&&fx.every(q=>[q.x,q.y,q.w,q.h,q.color,q.alpha].every(Number.isFinite)&&q.alpha>=0&&q.alpha<=1));
  assert.notDeepEqual(fx,later);assert(fx.some((q,i)=>q.alpha>storm[i].alpha));
  assert.deepEqual(hikeSkyEffects(z,p,phase,0,true),hikeSkyEffects(z,p,phase,17000,true));
  if(phase==='night'&&p.profile.snow&&p.profile.base>=1500)assert(fx.length>600);
  if(phase==='night'&&p.profile.sand)assert(fx.length<100);
  if(process.env.HIKE_SKY_QA&&['trail:11:3','trail:1:2','trail:8:1','trail:10:1'].includes(z.id)){
   const f=fx.map(q=>'<rect x="'+q.x+'" y="'+q.y+'" width="'+q.w+'" height="'+q.h+'" fill="#'+q.color.toString(16).padStart(6,'0')+'" opacity="'+q.alpha+'"/>');
   writeFileSync(process.env.HIKE_SKY_QA+'/'+z.id.replaceAll(':','-')+'-'+phase+'.svg','<svg xmlns="http://www.w3.org/2000/svg" width="'+p.width+'" height="'+p.height+'">'+sky.ops.join('')+f.join('')+terrain.ops.join('')+'</svg>');
  }
 }
 assert.equal(new Set(skies).size,4);assert.equal(new Set(textures).size,4);signatures.add(textures[1]);
}
assert.equal(signatures.size,17);
console.log('PASS: 17 distinct live trail skies, all four phase palettes, unchanged terrain geometry, region-specific effects and landmark silhouettes, weather attenuation and reduced motion.');
