import {resolveBattleTerrain} from '../../shared/battle-terrain.js';
// Arena sound is independent of the overworld town. Explicit campaign
// ambience/weather choices still win; automatic matching is the default.
const terrainSound=Object.freeze({
 forest:['forest','battle-forest','grass'],jungle:['swamp','battle-jungle','mud'],desert:['desert','battle-desert','sand'],swamp:['swamp','battle-fen','mud'],
 snow:['blizzard','frost','snow'],cave:['cave','battle-crystal','stone'],coast:['ocean','gulls','sand'],city:['wind','battle-city','stone'],
 ruins:['cave','battle-ruins','stone'],storm:['wind','battle-thunder','stone'],map:['forest',null,'stone']
});
export function battleAudioSpec(terrain,environment={},biome=null){
 if(terrain==='map'&&biome)terrain=resolveBattleTerrain({biome});
 const [defaultKind,layer]=terrainSound[terrain]||terrainSound.forest;
 const volume=Number.isFinite(environment.volume)?Math.min(100,Math.max(0,environment.volume)):35;
 if(environment.ambient&&environment.ambient!=='auto')return {kind:environment.ambient,layers:[],volume};
 let kind=defaultKind,layers=layer?[layer]:[];
 switch(environment.weather){
  case 'rain':kind='rain';break;
  case 'storm':kind='rain';layers.push('battle-thunder');break;
  case 'snow':kind='wind';layers.push('frost');break;
  case 'blizzard':kind='blizzard';layers.push('frost');break;
  case 'dust':kind='desert';break;
  case 'clear':if(terrain==='snow')kind='wind';break;
 }
 // Underground scenes remain sheltered from campaign-wide weather.
 if(terrain==='cave'||terrain==='ruins'){kind='cave';layers=layer?[layer]:[]}
 return {kind,layers:[...new Set(layers)],volume};
}
export function battleFootstep(terrain){return 'step-'+(terrainSound[terrain]||terrainSound.forest)[2]}
