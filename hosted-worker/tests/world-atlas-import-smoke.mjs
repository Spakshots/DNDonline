import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {saveWorldDraft,attachWorldDraftAtlas} from '../shared/world-draft.js';
import {proposeAtlasMarkers,atlasRoads} from '../shared/world-atlas.js';
import {compileCampaignWorld,canWalkZone} from '../shared/campaign-world.js';
import {publishCampaignWorld,customWorldLayout} from '../shared/campaign-world-session.js';
import {embeddedPdfJpeg} from '../client/src/atlas-image.js';
const source='World: My Hollow Realm\nZone: Northport | coast\nPortal: Pinewood\nZone: Pinewood | pine\nZone: Goldpeak | snow\nZone: Sun City | city';
const initial=saveWorldDraft(null,source,1).draft,id='a'.repeat(64),markers=proposeAtlasMarkers(initial.zones);
assert.equal(atlasRoads(initial.zones,markers).length,3);
assert(attachWorldDraftAtlas(initial,source,id,markers.slice(0,2)).error);
assert(attachWorldDraftAtlas(initial,source,id,markers.map(m=>({...m,x:.5,y:.5}))).error);
const draft=attachWorldDraftAtlas(initial,source,id,markers,2).draft;assert.equal(draft.atlas.markers.length,4);
const result=compileCampaignWorld(draft,3);assert(!result.error,result.error);assert.equal(result.world.zones.length,7);assert.equal(result.world.atlas.routes.length,3);
for(const road of result.world.atlas.routes){const a=result.world.zones.find(z=>z.id===road.a),b=result.world.zones.find(z=>z.id===road.b),trail=result.world.zones.find(z=>z.id===road.id);assert(trail.trail);assert(!trail.buildings.length);assert.equal(trail.portals.length,2);assert(a.portals.some(p=>p.destination===trail.id));assert(b.portals.some(p=>p.destination===trail.id));assert(!a.portals.some(p=>p.destination===b.id));assert(trail.portals.every(p=>canWalkZone(trail,p.x,p.y)));}
assert.equal(customWorldLayout(publishCampaignWorld(null,draft,{confirm:'PUBLISH',revision:result.world.revision,now:3}).world).atlas.mapId,id);
const updated=attachWorldDraftAtlas(draft,source,id,markers.map((m,i)=>({...m,x:m.x+(i===0?.01:0)})),4).draft;assert.notEqual(compileCampaignWorld(updated,3).world.revision,result.world.revision);
assert.equal(saveWorldDraft(draft,source,6).draft.atlas.mapId,id);
const jpeg=readFileSync(new URL('../client/social-card.jpg',import.meta.url));const bytes=Buffer.concat([Buffer.from('%PDF-1.4\nstream\n'),jpeg,Buffer.from('\nendstream\n%%EOF')]);assert.deepEqual(Array.from(embeddedPdfJpeg(bytes)),Array.from(jpeg));assert.equal(embeddedPdfJpeg(Buffer.from('%PDF-1.4 no image')),null);
console.log('PASS: four named locations, three actual walkable connector zones, revision-safe atlas, editable marker validation and embedded JPEG extraction.');
class Mock{constructor(tag='div'){this.tag=tag;this.attrs={};this.children=[];this.events={}}setAttribute(k,v){this.attrs[k]=v}append(...c){this.children.push(...c)}addEventListener(k,v){this.events[k]=v}find(fn){return [...(fn(this)?[this]:[]),...this.children.flatMap(c=>c.find(fn))]}}
globalThis.document={createElementNS:(_,t)=>new Mock(t)};
const {renderCampaignAtlas}=await import('../client/src/campaign-atlas.js');const box=new Mock();let selected;
assert(renderCampaignAtlas(box,result.world,result.world.start,'/api/custom-world/map/'+id,z=>selected=z.id));
assert.equal(box.find(n=>n.attrs.class==='atlas-route-glow').length,3);assert.equal(box.find(n=>n.attrs.class?.includes('atlas-marker')).length,7);assert.equal(box.find(n=>n.tag==='image').length,1);box.find(n=>n.attrs.class?.includes('atlas-current'))[0].events.click();assert.equal(selected,result.world.start);
console.log('PASS: uploaded image, three animated road overlays, seven clickable markers and current location.');
