import assert from 'node:assert/strict';
import {fitBattleCanvas} from '../client/src/battle-viewport.js';
for(const [w,h,vw,vh] of [[1000,700,1340,520],[1000,700,1074,419],[1000,700,390,106],[800,1200,390,190],[2500,600,700,180]]){
 const r=fitBattleCanvas(w,h,vw,vh);assert(r.width<=vw&&r.height<=vh);assert(r.width>=1&&r.height>=1);assert(Math.abs(r.width/r.height-w/h)<.04,JSON.stringify(r))
 const z=fitBattleCanvas(w,h,vw,vh,2);assert(z.width>=r.width*2&&z.height>=r.height*2)
}
assert.deepEqual(fitBattleCanvas(1000,700,700,490),{width:700,height:489}); // flooring avoids overscroll by rounding
console.log('PASS: viewport fit maintains aspect and keeps full arena visible at desktop/mobile heights; intentional zoom remains.');
