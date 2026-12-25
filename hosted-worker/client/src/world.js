import {lavaCurrentPlan,paintLavaCurrents} from './lava-currents.js';
import {crownFestivalPlan,paintCrownFestival} from './crown-festival.js';
import {harborFountainPlan,paintHarborFountain} from './harbor-fountain.js';
import {fenBridgeLanternPlan,paintFenBridgeLanterns} from './fen-bridge-lanterns.js';
import {sunCompassPlan,paintSunCompass} from './sun-compass-light.js';
import {updateWildlifeTracks,paintWildlifeTracks} from './wildlife-tracks.js';
import {setRealmLocationTag} from './location-tag.js';
import {waysideFacadeBounds,paintWaysideFacade} from './hike-wayside-art.js';
import {routeField,routePath,routeChevrons,paintRouteChevrons} from './route-breadcrumbs.js';
import {transportSignLabel,ferryDockCaption,stairGateCaption} from './transport-signs.js';
import {hikeTreeLayout} from './hike-tree-clearance.js';
import {companionScoutTarget,paintCompanionScout} from './companion-scout.js';
import {paintGatheringMarker,paintFieldForage} from './gathering-markers.js';
import {paintCampfireAtmosphere} from './campfire-motion.js';
import {volcanicVentPlan,paintVolcanicVents} from './volcanic-vents.js';
import {cavernMineral,caveCrystalPlan,paintCrystalGlints} from './cave-minerals.js';
import {paintRegionalLights} from './regional-lights.js';
import {paintWaymark} from './waymark-art.js';
import {loveMessage,loveVisitorRoute,loveVisitorFrame,heartPixels} from './love-visitor.js';
import {locationTheme,paintLocationSigil} from './location-theme.js';
import {addGroundTrace,paintGroundTraces} from './ground-traces.js';
import {townParticlePlan,trailParticlePlan,paintTownParticles} from './town-particles.js';
import {townExteriorPlan,townExteriorLabelLift,paintTownExteriorMotion} from './town-exterior-motion.js';
import {paintFerryMarine} from "./ferry-marine.js";
import {paintHarborLife} from "./harbor-life.js";
import {riverIdentityPlan,paintRiverIdentity} from "./river-identity.js";
import {frostglassHolePlan,paintFrostglassHoles} from './frostglass-hole-life.js';
import {sunChamberLightPlan,paintSunChamberLight} from './sun-chamber-light.js';
import {frostglassReflectionPlan,paintFrostglassReflections} from './frostglass-reflections.js';
import {fishCatchFrame,paintFishCatch} from './fishing-catch-art.js';
import {roomMotionPlan,paintRoomMotion} from "./interior-light-motion.js";
import {SPRING_ZONE,SPRING_SEATS,springNear,springActive,springInteraction} from '/shared/thermal-springs.js';
import {paintSpringSteam} from './thermal-springs-art.js';
import {BELL_ZONE,BELL_MARK,BELL_NOTES,bellNear,bellRound,bellPresentation,bellInteraction} from '/shared/tavern-bells.js';
import {paintBellStand} from './tavern-bells.js';
import {WISP_ZONE,WISP_MARK,wispRound,wispPoint,wispInteraction} from '/shared/lantern-wisp.js';
import {paintWispShrine,paintLanternWisp} from './lantern-wisp-art.js';
import {landRideProgress,landRideExitReady} from '/shared/land-transport.js';
import {paintLandRideFrame,paintLandStation,rideCameraZoom} from './land-transport-art.js';
import {paintCrystalMinecart,paintMinecartForeground,minecartRidePose} from './minecart-art.js';
import {journeyLandmarkCaption} from './land-journey-scenes.js';
import {settlementPropLights} from './settlement-props.js';
import {selectWorldInteraction} from './world-interaction.js';
import {realmNow} from './realm-clock.js';
import {companionSpeed} from '/shared/companions.js';
import {trailElevationProfile,trailHeight,trailSpeedFactor} from '/shared/trail-elevation.js';
import {hikeProjectionFor,hikePoint,hikeDepth,hikeInput,hikeDirection,hikeVector,hikeZoom} from './hike-projection.js';
import {paintHikeScene,paintHikeSky,hikeSkyEffects} from './hike-art.js';
import {paintSummitScene,paintSummitSky,summitSkyEffects,paintSummitFacade,summitFacadeBounds} from './summit-art.js';
import {paintCompanion,paintHandler,companionNameGeometry,companionAnimationFrame,companionRestState,companionPraiseAge,paintCompanionPraise} from './companion-art.js';
import {companionInitialFacing,companionTarget,companionStep} from './companion-motion.js';
import {nearbyGathering,gatheringNodes,gatheringAvailability} from '/shared/gathering.js';
import {nearCamp} from '/shared/camp-cooking.js';
import {TIDE_ZONE,TIDE_POOLS,tideAt,tidepoolInteraction} from '/shared/tidepools.js';
import {paintTidepool} from './tidepool-art.js';
import {monumentInteraction} from '/shared/monument-lore.js';
import {TOWN_HERITAGE} from '/shared/town-heritage.js';
import {paintTownHeritage} from './town-heritage-art.js';
import {VISTAS,OUTDOOR_VISTAS,vistaPoint,vistaInteraction} from '/shared/vista-journal.js';
import {SKY_LENS_ZONE,SKY_LENS_MARK,skyLensInteraction} from '/shared/sky-lens.js';
import {paintLensStand} from './sky-lens-art.js';
import {GLASS_ZONE,GLASS_MARK,glassInteraction} from '/shared/glass-mosaic.js';
import {paintGlassStation} from './glass-mosaic-art.js';
import {GROTTO_ZONE,grottoInteraction,grottoProgress} from '/shared/grotto-signals.js';
import {paintGrottoSignals} from './grotto-signals-art.js';
import {paintOutdoorVista} from './outdoor-vista-art.js';
import {paintVistaWindow,vistaWindowPlacement} from './vista-window-art.js';
import {ARCHERY_ZONE,ARCHERY_MARK,ARCHERY_TARGETS,archeryInteraction,archeryRound,archeryTiming,archeryBest,archeryRibbon} from '/shared/archery-contest.js';
import {nearbyWoodlandRune,woodlandProgress,WOODLAND_SEQUENCE,WOODLAND_CLUE,WOODLAND_GROVE} from '/shared/woodland-runes.js';
import {activeFishing,fishingSpot,fishingRod} from '/shared/fishing.js';
import {paintBigfoot,paintAmbientWildlife} from './wildlife-art.js';
import {woodlandSighting,ambientWildlife,encounterWildlife,nearbyEncounterWildlife,naturalistNear} from '/shared/wildlife.js';
import * as Phaser from '/vendor/phaser.esm.js';
import { TILE, COLS, ROWS, zoneInfo, worldInteractions, closestInteraction, canStand, surfaceAt, nearInteriorService, interiorServicePoint, roomFloorLabel, interiorDesign } from '/shared/map.js';
import {merchantProfile,itemRarity} from '/shared/rules.js';
import { RACES } from '/shared/races.js';
import { createArt, ensureZoneArt, createEquipmentArt,hasMountainVista,paintMountainVista,VISTA_MARGIN,roomLampPositions } from './art.js';
import {localClimate,climateParticles} from '/shared/environment.js';
import {getEnvironment} from './light-cycle.js';
import {landmarkMix} from "./landmark-audio.js";
import { sound,ambientSound,ambientLocaleSound,landmarkSound,companionVoice } from './audio.js';
import {nearbyCompanionVoice,companionVoiceDelay} from './companion-voices.js';
import { PopulationView } from './population.js';

const SPEED = 80; // pixels per second
const ZOOM = 3;

export class World extends Phaser.Scene {
  init({ socket, players, selfId, held = new Set(), reduced = false }) {
    Object.assign(this, { socket, players, selfId, held, reduced, avatars: new Map(), sendTimer: 0, lastSent: '' });
  }

