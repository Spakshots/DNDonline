import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
registerHooks({resolve(s,c,next){
 if(s==='/vendor/phaser.esm.js')return {url:'data:text/javascript,export class Scene {}',shortCircuit:true};
 return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)
}});
import {TRAILS,TILE,COLS,ROWS,interactions,worldInteractions,canStand,zoneInfo} from '../shared/map.js';
import {populationFor} from '../shared/population.js';
import {RACES} from '../shared/races.js';
globalThis.localStorage={getItem:()=>null,setItem(){}};
const element=()=>({hidden:true,textContent:'',matches:()=>false,classList:{toggle(){},add(){},remove(){}},querySelector(){return this}});
const els=new Map;
globalThis.document={body:{dataset:{}},activeElement:null,getElementById(id){if(!els.has(id))els.set(id,element());return els.get(id)}};
globalThis.window={realmCacheClaims:()=>[],realmCompanions:[],realmCustomNpcs:[]};
const {hikeProjectionFor,hikePoint,hikeInverse,hikeInput,hikeDirection,hikeVector,hikeLogical,hikeAxes,hikeZoom}=await import('../client/src/hike-projection.js');
const {paintHikeScene,hikeHorizonKind}=await import('../client/src/hike-art.js');
const {drawCharacter,drawTree}=await import('../client/src/art.js');
const {World}=await import('../client/src/world.js');

const hikes=Object.values(TRAILS).filter(z=>hikeProjectionFor(z));
assert.equal(hikes.length,17);
assert.equal(hikeProjectionFor('emberhaven'),null);assert.deepEqual(hikePoint(null,8,9),{x:8,y:9});assert.deepEqual(hikeInput(null,1,-1),{dx:1,dy:-1});
assert.equal(hikeZoom(null,3000,2000),null);
for(const z of hikes){
 const p=hikeProjectionFor(z),zoom=hikeZoom(p,3840,2160),gate=worldInteractions(z.id).find(q=>q.id===z.ends[1].id||q.trailEnd&&q.x===z.ends[1].x&&q.y===z.ends[1].y);
 assert(3840/zoom<=p.width+.001&&2160/zoom<=p.height+.001);
 const dir={north:[0,-1],south:[0,1],east:[1,0],west:[-1,0]}[gate.direction];
 const f=hikeInput(p,1,0);assert.deepEqual([f.dx||0,f.dy||0],dir,'D advances to real far gate');
 assert.equal(hikeDirection(p,({north:'up',south:'down',west:'left',east:'right'})[gate.direction]),'right');
 const v=hikeVector(p,f.dx,f.dy);assert.equal(v.dx,1);
 for(const q of worldInteractions(z.id)){
  assert(canStand(q.x,q.y,z.id));const a=hikePoint(p,q.x,q.y),b=hikeInverse(p,a.x,a.y);
  assert(b&&Math.hypot(q.x-b.x,q.y-b.y)<.001);assert(a.x>0&&a.y>0&&a.x<p.width&&a.y<p.height)
 }
 for(let x=0;x<=COLS*TILE;x+=8)for(let y=0;y<=ROWS*TILE;y+=8){const d=hikePoint(p,x,y),q=hikeInverse(p,d.x,d.y);assert(q&&Math.hypot(q.x-x,q.y-y)<.001,z.id+' invertible ground');assert(d.x>=0&&d.x<=p.width&&d.y>=0&&d.y<=p.height)}
 if(z.mountain){
  const lo=hikeLogical(p,30,p.breadth*.5),hi=hikeLogical(p,p.length-30,p.breadth*.5);
  const a=hikePoint(p,lo.x,lo.y),b=hikePoint(p,hi.x,hi.y);
  assert(b.x>a.x+450&&(p.traverse?b.y<a.y-50&&b.y>a.y-220:b.y<a.y-290),'distinct traverse or genuinely diagonal ascent '+z.id)
 }
}
const dunes=hikeProjectionFor('trail:8'),height=[];for(let a=0;a<=dunes.length;a+=8){const q=hikeLogical(dunes,a,dunes.breadth*.5);height.push(hikePoint(dunes,q.x,q.y).y)}
assert(Math.max(...height)-Math.min(...height)>130&&Math.abs(height[0]-height.at(-1))<1,'dunes have genuine crests and valleys');

