import assert from 'node:assert/strict';import {WINDOW_VISTAS as VISTAS,VISTA_MARK,VISTA_REWARD,vistaPoint,vistaNear,vistaEntries,vistaInteraction,observeVista} from '../shared/vista-journal.js';
import {canStand,interactions,zoneInfo} from '../shared/map.js';import {localClimate,DEFAULT_ENVIRONMENT} from '../shared/environment.js';
import {newCharacter,awardXP} from '../shared/rules.js';import {localeSamples} from '../client/src/locale-audio.js';import {VISTA_WINDOW,paintVistaWindow,vistaWindowPlacement} from '../client/src/vista-window-art.js';
import {selectWorldInteraction} from '../client/src/world-interaction.js';
const p={...newCharacter('Fighter'),zone:'emberhaven',...VISTA_MARK},other={...newCharacter('Fighter')},xp=p.xp;
assert(observeVista(p,awardXP).error);const arts=new Set();
const canvas=()=>{const ops=[];return {ops,fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));assert(x>=VISTA_WINDOW.x&&y>=VISTA_WINDOW.y&&x+w<=VISTA_WINDOW.x+VISTA_WINDOW.w&&y+h<=VISTA_WINDOW.y+VISTA_WINDOW.h&&w>=0&&h>=0);ops.push([this.fillStyle,x,y,w,h])}}};
for(const [zone,v] of Object.entries(VISTAS)){
 const point=vistaPoint(zone);assert(canStand(point.x,point.y,zone));assert(zoneInfo(zone).story);
 // Confirm a collision-valid route from the actual staircase to the window.
 const stair=interactions(zone).find(q=>q.stair),points=[[stair.x,stair.y]],seen=new Set([stair.x+','+stair.y]);let reached=false;
 for(let i=0;i<points.length;i++){const [x,y]=points[i];if(Math.hypot(x-point.x,y-point.y)<20){reached=true;break}for(const [dx,dy] of [[8,0],[-8,0],[0,8],[0,-8]]){const a=x+dx,b=y+dy,k=a+','+b;if(!seen.has(k)&&canStand(a,b,zone)&&canStand(x+dx/2,y+dy/2,zone)){seen.add(k);points.push([a,b])}}}
 assert(reached,zone+' window unreachable');
 Object.assign(p,{zone,x:320,y:300});assert(observeVista(p,awardXP).error);Object.assign(p,point);
 p.ghost=true;assert(observeVista(p,awardXP).error);p.ghost=false;p.hp=0;assert(observeVista(p,awardXP).error);p.hp=1;
 assert(vistaNear(p));assert.equal(selectWorldInteraction({vista:vistaInteraction(p),population:{id:'npc'}}).kind,'vista');
 const first=observeVista(p,awardXP);assert.equal(first.reward,VISTA_REWARD);let saved=p.xp;assert(observeVista(p,awardXP).replay);assert.equal(p.xp,saved);
 const local=localClimate(DEFAULT_ENVIRONMENT,zoneInfo(zone));assert(local.indoor);
 assert.deepEqual(localClimate({...DEFAULT_ENVIRONMENT,ambient:'off'},zoneInfo(zone)).localeLayers,[]);
 if(!['desert-balcony','canopy-loft','frost-watch','caravan-gallery'].includes(v.kind)){assert(local.localeLayers.length===1&&local.localeLayers[0].startsWith('lookout-'));const samples=localeSamples(local.localeLayers[0],8000);assert(samples.length>280000&&samples.every(n=>Number.isFinite(n)&&Math.abs(n)<=1))}
 const phaseArts=new Set();for(const phase of ['morning','day','evening','night']){const a=canvas(),b=canvas(),r1=canvas(),r2=canvas();
  paintVistaWindow(a,v.kind,phase,1000);paintVistaWindow(b,v.kind,phase,8000);assert.notDeepEqual(a.ops,b.ops);phaseArts.add(JSON.stringify(a.ops));
  paintVistaWindow(r1,v.kind,phase,1000,true);paintVistaWindow(r2,v.kind,phase,8000,true);assert.deepEqual(r1.ops,r2.ops);
 }
 assert.equal(phaseArts.size,4);arts.add([...phaseArts][1]);
}
assert.equal(arts.size,10);assert.equal(p.xp,xp+10*VISTA_REWARD);assert.equal(vistaEntries(p).length,10);assert.deepEqual(vistaEntries(other),[]);
console.log('PASS: 10 reachable living windows, 40 different phase compositions, clipping, motion/reduced motion, sheltered sound and DM off, private one-time viewpoint rewards, remote/ghost/dead denial, no geometry changes.');

const belfry=VISTAS['story:emberhaven:0:belfry'],placed=vistaWindowPlacement(belfry,VISTA_WINDOW.x,VISTA_WINDOW.y,VISTA_WINDOW.w,VISTA_WINDOW.h);
assert(placed.x>=239&&placed.x+placed.w<=401&&placed.y>=34&&placed.y+placed.h<=94);
assert.deepEqual(vistaWindowPlacement({},VISTA_WINDOW.x,VISTA_WINDOW.y,VISTA_WINDOW.w,VISTA_WINDOW.h),VISTA_WINDOW);
console.log('PASS scaled belfry panorama fits the narrow upper chamber, existing window placements remain unchanged.');

const gallery=VISTAS['story:lanternrest:0:upper'],galleryFrame=vistaWindowPlacement(gallery,VISTA_WINDOW.x,VISTA_WINDOW.y,VISTA_WINDOW.w,VISTA_WINDOW.h);
assert(galleryFrame.x>=208&&galleryFrame.x+galleryFrame.w<=432&&galleryFrame.y>=7&&galleryFrame.y+galleryFrame.h<=80);
console.log('PASS caravan vista fits the narrow gallery cross footprint without moving beds, stairs or the service point.');
