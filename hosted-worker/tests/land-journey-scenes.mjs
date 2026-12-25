import assert from 'node:assert/strict';
import {paintLandRideFrame} from '../client/src/land-transport-art.js';
import {paintJourneyLandmark,paintCloudbreakFalls,paintCloudbreakAerie,paintFrostwindIbex,paintOasisOryx,journeyLandmarkCaption} from '../client/src/land-journey-scenes.js';
const make=()=>{const draws=[];return {draws,fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));assert(w>=0&&h>=0);assert.match(this.fillStyle,/^#[0-9a-f]{6}$/i);draws.push([this.fillStyle,x,y,w,h])}}};
for(const kind of ['sled','camel']){
 const phases=new Set();
 for(const phase of ['morning','day','evening','night']){
  const a=make(),b=make();paintLandRideFrame(a,kind,.5,4000,false,phase,false);paintLandRideFrame(b,kind,.5,4000,false,phase,true);
  assert.deepEqual(b.draws,a.draws.map(([col,x,y,w,h])=>[col,640-x-w,y,w,h]));
  phases.add(JSON.stringify(a.draws));
  const reduced=make(),later=make();paintLandRideFrame(reduced,kind,.5,1000,true,phase,false);paintLandRideFrame(later,kind,.5,7000,true,phase,false);assert.deepEqual(reduced.draws,later.draws);
 }
 assert.equal(phases.size,4);
 assert(journeyLandmarkCaption(kind,.5));assert.equal(journeyLandmarkCaption(kind,0),'');assert.equal(journeyLandmarkCaption(kind,1),'');
}
const ice=make(),sand=make(),distant=make();paintJourneyLandmark(ice,true,.5);paintJourneyLandmark(sand,false,.5);paintJourneyLandmark(distant,true,0);assert(ice.draws.length>70);assert(sand.draws.length>40);assert.notDeepEqual(ice.draws,sand.draws);assert(distant.draws.every(q=>q[1]>=0||q[1]+q[3]>0));
assert.equal(journeyLandmarkCaption('minecart',.5),'Starvein Underground River');assert.equal(journeyLandmarkCaption('minecart',0),'');assert.equal(journeyLandmarkCaption('minecart',1),'');
// A real named cataract in both directions, moving at normal motion only.
const falls=make(),fallsBack=make(),fallsLater=make(),fallsReduced=make(),fallsStill=make(),fallsNight=make(),fallsEnd=make();
paintCloudbreakFalls(falls,.5,1000,false,'day',false);paintCloudbreakFalls(fallsBack,.5,1000,false,'day',true);
assert(falls.draws.length>180);assert.deepEqual(fallsBack.draws,falls.draws.map(([col,x,y,w,h])=>[col,640-x-w,y,w,h]));
paintCloudbreakFalls(fallsLater,.5,1700,false,'day',false);assert.notDeepEqual(falls.draws,fallsLater.draws);
paintCloudbreakFalls(fallsReduced,.5,1000,true,'day',false);paintCloudbreakFalls(fallsStill,.5,7800,true,'day',false);assert.deepEqual(fallsReduced.draws,fallsStill.draws);
paintCloudbreakFalls(fallsNight,.5,1000,false,'night',false);assert.notDeepEqual(falls.draws,fallsNight.draws);
paintCloudbreakFalls(fallsEnd,0,1000,false,'day',false);assert.equal(fallsEnd.draws.length,0);
assert.equal(journeyLandmarkCaption('gondola',.5),'Cloudbreak Silverfall');assert.equal(journeyLandmarkCaption('gondola',.74),'Cloudbreak Eagle Aerie');assert.equal(journeyLandmarkCaption('gondola',.26,'ride:gondola:1'),'Cloudbreak Eagle Aerie');assert.equal(journeyLandmarkCaption('gondola',1),'');

// The tow team follows the same grades as the runners, not a fixed y row.
// Six separate harnessed dogs, each with four poses of their own feet.
const grades=[],teamHeights=[];
for(const f of [0,.18,.35,.5,.72,1]){
 const a=make();paintLandRideFrame(a,'sled',f,3000,false,'day',false);
 const ground=a.draws.filter(q=>q[0]==='#b1ced7'&&q[3]===4&&q[4]===16);
 assert.equal(ground.length,160);
 assert(ground.find(q=>q[1]===320&&q[2]===261),'seat center grade must remain fixed');
 assert(Math.max(...ground.map(q=>q[2]))-Math.min(...ground.map(q=>q[2]))>=20);
 const dogs=a.draws.filter(q=>q[0]==='#aa533f'&&q[3]===3&&q[4]===12);
 assert.equal(dogs.length,6);assert(new Set(dogs.map(q=>q[2])).size>=4);
 grades.push(ground.map(q=>q[2]).join(','));teamHeights.push(dogs.map(q=>q[2]).join(','));
}
assert.equal(new Set(grades).size,6);assert.equal(new Set(teamHeights).size,6);
console.log('PASS sled and caravan daylight/night variants, mirrored return direction and harness, static reduced motion, distinct Icefall and Buried Gate landmarks.');

const herd=make(),herdLater=make(),herdReduced=make(),herdStill=make(),notYet=make();
paintFrostwindIbex(herd,.7,1500,false);paintFrostwindIbex(herdLater,.7,3100,false);
assert(herd.draws.length>150);assert.notDeepEqual(herd.draws,herdLater.draws);
assert(herd.draws.every(([,x,y,w,h])=>y>=130&&y+h<=258&&x>=200&&x+w<=440));
assert.equal(herd.draws.filter(q=>q[0]==='#423f38').length,3,'three animals, separate from six sled dogs');
paintFrostwindIbex(herdReduced,.7,1,true);paintFrostwindIbex(herdStill,.7,8000,true);assert.deepEqual(herdReduced.draws,herdStill.draws);
paintFrostwindIbex(notYet,0,1500,false);assert.equal(notYet.draws.length,0);
console.log('PASS Frostwind alpine ibex terrace, three individually animated animals, reduced motion and off-screen culling.');

const oryx=make(),oryxLater=make(),oryxReduced=make(),oryxStill=make(),outside=make();
paintOasisOryx(oryx,320,193,1400,false);paintOasisOryx(oryxLater,320,193,3300,false);
assert(oryx.draws.length>60);assert.notDeepEqual(oryx.draws,oryxLater.draws);
assert(oryx.draws.every(([,x,y,w,h])=>x>=235&&x+w<=410&&y>=140&&y+h<=210));
paintOasisOryx(oryxReduced,320,193,1,true);paintOasisOryx(oryxStill,320,193,8000,true);assert.deepEqual(oryxReduced.draws,oryxStill.draws);
paintOasisOryx(outside,-200,193,1000,false);assert.equal(outside.draws.length,0);
const dune=make(),duneBack=make();paintLandRideFrame(dune,'camel',.49,3300,false,'day',false,'ride:sailcart:0');paintLandRideFrame(duneBack,'camel',.49,3300,false,'day',true,'ride:sailcart:1');
assert.deepEqual(duneBack.draws,dune.draws.map(([col,x,y,w,h])=>[col,640-x-w,y,w,h]));
console.log('PASS Dunewind oryx drink and watch, remain at the real oasis, mirrored return crossing, reduced motion and offscreen culling.');

const nest=make(),air=make(),airLater=make(),airBack=make(),aerieStill=make(),aerieLater=make(),aerieNight=make(),aerieOff=make();
paintCloudbreakAerie(nest,.50,1000,false,'day',false);
paintCloudbreakAerie(air,.68,1000,false,'day',false);paintCloudbreakAerie(airBack,.32,1000,false,'day',true);paintCloudbreakAerie(airLater,.68,2100,false,'day',false);
assert(nest.draws.length>180&&air.draws.length>180);assert.notDeepEqual(air.draws,airLater.draws);
const cliffColors=new Set(['#4f6876','#8198a1','#657f8d','#c8ddde','#9bb1b7','#405762','#536b77','#8ba0a3','#bfd0ca','#536d78','#806c52','#5a5142','#aa9270','#4b5148']);
assert.deepEqual(airBack.draws.filter(q=>cliffColors.has(q[0])),air.draws.filter(q=>cliffColors.has(q[0])).map(([col,x,y,w,h])=>[col,640-x-w,y,w,h]));
assert(air.draws.every(([,x,y,w,h])=>y>=120&&y+h<378));
paintCloudbreakAerie(aerieStill,.68,1,true,'day',false);paintCloudbreakAerie(aerieLater,.68,7000,true,'day',false);assert.deepEqual(aerieStill.draws,aerieLater.draws);
paintCloudbreakAerie(aerieNight,.68,1000,false,'night',false);assert.notDeepEqual(air.draws,aerieNight.draws);
paintCloudbreakAerie(aerieOff,0,1000,false,'day',false);paintCloudbreakAerie(aerieOff,1,1000,false,'day',true);assert.equal(aerieOff.draws.length,0);
console.log('PASS Cloudbreak eagle aerie, anchored nest, natural daytime takeoff, mirrored geography, reduced motion and night rest.');
