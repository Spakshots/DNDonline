import assert from 'node:assert/strict';
import {saveWorldDraft,attachWorldDraftMap} from '../shared/world-draft.js';
import {compileCampaignWorld,canWalkZone,clearWorldPath} from '../shared/campaign-world.js';
const source='World: Azure Coast\nZone: Harbor | coast\nBuilding: The Silver Inn | inn\nBuilding: Moon Chapel | temple\nNPC: Elara | Guide | Welcome home\nPortal: Woods\nZone: Woods | jungle\nBuilding: The Waystation | shop\nPortal: Harbor\nZone: Snowpeak | snow';
const draft=saveWorldDraft(null,source,1).draft;
const first=compileCampaignWorld(draft,2);assert(!first.error,first.error);assert.equal(first.counts.zones,3);assert(first.counts.buildings>=5);assert(first.counts.npcs>=5);assert.equal(first.counts.portals,4);assert.deepEqual(first,compileCampaignWorld(draft,2));
for(const z of first.world.zones){assert(canWalkZone(z,z.spawn.x,z.spawn.y));for(const b of z.buildings){assert(canWalkZone(z,b.door.x,b.door.y));assert(!canWalkZone(z,(b.x+b.x2)/2,(b.y+b.y2)/2));assert(b.interior.furniture.length>0)}for(const n of z.npcs)assert(canWalkZone(z,n.x,n.y));for(const p of z.portals){assert(canWalkZone(z,p.x,p.y));assert(first.world.zones.find(q=>q.id===p.destination).portals.some(q=>q.destination===z.id))}}
const mapped=attachWorldDraftMap(draft,draft.zones[0].id,'a'.repeat(64),[{label:'The Silver Inn',x:.12,y:.12,x2:.22,y2:.24},{label:'Blacksmith',x:.68,y:.19,x2:.78,y2:.3}],[{x:.27,y:.34,x2:.31,y2:.61}],2).draft;const second=compileCampaignWorld(mapped,3);assert(!second.error,second.error);const harbor=second.world.zones[0];assert.equal(harbor.mapId,'a'.repeat(64));assert.equal(harbor.buildings.find(x=>x.name==='Blacksmith').kind,'shop');assert(harbor.buildings.some(x=>x.name==='Moon Chapel'&&x.generated));assert(!canWalkZone(harbor,.29,.45));assert(!clearWorldPath(harbor,{x:.23,y:.45},{x:.35,y:.45}));assert(compileCampaignWorld(saveWorldDraft(null,'Zone: A\nPortal: Missing',1).draft).error);
console.log('PASS: deterministic linked playable zones, safe doors/NPCs, map obstacles, generated buildings/interiors, authored and automatic routes, unresolved portal rejection.');
const many=saveWorldDraft(null,'World: Crowded port\nZone: Port | city\n'+Array.from({length:12},(_,i)=>'NPC: Resident '+i+' | Traveler').join('\n'),1).draft;
const packed=compileCampaignWorld(many,1);assert(!packed.error,packed.error);
const {customNpcPosition}=await import('../shared/campaign-world.js');
for(let t=1;t<120000;t+=197){const people=packed.world.zones[0].npcs.map(n=>customNpcPosition(n,packed.world,t));for(let i=0;i<people.length;i++)for(let j=i+1;j<people.length;j++)assert(Math.hypot(people[i].x-people[j].x,people[i].y-people[j].y)>=.045)}
console.log('PASS: crowded generated world NPC patrol paths stay separated over time.');
