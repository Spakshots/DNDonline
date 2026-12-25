import {atlasGraphEdges,edgeKey,anchorAtlasRoute} from './atlas-route-geometry.js';
import {paintVistaPostcard} from './outdoor-vista-art.js';
import {bindAtlasSearch} from './atlas-search.js';
import {atlasFootprint,atlasLabel,labelWidth,packAtlas,atlasTransform} from './atlas-layout.js';
import {renderLocalTownPlan} from './local-town-plan.js';
import {journeyGuide} from './journey-directions.js';
import {knownActivityEntries} from './atlas-activities.js';
import {naturalistEntries,NATURALIST_SPECIES} from '/shared/wildlife.js';
import {monumentEntries} from '/shared/monument-lore.js';
import {scenicRegister} from './atlas-vistas.js';
import {LAND_RIDES,journeyStamps,PASSPORT_STAMP_XP,PASSPORT_COMPLETE_XP} from '/shared/land-transport.js';
import {REGIONS,ROUTES,FERRIES,CAVERNS,ELEVATED,RUINS,DISTRICTS,trailId,zoneInfo,worldLocations,interactions,itineraryInteractions} from '/shared/map.js';
import {renderKnownServices,serviceSummary} from './atlas-services.js';
import {knownLocationRoute,routeStepSummary} from './atlas-waypoint.js';
import {questDirections} from '/shared/quest-directions.js';
import {bindAtlasContext,atlasActionsButton} from './atlas-context.js';
const NS='http://www.w3.org/2000/svg';
const points={emberhaven:[344,389],verdant:[337,119],frostfall:[625,112],sunstone:[620,335],moonfen:[113,254],juniper:[235,52],highspire:[867,135],lanternrest:[864,330],gullrock:[155,431],lanternterrace:[605,-32],skywatch:[690,-145]};
const biome={cave:'#8ec8cd',coast:'#8ecbb9',jungle:'#a5c879',desert:'#e8bd75',snow:'#dfebef',swamp:'#b9a2cd',pine:'#a2c699',mediterranean:'#d0cc90',interior:'#e0c998',city:'#dfbc83',dungeon:'#a9a9ba'};
const landscapeNames={emberhaven:'Harbor & lighthouse',verdant:'Canopy temple',frostfall:'Snowbound watchtower',sunstone:'Palace of Dawn',moonfen:'Moonlit witch tower',juniper:'Woodland cottages',highspire:'Walled capital and citadel',lanternrest:'Inn and trading stop',gullrock:'Island lighthouse and harbor',lanternterrace:'Lantern-lit mountain stopping point',skywatch:'Observatory above the clouds','district:crown-arcade':'Capital craftsmen and festival court','district:frostglass-lake':'Frozen glacial tarn and ice fishing','district:steamveil-baths':'Geothermal baths and sheltered terraces','district:cinderfall-forge':'Volcanic gorge and master smithy','district:moonroot-grove':'Ancient ring of spring runestones','district:rootheart-sanctum':'Secret hollow within the living tree','ruin:sun-labyrinth':'Sandstone necropolis','ruin:sun-chamber':'Hidden solar reliquary','canopy:verdant-bridges':'Footbridges over the forest crown','cave:tidal-grotto':'Submerged sea chamber and smuggler hideaway','cave:crystal-vein':'Underground crystal chamber','ferry:gullrock':'Silver Tern channel crossing'};
function svg(tag,attrs={},text=''){const node=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));if(text)node.textContent=text;return node}
const path=(d,fill,stroke='#253b31',extra={})=>svg('path',{d,fill,stroke,'stroke-width':1.25,'stroke-linejoin':'round','stroke-linecap':'round',...extra});
const rect=(x,y,w,h,fill,extra={})=>svg('rect',{x,y,width:w,height:h,fill,...extra});
const circle=(cx,cy,r,fill,extra={})=>svg('circle',{cx,cy,r,fill,...extra});
function seed(value){let n=2166136261;for(const c of value)n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;return()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
function ornament(parent,type,x,y,s=1,opacity=1){const g=svg('g',{transform:'translate('+x+' '+y+') scale('+s+')',opacity,'aria-hidden':'true'});
 if(type==='pine'){g.append(path('M0 -23L-9 -9H-5L-13 1H-7L-16 12H16L7 1H13L5 -9H9Z','#436a4d','#243b32'),path('M0 -23L0 12H16L7 1H13L5 -9H9Z','#617e55','none'),rect(-2,12,4,5,'#a48a60'));if(s>.75)g.append(path('M0 -23L-7 -12L0 -14L7 -12Z','#dfdec2','none',{opacity:.65}))}
 else if(type==='palm'){g.append(path('M-2 13Q3 -1 0 -12L4 -12Q7 0 2 14Z','#b89b64','#3d5840'),path('M2 -12Q-10 -21 -18 -10Q-6 -14 1 -9Q-14 -11 -13 1Q-7 -4 2 -9Q8 -20 21 -13Q10 -13 4 -8Q18 -5 15 4Q10 -3 3 -8Q2 -23 -5 -22Z','#6c9561','#344f3c'))}
 else if(type==='oak'){g.append(rect(-2,3,4,11,'#a28b5e'),path('M-11 6Q-20 1 -10 -9Q-10 -19 1 -15Q11 -20 13 -8Q22 -2 13 7Q4 12 -11 6Z','#487859','#2a493c'),path('M-11 -3Q-4 -16 7 -10L10 -2Q0 3 -11 -3Z','#779467','none'))}
 else if(type==='reeds'){g.append(path('M-12 9Q-13 -4 -17 -8M-6 10Q-8 -5 -2 -13M1 9Q1 -9 5 -15M9 9Q9 -3 14 -6M-14 9H15','none','#779563',{'stroke-width':2}),circle(-17,-8,2,'#c2ae70'),circle(-2,-13,2,'#c2ae70'),circle(5,-15,1.5,'#c2ae70'))}
 else if(type==='fern'){g.append(path('M0 10Q-3 -3 -11 -13M0 10Q5 -4 13 -11M0 10V-15M-9 -9L-15 -8M-6 -3L-14 -1M5 -1L13 2M9 -7L16 -7M0 -10L-6 -13M0 -5L6 -8','none','#83a26e',{'stroke-width':1.9}))}
 else if(type==='rock'){g.append(path('M-16 8L-9 -8 1 -13 13 -6 17 8Z','#768377','#344a3e'),path('M-9 -8L1 -13 13 -6 4 -4Z','#b1b697','none'))}
 else if(type==='dune'){g.append(path('M-23 7Q-5 -14 9 -3Q17 1 23 7M-12 8Q1 -3 11 3','none','#c2a46d',{'stroke-width':2}))}
 else if(type==='mountain'){g.append(path('M-30 18L-9 -26 3 -6 15 -19 36 18Z','#6d8587','#304d4a'),path('M-9 -26L3 -6 15 -19 23 -4 16 -5 13 -1 6 -5 -1 -2 -5 -12 -12 -8 -18 -7Z','#dde6d3','#9ab3ab'),path('M-30 18L-9 -26 -12 -8 -18 -7 -7 -3 -2 18Z','#91a596','none',{opacity:.5}))}
 parent.append(g)
}
function settlement(id,color){const g=svg('g',{'stroke-linejoin':'round','stroke-linecap':'round','aria-hidden':'true'});
 g.append(svg('ellipse',{cx:0,cy:17,rx:25,ry:7,fill:'#14291f',opacity:.65}));
 if(id==='emberhaven'||id==='coast'){
  g.append(path('M-23 14H24L22 19H-23Z','#51949b','#193b37'),path('M-11 12V-11H-3V12Z','#e5c69c','#413f36'),rect(-11,-3,8,5,'#b9634c'),path('M-14 -11L-7 -19 0 -11Z','#b65e47','#463a2c'),rect(-10,-13,6,3,'#eed88b'),path('M3 8L12 12 23 8 20 14H8Z','#a76d48','#413b2c'),path('M13 -15V8M13 -15L22 3H13Z','#ecdfba','#524531'),path('M12 -12L5 5H12Z','#c5a271','#524531'),path('M-25 13H-16M1 17H9M15 19H25','none','#c9e2be',{'stroke-width':1.3}));
 }else if(id==='verdant'||id==='jungle'){
  g.append(path('M-22 15H22V10H17V4H12V-2H7V-10H-7V-2H-12V4H-17V10H-22Z','#b4b27e','#3c4f36'),path('M-7 -10H7V-16H-7Z','#ded39c','#3c4f36'),path('M-4 15V1H4V15Z','#465843','#364738'),path('M-13 8H-7M7 8H13M-17 12H-6M6 12H17','none','#e0c894'),path('M-22 10L-26 -8 -19 -13 -15 -7M21 10L26 -8 18 -14 13 -7','none','#709763',{'stroke-width':4}),circle(-21,-10,4,'#6eac6b'),circle(21,-11,4,'#82a969'));
 }else if(id==='frostfall'||id==='snow'||id==='pine'){
  g.append(path('M-28 12L-16 -13 -5 12M3 12L15 -14 29 12Z','#829fa5','#344e4c'),path('M-16 -13L-22 0 -16 -3 -10 0Z M15 -14L8 1 15 -4 22 1Z','#f1edda','#9daeb0'),rect(-7,-8,14,23,'#758c91',{stroke:'#3c5356'}),path('M-10 -8L0 -23 10 -8Z','#cedcdb','#3b5355'),rect(-2,-3,4,7,'#e9cd88'),rect(-3,8,6,7,'#34454a'),path('M-8 15H8M-26 14H26','none','#e3e6cf',{'stroke-width':2}));
 }else if(id==='sunstone'||id==='desert'){
  g.append(circle(19,-22,6,'#e7bd68',{stroke:'#937747','stroke-width':1}),path('M19-31V-29M19-15V-13M10-22H12M26-22H28M13-28L15-26M23-18L25-16M25-28L23-26M13-16L15-18','none','#f0d18c',{'stroke-width':1.2}),path('M-23 15V-2H-15V15M15 15V-2H23V15Z','#d4ab6c','#715e3e'),path('M-25 -2L-19 -11 -13 -2Z M13 -2L19 -11 25 -2Z','#ddad58','#8c6840'),rect(-12,-2,24,17,'#c79b5f',{stroke:'#715e3e'}),path('M-14 -2Q-12 -16 0 -19Q12 -16 14 -2Z','#e6c77f','#8e7447'),path('M-4 15V6Q0 0 4 6V15Z','#725b3b','#715e3e'),rect(-9,3,3,5,'#e9db9b'),rect(6,3,3,5,'#e9db9b'),path('M-28 16H28','none','#e3c481',{'stroke-width':2}));
 }else if(id==='moonfen'||id==='swamp'){
  g.append(path('M-24 13H25L20 17H-20Z','#536c64','#2c4d43'),path('M-9 13V-3H9V13Z','#907990','#3d4140'),path('M-11 -3L-2 -21 12 -3Z','#61566c','#303b39'),rect(-3,0,6,6,'#f0cd81'),rect(-2,8,4,5,'#3b4b45'),path('M20 -22A9 9 0 1 0 25 -6A7 7 0 0 1 20 -22Z','#f4dea5','none'),path('M-24 14Q-28 4 -25 -2M-19 14L-18 3M18 14L20 6M24 14L27 3','none','#95ab71',{'stroke-width':2}));
 }else if(id==='lanternterrace'){
  g.append(path('M-31 16L-17-10 0 16M3 16L17-10 31 16Z','#80918b','#3e5246'),path('M-17-10L-24 3 -17 0 -10 3Z M17-10L11 0 17-3 24 3Z','#cdd9c7','#6c837a'),path('M-10 15V-1L0-11 10-1V15Z','#ad9368','#4a483c'),path('M-13-1L0-14 13-1Z','#a86b47','#594438'),rect(-4,5,8,10,'#3a4e40'),path('M20 15V-7H24V-3','none','#b4a37b',{'stroke-width':2}),rect(21,-3,7,8,'#ffe099',{stroke:'#786849'}));
 }else if(id==='skywatch'){
  g.append(path('M-35 16L-18-20 -5 4 5-14 17 2 24-11 39 16Z','#8faaa9','#3e5755'),path('M-18-20L-25-6 -18-10 -11-6Z M5-14L-1-4 5-7 11-4Z','#e9efda','#aebfaf'),path('M-8 16V-3H10V16Z','#c7c5ae','#536365'),path('M-11-3Q0-20 13-3Z','#8b969b','#54696e'),path('M0-12L8-19 11-16 3-10Z','#dcba80','#5e6254'),rect(-3,6,7,10,'#52645b'));
 }else if(id==='district:moonroot-grove'){
  g.append(circle(0,4,18,'#7b925e',{stroke:'#516548'}),circle(0,4,10,'#9fa66d',{stroke:'#c4c795'}),path('M-19-3L-15-13 -11-3V5H-19Z M11-3L15-13 19-3V5H11Z M-4 10L0 2 4 10V17H-4Z','#a6af97','#4f6254'),circle(0,4,2.7,'#ffe9a4'));
 }else if(id==='district:rootheart-sanctum'){
  g.append(path('M-21 17L-12 1 -15-16 -4-20 4-13 11-21 17-14 14 1 22 17Z','#7f624c','#4b4638'),path('M-8 17V4Q0-7 8 4V17Z','#293f31','#50543b'),path('M-17-11L-5-6M9-11L18-6','none','#a19b61',{'stroke-width':3}),circle(0,9,3,'#edcf7e'));
 }else if(id==='district:cinderfall-forge'){
  g.append(path('M-29 16L-22-2 -13-18 -5-11 4-23 16-9 29 16Z','#615157','#423638'),path('M-9 16L1 3 -3-2 5-12 13-4 8 5 19 16Z','#d77742','#593c35'),path('M-20 7H-9V16H-20Z','#96816a','#493d3c'),path('M-22 7L-15-1 -7 7Z','#423638','#8a6250'),path('M14-7L20-16 24-6','none','#d5aa69',{'stroke-width':2}));
 }else if(id==='district:steamveil-baths'){
  g.append(path('M-29 12Q-26 -3 -15 -5T0 4Q8 -4 17 -5T29 11L24 18H-24Z','#77a5a2','#577a76'),path('M-22 9Q-12 3 -6 8M5 9Q18 3 24 8','none','#c9e1cc',{'stroke-width':2}),path('M-14-7Q-23-13 -15-18M0-6Q-7-13 0-22M13-7Q7-16 14-20','none','#d5e1d7',{'stroke-width':2.5}),rect(-3,5,6,12,'#d1c39d',{stroke:'#6a7469'}),circle(0,-5,4,'#f1cd79'));
 }else if(id==='district:frostglass-lake'){
  g.append(path('M-29 9L-21-6 -2-13 21-9 29 7 16 17H-20Z','#9bc6cf','#507b8c'),path('M-23 7L-10 3 1 8 12-2 25 6M1 8L6 14','none','#d9e9dd',{'stroke-width':1.5}),path('M-22-5L-13-21 -6-5Z','#dae6df','#7d9c9e'),rect(-21,-5,14,8,'#8c7e66'),path('M12 5H23','none','#20485d',{'stroke-width':3}),path('M11 3L19-10 25-7','none','#bda87d',{'stroke-width':2}));
 }else if(id==='district:crown-arcade'){
  g.append(path('M-28 16H28V-5H-28Z','#bcb19a','#59635a'),path('M-30-5L-25-18H25L30-5Z','#8c5d73','#423c40'),path('M-22-16L-25-5M-9-17L-11-5M5-17L6-5M18-17L22-5','none','#e8ceac',{'stroke-width':5}),path('M-22 16V0M0 16V0M22 16V0','none','#625244',{'stroke-width':3}),rect(-16,5,12,6,'#d4ad76'),rect(4,5,12,6,'#86a3a6'));
 }else if(id==='ruin:sun-labyrinth'){
  g.append(path('M-28 16H28V8H20V1H12V-6H5V-14H-5V-6H-12V1H-20V8H-28Z','#ca9f68','#795a3e'),path('M-19 13H-7V4H7V13H20M-3-10H3','none','#f5dca3',{'stroke-width':3}),rect(-4,8,8,8,'#54432f'));
 }else if(id==='ruin:sun-chamber'){
  // The sun is deliberately separate from its pedestal: symmetric rays,
  // an opaque recessed shrine silhouette, and no road showing through it.
  g.append(path('M-24 19V13H-16V8H-10V2H10V8H16V13H24V19Z','#826341','#473b2c'),path('M-24 19H24M-16 13H16','none','#caab6e',{'stroke-width':1.5}),path('M-5 18V13Q0 8 5 13V18Z','#463827','#5f492e'));
  const sx=0,sy=-10;g.append(circle(sx,sy,12,'#e6b760',{stroke:'#806245','stroke-width':1.5}),circle(sx-2,sy-2,8,'#f2cf85',{opacity:.75}));
  for(let i=0;i<8;i++){const a=i*Math.PI/4,x=Math.cos(a),y=Math.sin(a);g.append(path('M'+(sx+x*14).toFixed(2)+' '+(sy+y*14).toFixed(2)+'L'+(sx+x*18).toFixed(2)+' '+(sy+y*18).toFixed(2),'none','#e4cb83',{'stroke-width':2.2,'stroke-linecap':'round'}))}
 }else if(id==='canopy:verdant-bridges'){
  g.append(path('M-21 16V-7M21 16V-7','none','#be9164',{'stroke-width':4}),circle(-21,-10,11,'#649a61',{stroke:'#315f46'}),circle(21,-10,11,'#73a96b',{stroke:'#315f46'}),path('M-21-3Q0 14 21-3L21 4Q0 21-21 4Z','#b28b59','#513d30'),path('M-21-10Q0 7 21-10M-14-6V8M-7-2V11M0 1V13M7-2V11M14-6V8','none','#e6c58f',{'stroke-width':1.5}));
 }else if(id==='cave:tidal-grotto'){
  g.append(path('M-29 13L-22-3 -11-15 7-18 20-8 29 13Z','#899b9b','#3a5659'),path('M-14 13V2Q0-13 14 2V13Z','#173a43','#33555b'),path('M-24 15Q-12 11 0 15T24 15M-18 20Q-8 16 2 20T20 20','none','#a9d5ca',{'stroke-width':2}),rect(10,1,5,7,'#ecc78a',{stroke:'#4d5850'}));
 }else if(id==='cave:crystal-vein'){
  g.append(path('M-27 16L-18-5 -8-13 6-12 20-3 27 16Z','#6a7c77','#46544f'),path('M-11 16V4Q0-9 11 4V16Z','#20342f','#344743'),path('M-22 6L-19-7 -14 4 -17 12Z M13 9L19-5 22 9Z','#a7e0d2','#5c9b94'),path('M-19-7L-17 9M19-5L18 8','none','#e6f0d8'));
 }else if(id==='gullrock'){
  g.append(path('M-30 14Q0-4 30 14L24 20H-24Z','#bba26e','#465e48'),path('M-7 8V-12H3V8Z','#ded1b4','#565747'),rect(-7,-4,10,4,'#a65b4c'),path('M-11-12L-2-21 7-12Z','#a45f4a','#53463a'),rect(-5,-14,6,3,'#f8df8f'),path('M13 10V0L21-6 29 0V10Z','#b18e65','#55463c'));
 }else if(id.startsWith('ferry:')){
  g.append(path('M-25 8H25L18 16H-18Z','#bd955d','#433f34'),path('M0-19V9M0-18L17 3H0Z','#f3dfb4','#65533d'),path('M-2-15L-18 3H-2Z','#cea978','#65533d'),path('M-27 17H-12M0 19H14M18 17H28','none','#a0c9ba',{'stroke-width':2}));
 }else if(id==='highspire'){
  g.append(path('M-33 16V-1H-25V-11H-18V-1H-10V-16H-5V-23H5V-16H10V-1H18V-11H25V-1H33V16Z','#c0b28e','#4b5448'),path('M-27 -11L-22 -18 -16 -11M-12 -16L0 -30 12 -16M16 -11L22 -18 27 -11Z','#846671','#433c41'),path('M-7 16V4Q0-4 7 4V16Z','#334c3e','#503d32'),rect(-24,3,5,6,'#eed6a0'),rect(20,3,5,6,'#eed6a0'),rect(-2,-13,4,7,'#f0d794'));
 }else if(id==='juniper'){
  g.append(path('M-23 15V3L-15-5 -7 3V15M-2 15V-1L7-10 16-1V15Z','#bf9f72','#4a5840'),path('M-26 3L-15-8 -4 3M-5-1L7-13 19-1Z','#746e56','#43503f'),rect(-18,7,5,8,'#2d4938'),rect(4,6,5,9,'#2d4938'),path('M22-20L12-2H17L9 10H35L27-2H31Z','#547c54','#344b39'));
 }else if(id==='lanternrest'){
  g.append(path('M-22 15V-3L-10-13 2-3V15Z','#c5a16d','#594738'),path('M-25-3L-10-16 5-3Z','#a96745','#594738'),rect(-14,5,8,10,'#3c5141'),rect(-4,1,4,5,'#f6d88c'),path('M6 15V3H20V15Z','#92734e','#4c4435'),path('M4 3L13-4 22 3Z','#ae8254','#4c4435'),path('M24 15V-12H29V-8','none','#c4ac7f',{'stroke-width':2}),rect(25,-8,8,9,'#ebbf62',{stroke:'#645135'}));
 }else if(id==='mediterranean'||id==='city'){
  g.append(path('M-22 15V-4L-16 -10 -10 -4V15M10 15V-4L16 -10 22 -4V15 M-11 15V-7H11V15Z','#d4bd88','#465744'),path('M-14 -7L0 -17 14 -7Z','#b87a54','#5b5540'),rect(-3,6,6,9,'#365345'),rect(-18,0,4,5,'#e6d28a'),rect(14,0,4,5,'#e6d28a'));
 }else{
  g.append(path('M-24 15L-14 -10 0 -18 14 -10 24 15Z','#807e89','#3d4a42'),path('M-10 15V0Q0 -12 10 0V15Z','#253a34','#424f45'),path('M-20 6H-12M12 6H20M-4 -11H4','none','#c5bd88'))}
 g.append(path('M-26 21H26','none',color,{'stroke-width':1.2,opacity:.8}));return g
}
function terrain(map,dm=false){const defs=svg('defs'),clip=svg('clipPath',{id:'atlas-terrain-clip'});clip.append(rect(7,-193,946,686,'#fff'));defs.append(clip);map.append(defs);const layer=svg('g',{'aria-hidden':'true','clip-path':'url(#atlas-terrain-clip)'}),rng=seed('DnDonline atlas terrain 2026');
 layer.append(rect(7,-193,946,686,'#203d32',{stroke:'#cabb7d','stroke-width':1.8}));
 // Broad geographic washes and etched outlines, never reveal undiscovered settlements.
 layer.append(path('M16 -178H945V476H16Z','#314f3d','none'),path('M16-178H945V15Q770 87 625 48Q490 18 384-8Q218-38 16-24Z','#607b73','#9caf9f',{opacity:.72}),path('M402-178H945V-28Q817 17 700-12T482-52Z','#8b9e93','#b3c4b1',{opacity:.64}),path('M15 345Q85 346 138 392T266 426Q352 453 400 488H15Z','#28585a','#73978a',{'stroke-width':1.7}),path('M105 420Q145 399 190 422Q214 438 188 452Q149 463 101 447Z','#777e59','#a6ad83'),path('M15 350Q94 355 133 391T270 431Q351 456 401 488','none','#b0ae75',{'stroke-width':2.8}),path('M505 475Q509 386 559 321Q613 261 746 273V475Z','#80704a','#aa9363',{opacity:.58}),path('M449 17H747V193Q665 221 618 182T477 108Z','#6d8580','#afc3ad',{opacity:.57}),path('M17 108Q61 103 112 117T183 237Q184 313 132 332T17 324Z','#41554a','#859a70',{opacity:.8}),path('M195 16H478Q493 105 444 150T343 207Q244 221 185 174T195 16Z','#3e6046','#6b8b53',{opacity:.9}),path('M747 17H945V192Q917 220 862 208T747 192Z','#647b68','#98a983',{opacity:.79}),path('M747 290Q805 255 849 272T945 314V476H747Z','#74694b','#a99b69',{opacity:.66}));
 // River, estuary, lakes and contour lines.
 layer.append(path('M410 17Q442 72 402 112T381 205Q398 238 350 276T263 347Q241 381 208 419','none','#96b8a0',{'stroke-width':5,opacity:.56}),path('M410 17Q442 72 402 112T381 205Q398 238 350 276T263 347Q241 381 208 419','none','#397477',{'stroke-width':3.2}),path('M70 186Q97 175 126 188Q154 210 111 229Q74 229 70 186Z','#40716e','#799b82'),path('M549 344Q569 327 588 339Q610 356 575 367Q553 364 549 344Z','#56938a','#b7aa73'));
 for(let i=0;i<18;i++){const x=27+(i*36)%710,y=28+(i*61)%451;layer.append(path('M'+x+' '+y+'q9 -4 18 0t18 0','none','#99a17c',{'stroke-width':.8,opacity:.16}))}
 function cluster(type,cx,cy,n,spreadX,spreadY,scale=.85){for(let i=0;i<n;i++){const x=cx+(rng()-.5)*spreadX,y=cy+(rng()-.5)*spreadY;ornament(layer,type,x,y,scale*(.65+rng()*.45),.69+rng()*.2)}}
 cluster('oak',245,183,16,105,90);cluster('palm',286,72,9,160,70);cluster('fern',385,159,18,180,72,.7);cluster('pine',520,75,10,150,85);cluster('mountain',638,53,5,180,48,1.25);cluster('pine',666,167,9,125,60,.85);cluster('oak',463,275,13,125,120);cluster('reeds',78,266,15,125,165);cluster('fern',138,143,7,95,72,.75);cluster('dune',665,329,13,132,116,1);cluster('rock',566,279,8,76,95,.7);cluster('palm',568,371,5,50,55,.75);cluster('oak',250,322,10,110,58,.8);cluster('pine',820,66,13,178,91,.8);cluster('mountain',894,38,3,100,45,.9);cluster('oak',790,208,11,95,100,.85);cluster('dune',874,409,10,118,80,.9);cluster('rock',777,345,9,66,116,.8);cluster('oak',908,240,7,80,85,.85);cluster('mountain',661,-125,8,260,62,1.3);cluster('mountain',848,-76,5,150,75,1.05);cluster('pine',439,-66,19,180,100,.86);cluster('pine',595,17,8,130,40,.8);cluster('rock',750,-38,8,145,90,.85);cluster('oak',220,-80,14,255,95,.85);
 for(let i=0;i<15;i++){const x=25+(i*33)%240,y=383+(i*17)%92;layer.append(path('M'+x+' '+y+'q7 -2 14 0t14 0','none','#95c4b0',{opacity:.48,'stroke-width':1,class:'atlas-water-ripple'}))}
 // Warm inked compass and small corner detail.
 const compass=svg('g',{transform:'translate(58 -140)'});compass.append(circle(0,0,25,'#203c32',{stroke:'#cebc84','stroke-width':1.3}),circle(0,0,20,'none',{stroke:'#8a9878','stroke-width':.6}),path('M0 -21L5 -4 0 21 -5 4Z M-21 0L-4 -5 21 0 4 5Z','#dac38d','#52604c'),path('M0 -21L5 -4 0 0Z','#fff0b8','none'),svg('text',{x:0,y:-27,'text-anchor':'middle',fill:'#dcc991','font-size':10,'font-weight':700},'N'));layer.append(compass);
 layer.append(svg('text',{x:937,y:482,'text-anchor':'end',fill:'#bfcaac','font-size':9,opacity:.8},dm?'DM atlas · all destinations':'Unexplored regions remain hidden'));map.append(layer)
}
const middle=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const quadratic=(a,c,b,t)=>[(1-t)**2*a[0]+2*(1-t)*t*c[0]+t*t*b[0],(1-t)**2*a[1]+2*(1-t)*t*c[1]+t*t*b[1]];
const curve=(a,b,c,t0,t1)=>{const s=quadratic(a,c,b,t0),e=quadratic(a,c,b,t1),m=quadratic(a,c,b,(t0+t1)/2),control=[2*m[0]-.5*(s[0]+e[0]),2*m[1]-.5*(s[1]+e[1])];return {start:s,control,end:e}};
function road(map,d,color='#ddc38a',tracked=false,from='',to=''){map.append(path(d,'none','#132c25',{'stroke-width':8,opacity:.82}),path(d,'none','#907d58',{'stroke-width':4.7,opacity:.9}),path(d,'none',color,{'stroke-width':tracked?4:2.2,'stroke-dasharray':tracked?'7 6':'5 9',class:'atlas-route-glow','data-from':from,'data-to':to,'stroke-linecap':'round',...(tracked?{'data-tracked':'true',stroke:'#ffe8a0'}:{})}))}
function marker(map,id,name,town,xy,active,color,select,description,townIcon=id,onContext=null){const g=svg('g',{tabindex:0,role:'button','aria-label':name,class:'atlas-marker'+(active?' atlas-current':''),'data-location':id,transform:atlasTransform(xy)});g.append(svg('title',{},name));
 if(active)g.append(circle(0,0,town?31:13,'none',{stroke:'#f8d88e','stroke-width':2.3,class:'atlas-here-ring'}),circle(0,0,town?35:17,'none',{stroke:'#ffeca8','stroke-width':1.2,opacity:.58,class:'atlas-here-pulse'}));
 if(town){g.append(settlement(townIcon,color));const title=atlasLabel(name),w=labelWidth(title,12,62);g.append(rect(-w/2,27,w,20,'#172e27',{rx:6,stroke:'#a5a07966','stroke-width':.8}),svg('text',{x:0,y:41,'text-anchor':'middle',fill:'#f7e5bb','font-size':12,'font-weight':700,textLength:Math.min(w-12,Array.from(title).length*7.5),lengthAdjust:'spacingAndGlyphs'},title));if(active)g.append(svg('text',{x:0,y:57,'text-anchor':'middle',fill:'#fcdf88','font-size':9,'font-weight':700},'YOU ARE HERE'))}
 else{g.append(circle(0,0,7,'#17392e',{stroke:color,'stroke-width':2}),circle(0,0,3.3,color));if(active)g.append(svg('text',{x:0,y:-10,'text-anchor':'middle',fill:'#ffe2a1','font-size':9,'font-weight':700},'HERE'))}
 const location={id,label:name};const choose=()=>select(name,description,active,location);if(!bindAtlasContext(g,location,onContext)){g.addEventListener('click',choose);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose()}})};map.append(g);return g
}
export function renderExploration(container,ledger,detail,profile,current,renamed={},quest=null,directory=null,serviceActions=null,onPin=null,pinned=null,dmContext=null,dmSelection=null,localPosition=null,searchRoot=null,requestedTown=null,onTownPlan=null){
 const here=zoneInfo(current)?.parent||current,discovered=new Set([...(profile?.visited||[]),...(profile?.seenLocations||[]),profile?.zone,current,here].filter(id=>typeof id==='string'&&zoneInfo(id)));
 const visible=dmContext?new Set(worldLocations().map(v=>v.id)):discovered;const tracked=pinned?knownLocationRoute(profile,current,pinned,renamed):null,pathNodes=tracked?.path||[],onRoute=(a,b)=>pathNodes.some((id,i)=>i>0&&((pathNodes[i-1]===a&&id===b)||(pathNodes[i-1]===b&&id===a)));const map=svg('svg',{viewBox:'0 -200 960 700',role:'group','aria-label':dmContext?'Illustrated DM atlas of all locations':'Illustrated atlas of discovered locations',class:'world-atlas'});terrain(map,!!dmContext);
 const label=id=>renamed[id]||zoneInfo(id)?.name||id,positions={...points},routeLabels=[],roads=new Map(),rideEdges=[],queueRoad=(from,to,shape,color,tracked)=>roads.set(edgeKey(from,to),{from,to,shape,color,tracked}),offsets=[[-22,8],[8,31],[-43,8],[1,-34],[33,0],[-17,-31],[-12,-4],[8,-35],[25,90],[32,-5],[-30,-8],[32,-12]],nodes=new Map();
 ROUTES.forEach((r,route)=>{const [from,,to]=r,sections=r[6].length;const a=points[from],b=points[to],m=middle(a,b),control=[m[0]+offsets[route][0],m[1]+offsets[route][1]],chain=[from];for(let i=0;i<sections;i++){const id=trailId(route,i);positions[id]=quadratic(a,control,b,(i+1)/(sections+1));chain.push(id)}chain.push(to);
  for(let i=1;i<chain.length;i++)if(visible.has(chain[i-1])&&visible.has(chain[i]))queueRoad(chain[i-1],chain[i],curve(a,b,control,(i-1)/(chain.length-1),i/(chain.length-1)),biome[zoneInfo(chain[i])?.biome]||'#e3c894',onRoute(chain[i-1],chain[i]));
  if(chain.every(id=>visible.has(id))){const p=quadratic(a,control,b,.5),name=ROUTES[route][4]+' · '+sections+' '+(sections===1?'stretch':'stretches');const shift=({5:[-25,15],6:[55,-28],9:[-56,-13],10:[-88,3],11:[-78,3]})[route]||[0,-13];routeLabels.push({id:'route-label:'+route,x:p[0]+shift[0],y:p[1]+shift[1],name})}});
 for(const ferry of Object.values(FERRIES)){const a=points[ferry.from],b=points[ferry.to],mid=middle(a,b),c=[mid[0],mid[1]-18],id=ferry.id;positions[id]=quadratic(a,c,b,.5);for(const [from,to,t0,t1] of [[ferry.from,id,0,.5],[id,ferry.to,.5,1]])if(visible.has(from)&&visible.has(to))queueRoad(from,to,curve(a,b,c,t0,t1),'#a6d7ca',onRoute(from,to))}
 // Alternate land journeys connect only already-visible endpoints. They
 // have a separate colored dotted line so ordinary walking paths stay legible.
 const landRides=Object.values(LAND_RIDES).filter(r=>r.id.endsWith(':0'));
 const ridgeRide={...LAND_RIDES['ride:sled:1'],origin:{zone:'trail:3:3',name:'Frostpine Ridge'},name:'Frostwind Dog Sled · Ridge boarding',ridgeBoarding:true};
 for(const r of [...landRides,ridgeRide]){const a=positions[r.origin.zone],b=positions[r.dest.zone];if(!a||!b||!visible.has(r.origin.zone)||!visible.has(r.dest.zone))continue;
  const m=middle(a,b),c=[m[0]+(r.transport==='sled'?24:r.transport==='gondola'?-32:r.transport==='sailcart'?33:r.transport==='minecart'?-35:6),m[1]+(r.transport==='sled'?-32:r.transport==='gondola'?-45:r.transport==='sailcart'?-28:r.transport==='minecart'?30:30)],shape=curve(a,b,c,0,1),color=r.transport==='sled'?'#b4deeb':r.transport==='punt'?'#79d4b3':r.transport==='gondola'?'#d1bdf2':r.transport==='sailcart'?'#f7db8f':r.transport==='minecart'?'#83bed5':'#edb56c',g=svg('g',{'aria-label':r.name,class:'atlas-transport-route',role:'button',tabindex:0});
  rideEdges.push({from:r.origin.zone,to:r.dest.zone,shape,color,g,r})
 }
 for(const cave of Object.values(CAVERNS)){const parent=cave.ends[0].destination,a=positions[parent],b=cave.caveStyle==='tidal'?[a[0]-83,a[1]-70]:[a[0]+125,a[1]-20],control=cave.caveStyle==='tidal'?[a[0]-70,a[1]-20]:[a[0]+66,a[1]+8];positions[cave.id]=b;if(visible.has(parent)&&visible.has(cave.id))queueRoad(parent,cave.id,curve(a,b,control,0,1),'#b5e4d4',onRoute(parent,cave.id))}
 for(const z of Object.values(ELEVATED)){const a=positions.verdant,b=positions['trail:5:2'],p=[a[0]-96,a[1]+36];positions[z.id]=p;for(const start of ['verdant','trail:5:2'])if(visible.has(start)&&visible.has(z.id)){const from=positions[start];queueRoad(start,z.id,curve(from,p,[p[0]+(start==='verdant'?33:-28),p[1]-24],0,1),'#dfc799',onRoute(start,z.id))}}
 positions['ruin:sun-labyrinth']=[points.sunstone[0]-58,points.sunstone[1]+95];positions['ruin:sun-chamber']=[points.sunstone[0]+115,points.sunstone[1]+95];
 for(const [a,b] of [['sunstone','ruin:sun-labyrinth'],['ruin:sun-labyrinth','ruin:sun-chamber']])if(visible.has(a)&&visible.has(b)){const p=positions[a],q=positions[b],m=middle(p,q);queueRoad(a,b,curve(p,q,[m[0],m[1]+18],0,1),'#e9c382',onRoute(a,b))}
 positions['district:crown-arcade']=[points.highspire[0]-61,points.highspire[1]-89];if(visible.has('highspire')&&visible.has('district:crown-arcade')){const a=positions.highspire,b=positions['district:crown-arcade'];queueRoad('highspire','district:crown-arcade',curve(a,b,[a[0]-25,b[1]+40],0,1),'#e4c88d',onRoute('highspire','district:crown-arcade'))}
 positions['district:steamveil-baths']=[points.frostfall[0]+95,points.frostfall[1]+20];if(visible.has('frostfall')&&visible.has('district:steamveil-baths')){const a=positions.frostfall,b=positions['district:steamveil-baths'];queueRoad('frostfall','district:steamveil-baths',curve(a,b,[a[0]+55,b[1]+17],0,1),'#c4decc',onRoute('frostfall','district:steamveil-baths'))}
 positions['district:frostglass-lake']=[points.frostfall[0]+53,points.frostfall[1]-91];if(visible.has('frostfall')&&visible.has('district:frostglass-lake')){const a=positions.frostfall,b=positions['district:frostglass-lake'];queueRoad('frostfall','district:frostglass-lake',curve(a,b,[a[0]+40,b[1]+28],0,1),'#c6e4de',onRoute('frostfall','district:frostglass-lake'))}
 positions['district:cinderfall-forge']=[positions['trail:8:2'][0]+22,positions['trail:8:2'][1]-65];if(visible.has('trail:8:2')&&visible.has('district:cinderfall-forge')){const a=positions['trail:8:2'],b=positions['district:cinderfall-forge'];queueRoad('trail:8:2','district:cinderfall-forge',curve(a,b,[a[0]+24,b[1]-26],0,1),'#df9566',onRoute('trail:8:2','district:cinderfall-forge'))}
 positions['district:moonroot-grove']=[points.juniper[0]-98,points.juniper[1]-55];positions['district:rootheart-sanctum']=[points.juniper[0]-174,points.juniper[1]-95];for(const [a,b] of [['juniper','district:moonroot-grove'],['district:moonroot-grove','district:rootheart-sanctum']])if(visible.has(a)&&visible.has(b)){const p=positions[a],q=positions[b],m=middle(p,q);queueRoad(a,b,curve(p,q,[m[0]+12,m[1]+15],0,1),'#b8d39b',onRoute(a,b))}
 function showDMActions(location){if(!dmSelection)return;dmSelection.replaceChildren();dmSelection.hidden=!dmContext||!location;if(!dmSelection.hidden){const hint=document.createElement('small');hint.textContent='Click a location to open DM actions.';dmSelection.append(hint,atlasActionsButton(location,dmContext))}}
 function routeActions(id){
  if(!serviceActions)return;
  serviceActions.hidden=true;serviceActions.replaceChildren();
  const route=id&&knownLocationRoute(profile,current,id,renamed);
  if(route&&!route.arrived){
   const tip=document.createElement('small');tip.textContent=route.direction+(route.available?' · '+routeStepSummary(route):'');serviceActions.append(tip);serviceActions.hidden=false;
   if(route.available&&onPin){const b=document.createElement('button');b.type='button';b.textContent=pinned===id?'Tracking route':'Track route';b.disabled=pinned===id;b.onclick=()=>onPin(id);serviceActions.append(b)}
  }
  if(onTownPlan&&REGIONS[id]?.streetIdentity&&visible.has(id)){
   const b=document.createElement('button');b.type='button';b.textContent='View town plan';b.onclick=()=>onTownPlan(id);serviceActions.append(b);serviceActions.hidden=false;
  }
 }
 function select(name,description,active,location=null){showDMActions(location);routeActions(location?.id);const links=location?.id&&positions[location.id]?itineraryInteractions(location.id).filter(q=>visible.has(q.destination)&&positions[q.destination]).map(q=>label(q.destination)+(q.required?' (required ride)':q.direction?' ('+q.direction+' gate)':'')):[];detail.textContent=name+' · '+description+(active?' · You are here':'')+(links.length?' · Paths to: '+links.join(', '):'')}
 const questZone=quest&&(zoneInfo(quest.id)?.parent||quest.id),pinZone=pinned&&discovered.has(pinned)?(zoneInfo(pinned)?.parent||pinned):null;
 const ids=[...new Set([...visible,questZone])].filter(id=>id&&positions[id]);ids.sort((a,b)=>Number(!!REGIONS[a])-Number(!!REGIONS[b]));
 const isTown=id=>!!REGIONS[id]||!!FERRIES[id]||!!CAVERNS[id]||!!ELEVATED[id]||!!RUINS[id]||!!DISTRICTS[id];
 const bounds={x:7,y:-193,w:946,h:686},reserved=[{x:24,y:-185,w:70,h:75},{x:700,y:468,w:245,h:22}];
 const entriesLayout=ids.map(id=>({id,x:positions[id][0],y:positions[id][1],priority:REGIONS[id]?3:isTown(id)?2:id===here?1:0,footprint:atlasFootprint(label(id),isTown(id),id===here,id===questZone,id===pinZone)}));
 const layout=packAtlas(entriesLayout,bounds,{reserved,maxDisplacement:105});
 // Draw the route graph after packing, with endpoints exactly at the visible
 // markers. Keep authored color/bends, but only real reciprocal/one-way gates.
 if(layout){
  const graph=atlasGraphEdges(layout.keys(),interactions);
  const obstacles=[...layout].map(([id,p])=>({id,x:p.x,y:p.y,radius:(isTown(id)?24:10)*p.scale+4}));
  const painted=(from,to,shape)=>anchorAtlasRoute(shape,layout.get(from),layout.get(to),obstacles.filter(o=>o.id!==from&&o.id!==to),bounds);
  for(const [key,[a,b]] of graph){
   const planned=roads.get(key),from=planned?.from||a,to=planned?.to||b,q=painted(from,to,planned?.shape);
   road(map,q.d,planned?.color||biome[zoneInfo(to)?.biome]||'#e3c894',onRoute(from,to),from,to);
  }
  for(const {from,to,shape,color,g,r} of rideEdges){if(!layout.has(from)||!layout.has(to))continue;const d=painted(from,to,shape).d,tracked=onRoute(from,to);
   g.append(svg('title',{},r.name+' · '+label(from)+(r.ridgeBoarding?' → ':' ↔ ')+label(to)+' · '+r.duration/1000+'s'+(r.required?' · Required ride':'')),path(d,'none','transparent',{'stroke-width':12,'pointer-events':'stroke'}),path(d,'none','#263a32',{'stroke-width':5,opacity:.86}),path(d,'none',tracked?'#ffe8a0':color,{'stroke-width':tracked?4:3,'stroke-dasharray':'2 7','stroke-linecap':'round','data-from':from,'data-to':to,...(tracked?{'data-tracked':'true'}:{})}));const choose=()=>{const info=journeyGuide(r.transport,current,visible,renamed);if(info)select(info.name,info.description,false,{id:info.stationZone,label:info.station})};g.addEventListener('click',choose);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose()}});map.append(g)
  }
 }
 if(layout){
  const occupied=[...reserved,...Array.from(layout.values(),p=>p.rect)];
  for(const route of routeLabels){const w=labelWidth(route.name,10);const placed=packAtlas([{...route,footprint:{x:-w/2,y:-11,w,h:14}}],bounds,{gap:4,reserved:occupied,scaleSteps:[1]})?.get(route.id);
   if(placed&&Math.hypot(placed.x-route.x,placed.y-route.y)<100){occupied.push(placed.rect);map.append(svg('text',{x:placed.x,y:placed.y,'text-anchor':'middle','font-size':10,'font-weight':700,fill:'#e4d3a7',stroke:'#223c2f','stroke-width':2.5,'paint-order':'stroke',opacity:.85,textLength:w-12,lengthAdjust:'spacingAndGlyphs','pointer-events':'none'},route.name))}
  }

 }
 for(const id of ids){const town=isTown(id),z=zoneInfo(id),description=(z.subtitle||z.biome)+(town&&landscapeNames[id]?' · '+landscapeNames[id]:'');const placed=layout?.get(id);if(!placed)continue;nodes.set(id,marker(map,id,label(id),town,placed,id===here,biome[z.biome]||'#d5bc86',select,description,id,dmContext));if(id===questZone)nodes.get(id).append(svg('path',{d:'M12-32V-10M12-31H29L25-26 29-21H12',fill:'#f8cd73',stroke:'#17392e','stroke-width':1.6,'aria-hidden':'true'}));if(id===pinZone)nodes.get(id).append(svg('path',{d:'M-25-22L-32-31-25-40-18-31Z',fill:'#f9e0a5',stroke:'#17392e','stroke-width':1.6,'aria-hidden':'true'}));}
 container.replaceChildren(map);const rosterFocus=quest&&['Player location','Last known player location'].includes(quest.kind);showDMActions(rosterFocus&&zoneInfo(quest.id)?{id:quest.id,label:label(quest.id)}:current&&zoneInfo(current)?{id:current,label:label(current)}:null);detail.textContent=quest?(quest.kind||'Quest')+(rosterFocus?': ':' destination: ')+(quest.label||label(quest.id))+' · '+questDirections(current,quest.id):current&&zoneInfo(current)?'You are here: '+label(current):'Select a discovered marker';
 const entries=worldLocations().filter(z=>visible.has(z.id));bindAtlasSearch(searchRoot,entries,label,e=>{
  const z=zoneInfo(e.id);select(e.label,z?.subtitle||e.kind,e.id===current,{id:e.id,label:e.label});
  const marker=nodes.get(e.id)||nodes.get(z?.parent);marker?.focus?.({preventScroll:container.dataset?.zoomed!=='true'});if(container.dataset?.zoomed!=='true')detail.scrollIntoView?.({block:'nearest',behavior:'instant'})
 },dmContext);const townPlanOpen=ledger.querySelector?.('.atlas-town-plan')?.open||false,vistaOpen=ledger.querySelector?.('.atlas-vista-register')?.open||false;ledger.replaceChildren();const h=document.createElement('h3');h.textContent=dmContext?entries.length+' destinations · DM view':entries.length+(entries.length===1?' place discovered':' places discovered');ledger.append(h);const townPlan=renderLocalTownPlan(profile,current,renamed,localPosition,onPin,dmContext,townPlanOpen,requestedTown);if(townPlan)ledger.append(townPlan);
 const activities=knownActivityEntries(profile,current,visible,renamed).filter(a=>!a.name.startsWith('Scenic lookout · '));if(activities.length){const guide=document.createElement('details');guide.className='atlas-local-guide';guide.open=activities.some(a=>a.here);const title=document.createElement('summary');title.textContent='Local experiences · '+activities.length;guide.append(title);for(const a of activities){const row=document.createElement('button');row.type='button';row.className='atlas-activity-row';const name=document.createElement('strong'),status=document.createElement('small');name.textContent=a.name+' · '+a.location;status.textContent=(a.here?'Here · ':'')+a.status;row.append(name,status);row.onclick=()=>{select(a.name,a.description+' · '+a.direction,false,{id:a.id,label:a.location});(nodes.get(a.id)||nodes.get(zoneInfo(a.id)?.parent))?.focus?.();detail.scrollIntoView?.({block:'nearest',behavior:'instant'})};guide.append(row)}ledger.append(guide)}
 const vistaBook=scenicRegister(profile,current,visible,renamed),journal=document.createElement('details');journal.className='atlas-local-guide atlas-vista-register';journal.open=vistaOpen||vistaBook.rows.some(v=>v.here&&!v.recorded);const heading=document.createElement('summary');heading.textContent='Scenic atlas · '+vistaBook.recorded+' / '+vistaBook.total+' recorded';journal.append(heading);
 const meter=document.createElement('progress');meter.className='atlas-vista-progress';meter.max=vistaBook.total;meter.value=vistaBook.recorded;meter.setAttribute('aria-label','Scenic atlas progress');journal.append(meter);
 const vistaHelp=document.createElement('p');vistaHelp.textContent=vistaBook.rows.length?'Choose a discovered viewpoint for travel directions, or reopen any recorded panorama.':'Explore the realm to discover viewpoints. Look for observation stands and high windows.';journal.append(vistaHelp);
 for(const v of vistaBook.rows){const row=document.createElement('button');row.type='button';row.className='atlas-activity-row atlas-vista-row';row.setAttribute('data-recorded',String(v.recorded));row.setAttribute('aria-label',v.name+' · '+v.location+' · '+(v.recorded?'Recorded':'Ready to observe'));const name=document.createElement('strong'),location=document.createElement('small');name.textContent=v.name;location.textContent=v.location+' · '+(v.here?'Here · ':'')+(v.recorded?'Recorded':'Ready to observe');row.append(name,location);
  row.onclick=()=>{select(v.name,v.description,v.here,{id:v.id,label:v.location});
   if(serviceActions&&v.recorded){const card=document.createElement('canvas');card.className='atlas-vista-postcard';card.width=240;card.height=96;card.setAttribute('role','img');card.setAttribute('aria-label','Recorded panorama: '+v.name);const ctx=card.getContext?.('2d');if(ctx)paintVistaPostcard(ctx,v.kind,document.body?.dataset?.light||'day');serviceActions.replaceChildren(card,...Array.from(serviceActions.children));serviceActions.hidden=false}
   (nodes.get(v.id)||nodes.get(zoneInfo(v.id)?.parent))?.focus?.();detail.scrollIntoView?.({block:'nearest',behavior:'instant'})
  };journal.append(row)
 }
 if(vistaBook.undiscovered){const mystery=document.createElement('small');mystery.className='atlas-vista-mystery';mystery.textContent=vistaBook.undiscovered+' undiscovered viewpoint'+(vistaBook.undiscovered===1?'':'s');journal.append(mystery)}
 ledger.append(journal);
 const stamps=journeyStamps(profile),knownRides=landRides.filter(r=>visible.has(r.origin.zone)||visible.has(r.dest.zone)||r.transport==='sled'&&visible.has('trail:3:3')||stamps.includes(r.transport));
 if(knownRides.length){const passport=document.createElement('details');passport.className='atlas-passport';passport.open=knownRides.some(r=>r.origin.zone===current||r.dest.zone===current);
  const title=document.createElement('summary');title.textContent='Wayfarer passport · '+stamps.length+' / '+landRides.length;passport.append(title);
  const hint=document.createElement('p');hint.textContent=stamps.length===landRides.length?'All six journeys completed. The realm is yours to explore.':'Travel each distinct route to collect its seal and earn '+PASSPORT_STAMP_XP+' XP. Finish all six for +'+PASSPORT_COMPLETE_XP+' bonus XP.';passport.append(hint);
  const stampsGrid=document.createElement('div');stampsGrid.className='passport-grid';
  const symbols={sled:['#b4deeb','M5 27L12 14 19 25 25 10 34 27ZM8 31H30M13 34H34'],camel:['#edb56c','M4 30L12 21 18 24 25 13 34 30ZM9 30H31M19 17V9M15 13H23'],punt:['#79d4b3','M7 25L32 25 28 32H12ZM20 25V10M20 10H26V19H20M5 35H35'],gondola:['#d1bdf2','M4 10L36 17M20 14V21M11 21H30V32H11ZM15 25H20M23 25H27'],sailcart:['#f7db8f','M7 28H33M20 9V27M20 10L31 23H20M11 30L13 34 17 30M26 30L28 34 32 30'],minecart:['#83bed5','M6 21H34L30 31H10ZM12 32V35M28 32V35M15 21L20 9 27 21M4 37H36']};
  for(const r of landRides){const known=knownRides.includes(r),done=stamps.includes(r.transport),card=document.createElement(known?'button':'div');if(known){card.type='button';card.setAttribute('aria-label','Travel details for '+r.name);card.onclick=()=>{const g=journeyGuide(r.transport,current,visible,renamed);if(!g)return;select(g.name,g.description,false,{id:g.stationZone,label:g.station});nodes.get(g.stationZone)?.focus?.();detail.scrollIntoView?.({block:'nearest',behavior:'instant'})}}card.className='passport-stamp'+(done?' stamped':'')+(known?'':' passport-unknown');const icon=svg('svg',{viewBox:'0 0 40 40','aria-hidden':'true'});const [color,d]=symbols[r.presentation||r.transport];icon.append(circle(20,20,19,'none',{stroke:known?color:'#56665b','stroke-width':1.3,'stroke-dasharray':done?'none':'2 3'}));if(known)icon.append(path(d,'none',color,{'stroke-width':1.9}));else icon.append(svg('text',{x:20,y:27,'text-anchor':'middle',fill:'#8fa294','font-size':22},'?'));card.append(icon);
   const labelEl=document.createElement('strong');labelEl.textContent=known?r.name:'Undiscovered journey';card.append(labelEl);const status=document.createElement('small');status.textContent=done?'Seal collected':known?'Awaiting passage':'Explore to discover';card.append(status);
   if(known){const row=document.createElement('small'),a=visible.has(r.origin.zone),b=visible.has(r.dest.zone);const shortName={sled:'Dog sled',punt:'Lantern punt',gondola:'Cloudbreak gondola',sailcart:'Dunewind camel crossing',minecart:'Crystal minecart',camel:'Camel caravan'}[r.transport];row.textContent=a&&b?shortName+' · '+label(r.origin.zone)+' ↔ '+label(r.dest.zone)+' · '+r.duration/1000+'s'+(r.required?' · Required ride':''):a||b?shortName+' station at '+label(a?r.origin.zone:r.dest.zone)+(r.required?' · Required ride':''):r.transport==='sled'&&visible.has('trail:3:3')?shortName+' boarding at '+label('trail:3:3')+' · Required ride':'Previously traveled';card.append(row)}stampsGrid.append(card)
  }passport.append(stampsGrid);ledger.append(passport)}

 const antiquities=monumentEntries(profile);if(antiquities.length){const journal=document.createElement('details');journal.className='atlas-local-guide';journal.open=antiquities.some(e=>e.id===current);const title=document.createElement('summary');title.textContent='Historic landmarks · '+antiquities.length+' recorded';journal.append(title);for(const e of antiquities){const row=document.createElement('button');row.type='button';row.className='atlas-activity-row';const name=document.createElement('strong'),place=document.createElement('small');name.textContent=e.name;place.textContent=label(e.id);row.append(name,place);row.onclick=()=>{select(e.name,e.note,e.id===current,{id:e.id,label:label(e.id)});nodes.get(e.id)?.focus?.();detail.scrollIntoView?.({block:'nearest',behavior:'instant'})};journal.append(row)}ledger.append(journal)}
 const localFauna=naturalistEntries(profile);if(localFauna.length){const guide=document.createElement('details');guide.className='atlas-local-guide';guide.open=localFauna.some(e=>e.zone===current);const title=document.createElement('summary');title.textContent='Naturalist field guide · '+localFauna.length+' / '+Object.keys(NATURALIST_SPECIES).length;guide.append(title);for(const e of localFauna){const row=document.createElement('button');row.type='button';row.className='atlas-activity-row';const name=document.createElement('strong'),place=document.createElement('small');name.textContent=e.name;place.textContent=label(e.zone);row.append(name,place);row.onclick=()=>{select(e.name,e.note,e.zone===current,{id:e.zone,label:label(e.zone)});nodes.get(e.zone)?.focus?.();detail.scrollIntoView?.({block:'nearest',behavior:'instant'})};guide.append(row)}ledger.append(guide)}
 const groups=new Map();for(const z of entries){const type=z.kind==='Town'?'Towns':z.kind==='Trail'?'Travel routes':z.kind==='Ferry'?'Ferry crossings':z.kind==='Cave'?'Caverns':z.kind==='Landmark'?'Landmarks':'Buildings';if(!groups.has(type))groups.set(type,[]);groups.get(type).push(z)}for(const [type,zones] of groups){const box=document.createElement('section'),title=document.createElement('strong');title.textContent=type;box.append(title);for(const z of zones){const line=document.createElement('button');line.type='button';line.className='atlas-entry';line.textContent=label(z.id)+(z.id===current?' · Here':'');if(!bindAtlasContext(line,{id:z.id,label:label(z.id)},dmContext))line.onclick=()=>{const info=zoneInfo(z.id);select(label(z.id),info.subtitle||z.kind,z.id===current,{id:z.id,label:label(z.id)});nodes.get(z.id)?.focus?.()};box.append(line)}ledger.append(box)}

 // A journal or quest opens the atlas focused on its exact destination.
 // Offer route tracking immediately when the path is actually explored; DM
 // player-location previews remain read-only until an explicit map action.
 routeActions(quest&&!rosterFocus?quest.id:pinned);
 if(directory)renderKnownServices(directory,profile,current,renamed,entry=>{
  select(entry.name,serviceSummary(entry),entry.here,{id:entry.id,label:entry.name});nodes.get(entry.parent)?.focus?.();

  detail.scrollIntoView?.({block:'nearest',behavior:'instant'})
 });
}