// Offline art drawing with optional exact SVG from the real painter.
function canvas(svg=false){
 let out=[],points=[],count=0,ox=0,oy=0;const colors=new Set();
 const attrs=clr=>{let op='';if(/^#[a-f0-9]{8}$/i.test(clr)){op=' fill-opacity="'+parseInt(clr.slice(7),16)/255+'"';clr=clr.slice(0,7)}return ' fill="'+clr+'"'+op};
 const c={fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));count++;colors.add(this.fillStyle);if(svg)out.push('<rect x="'+(x+ox)+'" y="'+(y+oy)+'" width="'+w+'" height="'+h+'"'+attrs(this.fillStyle)+'/>')},beginPath(){points=[]},moveTo(x,y){points.push([x+ox,y+oy])},lineTo(x,y){points.push([x+ox,y+oy])},closePath(){},fill(){assert(points.flat().every(Number.isFinite));count++;colors.add(this.fillStyle);if(svg)out.push('<polygon points="'+points.map(q=>q.join(',')).join(' ')+'"'+attrs(this.fillStyle)+'/>')},offset(x,y){ox=x;oy=y},result(){return {count,colors:colors.size,out}}};
 return c
}
const signed=['trail:3:2','trail:10:1','trail:10:2','trail:11:2','trail:11:3','trail:8:2'];
assert.equal(new Set(signed.map(hikeHorizonKind)).size,6);assert.equal(hikeHorizonKind('trail:8'),null);
for(const id of [...signed,'trail:8']){
 const z=TRAILS[id],p=hikeProjectionFor(z),c=canvas(!!process.env.HIKE_QA_DIR);paintHikeScene(c,z,p);
 assert(c.result().count>1800&&c.result().colors>40);
 if(hikeHorizonKind(id)){const night=canvas();paintHikeScene(night,z,p,{phase:'night'});assert(night.result().count>1800&&night.result().colors>40);}
 if(process.env.HIKE_QA_DIR){
  for(const [tx,ty,type] of z.trees){const q=hikePoint(p,tx*TILE+8,ty*TILE+12);drawTree(c,q.x,q.y,type,tx+ty)}
  // Three hikers at actual valid route locations, not manually positioned
  // on the illustration. They stand on the same ground as the live scene.
  for(const [i,fraction] of [.24,.48,.76].entries()){
   let best=null,cost=Infinity;
   for(const [tx,ty,w,h] of z.paths)for(let yy=ty;yy<ty+h;yy++)for(let xx=tx;xx<tx+w;xx++){
    const x=xx*TILE+8,y=yy*TILE+12,a=hikeAxes(p,x,y),delta=Math.abs(a.along-p.length*fraction)+Math.abs(a.cross-p.breadth*.5)*.15;
    if(delta<cost&&canStand(x,y,id)){best={x,y};cost=delta}
   }
   assert(best);const d=hikePoint(p,best.x,best.y);c.offset(d.x-16,d.y-34);drawCharacter(c,RACES[i],'side',i%4);c.offset(0,0);
  }
  writeFileSync(process.env.HIKE_QA_DIR+'/hike-'+id.replaceAll(':','-')+'.svg','<svg xmlns="http://www.w3.org/2000/svg" width="'+p.width+'" height="'+p.height+'" viewBox="0 0 '+p.width+' '+p.height+'">'+c.result().out.join('')+'</svg>');
 }
}
console.log('PASS: 17 invertible artistic ground projections, genuine visible summit travel, dunes with crests/valleys, all original gate/arrival coordinates and visible movement orientation preserved.');

