// Campaign-wide environment display controls. Defaults preserve real-world time and original lighting,
// with regional weather and ambience; settings are server authoritative.
export const WEATHER=['auto','clear','rain','storm','snow','mist','blizzard','dust'];
export const TIMES=['auto','morning','day','evening','night'];
export const AMBIENCE=['off','auto','rain','wind','ocean','forest','blizzard','desert','swamp','city','cave'];
export const DEFAULT_ENVIRONMENT=Object.freeze({time:'auto',weather:'auto',intensity:50,light:100,ambient:'auto',volume:35});
export function validateEnvironment(d){if(!d||!TIMES.includes(d.time)||!WEATHER.includes(d.weather)||!AMBIENCE.includes(d.ambient)||!Number.isInteger(d.intensity)||d.intensity<0||d.intensity>100||!Number.isInteger(d.light)||d.light<60||d.light>120||!Number.isInteger(d.volume)||d.volume<0||d.volume>100)return null;return {time:d.time,weather:d.weather,intensity:d.intensity,light:d.light,ambient:d.ambient,volume:d.volume}}
export const environmentFor=d=>validateEnvironment(d)||{...DEFAULT_ENVIRONMENT};

// Unique built-in settlements have their own additive local soundscape.
// Trails, ferries, battle settings and authored/custom places keep their
// normal biome identities, and an explicit DM ambience disables additions.
export const TOWN_LOCALE_LAYERS=Object.freeze({
 emberhaven:'town-harbor',verdant:'town-verdant',sunstone:'town-sunstone',moonfen:'town-moonfen',frostfall:'town-frostfall',
 highspire:'town-highspire',juniper:'town-juniper',lanternrest:'town-lanternrest',gullrock:'town-gullrock',lanternterrace:'town-lanternterrace',skywatch:'town-skywatch'
});
// A roof muffles the outdoors; the activity inside defines what is audible.
// Explicit DM ambience continues to override all automatic room layers.
export function interiorAmbientLayer(z){
 if(z?.biome!=='interior'||!z.building)return null;
 const name=String(z.name||z.building.name||'').toLowerCase(),story=String(z.storyStyle||''),kind=z.building.kind;
 // Elevated scenic rooms retain the sounds appropriate to the actual
 // setting, rather than generic study/hearth activity. Reuse the existing
 // quiet indoor layers, keeping the user and DM volume controls intact.
 if(z.id==='story:frostfall:3:upper')return 'room-snow';
 if(z.id==='story:sunstone:5:upper')return 'room-desert';
 if(z.id==='story:verdant:7:upper')return 'room-woodland';
 if(name.includes('bell court'))return 'room-bellcourt';
 if(/crypt|dungeon|cellar|vault|pantry/.test(story))return 'room-crypt';
 if(/cistern/.test(story))return 'room-cistern';
 if(/forge|smithy|foundry|glassworks|armorer/.test(name))return 'room-forge';
 if(kind==='temple')return 'room-sanctuary';
 if(kind==='study')return 'room-archive';
 if(/guest|loft|refuge|kitchen/.test(story)||/hearth|lodge|shelter|rest|snowcap/.test(name)&&kind==='inn')return 'room-hearth';
 if(kind==='inn'&&/caravan/.test(name))return 'room-desert';
 if(kind==='inn')return 'room-tavern';
 if(kind==='shop')return 'room-market';
 if(kind==='hall')return 'room-hall';
 if(['emberhaven','gullrock'].includes(z.parent))return 'room-coast';
 if(['frostfall','skywatch','lanternterrace'].includes(z.parent))return 'room-snow';
 if(z.parent==='sunstone')return 'room-desert';
 if(z.parent==='moonfen')return 'room-marsh';
 return 'room-woodland';
}
// Local weather is deterministic per zone and hour, not external real-world weather.
// Manual DM settings take precedence, while roofs and caverns shelter precipitation.
export function localClimate(settings,zone={},now=Date.now(),sheltered=false){
 const e=environmentFor(settings),indoor=sheltered||zone.biome==='interior'||!!zone.cave||zone.ruinStyle==='vault'||zone.districtStyle==='rootheart-sanctum';
 const biome=zone.biome||'mediterranean',altitude=Number(zone.elevation)||0;
 const hour=Math.floor(now/3600000),seed=[...String(zone.id||zone.name||biome)].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619),2166136261);
 let h=Math.imul(seed^hour,1597334677);h^=h>>>16;const chance=(h>>>0)/4294967296;
 let weather=e.weather;
 if(weather==='auto'){
  if(indoor||zone.transport==='minecart')weather='clear';
  else if(zone.districtStyle==='steamveil-baths')weather='snow';
  else if(altitude>=2000)weather='blizzard';
  else if(biome==='snow')weather=chance<.4?'blizzard':'snow';
  else if(altitude>=1000||zone.mountain)weather=chance<.45?'mist':'clear';
  else if(zone.districtStyle==='cinderfall-forge')weather='clear';
  else if(biome==='desert')weather=chance<.23?'dust':'clear';
  else if(biome==='swamp')weather=chance<.72?'mist':'rain';
  else if(biome==='jungle')weather=chance<.4?'rain':'clear';
  else weather='clear';
 }
 if(indoor||zone.transport==='minecart')weather='clear';
 let ambient=e.ambient;
 if(ambient==='auto')ambient=zone.cave||zone.transport==='minecart'||zone.ruinStyle==='vault'||zone.districtStyle==='rootheart-sanctum'||biome==='dungeon'?'cave':indoor?'off':weather==='blizzard'?'blizzard':weather==='rain'||weather==='storm'?'rain':biome==='desert'?'desert':biome==='coast'?'ocean':biome==='swamp'?'swamp':altitude>=1000||zone.mountain||biome==='snow'?'wind':biome==='pine'?'forest-soft':'forest';
 const localeLayers=[];
 // Keep the biome's underlying ambience; additive locale textures can be
 // disabled by selecting any explicit ambient setting, including Off.
 if(e.ambient==='auto'&&zone.caveStyle==='tidal')localeLayers.push('sea-grotto');
 if(e.ambient==='auto'&&zone.elevated&&!indoor)localeLayers.push('canopy-bridges');
 if(e.ambient==='auto'&&zone.districtStyle==='rootheart-sanctum')localeLayers.push('rootheart-sanctum');
 if(e.ambient==='auto'&&zone.ruinStyle)localeLayers.push(zone.ruinStyle==='vault'?'solar-vault':'desert-ruin');
 if(e.ambient==='auto'&&indoor){
  const lookout={'story:emberhaven:0:belfry':'lookout-harbor','story:gullrock:2:upper':'lookout-sea','story:gullrock:0:upper':'lookout-harbor','story:skywatch:0:upper':'lookout-sky','story:highspire:11:upper':'lookout-city','story:moonfen:3:spire':'lookout-marsh'}[zone.id];
  if(lookout)localeLayers.push(lookout);
  else {const room=interiorAmbientLayer(zone);if(room)localeLayers.push(room);}
 }
 if(e.ambient==='auto'&&!indoor){
  if(zone.districtStyle==='moonroot-grove')localeLayers.push('moonroot-grove');
  if(zone.districtStyle==='cinderfall-forge')localeLayers.push('cinderfall-forge');
  if(zone.districtStyle==='frostglass-lake')localeLayers.push('frostglass-lake');
  if(zone.districtStyle==='steamveil-baths')localeLayers.push('steamveil-baths');
  if(zone.districtStyle==='crown-arcade')localeLayers.push('town-crown-arcade');
  const local=!zone.trail&&!zone.ferry&&Object.hasOwn(TOWN_LOCALE_LAYERS,zone.id)?TOWN_LOCALE_LAYERS[zone.id]:null;
  if(local)localeLayers.push(local);
  else if(zone.settlement==='city'||biome==='city')localeLayers.push('city');
  if(zone.ferry)localeLayers.push('ship');
  else if(zone.transport==='punt')localeLayers.push('marsh-punt');
  else if(zone.transport==='gondola')localeLayers.push('cloudbreak-ropeway');
  else if(zone.transport==='sailcart'&&zone.presentation!=='camel')localeLayers.push('dunewind-sailcart');
  else if(zone.transport==='minecart')localeLayers.push('crystal-minecart');
  else if(biome==='coast')localeLayers.push('gulls');
  if(!local&&!['frostglass-lake','steamveil-baths'].includes(zone.districtStyle)&&(biome==='snow'||altitude>=2000))localeLayers.push('frost');
 }
 return {weather,ambient,localeLayers,intensity:e.intensity,volume:indoor?Math.round(e.volume*.45):e.volume,indoor,weatherStyle:altitude>=2000?'summit':biome==='snow'?'powder':biome==='swamp'?'reed-mist':biome==='desert'?'dune':biome==='coast'?'salt-air':biome==='jungle'?'rainforest':altitude>=1000||zone.mountain?'ridge':'woodland'};
}
// Shared render instructions, from a normalized 640 x 480 reference viewport.
const PARTICLE_STYLES=Object.freeze({
 summit:{wind:-1.22,snow:0xd5eaf4,mist:0xbacfdc,dust:0xdebd8e,rain:0xbddeef,phase:1.1},
 powder:{wind:-.64,snow:0xf4f5e9,mist:0xd0e2df,dust:0xe1c89a,rain:0xd7e4e0,phase:2.9},
 'reed-mist':{wind:.43,snow:0xe8f2d9,mist:0xa4cfbe,dust:0xcaba94,rain:0xbedad0,phase:4.1},
 dune:{wind:1.16,snow:0xf0e0c6,mist:0xf0d3ab,dust:0xe7bd7e,rain:0xdac8ae,phase:.5},
 'salt-air':{wind:.78,snow:0xe0f0ea,mist:0xc9e0df,dust:0xe7d7b3,rain:0xc5e9e7,phase:5},
 rainforest:{wind:.55,snow:0xe7f0d9,mist:0xb6d3bb,dust:0xc9c099,rain:0xc2e8c4,phase:3.5},
 ridge:{wind:-.85,snow:0xe1ece6,mist:0xc2d5df,dust:0xd1ba9c,rain:0xd1e1e7,phase:2},
 woodland:{wind:.36,snow:0xf1f1e3,mist:0xc7d6c1,dust:0xe0c8a0,rain:0xc7dccc,phase:0}
});
export function climateParticles(climate,time,w=640,h=480){
 const weather=climate.weather,scale=Math.max(0,Math.min(1,climate.intensity/100)),particles=[],style=PARTICLE_STYLES[climate.weatherStyle]||PARTICLE_STYLES.woodland;
 if(weather==='clear'||!scale||climate.indoor||!Number.isFinite(time)||!(w>0&&h>0))return particles;
 const mod=(n,k)=>(n%k+k)%k;
 if(weather==='mist'){
  // Layered feathered ellipses read as mist instead of opaque floating boxes.
  // Centers wrap well outside the viewport, so no full cloud suddenly pops in.
  const count=Math.round(16*scale),speed=style.wind*.008;
  for(let i=0;i<count;i++){
   const width=45+(i%5)*14,height=7+i%4*3,x=mod(i*137+time*speed+Math.sin(time*.00023+i)*20,w+width*2)-width,y=mod(i*73+time*.0015+Math.sin(time*.0005+i)*8,h);
   const opacity=.08+.025*Math.sin(time*.00061+i*1.83+style.phase)**2;
   for(let j=0;j<4;j++){
    const cx=x+(j-1.5)*width*.12;if(cx<0||cx>=w)continue;
    particles.push({shape:'ellipse',x:Math.floor(cx),y:Math.floor(y),w:Math.round(width*(1-j*.17)),h:Math.round(height*(1-j*.16)),color:style.mist,alpha:opacity*(.33+j*.11)*scale});
   }
  }
  return particles;
 }
 const count=Math.round(({blizzard:210,snow:94,dust:112,rain:108,storm:168}[weather]||0)*scale);
 // Integrate slow gusts into the position rather than regenerating random
 // particles each frame. This gives occasional rolling bursts with no jitter.
 const oscillation=Math.sin(time*.00043+style.phase)*66+Math.sin(time*.00117+style.phase)*17;
 for(let i=0;i<count;i++){
  const phase=i*2.399,local=Math.sin(time*.0012+phase),layer=i%3,wind=style.wind;
  const windStrength=weather==='blizzard'?.18:weather==='dust'?.13:weather==='snow'?.020:weather==='storm'?.058:.025;
  const drift=wind*windStrength*(.65+layer*.31);
  const fall=weather==='blizzard'?.068:weather==='snow'?.026:weather==='dust'?.010:weather==='storm'?.27:.17;
  const x=mod(i*137+time*drift+oscillation*wind*(weather==='blizzard'||weather==='dust'?.7:.12)+local*(weather==='snow'?8:3),w),y=mod(i*73+time*fall*(.74+layer*.21)+(weather==='dust'?Math.sin(time*.001+i)*8:local*1.5),h);
  let p;
  if(weather==='blizzard'){
   const streak=layer===0?2:layer===1?5:9;
   p=[streak,layer===2?2:1,style.snow,(.22+layer*.11)*(.75+.25*Math.sin(time*.00043+style.phase+phase)**2)];
  }else if(weather==='snow'){
   const sz=layer===0?1:layer===1?2:3;p=[sz,layer===2?2:sz,style.snow,.35+layer*.12];
  }else if(weather==='dust'){
   p=[layer===0?2:layer===1?7:13,1+(layer===2),style.dust,.13+layer*.055];
  }else p=[1,weather==='storm'?7+layer*2:4+layer,style.rain,.24+layer*.08];
  particles.push({x:Math.floor(x),y:Math.floor(y),w:p[0],h:p[1],color:p[2],alpha:p[3]});
 }
 return particles;
}
