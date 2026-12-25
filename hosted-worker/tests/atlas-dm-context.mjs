import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
import {atlasActionItems,atlasMenuPosition,bindAtlasContext,setupAtlasContext} from '../client/src/atlas-context.js';
class Mock {
 constructor(tag='div'){this.tag=tag;this.attrs={};this.children=[];this.events={};this.textContent='';this.hidden=false;this.isConnected=true;this.style={};this.classList={add(){}}}
 setAttribute(k,v){this.attrs[k]=v} append(...a){this.children.push(...a);for(const c of a)c.parent=this}replaceChildren(...a){this.children=[];this.append(...a)}addEventListener(k,f){this.events[k]=f}focus(){document.activeElement=this}
 find(fn){return [...(fn(this)?[this]:[]),...this.children.flatMap(c=>c.find(fn))]}contains(other){return this.find(x=>x===other).length>0}
 closest(selector){if(selector==='.atlas-search-results[hidden]')return this.hiddenResults||null;if(selector==='.atlas-search')return this.searchRoot||null;return this.source||this.parent?.source||null}
 querySelectorAll(){return this.find(x=>x.tag==='button'&&!x.disabled)}
 querySelector(selector){return this.querySelectorAll(selector)[0]}
 getBoundingClientRect(){return {width:200,height:140,left:480,bottom:390}}
}
const panels={ 'exploration-panel':new Mock('section'),'custom-atlas-panel':new Mock('section')},events={};
globalThis.document={body:new Mock('body'),createElementNS:(_,t)=>new Mock(t),createElement:t=>new Mock(t),getElementById:id=>panels[id],addEventListener:(k,f)=>events[k]=f};
globalThis.window={innerWidth:500,innerHeight:400,addEventListener(){}};
globalThis.MutationObserver=class {observe(){}};
const built={id:'frostfall',label:'Frostfall'},custom={id:'custom:zone-1',label:'Custom'};
assert.deepEqual(atlasActionItems(built,{canQueue:true,canEnvironment:true}).map(a=>a.id),['encounter','teleport','environment','rename']);
assert.deepEqual(atlasActionItems(custom,{canQueue:false,canEnvironment:true}).map(a=>a.id),['encounter','teleport','environment']);
assert.equal(atlasActionItems(built)[0].enabled,false);
assert.deepEqual(atlasMenuPosition({width:200,height:140},{width:500,height:400},480,390),{left:292,top:252});
assert.deepEqual(atlasMenuPosition({width:200,height:140},{width:500,height:400},-22,-5),{left:8,top:8});
const triggers=[],event={type:'click',detail:1,clientX:490,clientY:390,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true}};
const playerMarker=new Mock('g');bindAtlasContext(playerMarker,built,null);assert(!playerMarker.events.click);
const marker=new Mock('g');marker.source=panels['exploration-panel'];bindAtlasContext(marker,built,(...a)=>triggers.push(a));
marker.events.click(event);assert(event.prevented&&event.stopped);assert.equal(triggers[0][0],built);
marker.events.keydown({key:'F10',shiftKey:true,preventDefault(){},stopImmediatePropagation(){}});assert.equal(triggers[1][1],null);
let isDM=false,queue=false,operations=[];
const menu=setupAtlasContext({isDM:()=>isDM,canQueue:()=>queue,canEnvironment:()=>true,canObjective:()=>true,perform:(action,location)=>operations.push([action,location.id])});
assert.equal(menu.open(built,event,marker),false);isDM=true;assert(menu.open(built,event,marker));assert(menu.isOpen());
const overlay=document.body.children[0];assert.equal(overlay.style.left,'292px');assert(overlay.children.find(x=>x.textContent==='Queue encounter').disabled);
overlay.children.find(x=>x.textContent==='Queue encounter').onclick();assert.equal(operations.length,0);
events.pointerdown({target:marker});assert(!menu.isOpen());queue=true;assert(menu.open(built,event,marker));
overlay.children.find(x=>x.textContent==='Queue encounter').onclick();assert.deepEqual(operations,[['encounter','frostfall']]);assert(!menu.isOpen());
assert(menu.open(built,event,marker));events.keydown({key:'Escape',preventDefault(){},stopImmediatePropagation(){}});assert(!menu.isOpen());assert.equal(document.activeElement,marker);
const searchButton=new Mock('button'),searchInput=new Mock('input'),searchRoot=new Mock('section');searchRoot.querySelector=selector=>selector==='input'?searchInput:null;searchButton.source=panels['exploration-panel'];searchButton.searchRoot=searchRoot;
assert(menu.open(built,event,searchButton));searchButton.hiddenResults=new Mock('div');searchButton.hiddenResults.hidden=true;events.keydown({key:'Escape',preventDefault(){},stopImmediatePropagation(){}});assert(!menu.isOpen());assert.equal(document.activeElement,searchInput,'DM search result is hidden after selection; Escape restores focus to the search input');
assert(menu.open(built,event,marker));isDM=false;overlay.children.find(x=>x.textContent==='Teleport party').onclick();assert.equal(operations.length,1);menu.close();
const {renderExploration}=await import('../client/src/exploration-map.js');const {worldLocations}=await import('../shared/map.js');
const box=new Mock(),ledger=new Mock(),detail=new Mock(),selection=new Mock(),profile={visited:['emberhaven']},found=[];
renderExploration(box,ledger,detail,profile,'emberhaven',{},null,null,null,null,null,(loc)=>found.push(loc),selection);
assert(box.find(n=>n.attrs['aria-label']==='Frostfall').length===1);assert(ledger.find(n=>n.textContent.includes(worldLocations().length+' destinations')).length);
const frost=box.find(n=>n.attrs['aria-label']==='Frostfall')[0];frost.events.click({type:'click',detail:1,preventDefault(){},stopImmediatePropagation(){}});assert.equal(found.at(-1).id,'frostfall');assert(!selection.hidden);selection.find(n=>n.tag==='button')[0].onclick({type:'click'});assert.equal(found.at(-1).id,'emberhaven');
renderExploration(box,ledger,detail,profile,'emberhaven',{},null,null,null,null,null,null,selection);
assert.equal(box.find(n=>n.attrs['aria-label']==='Frostfall').length,0);assert(selection.hidden);assert.equal(box.find(n=>n.attrs['aria-haspopup']==='menu').length,0);
const {renderCampaignAtlas}=await import('../client/src/campaign-atlas.js');
const customBox=new Mock();const world={atlas:{markers:[{id:'z',x:.5,y:.5}],routes:[]},zones:[{id:'z',name:'Dragon Keep',biome:'mediterranean',portals:[],buildings:[]}]};
renderCampaignAtlas(customBox,world,'z',null,()=>{},null,loc=>found.push(loc));customBox.find(n=>n.attrs['aria-label']==='Dragon Keep')[0].events.click({preventDefault(){},stopImmediatePropagation(){}});assert.equal(found.at(-1).id,'custom:z');
console.log('PASS DM-only atlas visibility/context actions, built-in/custom targets, disabled queue, click-off/Escape, clamped positioning and player privacy.');
assert(atlasActionItems(built,{canTownPlan:true}).some(a=>a.id==='town-plan'&&a.enabled));assert(!atlasActionItems(custom).some(a=>a.id==='town-plan'));assert(atlasActionItems(built,{canObjective:true}).some(a=>a.id==='objective'&&a.enabled));assert(atlasActionItems(custom,{canObjective:true}).some(a=>a.id==='objective'));isDM=true;assert(menu.open(built,event,marker));overlay.children.find(x=>x.textContent==='Create objective here').onclick();assert.deepEqual(operations.at(-1),['objective','frostfall']);
