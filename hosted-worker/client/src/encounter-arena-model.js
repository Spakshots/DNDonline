import {enemyFormation,partyFormation} from '../../shared/encounter.js';
import {encounterBossIndex,resolveBattleTerrain} from '../../shared/battle-terrain.js';
const anchors={auto:{x:.5,y:.5},center:{x:.5,y:.5},top:{x:.5,y:.4},left:{x:.24,y:.5},right:{x:.76,y:.5}};
export function arenaPreviewModel(config,enemies,count,{hasMap=false,biome=null,authoredBoss=false,objects=[],partyRaces=[]}={}){
 if(!enemies.length||!Number.isInteger(count)||count<0)return null;
 const possible=encounterBossIndex(enemies,config.difficulty,authoredBoss);
 const strongest=enemies.reduce((best,e,i)=>e.hp>enemies[best].hp?i:best,0),boss=possible>=0?strongest:-1;
 const terrain=resolveBattleTerrain({choice:config.terrain,hasMap,biome,enemies,boss});
 if(terrain==='map')return {terrain,boss,uploaded:true};
 objects=[]; // Generated arenas never inherit the tabletop's scenery.
 const solo=enemies.length===1,anchor=solo?anchors[config.soloAnchor]||anchors.auto:anchors.auto;
 const layout=enemyFormation(enemies,objects,anchor);if(!layout)return {terrain,boss,unavailable:true};
 const party=partyFormation(count,[...objects,...layout.points.map(p=>({...p,type:'token'}))],layout.leader);
 if(!party)return {terrain,boss,unavailable:true};
 return {terrain,boss,party:party.map((p,i)=>({...p,...(Number.isInteger(partyRaces[i])?{race:partyRaces[i]}:{})})),enemies:enemies.map((e,i)=>({...e,...layout.points[i],id:'preview-'+i,type:'token',enemyPreset:e.preset,label:e.name,boss:i===boss,bossScale:solo?(config.soloSize||5):5}))};
}