// Actual World and PopulationView methods exercised with fake Phaser display
// objects. Authoritative simulation and pointer targeting are real code.
function displayObject(kind,x=0,y=0,extra={}){
 return {kind,x,y,visible:true,scene:true,scaleX:1,scaleY:1,...extra,setPosition(a,b){this.x=a;this.y=b;return this},setDepth(d){this.depth=d;return this},setOrigin(){return this},setScale(a,b=a){this.scaleX=a;this.scaleY=b;return this},setFrame(f){this.frame=f;return this},setFlipX(f){this.flip=f;return this},setAlpha(){return this},setTint(){return this},clearTint(){return this},setVisible(v){this.visible=v;return this},setY(y){this.y=y;return this},setText(v){this.text=v;return this},clear(){return this},add(){return this},fillStyle(){return this},fillRect(){return this},fillCircle(){return this},fillEllipse(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));return this},lineStyle(){return this},lineBetween(){return this},strokeCircle(){return this},destroy(){this.scene=false}}
}
function fixture(zone,x,y,failHike=false){
 const w=new World,packets=[],objects=[],textures=new Map,now=1700000000000,clock={t:now},self={id:'self',name:'Hiker',race:0,x,y,zone,facing:'up',hp:12,moving:false};
 const camera={width:1363,height:936,stopFollow(){},setZoom(z){this.zoom=z;return this},setBounds(...v){this.bounds=v;return this},startFollow(o){this.follow=o;return this},setRoundPixels(){return this},fadeIn(){}};
 w.init({socket:{connected:true,serverNow:()=>clock.t,emit:(...v)=>packets.push(v)},players:new Map([['self',self],['friend',{id:'friend',name:'Friend',race:1,x,y:y-10,zone,facing:'up',hp:11}]]),selfId:'self',reduced:true});
 Object.assign(w,{me:{...self},time:{now:0,delayedCall(){}},zoneObjects:[],gearSerial:0,lastStep:0,travelAt:-1000,locationNames:{},
  textures:{exists:k=>textures.has(k),remove:k=>textures.delete(k),createCanvas(k){if(failHike&&k.startsWith('hike:'))throw Error('fixture art failure');const o={getContext:()=>canvas(),refresh(){},add(){}};textures.set(k,o);return o}},
  input:{keyboard:{resetKeys(){w.keys&&Object.values(w.keys).forEach(k=>k.isDown=false)}}},keys:Object.fromEntries(['W','A','S','D','UP','DOWN','LEFT','RIGHT'].map(k=>[k,{isDown:false}])),
  cameras:{main:camera},
  add:Object.fromEntries(['ellipse','sprite','text','container','image','graphics'].map(k=>[k,(x,y,v)=>{const o=displayObject(k,x,y,{value:v});objects.push(o);return o}]))
 });
 return {w,packets,objects,camera,textures,clock}
}
const zone='trail:11:3',start=interactions(zone).find(q=>q.direction==='south');const x=start.x,y=start.y-22;
assert(canStand(x,y,zone));
const {w,packets,objects,camera,clock}=fixture(zone,x,y);
w.renderZone(zone);assert(w.hikeProjection);
assert(objects.some(o=>o.kind==='image'&&o.value==='hike:'+zone));
assert(w.summitStage&&objects.some(o=>o.value==='summit-sky:'+zone&&o.depth<-100));
document.body.dataset.light='evening';w.update(0,0);assert.equal(w.summitStage.phase,'evening');
document.body.dataset.light='night';w.update(1,0);assert.equal(w.summitStage.phase,'night');delete document.body.dataset.light;
assert.equal(camera.follow,w.avatars.get('self').box);
assert.deepEqual(camera.bounds,[0,0,w.hikeProjection.width,w.hikeProjection.height]);assert(!objects.some(o=>o.kind==='image'&&o.value==='vista:'+zone));
assert.deepEqual(w.avatars.get('self').logical,{x,y});
const before=hikePoint(w.hikeProjection,x,y);
assert.equal(w.avatars.get('self').box.x,before.x);assert.equal(w.avatars.get('self').box.y,before.y);
for(const q of interactions(zone)){const loc=w.projectPoint(q.x,q.y);assert(objects.some(o=>o.kind==='text'&&Math.abs(o.x-loc.x)<.001&&o.y<loc.y&&o.y>=loc.y-33))}
const npcFixture={id:'qa-npc',name:'Guide',role:'Guide',race:1,x,y:y-16,zone,facing:'up'};
w.population.setCustom([npcFixture]);assert(w.population.custom.length===1);
const npc=w.population.custom[0],npcPoint=w.projectPoint(npc.pos.x,npc.pos.y);
assert.equal(npc.box.x,npcPoint.x);assert.equal(npc.box.y,npcPoint.y);
for(const c of w.population.caches){const d=w.projectPoint(c.item.x,c.item.y);assert.equal(c.body.x,d.x);assert.equal(c.body.y,d.y)}
window.realmCompanions=[{id:'qa-dog',species:'husky',name:'QA Huskies',ownerId:'self',zone},{id:'qa-friend-dog',species:'husky',name:'QA Friend dog',ownerId:'friend',zone}];
w.keys.D.isDown=true;
for(let i=0;i<8;i++){clock.t+=16;w.time.now+=16;w.update(w.time.now,16)}
assert(w.me.y<y,'right key physically climbs north logical route');
assert(w.me.x===x,'projection changes visuals, not world geometry');
const after=w.avatars.get('self').box;assert(after.x>before.x+5&&after.y<before.y-2,'actual player rises on visible mountain');
const emitted=packets.filter(v=>v[0]==='move').at(-1)[1];assert.equal(emitted.zone,zone);assert.equal(emitted.x,x);assert(emitted.y<y&&emitted.y>=w.me.y);
const friend=w.avatars.get('friend');assert.deepEqual(friend.logical,{x,y:y-10});assert.equal(friend.box.x,w.projectPoint(x,y-10).x);
const animal=w.animalSprites.get('qa-dog');assert(animal&&animal.g.visible);const ap=w.projectPoint(animal.x,animal.y);
assert(Math.abs(ap.x-animal.g.x)<.001&&Math.abs(ap.y-animal.g.y)<.001);
const remoteDog=w.animalSprites.get('qa-friend-dog');assert(remoteDog&&remoteDog.g.visible&&Math.hypot(remoteDog.x-friend.logical.x,remoteDog.y-friend.logical.y)<80,'remote companions follow logical smoothed positions, never screen coordinates');
remoteDog.g.visible=false;let click=null;window.openCompanion=d=>click=d.id;w.worldPointer({worldX:ap.x,worldY:ap.y-9});assert.equal(click,'qa-dog');
click=null;w.worldPointer({worldX:animal.x,worldY:animal.y-9});assert.notEqual(click,'qa-dog','logical coordinates are not used to hit projected animals');
// Real gate activation still uses logical heading/distance. Move deliberately
// to a known valid point just behind the far exit in the disposable scene.
const far=interactions(zone).find(q=>q.direction==='north');
w.me.x=far.x;w.me.y=far.y+5;w.travelAt=-1000;let taken=null;w.interact=q=>{taken=q};
clock.t+=16;w.time.now+=16;w.update(w.time.now,16);
assert.equal(taken?.destination,far.destination);
// Exiting the projected view must reset held movement and remove its texture.
w.held.add('right');w.keys.D.isDown=true;w.me={...w.me,zone:'emberhaven',x:320,y:248};w.renderZone('emberhaven');
assert(!w.hikeProjection&&!w.keys.D.isDown&&!w.held.size);assert(!w.textures.exists('hike:'+zone)&&!w.textures.exists('summit-sky:'+zone)&&!w.summitStage);assert.equal(w.avatar(w.me).box.x,320);
const fallback=fixture(zone,x,y,true);fallback.w.renderZone(zone);assert.equal(fallback.w.hikeProjection,null);assert(fallback.objects.some(o=>o.kind==='image'&&o.value==='map:'+zone));
assert.equal(fallback.w.avatar(fallback.w.me).box.x,x);
console.log('PASS: actual World walking climbs visually and emits unchanged logical coordinates; projected remote avatar, NPC, cache, animal hit test, sign/gate and safe overhead fallback.');

