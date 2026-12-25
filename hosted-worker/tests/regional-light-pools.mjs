import assert from 'node:assert/strict';
import {REGIONS,zoneInfo} from '../shared/map.js';
import {settlementPropLights} from '../client/src/settlement-props.js';
import {regionalLightPlan,paintRegionalLights} from '../client/src/regional-lights.js';
const forms=new Set(),colors=new Set(),styles=new Set();
for(const z of Object.values(REGIONS)){
 const l=settlementPropLights(z)[0];assert(l.form);forms.add(l.form);colors.add(l.color);
 const day=regionalLightPlan(l,1000,'day'),night=regionalLightPlan(l,1000,'night');
 assert.equal(day.length,night.length);assert(night.every((p,i)=>p.alpha>day[i].alpha));assert(night.every(p=>[p.x,p.y,p.w,p.h,p.alpha].every(Number.isFinite)&&p.alpha>=0&&p.alpha<=.7&&p.w>0&&p.h>0));
 assert.notDeepEqual(night,regionalLightPlan(l,3000,'night'));
 assert.deepEqual(regionalLightPlan(l,1000,'night','clear',true),regionalLightPlan(l,3000,'night','clear',true));
 const projected=regionalLightPlan(l,0,'night','clear',true,true,false,(x,y)=>({x:x+70,y:y*2+40}));
 assert.equal(projected[0].x,l.groundX+70);assert.equal(projected[0].y,l.groundY*2+41);
 assert.equal(projected[4].y,l.groundY*2+40+l.y-l.groundY);
 styles.add(JSON.stringify(night.map(p=>[p.w,p.h,p.color])));
}
assert.equal(forms.size,11);assert.equal(colors.size,11);assert.equal(styles.size,11);
const l={x:100,y:120,crystal:true};assert.deepEqual(regionalLightPlan(l,1200,'night','clear',true),regionalLightPlan(l,1200,'day','clear',true));let n=0;
const total=paintRegionalLights({fillStyle(){},fillEllipse(){n++}},[l],0,'night','clear',true,false,false,(x,y)=>({x,y}));assert.equal(n,total);
console.log('PASS eleven region-specific soft lantern pools, night gain, stable reduced motion and correct projected fixture anchors; crystals remain lit inside.');
