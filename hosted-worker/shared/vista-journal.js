// Personal observations at existing accessible elevated rooms and outdoor lookouts.
// No new world IDs, geometry, consumable items, or repeatable XP are involved.
import {canStand} from './map.js';
export const VISTA_MARK={x:320,y:124};
export const VISTA_REWARD=35;
export const WINDOW_VISTAS=Object.freeze({
 'story:gullrock:2:upper':{kind:'lighthouse',name:'The Lantern Coast',label:'Watch the lighthouse horizon',note:'A turning beacon catches the sails offshore. The passage to Gullrock curls between rocky islands.'},
 'story:gullrock:0:upper':{kind:'harbor',name:'Harbor Above the Waves',label:'Look out over Gullrock',note:'From the inn loft, the moored fishing boats look like tiny leaves on the blue harbor.'},
 'story:frostfall:3:upper':{kind:'frost-watch',name:'Lanterns Across the White Valley',label:'Watch Frostfall from the tower',note:'Beyond the watchtower window, snowbound roofs glow around a winding frozen river. Pine silhouettes climb toward the glacial peaks.'},
 'story:skywatch:0:upper':{kind:'alpine',name:'Roof of the Realm',label:'Observe the alpine sky',note:'Snowbound summits emerge from a sea of clouds. The stars seem close enough to touch.'},
 'story:highspire:11:upper':{kind:'city',name:'The Crown and the Stars',label:'Observe from the planetarium',note:'The capital’s towers sit below a sweeping celestial chart. The astronomers read the passing seasons here.'},
 'story:moonfen:3:spire':{kind:'marsh',name:'Moon over the Fen',label:'Watch the moonlit wetlands',note:'The winding waterways mirror the heavens, with lantern-like glimmers between the reeds.'},
 'story:sunstone:5:upper':{kind:'desert-balcony',name:'Ballad of the Amber Roofs',label:'Look out from the scribe’s balcony',note:'Copper rooftops and painted domes rise from the caravan road. At night, lamplight glows in the sandstone arches.'},
 'story:emberhaven:0:belfry':{kind:'harbor-town',name:'Bells Above the Tide',label:'Look out over Emberhaven harbor',note:'Turquoise waves curl around two stone jetties. Below the bell tower, painted roofs and a bustling sailcloth market line the harbor; white sails slip toward the open sea.',x:320,y:124,windowScale:.64,windowOffsetY:18},
 'story:lanternrest:0:upper':{kind:'caravan-gallery',name:'Lanterns Along the Caravan Road',label:'Watch the caravan road',note:'Olive groves fall away toward the golden dunes. Merchant wagons follow the winding road, and at dusk the campfire and little lanterns at the waystation light their way home.',x:320,y:124,windowScale:.78,windowOffsetY:-8},
 'story:verdant:7:upper':{kind:'canopy-loft',name:'A Loft Above the Emerald Sea',label:'Watch the falls from the bamboo loft',note:'Green crowns stagger down the valley toward a slender waterfall. The shaded loft feels suspended above a sea of living leaves.',x:400,y:124,windowOffsetX:78}
});
export const OUTDOOR_VISTAS=Object.freeze({
 'trail:8':{kind:'dune',name:'Sea of Golden Sand',label:'Survey the golden dunes',note:'Wind combs miles of sand into copper crescents. A long caravan lies just below the pale horizon.',x:320,y:180,guide:'Look for the sandstone viewing post beside the middle of the winding dune path.'},
 'trail:3:2':{kind:'glacier',name:'The Blueglass Valley',label:'Survey the glacial valley',note:'The old moraine rests above a valley of fractured blue ice, with a river sparkling between distant pines.',x:272,y:132,guide:'Look for the blue-stone viewing stand near the northern side of the middle trail.'},
 'trail:10:1':{kind:'crystal',name:'The Violet Escarpment',label:'Look across the Crystal Ledge',note:'Amethyst seams glow beneath the cliff face. In the deep ravine, the minecart line descends through several darker bands of rock.',x:352,y:116,guide:'Find the amethyst-tipped lookout beside the higher section of Crystal Ledge.'},
 'trail:11:2':{kind:'cloud',name:'Cloudbreak Horizon',label:'Look out across the clouds',note:'The ropeway disappears into a sea of cloud, and the nearest peaks emerge like islands in a pale ocean.',x:320,y:132,guide:'Look for the brass scope along the upper ridgeline, away from the ropeway station.'},
 'skywatch':{kind:'summit',name:'At the Edge of the Sky',label:'Survey the realm from the summit',note:'The distant capital, desert and coastline lie far below Skywatch. At twilight the observatory silhouettes itself against the stars.',x:320,y:116,guide:'Walk toward the northern promenade between the Observatory and Cloud Shrine.'},
 'canopy:verdant-bridges':{kind:'canopy',name:'Above the Green Sea',label:'Look out from the canopy bridge',note:'A rope bridge hangs above a rolling ocean of treetops. Far below, bright waterfalls vanish into the mist.',x:320,y:132,guide:'Follow the rope bridges to the high central viewing platform.'},
 'district:cinderfall-forge':{kind:'volcano',name:'The Emberglass River',label:'Survey the glowing gorge',note:'Lanterns warm the basalt cliffs as molten gold winds beneath the old stone forge. The emberglass glitters in the heat.',x:280,y:352,guide:'Find the blackstone viewing post on the southern overlook, well clear of the lava.'},
 'district:moonroot-grove':{kind:'moonroot',name:'The Ancient Root Crown',label:'Observe the moonroot canopy',note:'An ancient tree reaches across the spell-lit grove, its tangled roots sheltering flowers and tiny luminous spirits.',x:264,y:232,guide:'Look for the moss-covered viewing post on the western side of the grove.'},
 'cave:tidal-grotto':{kind:'grotto',name:'The Lanterns Beneath the Tide',label:'Watch the reflecting cavern pool',note:'Pale blue crystals and scattered amber lamps light the tide pool. Stalactites appear again, upside down, in the perfectly still water.',x:168,y:280,guide:'Walk around the southern cavern pool to the copper-and-teal scope.'},
 'trail:5:1':{kind:'rapids',name:'The Silver Veil of Moonvine',label:'Observe the river rapids',note:'The Moonvine runs between ancient fern-covered rocks. White ribbons of water bend through hanging vines beneath the old jungle bridge.',x:248,y:208,guide:'On Moonvine Rapids, find the carved river-view rail north of the central bridge.'},
 'trail:8:1':{kind:'oasis',name:'Copper Mirror Oasis',label:'Watch the oasis reflection',note:'Copper-colored dunes frame a ribbon of blue water. The palms and caravan shelters cast long shadows across its shimmering surface.',x:400,y:272,guide:'Find the copper sundial on the eastern bank beside the caravan crossing.'},
 'gullrock':{kind:'sea-arch',name:'The Hollow Crown of Gullrock',label:'Watch the sea arch',note:'Beyond the little eastern cove, pale limestone bends into a hollow crown. Waves slide through the arch, and the distant beacon marks the way home.',x:448,y:328,guide:'Find the little shell-carved viewing stand at the eastern beach, west of the sea glass pool.'},
 'district:frostglass-lake':{kind:'lake',name:'Mirror of Winter',label:'Observe the frozen lake',note:'The still blue ice reflects pale peaks, while the angler’s small lantern shines beside the snowy shore.',x:304,y:340,guide:'Follow the southern shore to the little blue-stone viewing stand.'}
});
export const VISTAS=Object.freeze({...WINDOW_VISTAS,...OUTDOOR_VISTAS});
export function vistaPoint(zone){const v=OUTDOOR_VISTAS[zone];const w=WINDOW_VISTAS[zone];return v?{x:v.x,y:v.y}:w?{x:w.x??VISTA_MARK.x,y:w.y??VISTA_MARK.y}:null}
export function vistaNear(p){
 if(!p||!VISTAS[p.zone]||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!canStand(p.x,p.y,p.zone))return false;
 const q=vistaPoint(p.zone),d=Math.hypot(p.x-q.x,p.y-q.y);if(d>=28)return false;
 if(OUTDOOR_VISTAS[p.zone])for(let i=1;i<=Math.ceil(d/4);i++){const f=Math.min(1,i*4/(d||1));if(!canStand(p.x+(q.x-p.x)*f,p.y+(q.y-p.y)*f,p.zone))return false}
 return true;
}
export function vistaEntries(p){const ids=Array.isArray(p?.vistaJournal)?p.vistaJournal:[];return Object.entries(VISTAS).filter(([id])=>ids.includes(id)).map(([id,v])=>({id,...v}))}
export function vistaInteraction(p){if(!vistaNear(p))return null;const v=VISTAS[p.zone];return {...v,recorded:vistaEntries(p).some(q=>q.id===p.zone)}}
export function observeVista(p,awardXP){
 if(!p||p.hp<1||p.ghost)return {error:'Only a living adventurer can record a vista.'};
 if(!vistaNear(p))return {error:OUTDOOR_VISTAS[p.zone]?'Walk to the marked outdoor lookout first.':'Walk to the panoramic window first.'};
 const v=VISTAS[p.zone],ids=vistaEntries(p).map(q=>q.id);
 if(ids.includes(p.zone))return {replay:true,message:v.note,name:v.name,note:v.note};
 p.vistaJournal=[...ids,p.zone];awardXP(p,VISTA_REWARD);
 return {name:v.name,note:v.note,reward:VISTA_REWARD,message:v.name+' recorded · +'+VISTA_REWARD+' XP'};
}