// Summit towns keep ordinary control directions and real door thresholds,
// but use an elevated panorama and depth-sorted building facade sprites.
const {paintSummitScene,paintSummitFacade,summitFacadeBounds}=await import('../client/src/summit-art.js');
for(const id of ['skywatch','lanternterrace']){
 const z=zoneInfo(id),p=hikeProjectionFor(z);
 assert(p.settlement);assert.deepEqual(hikeInput(p,1,-1),{dx:1,dy:-1});
 for(let x=0;x<=640;x+=8)for(let y=0;y<=480;y+=8){const q=hikePoint(p,x,y),v=hikeInverse(p,q.x,q.y);assert(v&&Math.hypot(v.x-x,v.y-y)<.001)}
 const c=canvas(!!process.env.HIKE_QA_DIR);paintSummitScene(c,z,p);
 for(const b of z.buildings){
  const g=summitFacadeBounds(p,b);c.offset(g.x,g.y);paintSummitFacade(c,p,b,g);c.offset(0,0);
  const threshold=interactions(id).find(i=>i.building===b),focus=hikePoint(p,threshold.x,threshold.y);
  assert(canStand(threshold.x,threshold.y,id));assert(focus.x>g.x&&focus.x<g.x+g.width&&focus.y>g.y&&focus.y<g.y+g.height);
  assert(g.depth<threshold.y&&g.depth>b.y*TILE);
 }
 const gate=interactions(id).find(q=>q.direction);
 const door=interactions(id).find(q=>q.building);
 const f=fixture(id,door.x,door.y);f.w.renderZone(id);
 assert(f.w.summitStage&&f.objects.some(o=>o.value==='summit-sky:'+id&&o.depth<-100));
 assert(f.w.hikeProjection.settlement&&f.objects.filter(o=>o.value?.startsWith?.('summit-facade:')).length===z.buildings.length);
 assert.deepEqual(f.camera.bounds,[0,0,p.width,p.height]);
 assert(f.w.avatars.get('self').box.depth>f.objects.find(o=>o.value==='summit-facade:'+door.building.id).depth);
 assert(f.w.avatars.get('self').box.x===hikePoint(p,door.x,door.y).x);
 const beforePhase=document.body.dataset.light;document.body.dataset.light='night';f.w.update(0,0);assert.equal(f.w.summitStage.phase,'night');assert(f.w.summitStage.lastTime>=0);document.body.dataset.light=beforePhase;
 let taken;f.w.interact=i=>taken=i;
 f.w.me.x=gate.x;f.w.me.y=gate.y;f.w.travelAt=-1000;
 const directions={north:'W',south:'S',east:'D',west:'A'};f.w.keys[directions[gate.direction]].isDown=true;
 f.w.update(16,16);assert.equal(taken?.destination,gate.destination);
 f.w.me={...f.w.me,zone:'emberhaven',x:320,y:248};f.w.renderZone('emberhaven');assert(!f.w.hikeProjection&&!f.w.summitStage&&!f.w.textures.exists('summit-sky:'+id)&&z.buildings.every(b=>!f.w.textures.exists('summit-facade:'+b.id)));
 if(process.env.HIKE_QA_DIR){
  for(const [tx,ty,type] of z.trees){const q=hikePoint(p,tx*TILE+8,ty*TILE+12);drawTree(c,q.x,q.y,type,tx+ty)}
  z.buildings.forEach((b,i)=>{const q=hikePoint(p,(b.x+b.w/2)*TILE,(b.y+b.h)*TILE+11);c.offset(q.x-16,q.y-34);drawCharacter(c,RACES[i],'side',i%4);c.offset(0,0)});
  writeFileSync(process.env.HIKE_QA_DIR+'/summit-'+id+'.svg','<svg xmlns="http://www.w3.org/2000/svg" width="'+p.width+'" height="'+p.height+'" viewBox="0 0 '+p.width+' '+p.height+'">'+c.result().out.join('')+'</svg>');
 }
}
console.log('PASS: two elevated settlements have depth-sorted facades, invertible ground, original door/gate coordinates, normal control direction and cleanup.');