  create() {
    createArt(this.textures);
    this.me={...this.players.get(this.selfId),zone:this.players.get(this.selfId).zone||'emberhaven'};
    this.keys=this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT',false);
    this.game.events.on('blur',()=>this.input.keyboard.resetKeys());
    this.zoneObjects=[];this.gearSerial=0;this.input.on('pointerdown',pointer=>this.worldPointer(pointer));this.locationNames=window.realmLocations||{};this.travelTicket=0;this.renderZone(this.me.zone);this.lastStep=0;
  }
  worldPointer(pointer){
      if(document.body.dataset.board==='true'||document.body.dataset.customWorld==='true')return;
      const a=[...(this.animalSprites?.values()||[])].reverse().find(a=>{const p=this.projectPoint(a.x,a.y),h=this.projectPoint(a.x-20,a.y+2);return a.g.visible&&(a.data.handlerOnly?Math.abs(pointer.worldX-p.x)<12&&pointer.worldY>=p.y-32&&pointer.worldY<=p.y+6:Math.abs(pointer.worldX-p.x)<24&&pointer.worldY>=p.y-40&&pointer.worldY<=p.y+8||a.handler&&Math.abs(pointer.worldX-h.x)<10&&Math.abs(pointer.worldY-(h.y-16))<20)});
      if(a){window.openCompanion?.(a.data);return}
      const w=this.nearWildlife();if(w){const p=this.projectPoint(w.x,w.y);if(Math.abs(pointer.worldX-p.x)<22&&pointer.worldY>=p.y-37&&pointer.worldY<=p.y+12){window.openWildlife?.(w);return}}
      const n=this.nearNaturalist();if(n){const p=this.projectPoint(n.x,n.y);if(Math.abs(pointer.worldX-p.x)<14&&pointer.worldY>=p.y-18&&pointer.worldY<=p.y+7)this.recordNaturalist(n)}
  }
  projectPoint(x,y){return hikePoint(this.hikeProjection,x,y)}
  projectDepth(x,y){return hikeDepth(this.hikeProjection,x,y)}
  visualFacing(facing){return hikeDirection(this.hikeProjection,facing)}
  visualMotion(dx,dy){return hikeVector(this.hikeProjection,dx,dy)}
  placeAvatar(a,x,y){a.logical={x,y};const p=this.projectPoint(x,y);a.box.setPosition(p.x,p.y).setDepth(this.projectDepth(x,y));return a}
  renderZone(zone, discovered=false) {
    const info=zoneInfo(zone);if(!info)return;
    this.clearLoveVisitor();
    const previous=this.zone,wasHike=!!this.hikeProjection,wasSettlement=!!this.hikeProjection?.settlement;
    // Build new textures before clearing the previous view.
    ensureZoneArt(this.textures,zone);
    this.cameras.main.stopFollow();
    this.zone=zone;if(document.body.dataset.customWorld!=='true')setRealmLocationTag(this.locationNames[zone]||info.name);document.body.dataset.landRide=String(!!info.transport);this.gradeProfile=trailElevationProfile(info);this.hikeProjection=hikeProjectionFor(info);this.gradeHUD=document.getElementById('trail-elevation-hud');if(this.gradeHUD)this.gradeHUD.hidden=!this.gradeProfile;this.lastGradeLabel='';document.body.dataset.indoor=String(info.biome==='interior'||!!info.cave||info.ruinStyle==='vault'||info.districtStyle==='rootheart-sanctum');
    this.population?.destroy();
    for(const o of this.zoneObjects||[])if(o.scene)o.destroy();this.zoneObjects=[];
    for(const a of this.avatars.values()){a.box.destroy();if(a.gearTexture)this.textures.remove(a.gearTexture)}this.avatars.clear();
    // Old world textures are no longer visible; keep memory bounded during long sessions.
    if(previous&&previous!==zone){
      const oldInfo=zoneInfo(previous);
      this.textures.remove('map:'+previous);if(this.textures.exists('hike:'+previous))this.textures.remove('hike:'+previous);if(this.textures.exists('summit-sky:'+previous))this.textures.remove('summit-sky:'+previous);if(this.textures.exists('vista:'+previous))this.textures.remove('vista:'+previous);
      oldInfo?.buildings.forEach(b=>{if(this.textures.exists('wayside-facade:'+b.id))this.textures.remove('wayside-facade:'+b.id)});
      oldInfo?.trees.forEach((_,i)=>this.textures.remove('tree:'+previous+':'+i));
      oldInfo?.buildings.forEach(b=>{const k='summit-facade:'+b.id;if(this.textures.exists(k))this.textures.remove(k)});
    }
    const add=o=>(this.zoneObjects.push(o),o);
    this.summitStage=null;
    if(this.hikeProjection){
      const h=this.hikeProjection,key='hike:'+zone,skyKey='summit-sky:'+zone;
      try{
        if(this.textures.exists(key))this.textures.remove(key);if(this.textures.exists(skyKey))this.textures.remove(skyKey);
        const phase=document.body.dataset.light||'day',sky=this.textures.createCanvas(skyKey,h.width,h.height),terrain=this.textures.createCanvas(key,h.width,h.height);
        (h.settlement?paintSummitSky:paintHikeSky)(sky.getContext(),info,h,phase);sky.refresh();
        (h.settlement?paintSummitScene:paintHikeScene)(terrain.getContext(),info,h,{phase,includeSky:false,includeBuildings:false});terrain.refresh();
        add(this.add.image(0,0,skyKey).setOrigin(0).setDepth(-103));
        const effects=add(this.add.graphics().setDepth(-102));this.summitStage={sky,terrain,effects,phase,lastTime:-1000,lastWeather:null};
       add(this.add.image(0,0,key).setOrigin(0).setDepth(-100))
      }catch{if(this.textures.exists(key))this.textures.remove(key);if(this.textures.exists(skyKey))this.textures.remove(skyKey);this.hikeProjection=null;this.summitStage=null}
    }
    const vista=!this.hikeProjection&&hasMountainVista(info),margin=vista?VISTA_MARGIN:0;
    if(!this.hikeProjection){
      if(vista){const k='vista:'+zone;if(!this.textures.exists(k)){const t=this.textures.createCanvas(k,640+2*margin,480+2*margin);paintMountainVista(t.getContext(),info);t.refresh()}add(this.add.image(-margin,-margin,k).setOrigin(0).setDepth(-101))}
      add(this.add.image(0,0,'map:'+zone).setOrigin(0).setDepth(-100));
    }
    if(this.hikeProjection?.settlement){
      for(const b of info.buildings){const g=summitFacadeBounds(this.hikeProjection,b),key='summit-facade:'+b.id;if(!this.textures.exists(key)){const t=this.textures.createCanvas(key,g.width,g.height);paintSummitFacade(t.getContext(),this.hikeProjection,b,g);t.refresh()}add(this.add.image(g.x,g.y,key).setOrigin(0).setDepth(g.depth))}
    }
    this.waysideFacades=[];
    if(this.hikeProjection&&!this.hikeProjection.settlement){
      for(const b of info.buildings){const g=waysideFacadeBounds(this.hikeProjection,b),key='wayside-facade:'+b.id;
        if(!this.textures.exists(key)){const t=this.textures.createCanvas(key,g.width,g.height);paintWaysideFacade(t.getContext(),this.hikeProjection,b,g);t.refresh()}
        const art=add(this.add.image(g.x,g.y,key).setOrigin(0).setDepth(g.depth));this.waysideFacades.push({id:b.id,g,art});
      }
    }
    if(previous&&(wasHike!==!!this.hikeProjection||wasSettlement!==!!this.hikeProjection?.settlement)){this.held?.clear();window.stopWorldStick?.();this.input.keyboard.resetKeys()}
    const treeLayout=hikeTreeLayout(info,this.hikeProjection);info.trees.forEach(([tx,ty],i)=>{const x=tx*TILE+8,y=ty*TILE+12,p=this.projectPoint(x,y),style=treeLayout?.[i],tree=this.add.image(p.x,p.y,'tree:'+zone+':'+i).setOrigin(.5,50/58).setDepth(style?.depth??this.projectDepth(x,y)+1);if(this.hikeProjection)tree.setScale(style?.scale??.85);add(tree)});
    this.ambient=add(this.add.graphics().setDepth(-10));const heritage=TOWN_HERITAGE[zone];if(heritage){const layer=add(this.add.graphics().setDepth(-11));paintTownHeritage(layer,this.projectPoint(heritage.x,heritage.y),heritage.kind,this.hikeProjection?.settlement ? .75 : 1)}this.groundTraces=[];this.wildlifeTracks={anchor:null,history:[]};this.trackWildlife=null;this.stepLeft=false;
    this.crownFestival=crownFestivalPlan(info);this.crownFestivalLayer=this.crownFestival?add(this.add.graphics().setDepth(995)):null;this.crownFestivalKey='';
    this.harborFountain=harborFountainPlan(info);this.harborFountainLayer=this.harborFountain?add(this.add.graphics().setDepth(-12)):null;this.harborFountainKey='';
    this.sunCompass=sunCompassPlan(info);this.sunCompassLayer=this.sunCompass?add(this.add.graphics().setDepth(-12)):null;this.sunCompassKey='';
    this.exteriorMotion=townExteriorPlan(info,this.hikeProjection);this.exteriorMotionLayer=this.exteriorMotion.length?add(this.add.graphics().setDepth(995)):null;this.exteriorMotionKey='';
    const room=info.biome==='interior'?interiorDesign(info):null;this.roomMotion=room?roomMotionPlan(room,roomLampPositions(room)):null;this.roomMotionLayer=this.roomMotion?add(this.add.graphics().setDepth(-9)):null;this.roomMotionKey=null;
    this.animalSprites=new Map();this.companionPraises=new Map();this.scoutSeen=new Set();this.scoutLabelUntil=0;this.companionScoutArt=add(this.add.graphics().setDepth(998).setVisible(false));this.companionScoutLabel=add(this.add.text(0,0,'',{fontFamily:'Pixelify',fontSize:'8px',color:'#f6e5ba',stroke:'#293a31',strokeThickness:2,resolution:ZOOM*2}).setOrigin(.5).setDepth(999).setVisible(false));this.wildlife=add(this.add.graphics().setVisible(false));this.lastWildlifeCue=null;
    this.landRideLayer=null;this.minecartForeground=null;this.minecartPose=null;this.landRideStatus=null;this.lastLandRideFrame=null;
    if(info.transport){
      this.landRideLayer=add(this.add.graphics().setDepth(-80));
      if(info.transport==='minecart')this.minecartForeground=add(this.add.graphics().setDepth(1000));
      this.landRideStatus=add(this.add.text(320,325,'Preparing to depart…',{fontFamily:'Pixelify',fontSize:'9px',color:'#ffedc8',backgroundColor:'#263633e8',padding:{x:7,y:5},align:'center',resolution:ZOOM*2}).setOrigin(.5).setDepth(1002));
    }
    this.harborLife=['emberhaven','gullrock'].includes(zone)?add(this.add.graphics().setDepth(-8)):null;this.harborLifeFrame=null;
    this.ferryMarine=info.ferry?add(this.add.graphics().setDepth(-7)):null;this.ferryMarineFrame=null;this.ferryMarineSeen=null;
    this.ferryStatus=null;if(info.ferry)this.ferryStatus=add(this.add.text(320,173,'Crossing the channel…',{fontFamily:'Pixelify',fontSize:'10px',color:'#ffe6ae',backgroundColor:'#17392edc',padding:{x:5,y:3},resolution:ZOOM*2}).setOrigin(.5).setDepth(1002));
    this.springArt=null;this.springFrame=null;this.springPending=false;this.springFailedId=null;this.springLabels=[];if(zone===SPRING_ZONE){this.springArt=add(this.add.graphics().setDepth(-6));for(const q of SPRING_SEATS)this.springLabels.push(add(this.add.text(q.x+(q.id==='amber'?-46:q.id==='jade'?46:0),q.y-(q.id==='cloud'?50:40),q.label,{fontFamily:'Pixelify',fontSize:'9px',color:'#f4eac5',stroke:'#304943',strokeThickness:2,resolution:ZOOM*2}).setOrigin(.5).setDepth(999)));this.drawSprings(this.time.now)}
    this.bellArt=null;this.bellSign=null;this.bellPending=false;this.bellCueSeen=null;this.bellArtKey=null;this.bellTapped=null;const bellHud=document.getElementById('bell-hud');if(bellHud)bellHud.hidden=true;
    if(zone===BELL_ZONE){this.bellArt=add(this.add.graphics().setDepth(-4));this.bellSign=add(this.add.text(BELL_MARK.x,BELL_MARK.y-59,'Bell Court chimes',{fontFamily:'Pixelify',fontSize:'9px',color:'#ffe3ac',stroke:'#2e3026',strokeThickness:2,resolution:ZOOM*2}).setOrigin(.5).setDepth(1000));this.drawBells(this.time.now)}
    this.wispArt=null;this.wispLabel=null;this.wispFrame=null;this.wispPending=false;
    if(zone===WISP_ZONE){this.wispArt=add(this.add.graphics().setDepth(-6));this.wispLabel=add(this.add.text(0,0,'',{fontFamily:'Pixelify',fontSize:'9px',color:'#d8ffe4',stroke:'#1e3a32',strokeThickness:2,resolution:ZOOM*2}).setOrigin(.5).setDepth(901));this.drawWisp(this.time.now)}
    this.gatherNodes=gatheringNodes(zone);this.gatherArt=this.gatherNodes.length?add(this.add.graphics().setDepth(-2)):null;this.gatherFrame=null;this.gatherPending=false;
    this.tideArt=null;this.tideFrame=null;this.tidePending=false;
    if(zone===TIDE_ZONE){this.tideArt=add(this.add.graphics().setDepth(-8));this.drawTides(this.time.now)}
    this.vistaArt=null;this.vistaFrame=null;this.vistaPending=false;
    if(VISTAS[zone]){this.vistaArt=add(this.add.graphics().setDepth(-4));this.drawVista(this.time.now)}
    this.grottoArt=zone===GROTTO_ZONE?add(this.add.graphics().setDepth(-3)):null;this.grottoFrame=null;this.grottoPending=false;
    this.glassArt=null;this.glassFrame=null;if(zone===GLASS_ZONE){this.glassArt=add(this.add.graphics().setDepth(-3));paintGlassStation(this.glassArt,GLASS_MARK.x,GLASS_MARK.y,0,true);add(this.add.text(GLASS_MARK.x,GLASS_MARK.y-37,'Mosaic bench',{fontFamily:'Pixelify',fontSize:'8px',color:'#ffebc7',backgroundColor:'#573f33',padding:{x:2,y:1},resolution:ZOOM*2}).setOrigin(.5).setDepth(0))}
    if(zone===SKY_LENS_ZONE){const g=add(this.add.graphics().setDepth(-3));paintLensStand(g,SKY_LENS_MARK.x,SKY_LENS_MARK.y);add(this.add.text(SKY_LENS_MARK.x,SKY_LENS_MARK.y-29,'Stellar lens',{fontFamily:'Pixelify',fontSize:'8px',color:'#dbeedc',backgroundColor:'#253b47',padding:{x:2,y:1},resolution:ZOOM*2}).setOrigin(.5).setDepth(0))}
    this.archeryArt=null;this.archerySign=null;this.archeryActionArt=null;this.archeryFlight=null;this.archeryFeedback=null;
    const archeryHud=document.getElementById('archery-hud');if(archeryHud)archeryHud.hidden=true;
    if(zone===ARCHERY_ZONE){
      this.archeryArt=add(this.add.graphics().setDepth(ARCHERY_MARK.y-15));this.archeryActionArt=add(this.add.graphics().setDepth(997));
      this.archerySign=add(this.add.text(ARCHERY_MARK.x,93,'Wayfarer Archery Field',{fontFamily:'Pixelify',fontSize:'8px',color:'#f5d99f',backgroundColor:'#243b2fe8',padding:{x:5,y:3},resolution:ZOOM*2}).setOrigin(.5).setDepth(1000));
    }
    this.runeRead=false;this.runeArt=null;this.runeHud=document.getElementById('woodland-progress');this.runeHint=document.getElementById('woodland-clue');const woodlandHUD=document.getElementById('woodland-hud');if(woodlandHUD)woodlandHUD.hidden=!info.runeStones;if(this.runeHint)this.runeHint.hidden=true;
    if(info.rootheartAltar){const q=info.rootheartAltar;add(this.add.text(q.x,q.y-37,'Living amber',{fontFamily:'Pixelify',fontSize:'9px',color:'#f5e8bf',backgroundColor:'#342f29e8',padding:{x:4,y:2},resolution:ZOOM*2}).setOrigin(.5).setDepth(1000));}
    if(info.runeStones){
      this.runeArt=add(this.add.graphics().setDepth(-8));
      if(this.runeHint)this.runeHint.textContent=WOODLAND_CLUE;
      for(const stone of info.runeStones)add(this.add.text(stone.x,stone.y-25,stone.label,{fontFamily:'Pixelify',fontSize:'9px',color:'#f5eac8',backgroundColor:'#25392dd9',padding:{x:3,y:2},resolution:ZOOM*2}).setOrigin(.5).setDepth(1000));
    }
    this.fireflies=add(this.add.graphics().setDepth(998));this.fishingArt=add(this.add.graphics().setDepth(997));this.lastBite=null;this.lastCatchVisual=null;
    this.townParticles=townParticlePlan(zone)||trailParticlePlan(info);
    this.motes=Array.from({length:info.biome==='interior'?14:58},(_,i)=>({x:(i*139)%630+5,y:(i*83)%430+7,p:i*1.37}));
    this.population=new PopulationView(this,zone,window.realmCacheClaims?.()||this.me.claimedLoot||[]);
    this.landmarkLights=(info.landmarks||[]).filter(l=>l.kind==='lantern'||info.cave&&l.kind==='crystal').map(l=>({x:l.x*TILE+8,y:l.y*TILE-5,crystal:l.kind==='crystal',color:cavernMineral(info.id,l)?.glow})).concat(settlementPropLights(info));
    this.crystalGlints=caveCrystalPlan(info);
    if(info.districtStyle==='rootheart-sanctum')for(const x of [310,328,341])this.landmarkLights.push({x,y:166,color:0xf4df8d,crystal:true});
    this.regionalLightLayer=this.landmarkLights.length?add(this.add.graphics().setDepth(-8)):null;this.regionalLightFrame=null;
    this.campFires=(info.landmarks||[]).filter(l=>l.kind==='camp').map(l=>({x:l.x*TILE+8,y:l.y*TILE+10}));this.lavaEmbers=[];for(const [tx,ty,w,h] of info.lava||[])for(let x=tx;x<tx+w;x++)for(let y=ty;y<ty+h;y++){if((info.bridges||[]).some(([a,b,c,d])=>x>=a&&x<a+c&&y>=b&&y<b+d))continue;if((x*11+y*3)%4===0)this.lavaEmbers.push({x:x*TILE+8,y:y*TILE+8,phase:(x*7+y*13)*.27,bubble:(x*5+y*11)%7===0,bubblePeriod:5700+(x*433+y*677)%8700,bubbleOffset:(x*1879+y*1087)%9600})}this.riverRipples=[];for(const [tx,ty,w,h] of info.water||[])for(let x=tx;x<tx+w;x++)for(let y=ty;y<ty+h;y++){if((info.bridges||[]).some(([a,b,c,d])=>x>=a&&x<a+c&&y>=b&&y<b+d))continue;if((x*13+y*7)%3===0)this.riverRipples.push({x:x*TILE+3,y:y*TILE+5,phase:(x*7+y*13)*.27})}
    this.volcanicVents=volcanicVentPlan(info);this.lavaCurrents=lavaCurrentPlan(info);this.lavaCurrentLayer=this.lavaCurrents?add(this.add.graphics().setDepth(-14)):null;this.lavaCurrentKey='';
    this.riverIdentity=riverIdentityPlan(info);this.riverIdentityLayer=this.riverIdentity?add(this.add.graphics().setDepth(-9)):null;this.riverIdentityFrame=null;this.fenBridgeLanterns=fenBridgeLanternPlan(info);this.fenBridgeLanternLayer=this.fenBridgeLanterns?add(this.add.graphics().setDepth(-7)):null;this.fenBridgeLanternKey='';
    this.sunChamberLight=sunChamberLightPlan(info);this.sunChamberLightLayer=this.sunChamberLight?add(this.add.graphics().setDepth(-9)):null;this.sunChamberLightKey=null;
    this.iceHoleLife=frostglassHolePlan(info);this.iceReflections=frostglassReflectionPlan(info);this.iceReflectionLayer=this.iceReflections?add(this.add.graphics().setDepth(-80)):null;this.iceReflectionKey=null;
    this.waves=['emberhaven','gullrock'].includes(zone)?Array.from({length:90},(_,i)=>({x:(i*127)%620,y:(zone==='gullrock'?388:374)+(i*37)%(zone==='gullrock'?88:100),p:i*.92})):[];
    for(const b of info.buildings)if(b.name){
      const wayside=this.waysideFacades.find(f=>f.id===b.id),p=this.hikeProjection?this.projectPoint((b.x+b.w/2)*TILE,(b.y+b.h)*TILE+9):this.projectPoint((b.x+b.w/2)*TILE,b.y*TILE+8),name=this.locationNames['interior:'+b.id]||b.name;
      if(wayside)add(this.add.text(wayside.g.x+wayside.g.width/2,wayside.g.y-3,name,{fontFamily:'Pixelify',fontSize:'7px',color:'#fff1d1',stroke:'#26342d',strokeThickness:1,resolution:ZOOM*2}).setOrigin(.5,1).setDepth(1000));
      else add(this.add.text(p.x,p.y-(this.hikeProjection?.settlement?44:this.hikeProjection?45:townExteriorLabelLift(this.exteriorMotion,b.id)),name,{fontFamily:'Pixelify',fontSize:'8px',color:'#fff1d1',backgroundColor:'#26342d',padding:{x:3,y:2},resolution:ZOOM*2}).setOrigin(.5).setDepth(this.hikeProjection?.settlement?992:0))
    }
    if(info.biome==='interior'){const desk=interiorServicePoint(zone);const role=merchantProfile(zone)?.role||({inn:'Innkeeper',temple:'Priest',hall:'Steward',study:'Archivist',home:'Resident'})[info.building.kind]||'Service';if(desk)add(this.add.text(desk.x,desk.y-37,role.toUpperCase(),{fontFamily:'Pixelify',fontSize:'7px',color:'#fff0c4',backgroundColor:'#21372e',padding:{x:2,y:1},resolution:ZOOM*2}).setOrigin(.5).setDepth(1000));}
    const gates=worldInteractions(zone);
    for(const q of gates){
      if(info.transport)continue;
      // Doors have a tiny threshold marker, while trails have visible signposts.
      const pos=this.projectPoint(q.x,q.y);
      const marker=this.add.graphics().setDepth(-5);
      marker.fillStyle(0xc7a263,.85);
      if(q.transport&&!q.trailEnd){paintLandStation({fillStyle:'#000000',fillRect(x,y,w,h){marker.fillStyle(parseInt(this.fillStyle.slice(1),16),1);marker.fillRect(x,y,w,h)}},q.presentation||q.transport,pos.x,pos.y)}else if(q.stair){marker.fillStyle(0xffdd91,.85);marker.fillRect(pos.x-4,pos.y+1,8,2)}else if(q.direction){paintWaymark({fillStyle:'#000000',fillRect(x,y,w,h){marker.fillStyle(parseInt(this.fillStyle.slice(1),16),1);marker.fillRect(x,y,w,h)}},info,q,pos.x,pos.y)}
      else{marker.fillRect(pos.x-5,pos.y-1,10,2);marker.fillRect(pos.x-3,pos.y-3,6,1)}
      add(marker);
      const stationLabel=transportSignLabel(q,gates,(x,y)=>this.projectPoint(x,y)),dockCaption=ferryDockCaption(q,this.locationNames),stairCaption=stairGateCaption(q,this.locationNames[q.destination]||zoneInfo(q.destination)?.name);
      if(q.direction&&stationLabel!=='')add(this.add.text(pos.x,Math.max(9,pos.y-(q.transport?55:stairCaption||dockCaption?45:30)),q.transport?stationLabel:stairCaption||dockCaption||this.locationNames[q.destination]||(q.canopy?'Canopy ladder':q.ruin?'Sun labyrinth':q.thermalSpring?'Steamveil Baths':q.iceLake?'Frostglass Lake':q.volcanic?'Cinderfall Gorge':q.woodland?'Moonroot Grove':q.district?'Artisan arcade':q.preservePopulation?'Sea grotto':q.label.split(' → ').at(-1).replace('Return to ','').replace('Continue to ','')),{fontFamily:'Pixelify',fontSize:stairCaption||dockCaption?'7px':'8px',color:'#fff0c4',backgroundColor:'#21372e',padding:{x:2,y:1},resolution:ZOOM*2}).setOrigin(.5).setDepth(q.transport?1000:0));
    }
    const mine=this.avatar(this.me);
    const hike=this.hikeProjection,camera=this.cameras.main,zoom=info.transport?rideCameraZoom(info.presentation||info.transport,camera.width,camera.height,ZOOM):hikeZoom(hike,camera.width,camera.height)??ZOOM;
    camera.setZoom(zoom).setBounds(margin?-margin:0,margin?-margin:0,hike?hike.width:COLS*TILE+2*margin,hike?hike.height:ROWS*TILE+2*margin).startFollow(mine.box,true,1,1,0,hike?(hike.cameraLift??35):0).setRoundPixels(true);
    const pos=this.projectPoint(this.me.x,this.me.y);
    camera.scrollX=pos.x-camera.width/(2*zoom);
    camera.scrollY=pos.y-(hike?(hike.cameraLift??35):0)-camera.height/(2*zoom);
    if(!this.reduced)this.cameras.main.fadeIn(220,...locationTheme(info).fade);
    if(previous&&previous!==zone&&(info.biome!=='interior'||info.story||zoneInfo(previous)?.story))this.locationTitle(info,discovered);
  }
  locationTitle(info,discovered){
    const banner=document.getElementById('location-banner');if(!banner)return;
    const theme=locationTheme(info);if(banner.dataset)banner.dataset.theme=theme.key;banner.style?.setProperty?.('--arrival-accent',theme.accent);banner.style?.setProperty?.('--arrival-shadow',theme.shadow);const sigil=document.getElementById('location-sigil')?.getContext?.('2d');if(sigil)paintLocationSigil(sigil,info);
    document.getElementById('location-title').textContent=this.locationNames[info.id]||info.name;
    const floor=roomFloorLabel(info);
    document.getElementById('location-detail').textContent=floor?[floor,discovered?'New room discovered':info.story?info.subtitle:''].filter(Boolean).join(' · '):discovered?'New location discovered':info.subtitle||'';
    banner.classList.remove('location-arrive');void banner.offsetWidth;banner.classList.add('location-arrive');
    clearTimeout(this.locationTimer);this.locationTimer=setTimeout(()=>banner.classList.remove('location-arrive'),1900);
    if(discovered)sound('discover');
  }
  updateLocationNames(names){this.locationNames=names||{};if(this.zone&&this.ambient)this.renderZone(this.zone)}
  remoteTeleport(data){
    const previous=this.zone;delete this.me.ferryTransit;this.travelTicket++;this.travelPending=false;this.held.clear();window.stopWorldStick?.();this.input.keyboard.resetKeys();Object.assign(this.me,{zone:data.zone,x:data.x,y:data.y,facing:'down',moving:false});this.players.set(this.selfId,{...this.me});this.lastSent='';this.travelAt=this.time.now;this.renderZone(data.zone);if(previous===data.zone||zoneInfo(data.zone)?.biome==='interior')this.locationTitle(zoneInfo(data.zone),false);sound('travel')
  }
  resumePosition(p){
    if(!p||this.me?.id!==p.id)return;
    this.travelTicket++;this.travelPending=false;this.held.clear();window.stopWorldStick?.();this.input.keyboard.resetKeys();
    const changed=this.zone!==p.zone;Object.assign(this.me,p,{moving:false});this.players.set(this.selfId,{...this.me});this.lastSent='';this.travelAt=this.time.now;
    if(changed)this.renderZone(p.zone);else this.placeAvatar(this.avatar(this.me),p.x,p.y);
  }
  interact(q=null){
    if(!this.socket.connected||this.travelPending||['spectator-panel','possession-panel','world-draft-panel','dm-reward-panel','dm-objectives-panel'].some(id=>!document.getElementById(id)?.hidden))return;
    const automatic=!!q,me=this.me;
    if(!automatic){
      const choice=selectWorldInteraction({gate:closestInteraction(this.zone,me.x,me.y),animal:this.nearCompanion(),wild:this.nearWildlife(),population:this.population?.near(me.x,me.y),service:nearInteriorService(this.zone,me.x,me.y),camp:nearCamp(this.zone,me.x,me.y),resource:nearbyGathering(this.zone,me.x,me.y),rune:nearbyWoodlandRune(this.zone,me.x,me.y),archery:archeryInteraction(me,realmNow(this.socket)),vista:vistaInteraction(me),monument:monumentInteraction(me),naturalist:this.nearNaturalist(),lens:skyLensInteraction(me),glass:glassInteraction(me),grotto:grottoInteraction(me),tidepool:tidepoolInteraction(me,realmNow(this.socket)),wisp:wispInteraction(me,realmNow(this.socket)),bell:bellInteraction(me,realmNow(this.socket)),spring:springInteraction(me,realmNow(this.socket)),activeFish:!!activeFishing(me,realmNow(this.socket)),canFish:!!fishingSpot(this.zone,me.x,me.y)});
      if(!choice)return;
      if(choice.kind==='animal'){window.openCompanion?.(choice.value.data);return}
      if(choice.kind==='wild'){window.openWildlife?.(choice.value);return}
      if(choice.kind==='population'){
        const near=choice.value,zone=this.zone,ticket=this.travelTicket;
        if(this.populationPending)return;
        this.populationPending=true;this.socket.emit('move',{x:me.x,y:me.y,facing:me.facing,moving:false,zone:me.zone});
        this.socket.timeout(4000).emit(near.kind==='loot'?'claim-loot':'talk-npc',{id:near.id},(err,data)=>{
          this.populationPending=false;if(err||data?.error){sound('error');window.worldNotice?.(data?.error||'Try again');return}
          if(data?.lootId){this.me.claimedLoot=[...new Set([...(window.realmCacheClaims?.()||this.me.claimedLoot||[]),...(data.profile?.claimedLoot||[]),data.lootId])];this.population?.claim(data.lootId);window.refreshProfile?.(data.profile);}
          if(data?.lesson&&data.profile){window.refreshProfile?.(data.profile);sound('join')}
          if(this.zone===zone&&this.travelTicket===ticket){if(data?.customNpc)window.openCustomNpc?.(data.customNpc);else if(near.kind==='npc'&&data?.name&&!this.me.ghost)window.openNpcEncounter?.({id:near.id,name:data.name,role:data.role,message:data.message,resident:data.resident});else if(data?.resident)window.openBuildingService?.();}
          if(data?.lootId&&data.rewards)window.worldLoot?.(data.rewards,data.message);else if(data?.message)window.worldNotice?.(data.message);
        });return;
      }
      if(choice.kind==='service'){window.openBuildingService?.();return}
      if(choice.kind==='camp'){window.openCamp?.();return}
      if(choice.kind==='resource'){this.collectResource();return}
      if(choice.kind==='spring'){this.soakSpring();return}
      if(choice.kind==='bell'){this.startBells();return}
      if(choice.kind==='wisp'){this.followWisp(choice.value);return}
      if(choice.kind==='tidepool'){this.searchTidepool(choice.value);return}
      if(choice.kind==='grotto'){this.lightGrotto(choice.value);return}
      if(choice.kind==='glass'){this.socket.emit('move',{x:me.x,y:me.y,facing:me.facing,moving:false,zone:me.zone});window.openGlassMosaic?.();return}
      if(choice.kind==='lens'){this.socket.emit('move',{x:me.x,y:me.y,facing:me.facing,moving:false,zone:me.zone});window.openSkyLens?.();return}
      if(choice.kind==='naturalist'){this.recordNaturalist(choice.value);return}
      if(choice.kind==='monument'){this.studyMonument();return}
      if(choice.kind==='vista'){this.observeLookout();return}
      if(choice.kind==='archery'){this.playArchery();return}
      if(choice.kind==='rune'){this.touchRune(choice.value);return}
      if(choice.kind==='fish'){this.fish();return}
      q=choice.value;
    }
    const transit=landRideProgress(me,realmNow(this.socket));
    if(transit&&q.disembark&&!landRideExitReady(me,realmNow(this.socket))){window.worldNotice?.(transit.remaining?'Still travelling. Arrival in '+transit.remaining+'s.':'Docking…');return}
    this.travelPending=true;const ticket=++this.travelTicket;this.travelAt=this.time.now;
    // A land ride has a server-owned fixed passenger seat. Sending a move
    // from that seat is invalid and only delays the disembark event. Walking
    // and ferry arrivals still flush their real position before interacting.
    if(!transit)this.socket.emit('move',{x:me.x,y:me.y,facing:me.facing,moving:false,zone:me.zone});
    this.socket.timeout(4000).emit('interact',{id:q.id},(err,data)=>{
      if(ticket!==this.travelTicket)return;this.travelPending=false;
      if(err||!data?.player){sound('error');window.worldNotice?.(data?.error||'Try again');return;}
      this.me={...data.player};this.players.set(this.selfId,{...this.me});this.lastSent='';window.refreshProfile?.(data.player);
      if(!automatic){this.held.clear();window.stopWorldStick?.();this.input.keyboard.resetKeys();}sound('travel');const rideKind=zoneInfo(this.me.zone)?.presentation||zoneInfo(this.me.zone)?.transport;if(['sled','camel'].includes(rideKind))sound('transport-'+rideKind);this.renderZone(this.me.zone,!!data.notice);this.travelAt=this.time.now;if(data.journeyStamp){if(!data.notice)sound(data.journeyStamp.complete?'loot-epic':'loot-rare');window.worldNotice?.(data.journeyStamp.message)}
    });
  }

