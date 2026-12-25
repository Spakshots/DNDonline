import assert from 'node:assert/strict';
import {buildingDragBounds,translateRect,buildingArtBox,buildingLabel,fogCoversPoint,mistVisibleObjects,paintBattleMist,paintBattleMistGroup} from '../client/src/battle-scenery.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
for(const [w,h] of [[1000,700],[1920,1080],[420,1000]]){
 for(const [a,b] of [[{x:.1,y:.2},{x:.5,y:.4}],[{x:.9,y:.9},{x:.1,y:.2}],[{x:.9,y:.1},{x:1,y:.8}],[{x:0,y:1},{x:.3,y:.7}],[{x:.8,y:.5},{x:.2,y:.5}]]){
  const r=buildingDragBounds(a,b,w,h);assert.ok(r.x>=0&&r.y>=0&&r.x2<=1&&r.y2<=1);
  near((r.x2-r.x)*w/((r.y2-r.y)*h),1.5);
  const f=buildingArtBox(r,w,h);near(f.width/f.height,1.5);near(f.x,r.x*w);near(f.y,r.y*h);near(f.width,(r.x2-r.x)*w);
 }
}
const original={id:'custom-home',x:.2,y:.3,x2:.6,y2:.4,label:'Harbor house'};
const moved=translateRect(original,2,-3);
near(moved.x2,1);near(moved.y,0);near(moved.x2-moved.x,.4);near(moved.y2-moved.y,.1);assert.equal(moved.label,original.label);
assert.deepEqual(original,{id:'custom-home',x:.2,y:.3,x2:.6,y2:.4,label:'Harbor house'});
const oldArt=buildingArtBox(original,1000,700);near(oldArt.width/oldArt.height,1.5);near(oldArt.height,70);assert.ok(oldArt.x>200);
assert.equal(buildingLabel('Building',{encounter:true}),'');
assert.equal(buildingLabel('building',{encounter:true,dm:true}),'building');
assert.equal(buildingLabel('Building',{encounter:false}),'Building');
assert.equal(buildingLabel('Inn',{encounter:true}),'Inn');
const fog={id:'fog',type:'fog',x:.2,y:.3,x2:.4,y2:.6};
const concealed={id:'inside',type:'token',x:.3,y:.4},rim={id:'edge',type:'npc',x:.4,y:.6},outside={id:'outside',type:'token',x:.41,y:.5},hidden={id:'hidden',type:'token',x:.9,y:.9,hidden:true};
const objects=[fog,concealed,rim,outside,hidden];
assert.equal(fogCoversPoint([fog],rim),true);
assert.deepEqual(mistVisibleObjects(objects).map(o=>o.id),['fog','outside']);
assert.deepEqual(mistVisibleObjects(objects,{dm:true}),objects);
assert.deepEqual(mistVisibleObjects([{...concealed,x:.6},outside],{authoritative:objects}).map(o=>o.id),['outside']);
function capture(){
 const calls=[],states=[];
 const ctx={fillStyle:'',globalAlpha:1,globalCompositeOperation:'multiply',save(){states.push([this.fillStyle,this.globalAlpha,this.globalCompositeOperation])},restore(){[this.fillStyle,this.globalAlpha,this.globalCompositeOperation]=states.pop()},
  beginPath(){calls.push(['begin'])},moveTo(...p){calls.push(['move',...p])},bezierCurveTo(...p){calls.push(['bezier',...p])},quadraticCurveTo(...p){calls.push(['quadratic',...p])},closePath(){},clip(){},translate(...p){calls.push(['translate',...p])},scale(...p){calls.push(['scale',...p])},
  createRadialGradient(){return {addColorStop(p,c){calls.push(['stop',p,c])}}},
  fill(){calls.push(['path',this.fillStyle,this.globalAlpha])},fillRect(...r){calls.push(['rect',...r,typeof this.fillStyle==='string'?this.fillStyle:'gradient',this.globalAlpha])}};
 return{ctx,calls};
}
const drawMist=opts=>{const {ctx,calls}=capture();paintBattleMist(ctx,fog,1000,700,{terrain:'cave',...opts});assert.equal(ctx.globalAlpha,1);assert.equal(ctx.globalCompositeOperation,'multiply');return calls};
const operationLog=drawMist({time:480});
assert.ok(operationLog.some(c=>c[0]==='stop'&&c[1]===.55&&c[2]==='rgba(73,77,104,1)'));
assert.ok(operationLog.some(c=>c[0]==='rect'&&c[1]===200&&c[2]===210&&c[3]===200&&c[4]===210&&c[5]==='#494d68'));
const previewLog=drawMist({dm:true,time:480});
assert.ok(!previewLog.some(c=>c.includes('#494d68')));
assert.ok(previewLog.some(c=>c[0]==='stop'&&c[1]===.55&&c[2]==='rgba(73,77,104,0.115)'));
assert(operationLog.some(c=>c[0]==='stop'&&c[1]===1&&c[2]==='rgba(73,77,104,0)'));assert(!operationLog.some(c=>c[0]==='path'),'no single hard contour');assert.notDeepEqual(operationLog,drawMist({time:1200}));
assert.deepEqual(drawMist({reduced:true,time:480}),drawMist({reduced:true,time:1200}));
console.log('Battle buildings, organic fog opacity, deterministic reduced motion, concealment and player labels passed.');

// Animated clouds reuse their offscreen art between ticks; a moved or hidden
// fog invalidates immediately. Reduced motion never regenerates on time alone.
let renders=0,composites=0;
globalThis.OffscreenCanvas=class{constructor(w,h){this.width=w;this.height=h;this.ctx=capture().ctx;this.ctx.setTransform=()=>{};this.ctx.clearRect=()=>{renders++}}getContext(){return this.ctx}};
const overlay=capture().ctx;overlay.drawImage=()=>{composites++};
paintBattleMistGroup(overlay,[fog],1000,700,{terrain:'cave',time:10});assert.equal(renders,1);
paintBattleMistGroup(overlay,[fog],1000,700,{terrain:'cave',time:100});assert.equal(renders,1);assert.equal(composites,2);
paintBattleMistGroup(overlay,[fog],1000,700,{terrain:'cave',time:121});assert.equal(renders,2);
paintBattleMistGroup(overlay,[{...fog,x:.21}],1000,700,{terrain:'cave',time:125});assert.equal(renders,3);
paintBattleMistGroup(overlay,[fog],1000,700,{terrain:'cave',reduced:true,time:500});assert.equal(renders,4);
paintBattleMistGroup(overlay,[fog],1000,700,{terrain:'cave',reduced:true,time:8000});assert.equal(renders,4);
paintBattleMistGroup(overlay,[{...fog,hidden:true}],1000,700,{terrain:'cave',time:8000});assert.equal(composites,6);
delete globalThis.OffscreenCanvas;
console.log('PASS: fog cache animation pacing, immediate geometry invalidation, hidden fog and reduced motion.');
