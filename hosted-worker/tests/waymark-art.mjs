import assert from 'node:assert/strict';
import {zoneInfo,worldLocations,worldInteractions} from '../shared/map.js';
import {waymarkKind,paintWaymark} from '../client/src/waymark-art.js';
const styles=new Map(),dirs=new Map();
for(const q of ['north','south','east','west']){
 const ops=[];paintWaymark({fillStyle:'',fillRect(...xy){ops.push([this.fillStyle,...xy])}},zoneInfo('emberhaven'),{direction:q},0,0);dirs.set(q,JSON.stringify(ops));
}
assert.equal(new Set(dirs.values()).size,4);
let markers=0;for(const {id} of worldLocations()){
 const z=zoneInfo(id);for(const q of worldInteractions(id))if(q.direction&&!q.transport&&!q.stair){
  const ops=[],c={fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite)&&w>0&&h>0);assert(x>=-11&&x+w<=12&&y>=-24&&y+h<=3);assert(/^#[0-9a-f]{6}$/i.test(this.fillStyle));ops.push([this.fillStyle,x,y,w,h])}};
  const kind=paintWaymark(c,z,q,0,0);assert.equal(kind,waymarkKind(z,q));assert(ops.length>10);if(!styles.has(kind))styles.set(kind,JSON.stringify(ops));markers++;
 }
}
assert(markers>100);assert(styles.size>=12);assert.equal(new Set(styles.values()).size,styles.size);
console.log('PASS '+markers+' real travel gates, '+styles.size+' distinct regional sign styles, four directional arrows, original gate coordinates and safe bounded art.');