  avatar(p) {
    let a = this.avatars.get(p.id);
    if (!a) {
      const sprite = this.add.sprite(0, 0, `race${p.race}`, 'down0').setOrigin(0.5, 0.95).setScale(RACES[p.race].size * .82);
      const label = this.add.text(0, -31 * RACES[p.race].size * .82, p.name, { fontFamily: 'Pixelify', fontSize: '6px',
        color: '#fbebcf', stroke: '#172c27', strokeThickness: 1, resolution: ZOOM * 2 }).setOrigin(0.5, 1);
      const shadow=this.add.ellipse(0,-1,16,5,0x142620,.36),aura=this.add.graphics(),draw=this.projectPoint(p.x,p.y);a = {sprite,label,shadow,aura,logical:{x:p.x,y:p.y},box:this.add.container(draw.x,draw.y,[aura,shadow,sprite,label]).setDepth(this.projectDepth(p.x,p.y))};
      this.avatars.set(p.id, a);
    }
    return a;
  }

  say(id, text) {
    const a = this.avatars.get(id);
    if (!a) return;
    a.bubble?.destroy();
    const bubble = this.add.text(0, -32 * a.sprite.scaleY - 12, text, { fontFamily: 'Pixelify', fontSize: '8px', color: '#fff0ce',
      backgroundColor: '#142e2c', padding: { x: 3, y: 2 }, wordWrap: { width: 110, useAdvancedWrap: true }, resolution: ZOOM * 2 }).setOrigin(0.5, 1);
    a.box.add(bubble);
    a.bubble = bubble;
    this.time.delayedCall(5000, () => {if(bubble.scene)bubble.destroy();});
    if(id===this.selfId&&loveMessage(text))this.startLoveVisitor();
  }

