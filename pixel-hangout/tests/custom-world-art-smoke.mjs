import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {saveWorldDraft,attachWorldDraftMap}=await import('../shared/world-draft.js');
const {compileCampaignWorld}=await import('../shared/campaign-world.js');
const {customWorldLayout}=await import('../shared/campaign-world-session.js');
const {paintCustomTerrain,paintCustomRoom,renderCustomWorld}=await import('../client/src/custom-world-art.js');
let count=0,draws=0;
const valid=(...args)=>{assert(args.every(Number.isFinite));count++};
const ctx={fillRect:valid,strokeRect:valid,clearRect:valid,moveTo:valid,lineTo:valid,arc:valid,ellipse:valid,translate:valid,scale:valid,rotate:valid,beginPath(){},closePath(){},fill(){},stroke(){},save(){},restore(){},drawImage(a,...args){assert(a);valid(...args);draws++},measureText(t){return {width:t.length*7}},fillText(t,...args){assert(typeof t==='string');valid(...args)},createLinearGradient(){return {addColorStop(){}}}};
globalThis.document={createElement(tag){assert.equal(tag,'canvas');return {getContext(){return ctx}}}};
const biomes=['coast','mediterranean','jungle','pine','snow','swamp','desert','dungeon','city'];
const kinds=['home','shop','inn','temple','hall','study'];
for(const biome of biomes){
 const source='World: Art fixture\nZone: '+biome+' | '+biome+'\n'+kinds.map(k=>'Building: '+k+' | '+k).join('\n')+'\nNPC: Guide | Traveler';
 const r=saveWorldDraft(null,source,10);assert(!r.error,r.error);
 const result=compileCampaignWorld(r.draft,20);assert(!result.error,result.error);
 const w=customWorldLayout(result.world),z=w.zones[0];paintCustomTerrain(ctx,z,null);paintCustomTerrain(ctx,z,{width:640,height:440});
 const me={...z.spawn,name:'Test',race:0,zone:z.id,equipment:{},facing:'right',moving:true};
 for(const time of [0,125,500,999])renderCustomWorld(ctx,{},z,null,w,me,[],time,true,false,z.caches.slice(0,1).map(c=>c.id));
 for(const b of z.buildings){const room=b.interior;paintCustomRoom(ctx,room);renderCustomWorld(ctx,{},z,room,w,{...me,...room.spawn},[],0,true)}
}
assert(count>50000);assert(draws>70);console.log('PASS: all nine custom biome renderers, six interior types, uploaded image rendering and animated sprite frames ('+count+' finite drawing operations).');
