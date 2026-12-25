// Camps are real landmarks on travel routes. Cooking uses owned ingredients;
// no food, experience or healing is granted without consuming them.
import {zoneInfo,canStand,TILE} from './map.js';
export const CAMP_FOOD=Object.freeze({
 'field-tonic':{name:'Field tonic',rarity:'common',description:'Restore 1d4 + 2 HP',price:4,dice:1,healBonus:2},
 'grilled-fish':{name:'Campfire grilled fish',rarity:'rare',description:'Restore 15 hunger and 1d4 + 2 HP',price:5,food:15,dice:1,healBonus:2},
 'camp-chowder':{name:'Woodland chowder',rarity:'epic',description:'Restore 22 hunger and 2d4 + 2 HP',price:8,food:22,dice:2,healBonus:2},
 'trail-skewer':{name:'Trail skewer',rarity:'common',description:'Restore 15 hunger',price:4,food:15},
 'hearth-tea':{name:'Juniper hearth tea',rarity:'rare',description:'Restore 2d4 + 1 HP',price:6,dice:2,healBonus:1},
 'caravan-pilaf':{name:'Lantern caravan pilaf',rarity:'rare',description:'Restore 18 hunger and 1d4 HP',price:7,food:18,dice:1,healBonus:0},
 'juniper-honeycake':{name:'Juniper honeycake',rarity:'rare',description:'Restore 13 hunger and 1d4 + 1 HP',price:5,food:13,dice:1,healBonus:1},
 // A portable brew trades a little raw recovery for a single reliable
 // combat action. Its price is no more than the ingredients' total value.
 'rainleaf-tincture':{name:'Rainleaf tincture',rarity:'common',description:'Restore 2d4 + 1 HP',price:2,dice:2,healBonus:1},
 'sunheart-cordial':{name:'Sunheart cordial',rarity:'common',description:'Restore 1d4 + 2 HP',price:2,dice:1,healBonus:2},
 'frostroot-draught':{name:'Frostroot draught',rarity:'common',description:'Restore 2d4 + 3 HP',price:2,dice:2,healBonus:3},
 'silverwood-syrup':{name:'Silverwood syrup',rarity:'common',description:'Restore 2d4 + 1 HP',price:2,dice:2,healBonus:1}
});
export const CAMP_RECIPES=Object.freeze({
 'field-tonic':{name:'Brew field tonic',ingredients:{'marsh-herbs':1,'oasis-dates':1},result:'field-tonic'},
 'grill-mackerel':{name:'Grill mackerel',ingredients:{mackerel:1,'trail-bread':1},result:'grilled-fish'},
 'grill-carp':{name:'Grill river carp',ingredients:{'river-carp':1,'trail-bread':1},result:'grilled-fish'},
 'fish-chowder':{name:'Cook woodland chowder',ingredients:{'rainbow-trout':1,'sea-bass':1},result:'camp-chowder'},
 'trail-skewer':{name:'Roast a trail skewer',ingredients:{ration:1,'jungle-fruit':1},result:'trail-skewer'},
 'hearth-tea':{name:'Brew hearth tea',ingredients:{'frost-tea':1,'pine-nuts':1},result:'hearth-tea'},
 'caravan-pilaf':{name:'Prepare caravan pilaf',ingredients:{'road-jerky':1,'oasis-dates':1},result:'caravan-pilaf',zone:'lanternrest'},
 'juniper-honeycake':{name:'Bake Juniper honeycake',ingredients:{'pine-nuts':1,'trail-bread':1},result:'juniper-honeycake',zone:'juniper'},
 'rainleaf-tincture':{name:'Brew Rainleaf tincture',ingredients:{'rainleaf-berries':2},result:'rainleaf-tincture',zone:'trail:2:3',forage:true},
 'sunheart-cordial':{name:'Brew Sunheart cordial',ingredients:{'sunheart-fig':2},result:'sunheart-cordial',zone:'trail:8:2',forage:true},
 'frostroot-draught':{name:'Brew Frostroot draught',ingredients:{'frostroot-berries':2},result:'frostroot-draught',zone:'trail:3:1',forage:true},
 'silverwood-syrup':{name:'Brew Silverwood syrup',ingredients:{'silverwood-berries':2},result:'silverwood-syrup',zone:'juniper',forage:true}
});
export function nearCamp(zone,x,y){
 const z=zoneInfo(zone);if(!z?.landmarks?.length||!canStand(x,y,zone))return null;
 let best=null,d=32;for(const l of z.landmarks){if(l.kind!=='camp')continue;const p={x:l.x*TILE+8,y:l.y*TILE+10},n=Math.hypot(x-p.x,y-p.y);if(n<d){best=p;d=n}}
 return best;
}
export function cookingOptions(p){return Object.entries(CAMP_RECIPES).filter(([,r])=>!r.zone||r.zone===p?.zone).map(([key,r])=>({...r,key,canCook:Object.entries(r.ingredients).every(([k,n])=>(p.inventory?.[k]||0)>=n)&&(p.inventory?.[r.result]||0)<999})).sort((a,b)=>Number(!!b.zone)-Number(!!a.zone)||Number(b.canCook)-Number(a.canCook))}
export function cookAtCamp(p,key,now=Date.now()){
 if(p.ghost||p.hp<1)return {error:'Only living adventurers can cook.'};
 if(!nearCamp(p.zone,p.x,p.y))return {error:'Move closer to a campfire.'};
 if(now-(p.lastCook??-10000)<1000)return {error:'Wait a moment before cooking again.'};
 const r=Object.hasOwn(CAMP_RECIPES,key)?CAMP_RECIPES[key]:null;
 if(!r)return {error:'Choose a valid recipe.'};
 if(r.zone&&p.zone!==r.zone)return {error:'That local recipe is prepared at its own town hearth or trail campfire.'};
 if(!Object.entries(r.ingredients).every(([k,n])=>(p.inventory?.[k]||0)>=n))return {error:'You are missing ingredients.'};
 if((p.inventory?.[r.result]||0)>=999)return {error:'Inventory limit reached.'};
 for(const [k,n] of Object.entries(r.ingredients)){p.inventory[k]-=n;if(!p.inventory[k])delete p.inventory[k]}
 p.inventory[r.result]=(p.inventory[r.result]||0)+1;p.lastCook=now;return {message:'Prepared '+CAMP_FOOD[r.result].name,result:r.result};
}
