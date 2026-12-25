import assert from 'node:assert/strict';
import {packAtlas,overlaps,atlasFootprint,atlasLabel,labelWidth} from '../client/src/atlas-layout.js';
const bounds={x:0,y:0,w:760,h:500};
const cases=[...Array.from({length:8},(_,i)=>({id:'town'+i,x:i%2?0:760,y:i%3?500:0,priority:1,footprint:atlasFootprint('A very long settlement name '+i,true)})),...Array.from({length:12},(_,i)=>({id:'trail'+i,x:i%2?1:759,y:i%3?499:1,footprint:atlasFootprint('Trail',false,i===1,i===0,i===2)}))];
function verify(layout,b,expected){assert(layout);assert.equal(layout.size,expected);const rects=[...layout.values()].map(p=>p.rect);for(let i=0;i<rects.length;i++){const r=rects[i];assert(r.x>=b.x&&r.y>=b.y&&r.x+r.w<=b.x+b.w&&r.y+r.h<=b.y+b.h);for(let j=0;j<i;j++)assert(!overlaps(r,rects[j]),'no overlap')}}
verify(packAtlas(cases,bounds),bounds,cases.length);
assert.equal(atlasLabel('x'.repeat(60)).length,24);
assert(labelWidth('WWW')>=41);
import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
class Mock{constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.events={};this.textContent=''}setAttribute(k,v){this.attrs[k]=v}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}addEventListener(k,v){this.events[k]=v}find(fn){return [...(fn(this)?[this]:[]),...this.children.flatMap(x=>x.find(fn))]}}
globalThis.document={createElement:t=>new Mock(t),createElementNS:(_,t)=>new Mock(t)};
const {worldLocations,REGIONS,FERRIES,CAVERNS,ELEVATED,RUINS,DISTRICTS}=await import('../shared/map.js');
const {renderExploration}=await import('../client/src/exploration-map.js');
const {renderCampaignAtlas}=await import('../client/src/campaign-atlas.js');
const all=worldLocations(),box=new Mock('div'),ledger=new Mock('div'),detail=new Mock('div');
const names=Object.fromEntries(all.map(x=>[x.id,'Widespread realm settlement '+x.id]));
const atlasBounds={x:7,y:-193,w:946,h:686};
const allowed=all.filter(z=>REGIONS[z.id]||FERRIES[z.id]||CAVERNS[z.id]||ELEVATED[z.id]||RUINS[z.id]||DISTRICTS[z.id]||z.kind==='Trail');
for(const current of ['emberhaven','skywatch','trail:8:2','ferry:gullrock']){
 renderExploration(box,ledger,detail,{visited:all.map(z=>z.id)},current,names,{id:'trail:8:2'},null,null,null,'skywatch',()=>{});
 const markers=box.find(n=>n.attrs.class?.includes('atlas-marker')&&n.attrs.role==='button');
 assert.equal(markers.length,allowed.length,'no hidden or dropped markers');
 const rects=new Map;
 for(const m of markers){const name=m.attrs['aria-label'],id=Object.keys(names).find(k=>names[k]===name),town=!!(REGIONS[id]||FERRIES[id]||CAVERNS[id]||ELEVATED[id]||RUINS[id]||DISTRICTS[id]);assert(id);const [x,y,k]=m.attrs.transform.match(/-?\d+(?:\.\d+)?/g).map(Number),f=atlasFootprint(name,town,id===current,id==='trail:8:2',id==='skywatch');rects.set(id,{rect:{x:x+f.x*k,y:y+f.y*k,w:f.w*k,h:f.h*k}})}
 verify(rects,atlasBounds,allowed.length);
}
const customBox=new Mock('div');const world={atlas:{markers:cases.map(c=>({id:c.id,x:c.x/760,y:c.y/500})),routes:[]},zones:cases.map(c=>({id:c.id,name:'A very long settlement name '+c.id,biome:'city',trail:c.id.startsWith('trail')}))};
renderCampaignAtlas(customBox,world,'town0',null,()=>{},'trail0');
assert.equal(customBox.find(n=>n.attrs.role==='button').length,cases.length);
assert(customBox.find(n=>n.attrs.class==='atlas-marker-leader').length>0);
console.log('PASS full populated DM atlas including renamed 24-character display labels, quest and pin markers, four active positions; dense imported atlas and extreme edge placement retain all clickable symbols without overlapping or overflowing.');
