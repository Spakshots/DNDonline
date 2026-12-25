import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {renderExploration}=await import('../client/src/exploration-map.js');
const {worldLocations,interactions}=await import('../shared/map.js');
const {atlasGraphEdges,edgeKey,anchorAtlasRoute}=await import('../client/src/atlas-route-geometry.js');
class N{constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.events={};this.textContent=''}setAttribute(k,v){this.attrs[k]=v}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}addEventListener(k,v){this.events[k]=v}find(fn){return [...(fn(this)?[this]:[]),...this.children.flatMap(x=>x.find(fn))]}}
globalThis.document={createElement:t=>new N(t),createElementNS:(_,t)=>new N(t)};
const all=worldLocations().map(x=>x.id),box=new N('div'),detail=new N('div'),ledger=new N('div');
const point=n=>n.attrs.transform.match(/[-\d.]+/g).map(Number).slice(0,2);
const coords=d=>d.match(/[-\d.]+/g).map(Number),near=(a,b)=>Math.abs(a[0]-b[0])<=.001&&Math.abs(a[1]-b[1])<=.001;
for(const current of ['emberhaven','ruin:sun-labyrinth','ruin:sun-chamber','skywatch','district:cinderfall-forge']){
 renderExploration(box,ledger,detail,{visited:all},current,{},null,null,null,null,null,()=>{});
 const markers=new Map(box.find(n=>n.attrs['data-location']).map(n=>[n.attrs['data-location'],n]));
 const paths=box.find(n=>n.attrs.class==='atlas-route-glow'),g=atlasGraphEdges(markers.keys(),interactions);
 assert.equal(paths.length,g.size);assert.equal(markers.size,66);
 for(const p of paths){const a=p.attrs['data-from'],b=p.attrs['data-to'],q=coords(p.attrs.d);assert(g.has(edgeKey(a,b)),a+' '+b);assert(near(q.slice(0,2),point(markers.get(a))),a+' start');assert(near(q.slice(-2),point(markers.get(b))),b+' end');}
 for(const p of box.find(n=>n.attrs['data-from']&&n.attrs.class!=='atlas-route-glow')){
   const q=coords(p.attrs.d);assert(near(q.slice(0,2),point(markers.get(p.attrs['data-from']))));assert(near(q.slice(-2),point(markers.get(p.attrs['data-to']))));
 }
 assert.equal(box.find(n=>n.attrs.class==='atlas-marker-leader').length,0);
 // Every plotted marker has an actual travel connection.
 for(const [id] of markers)assert([...g.values()].some(e=>e.includes(id)),id+' isolated');
}
renderExploration(box,ledger,detail,{visited:['sunstone','ruin:sun-labyrinth']},'ruin:sun-labyrinth');
const edges=box.find(n=>n.attrs.class==='atlas-route-glow');assert.equal(edges.length,1);assert.equal(edgeKey(edges[0].attrs['data-from'],edges[0].attrs['data-to']),edgeKey('sunstone','ruin:sun-labyrinth'));
assert(!JSON.stringify(box).includes('Chamber of the Sun'));
const q=anchorAtlasRoute(null,{x:30,y:50},{x:160,y:50},[{x:92,y:50,radius:20}],{x:0,y:0,w:200,h:130});assert(q.clear);assert(near(q.points[0],[30,50]));assert(near(q.points.at(-1),[160,50]));
console.log('PASS all visible world travel links come from real gates, 66 markers and every road/ride endpoint aligned at five active locations, undiscovered links hidden, detours avoid third markers.');
