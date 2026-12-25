import assert from 'node:assert/strict';
import {battleLabelOffsets,visibleGrappleLinks} from '../client/src/battle-labels.js';
const a={id:'a',type:'token',x:.3,y:.5,label:'First adventurer'},b={id:'b',type:'token',x:.34,y:.5,label:'Second adventurer',grapple:{sourceId:'a'}},c={id:'c',type:'token',x:.75,y:.5,label:'Far'};
const describe=()=>({nameWidth:100,nameHeight:14,spriteHeight:52,statsWidth:125,statsHeight:26});
const offsets=battleLabelOffsets([b,c,a],1000,700,describe);assert.equal(offsets.get('a').nameY,0);assert(offsets.get('b').nameY<0);assert(offsets.get('b').statsY>0);assert.equal(offsets.get('c').nameY,0);assert.deepEqual([...offsets],[...battleLabelOffsets([a,b,c],1000,700,describe)]);
assert.equal(visibleGrappleLinks([a,b,c]).length,1);assert.equal(visibleGrappleLinks([{...a,hidden:true},b,c]).length,0);assert.equal(visibleGrappleLinks([b,c]).length,0);assert.equal(visibleGrappleLinks([a,{...b,hidden:true}]).length,0);
console.log('PASS: adjacent token labels get stable readable lanes, distant labels stay fixed, grapple connection never reveals hidden or absent source.');

// Nine-person formation: front-row HP text used to overlap the next row's
// character art. Reserve actual visible sprite and bar geometry in advance.
const party=[...[.14,.32,.5,.68,.86].map((x,i)=>({id:'back'+i,type:'token',x,y:.83})),...[.17,.39,.61,.83].map((x,i)=>({id:'front'+i,type:'token',x,y:.72}))];
const desc=o=>{
 const x=o.x*1000,y=o.y*700;
 return {nameWidth:103,nameHeight:14,nameAscent:16,nameBoxHeight:20,spriteHeight:52.5,statsWidth:105,statsHeight:17,statsAscent:13,spriteBox:{left:x-28,right:x+28,top:y-53.5,bottom:y+9},barBox:{left:x-20,right:x+20,top:y+9,bottom:y+18}}
};
const lanes=battleLabelOffsets(party,1000,700,desc),boxes=party.flatMap(o=>[desc(o).spriteBox,desc(o).barBox]);
const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
const textBoxes=[];
for(const o of party){const a=lanes.get(o.id),d=desc(o);textBoxes.push({left:a.nameAtX-d.nameWidth/2,right:a.nameAtX+d.nameWidth/2,top:a.nameAtY-d.nameAscent,bottom:a.nameAtY-d.nameAscent+d.nameBoxHeight});textBoxes.push({left:a.statsAtX-d.statsWidth/2,right:a.statsAtX+d.statsWidth/2,top:a.statsAtY-d.statsAscent,bottom:a.statsAtY-d.statsAscent+d.statsHeight})}
assert(textBoxes.every(t=>boxes.every(b=>!overlap(t,b))),'Text must not cover sprites or HP bars.');
assert(textBoxes.every((t,i)=>textBoxes.every((b,j)=>i===j||!overlap(t,b))),'All eighteen labels should remain separate.');
assert.deepEqual([...lanes],[...battleLabelOffsets([...party].reverse(),1000,700,desc)]);
console.log('PASS: nine-member formation keeps all labels clear of sprites, fixed health bars, and each other.');