  // Just a secret little visual moment for the player who typed the phrase.
  // It never moves or changes a real NPC, other player, or authoritative object.
  clearLoveVisitor(){
    const v=this.loveVisitor;if(!v)return;v.sprite.destroy();v.hearts.destroy();this.loveVisitor=null;
  }
  startLoveVisitor(){
    const me=this.me,z=zoneInfo(this.zone);
    if(this.loveVisitor||!me||me.ghost||me.hp<1||me.zone!==this.zone||z?.transport||z?.ferry||document.body.dataset.board==='true')return;
    const route=loveVisitorRoute(me,(x,y)=>canStand(x,y,this.zone));if(!route)return;
    const race=1,scale=RACES[race].size*.82;
    const sprite=this.add.sprite(0,0,'race'+race,'sideIdle0').setOrigin(.5,.95).setScale(scale).setAlpha(0);
    const hearts=this.add.graphics().setDepth(998);
    this.loveVisitor={route,sprite,hearts,scale,zone:this.zone,start:this.time.now};
  }
  drawLoveVisitor(time){
    const v=this.loveVisitor;if(!v)return;
    const me=this.me;if(!me||me.ghost||me.hp<1||v.zone!==this.zone||document.body.dataset.board==='true'){this.clearLoveVisitor();return}
    const f=loveVisitorFrame(v.route,time-v.start,me,this.reduced);if(!f){this.clearLoveVisitor();return}
    const at=this.projectPoint(f.x,f.y),target=this.projectPoint(me.x,me.y),facing=this.visualFacing(f.facing),dir=facing==='left'||facing==='right'?'side':facing,step=f.moving?Math.floor(time/125)%4:0;
    v.sprite.setPosition(at.x,at.y).setDepth(this.projectDepth(f.x,f.y)).setFrame(f.moving?dir+step:dir+'Idle0').setFlipX(facing==='left').setAlpha(f.alpha);
    v.hearts.clear();heartPixels(v.hearts,at.x,at.y-34*v.scale,1,.82*f.alpha);
    if(f.kiss!==null){const k=f.kiss,x=at.x+(target.x-at.x)*k,y=at.y-20*v.scale-10*Math.sin(k*Math.PI);heartPixels(v.hearts,x,y,1,Math.max(.1,1-k)*f.alpha)}
  }

  act(id, action) {
    const a = this.avatars.get(id);
    if (!a) return;
    const icon = '✦';
    const hue=action.match(/fire|flame|burn|hellish|explosion|breath/i)?0xf5a464:action.match(/shadow|dark|raven|vanish/i)?0xb2a2eb:action.match(/water|tide|wave|bubble/i)?0x79dce0:0xf0d090;
    if(!this.reduced){
      for(let i=0;i<15;i++){
        const q=i*Math.PI*2/15;
        const spark=this.add.rectangle(a.box.x,a.box.y-14,2+(i%3),2+(i%2),hue,.85).setDepth(9998);
        this.tweens.add({targets:spark,x:spark.x+Math.cos(q)*(15+(i%4)*5),y:spark.y+Math.sin(q)*23,alpha:0,scale:.3,duration:440+(i%3)*160,ease:'Quad.easeOut',onComplete:()=>spark.destroy()})
      }
    }
    for (let i = 0; i < (this.reduced?1:2); i++) {
      const angle = i * Math.PI / 4;
      const spark = this.add.text(a.box.x, a.box.y - 10, icon, { fontSize: '10px', resolution: ZOOM * 2 }).setOrigin(0.5).setDepth(9999);
      this.tweens.add({ targets: spark, x: spark.x + Math.cos(angle) * 30, y: spark.y + Math.sin(angle) * 30,
        alpha: 0, duration: 900, onComplete: () => spark.destroy() });
    }
  }

  hop(id){
    const a=this.avatars.get(id);if(!a||a.jumpStart&&this.time.now-a.jumpStart<490)return;
    a.jumpStart=this.time.now;sound('jump');
  }
  pose(a, { facing, moving, equipment, ghost, victoryAuraUntil }) {
    const aura=a.aura;if(aura){aura.clear();if(!ghost&&Number(victoryAuraUntil)>realmNow(this.socket)){const t=this.reduced?0:this.time.now*.0025,scale=a.sprite.scaleX,r=12*scale; aura.fillStyle(0xffd16e,.11+.045*Math.sin(t));aura.fillEllipse(0,-2,r*3,r*.9);aura.lineStyle(1,0xf8ce78,.8);aura.strokeEllipse(0,-2,r*2.5,r*.75);for(let i=0;i<5;i++){const q=t+i*Math.PI*2/5;aura.fillStyle(0xffde92,.55+.25*Math.sin(q));aura.fillRect(Math.cos(q)*r,-5-(i*7+t*5)%31,1.5,1.5)}}}
    const gearKey=JSON.stringify(equipment||{});if(a.gearKey!==gearKey){
      if(a.gear){a.gear.destroy();a.gear=null}
      if(a.gearTexture){this.textures.remove(a.gearTexture);a.gearTexture=null}
      if(equipment&&Object.values(equipment).some(Boolean)){
        const key='gear:'+(++this.gearSerial);
        createEquipmentArt(this.textures,key,equipment);a.gearTexture=key;
        a.gear=this.add.sprite(0,0,key,'down0').setOrigin(.5,.95).setScale(a.sprite.scaleX);a.box.addAt(a.gear,3)
      }
      a.gearKey=gearKey;
    }
    facing=this.visualFacing(facing);const dir = facing === 'left' || facing === 'right' ? 'side' : facing;
    const step=moving?Math.floor(this.time.now/115)%4:this.reduced?0:Math.floor((this.time.now+a.box.x*9)/580)%4;
    const frame=moving?dir+step:dir+'Idle'+step;a.sprite.setFrame(frame).setFlipX(facing==='left').setAlpha(ghost?.42:1);if(ghost)a.sprite.setTint(0xc2f5da);else a.sprite.clearTint();a.gear?.setFrame(frame).setFlipX(facing==='left').setAlpha(ghost?.26:1);a.label.setVisible(!ghost);a.shadow.setAlpha(ghost?.1:.36);
    const progress=a.jumpStart?Math.min(1,(this.time.now-a.jumpStart)/490):1;
    const height=progress<1?Math.sin(progress*Math.PI)*15:0;
    a.sprite.y=-height;if(a.gear)a.gear.y=-height;a.label.x=0;a.label.y=-31*a.sprite.scaleY-height;a.shadow.setScale(1-height*.018);if(a.bubble?.scene){a.bubble.x=0;a.bubble.y=a.label.y-a.label.height-3;}
    if(a.jumpStart&&progress===1){a.jumpStart=0;if(a===this.avatars.get(this.selfId))sound('step-'+surfaceAt(this.zone,this.me.x,this.me.y))}
    a.box.setDepth(this.projectDepth(a.logical.x,a.logical.y));
  }

  nearCompanion(){return [...(this.animalSprites?.values()||[])].filter(a=>a.g.visible&&!a.data.ownerId&&Math.hypot(a.x-this.me.x,a.y-this.me.y)<48).sort((a,b)=>Math.hypot(a.x-this.me.x,a.y-this.me.y)-Math.hypot(b.x-this.me.x,b.y-this.me.y))[0]}
  praiseCompanion(data){
    if(data?.zone!==this.zone||typeof data.id!=='string'||typeof data.ownerId!=='string'||!Number.isFinite(data.at)||data.until!==data.at+2400||data.until<=realmNow(this.socket)||!this.companionPraises)return;
    const old=this.companionPraises.get(data.id);if(old&&old.at>=data.at)return;
    this.companionPraises.set(data.id,data);if(this.companionPraises.size>64)this.companionPraises.delete(this.companionPraises.keys().next().value);
  }
  drawCompanions(time,delta){
    const now=realmNow(this.socket);for(const [id,p] of this.companionPraises||[])if(p.until<=now)this.companionPraises.delete(id);

    const visible=(window.realmCompanions||[]).filter(a=>a.zone===this.zone),ids=new Set(visible.map(a=>a.id));
    for(const [id,a] of this.animalSprites||[])if(!ids.has(id)){this.zoneObjects=this.zoneObjects.filter(o=>o!==a.g&&o!==a.handlerGraphics&&o!==a.nameLabel);a.g.destroy();a.handlerGraphics?.destroy();a.nameLabel?.destroy();this.animalSprites.delete(id)}
    // Stable previous-frame parking choices make nearby companions fan out
    // when the party is idle, without introducing any new gameplay collisions.
    const parking=new Map(visible.map(d=>[d.id,d.ownerId?this.animalSprites?.get(d.id)?.parkingGoal:{x:d.x,y:d.y}]).filter(([,q])=>q&&Number.isFinite(q.x)&&Number.isFinite(q.y)));
    for(const data of visible){
      const profile=data.ownerId===this.selfId?this.me:this.players.get(data.ownerId);
      const rendered=data.ownerId!==this.selfId&&this.avatars.get(data.ownerId)?.logical;
      const owner=profile&&rendered?{...profile,x:rendered.x,y:rendered.y}:profile;
      if(data.ownerId&&(!owner||owner.zone!==this.zone)){parking.delete(data.id);const a=this.animalSprites.get(data.id);a?.g.setVisible(false);a?.nameLabel?.setVisible(false);continue;}
      const stand=(x,y)=>canStand(x,y,this.zone)&&canStand(x-9,y,this.zone)&&canStand(x+9,y,this.zone);
      let a=this.animalSprites.get(data.id);
      const nearby=[];if(owner&&!owner.moving){
       for(const [other,q] of parking)if(other!==data.id&&Math.hypot(q.x-owner.x,q.y-owner.y)<100)nearby.push({...q,clearance:34});
       for(const p of [this.me,...this.players.values()])if(p.id!==data.ownerId&&!p.ghost&&p.zone===this.zone&&Math.hypot(p.x-owner.x,p.y-owner.y)<90)nearby.push({x:p.x,y:p.y,clearance:20});
      }
      const goal=owner?companionTarget(owner,data.id,time,stand,this.reduced,a,nearby):{x:data.x,y:data.y};
      if(!goal){parking.delete(data.id);a?.g.setVisible(false);a?.nameLabel?.setVisible(false);continue}
      parking.set(data.id,goal);
      if(!a){const g=this.add.graphics();this.zoneObjects.push(g);a={g,x:goal.x,y:goal.y,facing:companionInitialFacing(data.id)};this.animalSprites.set(data.id,a)}
      a.data=data;a.handler=data.handler;a.parkingGoal=goal;
      const old={x:a.x,y:a.y};
      if(owner){const next=companionStep(a,goal,owner,delta,stand);Object.assign(a,next)}else{a.x=goal.x;a.y=goal.y;a.moving=false}
      const pos=this.projectPoint(a.x,a.y);
      if(this.hikeProjection){const v=this.visualMotion(a.x-old.x,a.y-old.y);if(Math.abs(v.dx)>Math.max(.025,Math.abs(v.dy)*.35))a.displayFacing=v.dx<0?'left':'right'}
      a.g.clear().setVisible(true).setDepth(this.projectDepth(a.x,a.y)).setPosition(pos.x,pos.y);
      if(data.handlerOnly)paintHandler(a.g);else{
       const facing=(this.hikeProjection?a.displayFacing:a.facing)||'right',praise=companionPraiseAge(this.companionPraises?.get(data.id),now,this.zone,data.id,data.ownerId);
       const frame=praise!==null&&!this.reduced&&!a.moving?Math.floor(praise/100):companionAnimationFrame(data.id,time,!!a.moving,this.reduced);
       const rest=companionRestState(a.restSince,time,!!owner&&!owner.moving&&!a.moving&&praise===null&&!this.reduced&&['husky','camel','horse','mule'].includes(data.species));
       a.restSince=rest.since;
       paintCompanion(a.g,data.species,!!a.moving,frame,!!data.ownerId,facing,this.reduced,praise!==null,rest.ready,rest.ready?Math.min(1,(time-rest.since-1750)/550):0);if(praise!==null)paintCompanionPraise(a.g,data.species,praise,facing,this.reduced)
      }
      if(data.handler&&!data.handlerOnly){if(!a.handlerGraphics){a.handlerGraphics=this.add.graphics();this.zoneObjects.push(a.handlerGraphics);paintHandler(a.handlerGraphics)}const h=this.projectPoint(a.x-20,a.y+2);a.handlerGraphics.setPosition(h.x,h.y).setDepth(this.projectDepth(a.x-20,a.y+2))}
      if((!data.handler||data.handlerOnly)&&a.handlerGraphics){this.zoneObjects=this.zoneObjects.filter(o=>o!==a.handlerGraphics);a.handlerGraphics.destroy();a.handlerGraphics=null}
      if(data.ownerId&&typeof data.name==='string'&&data.name.trim()){
        if(!a.nameLabel){a.nameLabel=this.add.text(0,0,data.name,{fontFamily:'Pixelify',fontSize:'6px',color:'#f6e5ba',stroke:'#26392e',strokeThickness:1,resolution:ZOOM*2}).setOrigin(.5,1).setDepth(1000);this.zoneObjects.push(a.nameLabel)}
        if(a.nameLabel.text!==data.name)a.nameLabel.setText(data.name);
        a.nameLabel.setVisible(true).setPosition(pos.x,pos.y-companionNameGeometry(data.species).top-3);
      }else if(a.nameLabel){this.zoneObjects=this.zoneObjects.filter(o=>o!==a.nameLabel);a.nameLabel.destroy();a.nameLabel=null}
    }
  }
  drawCompanionScout(time){
    const g=this.companionScoutArt,label=this.companionScoutLabel,me=this.me;if(!g||!label||!me)return;
    const own=[...(this.animalSprites?.values()||[])].find(a=>a.data?.ownerId===this.selfId&&['fox','wolf'].includes(a.data.species));
    const target=companionScoutTarget({...me,id:this.selfId},own,this.population?.caches,[this.currentWildlife,this.currentAmbientWildlife].filter(Boolean),{trail:!!zoneInfo(this.zone)?.trail,blocked:!!window.wildlifeEncounterBlocked||document.body.dataset.board==='true'||document.body.dataset.customWorld==='true'});
    g.clear().setVisible(!!target);if(!target){label.setVisible(false);return}
    if(!this.scoutSeen.has(target.id)){this.scoutSeen.add(target.id);if(this.scoutSeen.size>32)this.scoutSeen.delete(this.scoutSeen.values().next().value);this.scoutLabelUntil=time+2200}
    label.setVisible(time<this.scoutLabelUntil);
    const anchor=this.projectPoint(own.x,own.y),dest=this.projectPoint(target.x,target.y);paintCompanionScout(g,anchor,{...dest,kind:target.kind},time,this.reduced);
    if(label.text!==target.label)label.setText(target.label);label.setPosition(anchor.x,anchor.y-companionNameGeometry(own.data.species).top-17);
  }
  nearWildlife(){
    if(this.me.hp===0||window.wildlifeEncounterBlocked||!this.wildlife?.visible)return null;
    const w=this.currentWildlife;if(!w||!w.encounterable||w.zone!==this.zone||Math.hypot(w.x-this.me.x,w.y-this.me.y)>68)return null;
    return nearbyEncounterWildlife(this.zone,this.me.x,this.me.y,realmNow(this.socket),window.realmWildlifeClaims||[]);
  }
  nearNaturalist(){
    if(this.me.ghost||this.me.hp<=0||window.wildlifeEncounterBlocked||!this.wildlife?.visible)return null;
    const n=naturalistNear(this.me,this.currentAmbientWildlife);return n&&!n.known?n:null;
  }
  recordNaturalist(sighting){
    if(this.naturalistPending||this.travelPending||!sighting)return;
    this.naturalistPending=true;const me=this.me;this.socket.emit('move',{x:me.x,y:me.y,zone:me.zone,facing:me.facing,moving:false});
    this.socket.timeout(4000).emit('naturalist-sighting',{sightingId:sighting.id},(err,result)=>{
      this.naturalistPending=false;if(err||result?.error){window.worldNotice?.(result?.error||'Try again.');return}
      if(result.profile){me.naturalistJournal=result.profile.naturalistJournal||{};window.refreshProfile?.(result.profile)}
      if(result.reward)sound('join');window.worldNotice?.(result.message);
    });
  }
  drawWildlife(){
    const g=this.wildlife;if(!g)return;const now=realmNow(this.socket),rare=woodlandSighting(this.zone,now),wild=encounterWildlife(this.zone,now,window.realmWildlifeClaims||[]),p=rare||wild||ambientWildlife(this.zone,now);this.currentWildlife=rare?null:wild;this.currentAmbientWildlife=rare||wild?null:p;this.trackWildlife=rare?null:p;
    if(!p){g.setVisible(false);return}
    const display=this.projectPoint(p.x,p.y);g.clear().setVisible(true).setPosition(display.x,display.y).setDepth(this.projectDepth(p.x,p.y)).setAlpha(this.reduced?1:Math.max(0,p.alpha));
    const visual={...p,facing:this.visualFacing(p.facing)};if(rare)paintBigfoot(g,visual,this.reduced);else paintAmbientWildlife(g,visual,this.reduced);
    if(rare&&this.lastWildlifeCue!==p.id&&Math.hypot(this.me.x-p.x,this.me.y-p.y)<80){this.lastWildlifeCue=p.id;sound('wildlife')}
  }

