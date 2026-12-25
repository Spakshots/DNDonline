import {zoneInfo,canStand,TILE} from './map.js';
export const GATHER_ITEMS=Object.freeze({
 'tidekeeper-compass':{name:'Tidekeeper’s compass',rarity:'rare',description:'A sea-polished brass compass awarded for restoring all four signal lanterns in the Tidal Lantern Grotto.',price:18,material:true},
 'sunstone-prism':{name:'Sunstone prism',rarity:'rare',description:'A stained-glass keepsake made from the six pieces of the restored Sunstone mosaic. Keep it or sell to merchants.',price:14,material:true},
 'skywatch-astrolabe':{name:'Skywatch astrolabe',rarity:'rare',description:'A brass instrument awarded for aligning the three constellations in the Star Chamber. Keep it or sell to merchants.',price:12,material:true},
 'four-waters-medallion':{name:'Four Waters medallion',rarity:'rare',description:'A collector’s crest for personally catching all four regional epic fish.',price:5,material:true},
 'bellcourt-medallion':{name:'Bell Court festival medallion',rarity:'rare',description:'A gold-and-brass souvenir awarded to a skilled chime performer. Sell to merchants or keep it.',price:10,material:true},
 'sea-glass':{name:'Sea glass',rarity:'common',description:'Smooth coastal glass washed into Gullrock tide pools. Sell to merchants.',price:5,material:true},
 'pearl-shell':{name:'Pearlescent shell',rarity:'rare',description:'A lustrous shell revealed by the island’s low tide. Sell to merchants.',price:12,material:true},
 'mining-pick':{name:'Mining pick',rarity:'common',description:'Mine crystal and volcanic mineral seams.',price:12,tool:true},
 'emberglass':{name:'Emberglass',rarity:'rare',description:'Heat-forged volcanic glass. Trade at Cinderfall or use in a salve.',price:12,material:true},
 'moon-crystal':{name:'Moon crystal',rarity:'rare',description:'A mineral to sell or trade at a shop.',price:10,material:true},
 'rainleaf-berries':{name:'Rainleaf berries',rarity:'common',description:'Restore 1 hunger and 1d4 + 1 HP',price:1,food:1,dice:1,healBonus:1},
 'sunheart-fig':{name:'Sunheart fig',rarity:'common',description:'Restore 2 hunger and 1d4 HP',price:1,food:2,dice:1,healBonus:0},
 'frostroot-berries':{name:'Frostroot berries',rarity:'common',description:'Restore 1 hunger and 1d4 + 2 HP',price:1,food:1,dice:1,healBonus:2},
 'silverwood-berries':{name:'Silverwood berries',rarity:'common',description:'Restore 1 hunger and 1d4 + 1 HP',price:1,food:1,dice:1,healBonus:1}
});
const kinds={
 fern:{label:'Forage jungle fruit',item:'jungle-fruit'},
 reeds:{label:'Gather marsh herbs',item:'marsh-herbs'},
 oasis:{label:'Pick oasis dates',item:'oasis-dates'},
 emberglass:{label:'Mine emberglass',item:'emberglass',tool:'mining-pick'},
 crystal:{label:'Mine moon crystal',item:'moon-crystal',tool:'mining-pick'}
};
export const MARSH_HERBS={name:'Marsh herbs',rarity:'common',description:'Brew into field tonic at a campfire.',price:2,material:true};
export const GATHER_COOLDOWN=180000;
// Small natural remedies in eight specifically authored clear trail verges.
// These coordinates are cosmetic and do not alter any historical paths,
// gates, buildings, terrain, or collision data.
export const FIELD_FORAGE=Object.freeze({
 'trail:0:1':{tx:14,ty:19,kind:'rainleaf',item:'rainleaf-berries',guide:'Rainleaf berries grow beside the lower forest path.'},
 'trail:5:2':{tx:20,ty:14,kind:'rainleaf',item:'rainleaf-berries',guide:'Look for pink berries between the broad leaves near the central path.'},
 'trail:1:2':{tx:21,ty:15,kind:'sunheart',item:'sunheart-fig',guide:'Look for the orange fruit on a squat cactus below the ravine path.'},
 'trail:8:2':{tx:17,ty:15,kind:'sunheart',item:'sunheart-fig',guide:'A small sunheart cactus grows beside the caravan track.'},
 'trail:3:2':{tx:25,ty:14,kind:'frostroot',item:'frostroot-berries',guide:'Find the blue frostroot berries along the snowy moraine verge.'},
 'trail:11:1':{tx:15,ty:11,kind:'frostroot',item:'frostroot-berries',guide:'Look for pale leaves with blue berries beside the climbing path.'},
 'trail:6':{tx:19,ty:19,kind:'silverwood',item:'silverwood-berries',guide:'A silverwood shrub grows on the wooded southern trail verge.'},
 'trail:7':{tx:21,ty:13,kind:'silverwood',item:'silverwood-berries',guide:'Look for the purple berries beneath the pines by the central track.'}
});
export function gatheringNodes(zone){
 const z=zoneInfo(zone),nodes=(z?.landmarks||[]).filter(l=>kinds[l.kind]).map(l=>({...kinds[l.kind],kind:l.kind,id:zone+':'+l.x+':'+l.y,x:l.x*TILE+8,y:l.y*TILE+10,blocking:l.blocking}));
 const field=FIELD_FORAGE[zone];if(field&&z?.trail){
  const x=field.tx*TILE+8,y=field.ty*TILE+10;if(canStand(x,y,zone))nodes.push({id:zone+':forage:'+field.kind,kind:field.kind,item:field.item,label:'Pick '+GATHER_ITEMS[field.item].name.toLowerCase(),x,y,field:true,blocking:false});
 }
 return nodes;
}
export function gatheringAvailability(p,node,now=Date.now()){
 const until=Number(p?.gatherCooldowns?.[node?.id])||0;
 const remaining=Math.min(GATHER_COOLDOWN/1000,Math.max(0,Math.ceil((until-now)/1000)));
 return {remaining,ready:remaining===0,fraction:Math.max(0,Math.min(1,1-(until-now)/GATHER_COOLDOWN)),label:remaining?'Replenishing · '+Math.floor(remaining/60)+'m '+String(remaining%60).padStart(2,'0')+'s':node?.label||''};
}
export function nearbyGathering(zone,x,y){
 const z=zoneInfo(zone);if(!z||!canStand(x,y,zone))return null;
 let distance=34,best=null;
 for(const l of gatheringNodes(zone)){
  const px=l.x,py=l.y,d=Math.hypot(px-x,py-y);if(d>=distance)continue;
  // Check the approach, stopping outside solid crystal footprints.
  let clear=true;for(let i=4;i<d-(l.blocking?15:2);i+=4)if(!canStand(x+(px-x)*i/d,y+(py-y)*i/d,zone)){clear=false;break}
  if(clear){distance=d;best=l}
 }
 return best;
}
export function gather(p,id,now=Date.now()){
 if(p.ghost||p.hp<=0)return {error:'Only living adventurers can gather.'};
 const node=nearbyGathering(p.zone,p.x,p.y);if(!node||node.id!==id)return {error:'Move closer to that resource.'};
 if(node.tool&&!p.inventory?.[node.tool])return {error:'Buy a mining pick from a smith or outfitter first.'};
 if(Number.isFinite(p.lastGather)&&now-p.lastGather<1500)return {error:'Give it a moment before gathering again.'};
 const until=p.gatherCooldowns?.[node.id]||0;if(now<until)return {error:'This spot replenishes in '+Math.ceil((until-now)/1000)+'s.'};
 if((p.inventory?.[node.item]||0)>=999)return {error:'Inventory limit reached.'};
 p.gatherCooldowns=Object.fromEntries(Object.entries(p.gatherCooldowns||{}).filter(([,t])=>t>now));
 p.gatherCooldowns[node.id]=now+GATHER_COOLDOWN;p.lastGather=now;
 p.inventory[node.item]=(p.inventory[node.item]||0)+1;return {item:node.item};
}
