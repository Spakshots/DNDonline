import assert from 'node:assert/strict';import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {localTownPlan,renderLocalTownPlan}=await import('../client/src/local-town-plan.js');const {REGIONS,worldInteractions,zoneInfo}=await import('../shared/map.js');
for(const [id,z] of Object.entries(REGIONS)){
 const plan=localTownPlan({visited:[id]},id,{},{x:120,y:172});
 assert(plan);assert.equal(plan.district.length,z.streetIdentity.districts.length);assert.equal(plan.buildings.length,0);
 assert.equal(plan.total,z.buildings.length);assert.deepEqual(plan.origin,{x:120,y:172});assert(!plan.indoors);
 const dm=localTownPlan({visited:[id]},id,{},null,true);assert.equal(dm.buildings.length,z.buildings.length);
 const dest='interior:'+z.buildings[0].id,door=worldInteractions(id).find(q=>q.destination===dest);
 const player=localTownPlan({visited:[id,dest]},dest,{[dest]:'Renamed shop'});
 assert.equal(player.buildings.length,1);assert.equal(player.buildings[0].label,'Renamed shop');assert(player.indoors&&player.buildings[0].here);assert.deepEqual(player.origin,{x:door.x,y:door.y});
 assert(!player.buildings.some(b=>b.id==='interior:'+z.buildings[1].id),'No unvisited building label');
}
assert.equal(localTownPlan({visited:['trail:0']},'trail:0'),null);
const model=localTownPlan({visited:['emberhaven','interior:emberhaven:1']},'emberhaven',{}, {x:0,y:9999});assert.equal(model.origin,null);
class Mock{
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.events={};this.textContent=''}
 setAttribute(k,v){this.attrs[k]=v}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}addEventListener(k,v){this.events[k]=v}find(fn){return [...(fn(this)?[this]:[]),...this.children.flatMap(x=>x.find(fn))]}
}
globalThis.document={createElement:t=>new Mock(t),createElementNS:(_,t)=>new Mock(t)};
const p={visited:['emberhaven','interior:emberhaven:1'],zone:'emberhaven',id:'test'},pins=[];
const node=renderLocalTownPlan(p,p.zone,{}, {x:120,y:200},id=>pins.push(id),null,false);assert.equal(node.children.length,1,'lazy expensive terrain rendering');assert.equal(node.id,'local-town-plan','dedicated atlas view targets the same live plan');
node.open=true;node.events.toggle();const map=node.find(n=>n.attrs['aria-label']==='Local map of Emberhaven')[0];assert(map);
const known=zoneInfo('interior:emberhaven:1').name,mark=map.find(n=>n.attrs['aria-label']===known)[0];assert(mark);
assert(!map.find(n=>n.attrs['aria-label']===zoneInfo('interior:emberhaven:2').name).length);
mark.events.click();const track=node.find(n=>n.textContent==='Track route to '+known)[0];assert(track);track.onclick();assert.deepEqual(pins,['interior:emberhaven:1']);
const district=map.find(n=>n.attrs.class==='local-plan-marker district')[0];district.events.keydown({key:'Enter',preventDefault(){}});assert(!node.find(n=>n.textContent==='Track route to '+known).length);
let dmSelected;const dm=renderLocalTownPlan(p,p.zone,{}, {x:120,y:200},null,(v)=>dmSelected=v,true);const unknown=zoneInfo('interior:emberhaven:2').name,dmMark=dm.find(n=>n.attrs['aria-label']===unknown)[0];assert(dmMark);dmMark.events.click({preventDefault(){},stopImmediatePropagation(){}});assert.equal(dmSelected.id,'interior:emberhaven:2');
console.log('PASS: eleven actual town footprints, discovered labels only, correct interior entrances, local markers, keyboard interaction, route tracking and DM actions.');
const remote=localTownPlan({visited:['emberhaven','frostfall','interior:frostfall:1']},'emberhaven',{}, {x:120,y:172},false,'frostfall');
assert(remote.remote&&remote.id==='frostfall'&&!remote.origin&&remote.buildings.length===1);
assert.equal(localTownPlan({visited:['emberhaven']},'emberhaven',{}, {x:120,y:172},false,'frostfall'),null);
const dmRemote=localTownPlan({visited:['emberhaven']},'emberhaven',{}, {x:120,y:172},true,'skywatch');assert(dmRemote.remote&&dmRemote.buildings.length===REGIONS.skywatch.buildings.length&&!dmRemote.origin);
const remotePlan=renderLocalTownPlan({visited:['emberhaven']},'emberhaven',{}, {x:120,y:172},null,()=>{},true,'skywatch');assert(remotePlan.find(n=>n.attrs['aria-label']==='Local map of Skywatch Summit').length===1);assert(!remotePlan.find(n=>n.attrs['aria-label']==='Your position').length);
console.log('PASS: remote town plan preview is discovery-gated, has no false player position and DM can inspect all buildings without teleport.');