  fish(){
    if(this.fishingPending||this.travelPending||document.body.dataset.board==='true'||document.body.dataset.customWorld==='true')return;
    const me=this.me,cast=activeFishing(me,realmNow(this.socket)),now=realmNow(this.socket);
    if(cast&&now<cast.biteAt){window.worldNotice?.('Wait for the bobber to dip.');return}
    this.fishingPending=true;this.socket.emit('move',{x:me.x,y:me.y,zone:this.zone,facing:me.facing,moving:false});
    this.socket.timeout(4000).emit('fishing',cast?{action:'reel',id:cast.id}:{action:'start'},(err,result)=>{
     this.fishingPending=false;if(err||result?.error){sound('error');window.worldNotice?.(result?.error||'Try again.');return}
     if(result.profile){this.me.fishing=result.profile.fishing||null;window.refreshProfile?.(result.profile)}
     if(result.caught){if(cast&&cast.zone===this.zone)this.lastCatchVisual={kind:result.caught,length:result.length,origin:{x:cast.x,y:cast.y},tip:{x:cast.originX,y:cast.originY},water:cast.water,startedAt:this.time.now};sound(itemRarity(result.caught)==='common'?'fish-catch':'loot-'+itemRarity(result.caught));window.worldNotice?.(result.message)}
     else if(result.cast){if(!result.replay)sound('fish-cast');window.worldNotice?.(result.message||'Wait for a bite.')}
     else{sound('error');window.worldNotice?.(result.message||'The fish escaped.')}
    })
  }
  drawSprings(time){
    if(!this.springArt||!this.me)return;const now=realmNow(this.socket),me=this.me,s=springActive(me,now),key=(this.reduced?0:Math.floor(time/100))+':'+(s?.id||'idle');if(key!==this.springFrame){this.springFrame=key;this.springArt.clear();paintSpringSteam(this.springArt,time,this.reduced,s)}
    for(const [i,l] of this.springLabels.entries()){const q=SPRING_SEATS[i];l.setVisible(Math.hypot(me.x-q.x,me.y-q.y)<100&&!s)}
    if(s&&now>=s.readyAt&&s.id!==this.springFailedId&&!this.springPending&&!me.moving&&!me.ghost&&me.hp>0)this.soakSpring(true);
  }
  soakSpring(automatic=false){
    const me=this.me,now=realmNow(this.socket),s=springActive(me,now);if(this.springPending||this.travelPending||!springNear(me)||me.ghost||me.hp<1)return;
    if(s&&now<s.readyAt){if(!automatic)window.worldNotice?.('Stay still in the mineral water · '+Math.ceil((s.readyAt-now)/1000)+'s.');return}
    this.springPending=true;this.socket.emit('move',{x:me.x,y:me.y,zone:this.zone,facing:me.facing,moving:false});
    this.socket.timeout(4000).emit('steamveil-soak',s?{action:'finish',id:s.id}:{action:'start'},(err,result)=>{
      this.springPending=false;if(err||result?.error){if(automatic&&s)this.springFailedId=s.id;window.worldNotice?.(result?.error||'Try again.');return}
      if(result.profile){me.thermalSpring=result.profile.thermalSpring||null;window.refreshProfile?.(result.profile)}
      if(result.healed)sound('join');window.worldNotice?.(result.message);
    });
  }
  sendBell(d){
    const me=this.me;if(this.bellPending||this.travelPending||!bellNear(me)||me.ghost||me.hp<1)return;
    this.bellPending=true;this.socket.emit('move',{x:me.x,y:me.y,zone:this.zone,facing:me.facing,moving:false});
    this.socket.timeout(4000).emit('bell-court',d,(err,result)=>{
      this.bellPending=false;if(err||result?.error){sound('error');window.worldNotice?.(result?.error||'Try again.');return}
      if(result.profile){me.bellCourt=result.profile.bellCourt||null;window.refreshProfile?.(result.profile)}
      if(result.item){window.worldLoot?.({[result.item]:1,gold:result.gold},result.message,true);return}
      if(result.verse||result.completed||result.mistake)window.worldNotice?.(result.message);
    });
  }
  startBells(){const now=realmNow(this.socket),r=bellRound(this.me,now);if(r&&now<r.readyAt){window.worldNotice?.('Listen to the full melody first.');return}this.sendBell(r?{action:'replay',id:r.id}:{action:'start'})}
  playBellNote(note){const now=realmNow(this.socket),r=bellRound(this.me,now),t=bellPresentation(r,now);if(!t?.ready||!bellNear(this.me)||this.bellPending||this.me.ghost||this.me.hp<1)return;this.bellTapped={note,until:this.time.now+360};sound('bell-note-'+note);this.sendBell({action:'note',id:r.id,step:r.step,note})}
  drawBells(time){
    const hud=document.getElementById('bell-hud');if(!hud)return;
    if(!this.bellArt||document.body.dataset.board==='true'||document.body.dataset.customWorld==='true'){hud.hidden=true;return}
    const now=realmNow(this.socket),me=this.me,r=bellRound(me,now),t=bellPresentation(r,now),near=bellNear(me)&&!me.ghost&&me.hp>0,tap=this.bellTapped&&time<this.bellTapped.until?this.bellTapped.note:null,note=near?(t?.note??tap):null;
    const key=(note??'off')+':'+(note!==null&&!this.reduced?Math.floor(time/100):0);if(key!==this.bellArtKey){this.bellArtKey=key;this.bellArt.clear();paintBellStand(this.bellArt,BELL_MARK.x,BELL_MARK.y,note,time,this.reduced)}
    const panelOpen=!!document.querySelector('.realm-modal:not([hidden])');hud.hidden=!near||panelOpen;this.bellSign?.setVisible(!near);if(hud.hidden)return;
    if(r&&t?.cue>=0&&t.note!==null){const k=r.id+':'+t.cue;if(k!==this.bellCueSeen){this.bellCueSeen=k;sound('bell-note-'+t.note)}}
    const title=document.getElementById('bell-title'),hint=document.getElementById('bell-hint'),footer=document.getElementById('bell-footer');
    const a=r?'Verse '+t.verse+' / 3 · '+t.length+' notes':'Bell Court performance';
    const b=r?t.ready?'Your turn · '+(t.step+1)+' / '+t.length:t.note!==null?'Watch or listen · '+BELL_NOTES[t.note]:'Listen to the melody…':me.bellCourt?.claimed?'Encore! Play again for fun.':'Three melodies · follow the chimes';
    const c=r?t.ready?'Repeat the melody in order · F to replay':'Wait for your turn':me.bellCourt?.claimed?'Festival medallion earned':'F to perform · earn a festival medallion';
    if(title.textContent!==a)title.textContent=a;if(hint.textContent!==b)hint.textContent=b;if(footer.textContent!==c)footer.textContent=c;
    for(const button of hud.querySelectorAll('[data-bell-note]')){button.disabled=!r||!t?.ready||this.bellPending;button.classList.toggle('bell-cue',Number(button.dataset.bellNote)===note)}
  }
  drawWisp(time){
    if(!this.wispArt||!this.me)return;const now=realmNow(this.socket),r=wispRound(this.me,now),q=wispPoint(r,now)||WISP_MARK;
    const key=(r?.id||'idle')+':'+(r?.stage||0)+':'+Math.floor(now/80);if(key===this.wispFrame)return;this.wispFrame=key;
    const g=this.wispArt;g.clear();paintWispShrine(g,WISP_MARK.x,WISP_MARK.y,!!r);
    paintLanternWisp(g,q.x,q.y,now,{active:!!r,reduced:this.reduced,night:(document.body.dataset.light||'day')==='night'});
    const text=r?'Wisp '+(r.stage+1)+' / 3 · '+Math.ceil((r.until-now)/1000)+'s':'Old lantern';
    this.wispLabel.setText(text).setPosition(q.x,q.y-49).setVisible(Math.hypot(this.me.x-q.x,this.me.y-q.y)<130);
  }
  followWisp(q){
    const me=this.me;if(this.wispPending||this.travelPending||me.ghost||me.hp<1)return;
    this.wispPending=true;this.socket.emit('move',{x:me.x,y:me.y,zone:this.zone,facing:me.facing,moving:false});
    this.socket.timeout(4000).emit('lantern-wisp',q.start?{action:'start'}:{action:'touch',id:q.id,stage:q.stage},(err,result)=>{
      this.wispPending=false;if(err||result?.error){window.worldNotice?.(result?.error||'Try again.');return}
      if(result.profile){me.lanternWisp=result.profile.lanternWisp||null;window.refreshProfile?.(result.profile)}
      if(result.item){window.worldLoot?.({[result.item]:1},result.message,true);return}sound('join');window.worldNotice?.(result.message);
    });
  }
  drawTides(time){
    if(!this.tideArt||this.zone!==TIDE_ZONE)return;const now=realmNow(this.socket),tide=tideAt(now),me=this.me||{};
    const key=tide.phase+':'+Math.floor(time/100)+':'+Math.floor(now/1000);if(this.tideFrame===key)return;this.tideFrame=key;
    const g=this.tideArt;g.clear();const painter={fillStyle:'#000000',fillRect(x,y,w,h){g.fillStyle(parseInt(this.fillStyle.slice(1),16),1);g.fillRect(x,y,w,h)}};
    for(const pool of TIDE_POOLS)paintTidepool(painter,pool,tide,now,this.reduced,(me.gatherCooldowns?.['tidepool:'+pool.id]||0)<=now);
  }
  searchTidepool(pool){
    const me=this.me;if(this.tidePending||this.travelPending)return;
    if(me.ghost||me.hp<1){window.worldNotice?.('Only a living adventurer can search the pools.');return}
    this.tidePending=true;this.socket.emit('move',{x:me.x,y:me.y,zone:this.zone,facing:me.facing,moving:false});
    this.socket.timeout(4000).emit('gather-tidepool',{id:pool.id},(err,result)=>{
      this.tidePending=false;if(err||result?.error){window.worldNotice?.(result?.error||'Try again.');return}
      if(result.profile){me.gatherCooldowns=result.profile.gatherCooldowns||{};window.refreshProfile?.(result.profile)}
      window.worldLoot?.({[result.item]:1},result.source);
    });
  }
  lightGrotto(mark){
    if(this.grottoPending||this.travelPending||document.body.dataset.board==='true'||document.body.dataset.customWorld==='true'||!grottoInteraction(this.me))return;
    const me=this.me,ticket=this.travelTicket;this.grottoPending=true;this.socket.emit('move',{x:me.x,y:me.y,zone:this.zone,facing:me.facing,moving:false});
    this.socket.timeout(4000).emit('grotto-signal',{id:mark.id},(err,result)=>{
      this.grottoPending=false;if(err||result?.error){sound('error');window.worldNotice?.(result?.error||'Try again.');return}
      if(result.profile){me.grottoSignals=result.profile.grottoSignals||[];window.refreshProfile?.(result.profile)}
      if(this.travelTicket!==ticket||this.zone!==GROTTO_ZONE)return;
      if(result.complete){window.worldLoot?.({[result.item]:1,xp:result.xp},result.message,true)}
      else{if(!result.replay)sound('discover');window.worldNotice?.(result.message)}
    });
  }
  drawVista(time){
    const v=VISTAS[this.zone];if(!v||!this.vistaArt)return;
    const phase=document.body.dataset.light||'day',room=zoneInfo(this.zone),weather=localClimate(getEnvironment(),zoneInfo(room.parent)||room).weather,key=this.zone+':'+phase+':'+weather+':'+(this.reduced?0:Math.floor(time/100))+':'+!!this.me?.vistaJournal?.includes(this.zone);
    if(this.vistaFrame===key)return;this.vistaFrame=key;
    const g=this.vistaArt;g.clear();if(OUTDOOR_VISTAS[this.zone]){const p=vistaPoint(this.zone),q=this.projectPoint(p.x,p.y);paintOutdoorVista(g,q,v.kind,phase,time,this.reduced,!!this.me?.vistaJournal?.includes(this.zone));return}paintVistaWindow({fillStyle:'#000000',fillRect(x,y,w,h){const q=vistaWindowPlacement(v,x,y,w,h);if(q.w<=0||q.h<=0)return;g.fillStyle(parseInt(this.fillStyle.slice(1),16),1);g.fillRect(q.x,q.y,q.w,q.h)}},v.kind,phase,time,this.reduced,weather);
  }
  studyMonument(){
    const me=this.me;if(this.monumentPending||this.travelPending||!monumentInteraction(me))return;
    this.monumentPending=true;this.socket.emit('move',{x:me.x,y:me.y,zone:this.zone,facing:me.facing,moving:false});
    this.socket.timeout(4000).emit('study-monument',{},(err,result)=>{
      this.monumentPending=false;if(err||result?.error){sound('error');window.worldNotice?.(result?.error||'Try again.');return}
      if(result.profile){me.monumentJournal=result.profile.monumentJournal||[];window.refreshProfile?.(result.profile)}
      if(result.reward)sound('join');
      window.showMonumentLore?.(result);
    });
  }
  observeLookout(){
    const me=this.me;if(this.vistaPending||this.travelPending||!vistaInteraction(me))return;
    if(me.ghost||me.hp<1){window.worldNotice?.('Only a living adventurer can record a vista.');return}
    const ticket=this.travelTicket,zone=this.zone;this.vistaPending=true;this.socket.emit('move',{x:me.x,y:me.y,zone:this.zone,facing:me.facing,moving:false});
    this.socket.timeout(4000).emit('observe-vista',{},(err,result)=>{
      this.vistaPending=false;if(err||result?.error){sound('error');window.worldNotice?.(result?.error||'Try again.');return}
      if(result.profile){me.vistaJournal=result.profile.vistaJournal||[];window.refreshProfile?.(result.profile)}
      if(ticket!==this.travelTicket||zone!==this.zone)return;
      if(result.reward)sound('join');if(result.name&&window.showMonumentLore)window.showMonumentLore({...result,kind:'vista'});else window.worldNotice?.(result.message);
    });
  }
  playArchery(){
    const me=this.me,now=realmNow(this.socket);if(this.archeryPending||this.travelPending||!archeryInteraction(me,now))return;
    if(me.ghost||me.hp<1){window.worldNotice?.('Only a living adventurer can enter the contest.');return}
    const round=archeryRound(me,now),timing=archeryTiming(round,now);
    if(round&&!timing.ready)return;
    this.archeryPending=true;if(!round)this.socket.emit('move',{x:me.x,y:me.y,zone:this.zone,facing:me.facing,moving:false});
    this.socket.timeout(4000).emit('archery-contest',round?{action:'release',id:round.id,shot:round.shots.length,releasedAt:now}:{action:'start'},(err,result)=>{
      this.archeryPending=false;if(err||result?.error){sound('error');window.worldNotice?.(result?.error||'Try again.');return}
      if(result.profile){me.archeryContest=result.profile.archeryContest||null;window.refreshProfile?.(result.profile)}
      if(result.shot){this.archeryFlight={target:result.shot-1,started:this.time.now,points:result.points,x:me.x+8,y:me.y-14};this.archeryFeedback={message:result.message,until:this.time.now+(result.shot===3?6500:1600)};sound('combat-fx-impact-arrow');if(result.reward?.item){window.worldLoot?.({[result.reward.item]:1},result.message,true);return}}
    });
  }
  drawArchery(time){
    const hud=document.getElementById('archery-hud');if(!hud)return;
    if(!this.archeryArt||document.body.dataset.board==='true'||document.body.dataset.customWorld==='true'){hud.hidden=true;return}
    const g=this.archeryArt,a=this.archeryActionArt,me=this.me,now=realmNow(this.socket),r=archeryRound(me,now),t=archeryTiming(r,now),last=me.archeryContest?.last;
    g.clear();a?.clear();
    const pixelDisk=(cx,cy,r,color)=>{g.fillStyle(color,1);for(let dy=-r;dy<r;dy+=2){const w=Math.floor(Math.sqrt(Math.max(0,r*r-(dy+1)**2))/2)*2;g.fillRect(cx-w,cy+dy,w*2,2)}};
    for(let i=0;i<3;i++){const {x,y}=ARCHERY_TARGETS[i],shot=r?.shots?.[i]??(last&&now-last.finishedAt<5000?last.shots[i]:null),active=r&&r.shots.length===i;
      g.fillStyle(0x4e4431,1);g.fillRect(x-3,y-2,6,24);g.fillRect(x-13,y+16,26,3);
      pixelDisk(x,y-7,18,active?0xe2ca83:0x5f5336);pixelDisk(x,y-7,15,0xcbaf75);pixelDisk(x,y-7,12,0x907c56);pixelDisk(x,y-7,8,0xb9c5bc);pixelDisk(x,y-7,4,0xcf9c50);
      if(shot!=null){const color=[0xa18b77,0x9b7250,0xc0cbd4,0xffdc7c][shot];g.fillStyle(color,1);g.fillRect(x-10,y-31,20,4)}
    }
    g.fillStyle(0x564939,.9);g.fillRect(ARCHERY_MARK.x-41,ARCHERY_MARK.y+7,82,3);
    g.fillStyle(0xe8ca82,.95);for(let i=-39;i<39;i+=9)g.fillRect(ARCHERY_MARK.x+i,ARCHERY_MARK.y+8,5,1);
    if(this.archeryFlight){const flight=this.archeryFlight,q=ARCHERY_TARGETS[flight.target],f=Math.min(1,Math.max(0,(time-flight.started)/260)),x=flight.x+(q.x-flight.x)*f,y=flight.y+(q.y-7-flight.y)*f;
      if(f<1&&!this.reduced&&a){a.fillStyle(0xf7ebc2,1);a.fillRect(x-1,y,2,7);a.fillStyle(0xd8ba70,1);a.fillRect(x-1,y-3,2,3)}
      else if(time-flight.started<650&&!this.reduced&&flight.points){const m=Math.max(0,(time-flight.started-260)/390);g.fillStyle(flight.points===3?0xffdb7c:0xd9e3d6,Math.max(0,.75*(1-m)));for(let i=0;i<10;i++)g.fillRect(q.x+Math.cos(i*.628)*(5+m*22),q.y-7+Math.sin(i*.628)*(5+m*17),2,2)}
      else if(time-flight.started>=650)this.archeryFlight=null;
    }
    hud.hidden=!archeryInteraction(me,now)||!!me.ghost||me.hp<1;
    this.archerySign?.setVisible(hud.hidden);
    if(hud.hidden)return;
    const label=document.getElementById('archery-label'),help=document.getElementById('archery-help'),meter=hud.querySelector('.archery-meter');
    if(!label||!help||!meter)return;
    const title=r?'Shot '+t.shot+' / 3 · '+r.shots.reduce((a,b)=>a+b,0)+' / 9':last&&now-last.finishedAt<7000?(last.ribbon==='Practice'?'Practice round':last.ribbon+' ribbon')+' · '+last.score+' / 9':'Wayfarer Archery Field';
    if(label.textContent!==title)label.textContent=title;
    const feedback=this.archeryFeedback&&time<this.archeryFeedback.until?this.archeryFeedback.message:null;
    const msg=r?(t.ready?'Release when the marker reaches gold':feedback||'Get ready…'):feedback&&last&&now-last.finishedAt<7000?(last.ribbon==='Practice'?'Try again for Bronze, Silver or Gold':feedback.replace(/^.*?\/ 9(?: · )?/,'' )||'Best '+archeryBest(me)+' / 9 · Play again'):('Three shots · F to play · Best '+archeryBest(me)+' / 9 · '+archeryRibbon(archeryBest(me)).name);
    if(help.textContent!==msg)help.textContent=msg;meter.hidden=!r;
    if(r){for(const [id,width] of [['archery-bronze',t.bronzeWidth],['archery-silver',t.silverWidth],['archery-gold',t.goldWidth]]){const band=document.getElementById(id);band.style.left=(t.center-width)*100+'%';band.style.width=width*200+'%'}document.getElementById('archery-marker').style.left=t.phase*100+'%'}
  }
  touchRune(rune){
    if(this.runePending||this.travelPending)return;if(this.me.ghost){window.worldNotice?.('Exit ghost mode to perform the ritual.');return}
    this.runePending=true;const me=this.me;
    this.socket.emit('move',{x:me.x,y:me.y,zone:this.zone,facing:me.facing,moving:false});
    this.socket.timeout(4000).emit('woodland-rune',{id:rune.id},(err,result)=>{
      this.runePending=false;
      if(err||result?.error){sound('error');window.worldNotice?.(result?.error||'Try again.');return}
      if(result.profile){this.me.woodlandRunes=result.profile.woodlandRunes||null;window.refreshProfile?.(result.profile)}
      if(result.clue){this.runeRead=true;if(this.runeHint){this.runeHint.hidden=false;return}window.worldNotice?.(result.message);return}
      if(result.reward){sound('loot-rare');}
      else if(result.nectar){window.worldLoot?.({'rootheart-nectar':1},result.message,true);return}
      else if(result.correct)sound('join');else if(!result.unchanged)sound('error');
      window.worldNotice?.(result.message);
    });
  }
  drawGathering(time){
    if(!this.gatherArt||!this.me)return;
    const now=realmNow(this.socket),me=this.me,near=this.gatherNodes.filter(n=>Math.hypot(n.x-me.x,n.y-me.y)<96),fields=this.gatherNodes.filter(n=>n.field);
    const key=[...near,...fields].map(n=>n.id+':'+gatheringAvailability(me,n,now).remaining).join(',')+':'+(this.reduced?'still':Math.floor(time/200));
    if(key===this.gatherFrame)return;this.gatherFrame=key;this.gatherArt.clear();
    for(const n of fields){const p=this.projectPoint(n.x,n.y);paintFieldForage(this.gatherArt,n.kind,p.x,p.y,gatheringAvailability(me,n,now))}
    for(const n of near){const p=this.projectPoint(n.x,n.y);paintGatheringMarker(this.gatherArt,n.kind,p.x,p.y,gatheringAvailability(me,n,now),time,this.reduced)}
  }
  collectResource(){
    const me=this.me,node=nearbyGathering(this.zone,me.x,me.y);
    if(!node||this.gatherPending)return;const availability=gatheringAvailability(me,node,realmNow(this.socket));if(!availability.ready){window.worldNotice?.(availability.label);return}this.gatherPending=true;
    this.socket.emit('move',{x:me.x,y:me.y,zone:this.zone,facing:me.facing,moving:false});
    this.socket.timeout(4000).emit('gather',{id:node.id},(err,r)=>{
      this.gatherPending=false;if(err||r?.error){sound('error');window.worldNotice?.(r?.error||'Try again.');return}
      if(r.profile)me.gatherCooldowns=r.profile.gatherCooldowns||{};window.refreshProfile?.(r.profile);window.worldLoot?.({[r.item]:1},node.label);
    })
  }
  drawFishing(time){
    const g=this.fishingArt;if(!g)return;g.clear();const now=realmNow(this.socket);if(this.me.fishing&&this.me.fishing.expiresAt<=now){this.me.fishing=null;window.worldNotice?.('The fish got away. Cast again!');sound('error')}const own=activeFishing(this.me,now),button=document.getElementById('fish-interact'),spot=fishingSpot(this.zone,this.me.x,this.me.y);
    button.hidden=document.body.dataset.board==='true'||!spot&&!own;const text=button.querySelector('span');const wait=Math.max(0,Math.ceil(((this.me.fishingNextAt||0)-now)/1000));let label=own?(now>=own.biteAt?'Reel in!':'Waiting for a bite…'):fishingRod(this.me)?wait?'Cast again in '+wait+'s':spot?.water==='ice'?'Ice fish':spot?.offshore?'Troll a line':'Cast line':'Fishing rod required';if(text.textContent!==label)text.textContent=label;button.classList.toggle('fish-bite',!!own&&now>=own.biteAt);button.disabled=this.fishingPending||!!own&&now<own.biteAt||!own&&wait>0;
    if(own&&now>=own.biteAt&&this.lastBite!==own.id){this.lastBite=own.id;sound('fish-bite')}
    const all=[this.me,...[...this.players.values()].filter(p=>p.id!==this.selfId&&p.zone===this.zone)];
    for(const p of all){const f=activeFishing(p,now);if(!f)continue;const a=this.projectPoint(p.x,p.y),b=this.projectPoint(f.x,f.y),sign=b.x>=a.x?1:-1,tipX=a.x+sign*11,tipY=a.y-18,bite=now>=f.biteAt,bob=bite?(this.reduced?1:Math.sin(time*.025)*3):this.reduced?0:Math.sin(time*.004)*1.3;
     // Hand-held rod, pale taut line, red float and concentric water ripples.
     g.lineStyle(2,0x6e4d32,1);g.lineBetween(a.x+sign*4,a.y-9,tipX,tipY);g.lineStyle(1,0xe0ca9a,.9);g.lineBetween(tipX,tipY,b.x,b.y+bob);
     g.lineStyle(1,0xd6f1dc,bite?.83:.34);g.strokeCircle(b.x,b.y,Math.max(2,3+(this.reduced?0:(time*.012)%5)));if(bite)g.strokeCircle(b.x,b.y,8);
     g.fillStyle(0xf5e9d3,1);g.fillRect(b.x-1,b.y+bob-2,3,2);g.fillStyle(0xd76a53,1);g.fillRect(b.x-1,b.y+bob,3,2);
     if(bite){g.fillStyle(0xffe29c,1);g.fillRect(b.x,b.y-10,2,4);g.fillRect(b.x,b.y-4,2,2)}
    }
    const caught=this.lastCatchVisual;if(caught){const pose=fishCatchFrame(caught.kind,caught.length,this.projectPoint(caught.origin.x,caught.origin.y),this.projectPoint(caught.tip.x,caught.tip.y),time-caught.startedAt,caught.water,this.reduced);if(pose)paintFishCatch(g,pose);else if(time>=caught.startedAt)this.lastCatchVisual=null}
  }

