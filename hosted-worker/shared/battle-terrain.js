export const BATTLE_TERRAINS=Object.freeze({
 forest:'Blackwood Clearing',jungle:'Hollow Canopy',desert:'Buried Necropolis',swamp:'The Lantern Fen',snow:'Frostgrave Pass',cave:'The Crystal Deep',coast:'Drowned Breakwater',city:'The Abandoned Ward',ruins:'Desecrated Sanctum',storm:'Stormcliff Caldera'
});
export const validBattleTerrain=k=>typeof k==='string'&&(k==='auto'||k==='map'||Object.hasOwn(BATTLE_TERRAINS,k));
export const battleTerrainName=k=>k==='map'?'Uploaded battle map':BATTLE_TERRAINS[k]||'Battle map';
const locations={mediterranean:'forest',pine:'forest',forest:'forest',jungle:'jungle',desert:'desert',swamp:'swamp',marsh:'swamp',snow:'snow',alpine:'snow',mountain:'storm',cave:'cave',coast:'coast',city:'city',interior:'ruins',urban:'city',ferry:'coast',wetlands:'swamp',travel:'forest'};
const lairs={drake:'storm',crystal:'cave',yeti:'snow',icewraith:'snow',frostzombie:'snow',sentinel:'desert',guardian:'ruins',knight:'city',mystic:'ruins',crocodile:'swamp',spirit:'swamp',slime:'swamp',bat:'cave',spider:'cave',serpent:'jungle',pirate:'coast',crab:'coast',raider:'desert',scorpion:'desert',wolf:'forest',boar:'forest',beast:'forest'};
const notable=new Set(['drake','crystal','yeti','icewraith','sentinel','guardian','knight','mystic']);
export function encounterBossIndex(enemies=[],difficulty=0,authored=false){
 if(enemies.length===1)return 0;
 let best=-1,rank=-1;
 for(const [i,e] of enemies.entries()){
  if(!authored&&!['drake','crystal','yeti'].includes(e.preset)&&!(difficulty>=7&&notable.has(e.preset)))continue;
  const score=e.hp+e.ac*2+e.attack*3+(e.die||0);
  if(score>rank){rank=score;best=i}
 }
 return best;
}
export function resolveBattleTerrain({choice,hasMap=false,biome=null,enemies=[],boss=-1}={}){
 if(choice==='map'&&hasMap)return 'map';
 if(Object.hasOwn(BATTLE_TERRAINS,choice))return choice;
 if(boss>=0&&lairs[enemies[boss]?.preset])return lairs[enemies[boss].preset];
 const regional=Object.hasOwn(locations,biome)?locations[biome]:null;
 if(regional)return regional;
 const lead=enemies[0]?.preset;
 return Object.hasOwn(lairs,lead)?lairs[lead]:'forest';
}

// Each named boss receives a recognizable arena composition. The coordinates
// are normalized to the playable board, not the browser viewport.
const bossSides=Object.freeze({drake:'top',crystal:'right',yeti:'left',icewraith:'left',sentinel:'right',guardian:'left',knight:'right',mystic:'top'});
export function bossAnchorFor(preset){
 const side=Object.hasOwn(bossSides,preset)?bossSides[preset]:'top';
 return side==='left'?{x:.24,y:.5}:side==='right'?{x:.76,y:.5}:{x:.5,y:.40};
}
