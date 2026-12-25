import assert from 'node:assert/strict';
import {REGIONS,zoneSolid} from '../shared/map.js';
import {settlementPropProfile,settlementPropLights,paintSettlementProp} from '../client/src/settlement-props.js';
const forms=new Set(),colors=new Set(),art=new Set();
for(const z of Object.values(REGIONS)){
 assert(z.props.length);forms.add(settlementPropProfile(z.id).form);colors.add(settlementPropProfile(z.id).glow);
 const ops=[],c={fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite)&&w>=0&&h>=0);ops.push([this.fillStyle,x,y,w,h])}};
 assert(paintSettlementProp(c,z.id,4,5,0));assert(ops.length>6);
 art.add(JSON.stringify(ops));
 const lights=settlementPropLights(z);assert(lights.length>0&&lights.length<=z.props.length);
 for(const [tx,ty] of z.props)assert(zoneSolid(z.id,tx,ty),'existing prop remains collision-authoritative');
 for(const light of lights){assert(Number.isFinite(light.color));assert(z.props.some(([tx,ty])=>light.x===tx*16+8&&Math.abs(light.y-ty*16)<20))}
}
assert.equal(forms.size,11);assert.equal(colors.size,11);assert.equal(art.size,11);
assert.equal(settlementPropLights({id:'trail:8',props:[[1,2]]}).length,0);
assert.equal(settlementPropProfile('emberhaven',1).form,'cargo');
console.log('PASS eleven outdoor lamp silhouettes with region-specific tint and live glow; existing prop collision and trail decorations preserved.');