  drawRouteBreadcrumbs(time){
    const q=window.realmWaypointGate?.(),me=this.me;
    if(!q||!me||q.zone!==this.zone||document.body.dataset.board==='true'||this.landRideLayer){this.routeGuideField=null;this.routeGuideKey='';this.routeGuideArrows=[];return}
    const gateKey=q.zone+':'+q.x+':'+q.y;
    if(this.routeGuideKey!==gateKey){this.routeGuideKey=gateKey;this.routeGuideField=routeField(q.zone,q);this.routeGuidePos='';this.routeGuideArrows=[]}
    const pos=Math.round(me.x/4)+':'+Math.round(me.y/4);
    if(this.routeGuidePos!==pos){
      this.routeGuidePos=pos;this.routeGuideArrows=routeChevrons(routePath(this.routeGuideField,me),(x,y)=>this.projectPoint(x,y));
    }
    paintRouteChevrons(this.ambient,this.routeGuideArrows||[]);
  }
  update(time, delta) {
    if(document.body.dataset.customWorld==='true'){if(!this.customAudioPaused){this.customAudioPaused=true;this.ambientKey=null;landmarkSound(null);ambientLocaleSound([])}return}this.customAudioPaused=false;
    if(this.landRideLayer){
      const me=this.me,progress=landRideProgress(me,realmNow(this.socket));
      if(progress){
        const phase=document.body.dataset.light||'day',frameKey=progress.ride.id+':'+phase+':'+(progress.remaining?Math.floor(time/42):'arrived');
        // Scenic graphics are intentionally painted at a stable ~24 fps.
        // Keep the authoritative countdown and player input at full cadence.
        if(this.lastLandRideFrame!==frameKey){
         this.lastLandRideFrame=frameKey;const g=this.landRideLayer;g.clear();const painter={fillStyle:'#000000',fillRect(x,y,w,h){g.fillStyle(parseInt(this.fillStyle.slice(1),16),1);g.fillRect(x,y,w,h)}};
         const motion=progress.remaining?time:0,reverse=progress.ride.id.endsWith(':1');
         if(this.minecartForeground){
          paintCrystalMinecart(painter,progress.fraction,motion,this.reduced,reverse,true);
          this.minecartForeground.clear();const foreground=this.minecartForeground;
          paintMinecartForeground({fillStyle:'#000000',fillRect(x,y,w,h){foreground.fillStyle(parseInt(this.fillStyle.slice(1),16),1);foreground.fillRect(x,y,w,h)}},progress.fraction,motion,this.reduced,reverse);
          this.minecartPose=minecartRidePose(progress.fraction,motion,this.reduced,reverse);
         }else paintLandRideFrame(painter,(progress.ride.presentation||progress.ride.transport),progress.fraction,motion,this.reduced,phase,reverse,progress.ride.id);
        }
        const landmark=progress.remaining?journeyLandmarkCaption((progress.ride.presentation||progress.ride.transport),progress.fraction,progress.ride.id):'';
        const status=[landmark||progress.ride.subtitle,progress.remaining?'Travelling · '+progress.remaining+'s · '+Math.floor(progress.fraction*100)+'%':progress.valid?'Arrived · F to disembark':'Return safely · F to disembark'].join('\n');
        if(this.landRideStatus.text!==status)this.landRideStatus.setText(status);
        const button=document.getElementById('interact');button.hidden=!landRideExitReady(me,realmNow(this.socket));if(!button.hidden)button.querySelector('span').textContent=progress.valid?'Disembark at '+progress.ride.dest.name:'Return to '+progress.ride.origin.name;
        this.players.set(this.selfId,{...me,moving:false});
        const avatar=this.avatar(me);this.placeAvatar(avatar,me.x,me.y);avatar.box.y-=(progress.ride.presentation||progress.ride.transport)==='camel'?25:['sailcart','minecart'].includes((progress.ride.presentation||progress.ride.transport))?0:9;this.pose(avatar,{...me,moving:false,...(['sled','camel','minecart'].includes((progress.ride.presentation||progress.ride.transport))?{facing:progress.ride.id.endsWith(':1')?'left':'right'}:{})});
        if(this.minecartPose){avatar.box.setPosition(this.minecartPose.x,this.minecartPose.seatY);avatar.shadow.setVisible(false);}
        this.cameras.main.setZoom(rideCameraZoom(progress.ride.presentation||progress.ride.transport,this.cameras.main.width,this.cameras.main.height,ZOOM));
      }
      this.ambient.clear();this.fireflies.clear();const climate=localClimate(getEnvironment(),zoneInfo(this.zone));const key=JSON.stringify([climate.ambient,climate.volume,climate.localeLayers]);if(this.ambientKey!==key){this.ambientKey=key;ambientSound(climate.ambient,climate.volume);ambientLocaleSound(climate.localeLayers,climate.volume);landmarkSound(null)}return;
    }
    if(this.summitStage){
      const stage=this.summitStage,phase=document.body.dataset.light||'day',z=zoneInfo(this.zone),h=this.hikeProjection;
      if(phase!==stage.phase){
       stage.sky.getContext().clearRect?.(0,0,h.width,h.height);stage.terrain.getContext().clearRect?.(0,0,h.width,h.height);
       (h.settlement?paintSummitSky:paintHikeSky)(stage.sky.getContext(),z,h,phase);(h.settlement?paintSummitScene:paintHikeScene)(stage.terrain.getContext(),z,h,{phase,includeSky:false,includeBuildings:false});
       stage.sky.refresh();stage.terrain.refresh();stage.phase=phase;stage.lastTime=-1000;
      }
      const weather=localClimate(getEnvironment(),z).weather;
      if(stage.lastTime<0||stage.lastWeather!==weather||(!this.reduced&&time-stage.lastTime>110)){
       stage.lastTime=time;stage.lastWeather=weather;stage.effects.clear();
       for(const q of (h.settlement?summitSkyEffects:hikeSkyEffects)(z,h,phase,time,this.reduced,weather)){stage.effects.fillStyle(q.color,q.alpha);stage.effects.fillRect(q.x,q.y,q.w,q.h)}
      }
    }
    if(this.hikeProjection){const camera=this.cameras.main,zoom=hikeZoom(this.hikeProjection,camera.width,camera.height);if(Math.abs(zoom-camera.zoom)>.001)camera.setZoom(zoom)}
    for(const f of this.waysideFacades||[]){const p=this.projectPoint(this.me.x,this.me.y),g=f.g,behind=this.projectDepth(this.me.x,this.me.y)<g.depth&&p.x>g.x&&p.x<g.x+g.width&&p.y>g.y&&p.y<g.y+g.height;f.art.setAlpha(behind?.52:1)}
    this.ambient.clear();this.fireflies.clear();this.drawRouteBreadcrumbs(time);this.population?.update(undefined,delta);this.drawWildlife();this.drawLoveVisitor(time);this.drawCompanions(time,delta);this.drawCompanionScout(time);this.drawFishing(time);this.drawArchery(time);this.drawVista(time);this.drawTides(time);this.drawGathering(time);this.drawWisp(time);this.drawBells(time);this.drawSprings(time);
    if(this.grottoArt){const frame=(this.reduced?0:Math.floor(time/100))+':'+grottoProgress(this.me).join(',');if(frame!==this.grottoFrame){this.grottoFrame=frame;this.grottoArt.clear();paintGrottoSignals(this.grottoArt,this.me,time,this.reduced)}}
    if(this.glassArt){const frame=this.reduced?0:Math.floor(time/120);if(this.glassFrame!==frame){this.glassFrame=frame;this.glassArt.clear();paintGlassStation(this.glassArt,GLASS_MARK.x,GLASS_MARK.y,time,this.reduced)}}
    if(this.roomMotionLayer){const phase=document.body.dataset.light||'day',k=(this.reduced?'off':Math.floor(time/120))+':'+phase;if(k!==this.roomMotionKey){this.roomMotionKey=k;this.roomMotionLayer.clear();paintRoomMotion(this.roomMotionLayer,this.roomMotion,time,phase,this.reduced)}}
    if(document.body.dataset.board!=='true'&&time>=(this.nextBarkAt??(this.nextBarkAt=time+10000+Math.random()*15000))){const voice=nearbyCompanionVoice(this.animalSprites?.values(),this.me,{previousId:this.lastCompanionVoiceId});this.nextBarkAt=time+(voice?companionVoiceDelay(voice.species):12000+Math.random()*8000);if(voice&&companionVoice(voice.species,voice.distance))this.lastCompanionVoiceId=voice.id;}
    if(this.ferryMarine){const now=realmNow(this.socket),key=Math.floor(now/(this.reduced?400:85));if(key!==this.ferryMarineFrame){this.ferryMarineFrame=key;this.ferryMarine.clear();const p=paintFerryMarine(this.ferryMarine,this.me.ferryTransit,now,document.body.dataset.light||'day',this.reduced);if(p?.animal&&this.ferryMarineSeen!==p.id&&Math.abs(this.me.x-p.center)<150&&Math.abs(this.me.y-360)<150){this.ferryMarineSeen=p.id;window.worldNotice?.(p.animal==='whale'?'A whale surfaces beside the Silver Tern.':'A pod of dolphins swims beside the ferry.')}}}
    if(this.ferryStatus){const remain=Math.max(0,Math.ceil(((this.me.ferryTransit?.arriveAt||0)-realmNow(this.socket))/1000));this.ferryStatus.setText(remain?'Crossing · '+remain+'s':'Docking · disembark at either end');}
    const climate=localClimate(getEnvironment(),zoneInfo(this.zone));
    if(this.lavaCurrentLayer){const phase=document.body.dataset.light||'day',key=(this.reduced?'still':Math.floor(time/110))+':'+phase+':'+climate.weather;if(key!==this.lavaCurrentKey){this.lavaCurrentKey=key;this.lavaCurrentLayer.clear();paintLavaCurrents(this.lavaCurrentLayer,this.lavaCurrents,time,phase,climate.weather,this.reduced)}}
    if(this.iceReflectionLayer){const phase=document.body.dataset.light||'day',key=(this.reduced?'still':Math.floor(time/140))+':'+phase+':'+climate.weather;if(key!==this.iceReflectionKey){this.iceReflectionKey=key;this.iceReflectionLayer.clear();paintFrostglassReflections(this.iceReflectionLayer,this.iceReflections,time,phase,climate.weather,this.reduced)}}
    if(this.riverIdentityLayer){const phase=document.body.dataset.light||'day',key=(this.reduced?'still':Math.floor(time/100))+':'+phase+':'+climate.weather;if(key!==this.riverIdentityFrame){this.riverIdentityFrame=key;this.riverIdentityLayer.clear();paintRiverIdentity(this.riverIdentityLayer,this.riverIdentity,time,phase,climate.weather,this.reduced,this.hikeProjection?(x,y)=>this.projectPoint(x,y):null)}}
    if(this.fenBridgeLanternLayer){const phase=document.body.dataset.light||'day',key=(this.reduced?'still':Math.floor(time/100))+':'+phase+':'+climate.weather;if(key!==this.fenBridgeLanternKey){this.fenBridgeLanternKey=key;this.fenBridgeLanternLayer.clear();paintFenBridgeLanterns(this.fenBridgeLanternLayer,this.fenBridgeLanterns,time,phase,climate.weather,this.reduced)}}
    if(this.harborLife){const phase=document.body.dataset.light||'day',key=(this.reduced?'still':Math.floor(time/90))+':'+phase+':'+climate.weather;if(key!==this.harborLifeFrame){this.harborLifeFrame=key;this.harborLife.clear();paintHarborLife(this.harborLife,this.zone,time,phase,climate.weather,this.reduced)}}
    if(this.crownFestivalLayer){const phase=document.body.dataset.light||'day',key=(this.reduced?'still':Math.floor(time/90))+':'+phase+':'+climate.weather;if(key!==this.crownFestivalKey){this.crownFestivalKey=key;this.crownFestivalLayer.clear();paintCrownFestival(this.crownFestivalLayer,this.crownFestival,time,phase,climate.weather,this.reduced)}}
    if(this.harborFountainLayer){const phase=document.body.dataset.light||'day',key=(this.reduced?'still':Math.floor(time/90))+':'+phase+':'+climate.weather;if(key!==this.harborFountainKey){this.harborFountainKey=key;this.harborFountainLayer.clear();paintHarborFountain(this.harborFountainLayer,this.harborFountain,time,phase,climate.weather,this.reduced)}}
    if(this.sunCompassLayer){const phase=document.body.dataset.light||'day',key=(this.reduced?'still':Math.floor(time/110))+':'+phase+':'+climate.weather;if(key!==this.sunCompassKey){this.sunCompassKey=key;this.sunCompassLayer.clear();paintSunCompass(this.sunCompassLayer,this.sunCompass,time,phase,climate.weather,this.reduced)}}
    if(this.exteriorMotionLayer){const phase=document.body.dataset.light||'day',k=(this.reduced?'still':Math.floor(time/100))+':'+phase+':'+climate.weather;if(k!==this.exteriorMotionKey){this.exteriorMotionKey=k;this.exteriorMotionLayer.clear();paintTownExteriorMotion(this.exteriorMotionLayer,this.exteriorMotion,time,phase,climate.weather,this.reduced)}}
    if(!this.reduced){
      if(['emberhaven','gullrock'].includes(this.zone)){for(let x=0;x<640;x+=4){if(this.zone==='gullrock'&&x>=284&&x<360)continue;const y=(this.zone==='gullrock'?385:366)+Math.round(2*Math.sin(x*.07+time*.002)+1.6*Math.sin(x*.034-time*.0013));this.ambient.fillStyle(0xe4efce,.6);this.ambient.fillRect(x,y,4,1.5)}}
      if(zoneInfo(this.zone)?.ferry){for(let i=0;i<110;i++){const x=((i*97+time*.095)%640+640)%640,y=(i*53)%480;if(y>166&&y<313&&x>70&&x<570)continue;this.ambient.fillStyle(0xb7e9df,.3+.2*Math.sin(time*.003+i));this.ambient.fillRect(x,y,12+i%13,2);if(y>310&&y<365&&x>260&&x<590){this.ambient.fillStyle(0xd1f2e5,.55);this.ambient.fillRect(x,y,15,1)}}}
      for(const w of this.waves){const x=(w.x+time*.018)%640;if(this.zone==='gullrock'&&x>=276&&x<352)continue;const alpha=.16+.35*(1+Math.sin(time*.0014+w.p))/2;this.ambient.fillStyle(0x9ad8c7,alpha);this.ambient.fillRect(x,w.y+Math.sin(time*.0013+w.p)*2,7+(w.p%10),1)}
      for(const e of this.lavaEmbers||[]){const p=this.projectPoint(e.x,e.y),cycle=(time*.0012+e.phase)%2;this.ambient.fillStyle(0xffca66,.22+.32*Math.sin(time*.0017+e.phase)**2);this.ambient.fillRect(p.x+Math.sin(time*.0015+e.phase)*3,p.y-cycle*11,3,2);if(cycle<.5){this.ambient.fillStyle(0xffa243,.15);this.ambient.fillCircle(p.x,p.y,9+cycle*17)}if(e.bubble){const age=(time+e.bubbleOffset)%e.bubblePeriod;if(age<880){const q=age/880,r=2+q*7;this.ambient.lineStyle(1.2,0xffe295,.75*(1-q));this.ambient.strokeEllipse(p.x,p.y,r*2,r);if(q<.34){this.ambient.fillStyle(0xffb44e,.65*(1-q));this.ambient.fillCircle(p.x,p.y-2,2+q*5)}else if(q<.74){this.ambient.fillStyle(0xffcf79,.75*(1-q));for(let i=-1;i<=1;i++)this.ambient.fillRect(p.x+i*q*7,p.y-3-q*10-Math.abs(i)*2,1.5,1.5)}}}}
      paintVolcanicVents(this.ambient,this.volcanicVents,time,this.reduced,(x,y)=>this.projectPoint(x,y));
      for(const r of this.riverIdentity?[]:this.riverRipples){const pos=this.projectPoint(r.x+Math.sin(time*.002+r.phase)*2,r.y+(time*.009+r.phase)%5),x=pos.x,y=pos.y;this.ambient.fillStyle(0xb3e4cb,.15+.3*(.5+.5*Math.sin(time*.0017+r.phase)));this.ambient.fillRect(x,y,5,1)}
      const night=document.body.dataset.light==='night';paintCampfireAtmosphere(this.ambient,this.campFires,time,document.body.dataset.light||'day',climate,this.reduced,(x,y)=>this.projectPoint(x,y));

      if(this.townParticles)paintTownParticles(this.fireflies,this.townParticles,time,document.body.dataset.light||'day',climate.weather,this.reduced,(x,y)=>this.projectPoint(x,y));
      else for(const m of this.motes){const x=m.x+7*Math.sin(time*.00046+m.p),y=(m.y-time*.005+4800)%430,alpha=night?.2+.8*(1+Math.sin(time*.0017+m.p))/2:.10+.1*(1+Math.sin(time*.0017+m.p))/2;const p=this.projectPoint(x,y);this.fireflies.fillStyle(0xf7cc76,alpha*.16);this.fireflies.fillRect(p.x-1,p.y-1,4,4);this.fireflies.fillStyle(0xffe9a3,alpha);this.fireflies.fillRect(p.x,p.y,1.5,1.5)}
    }
    if(this.regionalLightLayer){const phase=document.body.dataset.light||'day',k=(this.reduced?'still':Math.floor(time/90))+':'+phase+':'+climate.weather;if(k!==this.regionalLightFrame){this.regionalLightFrame=k;this.regionalLightLayer.clear();paintRegionalLights(this.regionalLightLayer,this.landmarkLights,time,phase,climate.weather,this.reduced,!!this.hikeProjection,climate.indoor,(x,y)=>this.projectPoint(x,y))}}
    if(this.sunChamberLightLayer){const phase=document.body.dataset.light||'day',key=(this.reduced?'still':Math.floor(time/160))+':'+phase+':'+climate.weather;if(key!==this.sunChamberLightKey){this.sunChamberLightKey=key;this.sunChamberLightLayer.clear();paintSunChamberLight(this.sunChamberLightLayer,this.sunChamberLight,time,phase,climate.weather,this.reduced)}}
    paintFrostglassHoles(this.ambient,this.iceHoleLife,time,document.body.dataset.light||'day',climate.weather,this.reduced);
    paintCrystalGlints(this.ambient,this.crystalGlints,time,this.reduced,(x,y)=>this.projectPoint(x,y));
    if(!this.reduced)for(const p of climateParticles(climate,time,this.hikeProjection?.width||640+(hasMountainVista(zoneInfo(this.zone))?2*VISTA_MARGIN:0),this.hikeProjection?.height||480+(hasMountainVista(zoneInfo(this.zone))?2*VISTA_MARGIN:0))){const m=!this.hikeProjection&&hasMountainVista(zoneInfo(this.zone))?VISTA_MARGIN:0;this.fireflies.fillStyle(p.color,p.alpha);if(p.shape==='ellipse')this.fireflies.fillEllipse(p.x-m,p.y-m,p.w,p.h);else this.fireflies.fillRect(p.x-m,p.y-m,p.w,p.h)}
    if(time-(this.lastLandmarkAudio??-1000)>150){this.lastLandmarkAudio=time;const board=document.body.dataset.board==='true';landmarkSound(board?null:landmarkMix(zoneInfo(this.zone),this.me.x,this.me.y,getEnvironment(),climate,TILE))}
    const layers=document.body.dataset.board==='true'?[]:climate.localeLayers,ambientKey=JSON.stringify([climate.ambient,climate.volume,layers]);if(this.ambientKey!==ambientKey){this.ambientKey=ambientKey;ambientSound(climate.ambient,climate.volume);ambientLocaleSound(layers,climate.volume)}
    if(this.runeArt){
      const progress=woodlandProgress(this.me),label=progress.solved?'Rootheart open':'Moonroot rite · '+progress.step+'/4';
      if(this.runeHud&&this.runeHud.textContent!==label)this.runeHud.textContent=label;
      if(this.runeHint)this.runeHint.hidden=!(this.runeRead&&Math.hypot(this.me.x-328,this.me.y-396)<45);
      this.runeArt.clear();for(const stone of zoneInfo(this.zone).runeStones){
       const lit=WOODLAND_SEQUENCE.indexOf(stone.id)<progress.step;if(!lit)continue;
       const pulse=this.reduced ? .8 : .62+.24*Math.sin(time*.003+stone.x);
       this.runeArt.fillStyle(stone.color,.14*pulse);this.runeArt.fillCircle(stone.x,stone.y-8,21);
       this.runeArt.lineStyle(2,stone.color,pulse);this.runeArt.strokeCircle(stone.x,stone.y-8,13);
       this.runeArt.fillStyle(stone.color,.8);this.runeArt.fillRect(stone.x-2,stone.y-12,4,4);
      }
      if(progress.solved){this.runeArt.fillStyle(0xe1da95,.23);this.runeArt.fillCircle(328,52,22);this.runeArt.lineStyle(2,0xd9f09c,.85);this.runeArt.strokeCircle(328,52,16)}
    }
    const { W, A, S, D, UP, DOWN, LEFT, RIGHT } = this.keys;
    const h=this.held;
    const motion=(key,arrow,dir)=>Number(key.isDown||arrow.isDown||h.has(dir));
    const typing=!this.socket.connected||document.body.dataset.board==='true'||document.activeElement?.matches('input,select,textarea')||this.travelPending||['settings-panel','dm-maim-panel','encounter-wait','encounter-editor','spectator-panel','possession-panel','world-draft-panel','dm-reward-panel','dm-objectives-panel'].some(id=>document.getElementById(id)?.hidden===false);
    const rawX=typing?0:motion(D,RIGHT,'right')-motion(A,LEFT,'left'),rawY=typing?0:motion(S,DOWN,'down')-motion(W,UP,'up'),{dx,dy}=hikeInput(this.hikeProjection,rawX,rawY);
    const me = this.me, before = { x: me.x, y: me.y };
    const climb=me.ghost?1:trailSpeedFactor(this.gradeProfile,me.x,me.y,dx,dy);
    const distance = SPEED * companionSpeed(me,this.zone) * (window.playerSpeedFactor?.()||1) * climb * Math.min(delta, 50) / 1000 / (Math.hypot(dx, dy) || 1);
    // One axis at a time, so you slide along walls.
    if (canStand(me.x + dx * distance, me.y,this.zone)) me.x += dx * distance;
    if (canStand(me.x, me.y + dy * distance,this.zone)) me.y += dy * distance;
    if (dx) me.facing = dx > 0 ? 'right' : 'left';
    if (dy) me.facing = dy > 0 ? 'down' : 'up';
    me.moving=me.x!==before.x||me.y!==before.y;if(me.fishing&&Math.hypot(me.x-me.fishing.originX,me.y-me.fishing.originY)>8)me.fishing=null;
    if(this.gradeProfile&&this.gradeHUD){
      const height=trailHeight(this.gradeProfile,me.x,me.y),rise=height-trailHeight(this.gradeProfile,before.x,before.y);
      const direction=me.moving&&rise>.025?'▲ Climbing':me.moving&&rise<-.025?'▼ Descending':'↔ Traversing';
      const altitude=(Math.round(height/5)*5).toLocaleString('en-US')+' m';
      const label=this.gradeProfile.name+' · '+altitude+' · '+direction,hint=this.hikeProjection?' · A/D hike · W/S cross':'',signature=label+hint;
      if(this.lastGradeLabel!==signature){document.getElementById('trail-elevation-label').textContent=label;document.getElementById('trail-elevation-key-hint').textContent=hint;this.gradeHUD.title=signature;this.lastGradeLabel=signature}
    }
    if(me.moving && !this.avatars.get(this.selfId)?.jumpStart && time-this.lastStep>280/climb){this.lastStep=time;let surface=surfaceAt(this.zone,me.x,me.y);if(this.gradeProfile?.sand&&surface==='dirt')surface='sand';sound('step-'+surface);this.stepLeft=!this.stepLeft;this.groundTraces=addGroundTrace(this.groundTraces,{surface,x:before.x,y:before.y,dx:me.x-before.x,dy:me.y-before.y,time,left:this.stepLeft,ghost:me.ghost,reduced:this.reduced})}
    this.groundTraces=paintGroundTraces(this.ambient,this.groundTraces,time,this.reduced,(x,y)=>this.projectPoint(x,y),climate);
    const sight=this.trackWildlife,nearTrack=sight&&Math.hypot(me.x-sight.x,me.y-sight.y)<145&&!me.ghost&&!window.wildlifeEncounterBlocked?sight:null;
    this.wildlifeTracks=updateWildlifeTracks(this.wildlifeTracks,nearTrack,time,{surfaceAt:(x,y)=>surfaceAt(this.zone,x,y),canStand:(x,y)=>canStand(x,y,this.zone),reduced:this.reduced});
    this.wildlifeTracks=paintWildlifeTracks(this.ambient,this.wildlifeTracks,time,(x,y)=>this.projectPoint(x,y),climate,this.reduced);

    const q=closestInteraction(this.zone,me.x,me.y),button=document.getElementById('interact');
    const isDoor=q&&!q.direction;const nearAnimal=this.nearCompanion(),nearWild=this.nearWildlife(),nearPop=this.population?.near(me.x,me.y);const nearService=nearInteriorService(this.zone,me.x,me.y),camp=nearCamp(this.zone,me.x,me.y),resource=nearbyGathering(this.zone,me.x,me.y);if(!camp)window.closeCamp?.();if(!skyLensInteraction(me))window.closeSkyLens?.();if(!glassInteraction(me))window.closeGlassMosaic?.();if(!nearService)window.closeBuildingService?.();
    const choice=selectWorldInteraction({gate:q,animal:nearAnimal,wild:nearWild,population:nearPop,service:nearService,camp,resource,rune:nearbyWoodlandRune(this.zone,me.x,me.y),archery:archeryInteraction(me,realmNow(this.socket)),vista:vistaInteraction(me),monument:monumentInteraction(me),naturalist:this.nearNaturalist(),lens:skyLensInteraction(me),glass:glassInteraction(me),grotto:grottoInteraction(me),tidepool:tidepoolInteraction(me,realmNow(this.socket)),wisp:wispInteraction(me,realmNow(this.socket)),bell:bellInteraction(me,realmNow(this.socket)),spring:springInteraction(me,realmNow(this.socket)),activeFish:!!activeFishing(me,realmNow(this.socket))});
    button.hidden=!choice?.visible;
    if(!button.hidden){
      const label=button.querySelector('span'),v=choice.value;
      if(choice.kind==='travel')label.textContent=v.ferry||v.stair||v.transport?v.label:this.locationNames[v.destination]?'Travel to '+this.locationNames[v.destination]:v.label;
      else if(choice.kind==='animal')label.textContent=v.data.ownerId?'Manage '+v.data.name:v.data.wild?'Approach '+v.data.name.toLowerCase():'Speak to handler';
      else if(choice.kind==='wild')label.textContent='Approach '+v.name.toLowerCase();
      else if(choice.kind==='population')label.textContent=v.label;
      else if(choice.kind==='service')label.textContent='Use '+zoneInfo(this.zone).building.kind+' service';
      else if(choice.kind==='camp')label.textContent='Cook at campfire';
      else if(choice.kind==='glass')label.textContent=window.glassMosaicRecorded?.()?'Revisit Sunstone mosaic':v.label;
      else if(choice.kind==='lens')label.textContent=window.skyLensRecorded?.()?'Revisit star chart':v.label;
      else if(choice.kind==='resource')label.textContent=gatheringAvailability(me,v,realmNow(this.socket)).label;
      else if(choice.kind==='grotto'||choice.kind==='rune'||choice.kind==='archery'||choice.kind==='vista'||choice.kind==='monument'||choice.kind==='naturalist'||choice.kind==='tidepool'||choice.kind==='wisp'||choice.kind==='bell'||choice.kind==='spring')label.textContent=v.label;
    }
    const headingIn=q?.direction?({north:dy<0,south:dy>0,east:dx>0,west:dx<0}[q.direction]):q?.id==='exit'?dy>0:dy<0;
    if((isDoor||q?.auto)&&headingIn&&(me.moving||q?.ferry&&q.auto)&&!this.travelPending&&time-(this.travelAt||0)>650&&Math.abs(me.x-q.x)<12&&Math.abs(me.y-q.y)<12){this.interact(q);return;}

    const mine = this.avatar(me);
    this.placeAvatar(mine,me.x,me.y);
    this.players.set(this.selfId,{...me});
    const contestPose=archeryInteraction(me,realmNow(this.socket))&&(archeryRound(me,realmNow(this.socket))||this.archeryFlight)&&!me.ghost;
    this.pose(mine,contestPose?{...me,facing:me.moving?me.facing:'up',equipment:{...me.equipment,weapon:'Shortbow',shield:null}}:me);

    // Send at most 20 times a second, and only when something changed.
    this.sendTimer += delta;
    const state = {x:me.x,y:me.y,facing:me.facing,moving:me.moving,zone:this.zone};
    const json = JSON.stringify(state);
    if (this.sendTimer >= 50 && (json !== this.lastSent||window.realmTaxFactor?.()>1&&this.sendTimer>=1300) && this.socket.connected) {
      this.socket.emit('move', state);
      this.lastSent = json;
      this.sendTimer = 0;
    }

    const blend = 1 - Math.exp(-delta / 135); // smooth the hosted snapshot cadence without jumping
    for (const p of this.players.values()) {
      if (p.id === this.selfId || (p.zone||'emberhaven')!==this.zone) continue;
      const a = this.avatar(p);
      this.placeAvatar(a,a.logical.x+(p.x-a.logical.x)*blend,a.logical.y+(p.y-a.logical.y)*blend);
      this.pose(a,p);
    }
    for (const [id, a] of this.avatars) {
      if (this.players.has(id)&&(this.players.get(id).zone||'emberhaven')===this.zone) continue;
      a.box.destroy();if(a.gearTexture)this.textures.remove(a.gearTexture);
      this.avatars.delete(id);
    }
  }
}
