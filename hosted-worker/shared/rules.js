import {effectiveMaxHp} from './maim.js';
import {GATHER_ITEMS,MARSH_HERBS} from './gathering.js';
import {CAMP_FOOD} from './camp-cooking.js';
import {FISH_ITEMS} from './fishing.js';
import {forgeOptions,forgeItem} from './forge.js';
import {validateAssignment} from './ability-rolls.js';
import {startingEquipment,shopGear,gearInfo,equipmentFor,gearKey,armorEligible,RARITIES} from './equipment.js';
import {zoneInfo} from './map.js';
import {lootTravelTier} from './loot-progression.js';
import {REGIONAL_ITEMS,regionalOptions,regionalTrade,regionalVisit} from './regional-services.js';
// DNDonline progression foundation. SRD values; exploration/survival economy is homebrew.
// This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.
export const XP_THRESHOLDS=[0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000];
export const ABILITIES=['STR','DEX','CON','INT','WIS','CHA'];
export const STANDARD_ARRAY=[15,14,13,12,10,8];
const c=(die,primary,subclass,gear)=>({die,primary,subclass,gear});
export const CLASSES={
 Barbarian:c(12,['STR'],'Path of the Berserker','Greataxe'),
 Bard:c(8,['CHA'],'College of Lore','Rapier'),
 Cleric:c(8,['WIS'],'Life Domain','Mace'),
 Druid:c(8,['WIS'],'Circle of the Land','Quarterstaff'),
 Fighter:c(10,['STR','DEX'],'Champion','Longsword'),
 Monk:c(8,['DEX','WIS'],'Warrior of the Open Hand','Quarterstaff'),
 Paladin:c(10,['STR','CHA'],'Oath of Devotion','Longsword'),
 Ranger:c(10,['DEX','WIS'],'Hunter','Longbow'),
 Rogue:c(8,['DEX'],'Thief','Dagger'),
 Sorcerer:c(6,['CHA'],'Draconic Sorcery','Dagger'),
 Warlock:c(8,['CHA'],'Fiend Patron','Quarterstaff'),
 Wizard:c(6,['INT'],'Evoker','Quarterstaff')
};
export const modifier=score=>Math.floor((score-10)/2);
export const proficiency=level=>2+Math.floor((level-1)/4);
export const levelForXP=xp=>Math.max(1,XP_THRESHOLDS.filter(t=>xp>=t).length);
export function defaultScores(name='Fighter'){
 const top=CLASSES[name]?.primary||CLASSES.Fighter.primary,order=[...new Set([...top,'CON','DEX','WIS','STR','INT','CHA'])];
 return Object.fromEntries(order.map((k,i)=>[k,STANDARD_ARRAY[i]]));
}
export function validScores(value){
 if(!value||typeof value!=='object')return false;
 return ABILITIES.every(a=>Number.isInteger(value[a]))&&ABILITIES.map(a=>value[a]).sort((a,b)=>b-a).join(',')===STANDARD_ARRAY.join(',');
}
export const DEFAULT_CAMPAIGN_RULES=Object.freeze({startLevel:1,maxLevel:20,subclasses:true,multiclass:true,hunger:true,startingGold:15,startingRations:3,progression:'xp'});
export function campaignRules(value={}){
 const v=value&&typeof value==='object'?value:{};
 const num=(key,min,max)=>Number.isInteger(v[key])&&v[key]>=min&&v[key]<=max?v[key]:DEFAULT_CAMPAIGN_RULES[key];
 const bool=key=>typeof v[key]==='boolean'?v[key]:DEFAULT_CAMPAIGN_RULES[key];
 const startLevel=num('startLevel',1,20),maxLevel=Math.max(startLevel,num('maxLevel',1,20));
 return {startLevel,maxLevel,subclasses:bool('subclasses'),multiclass:bool('multiclass'),hunger:bool('hunger'),startingGold:num('startingGold',0,5000),startingRations:num('startingRations',0,99),progression:v.progression==='milestone'?'milestone':'xp'};
}
export function newCharacter(className='Fighter',scores,settings,rolledScores=null){
 const cls=Object.hasOwn(CLASSES,className)?className:'Fighter';const abilities=(validScores(scores)||validateAssignment(rolledScores,scores))?Object.fromEntries(ABILITIES.map(a=>[a,scores[a]])):defaultScores(cls);
 const rules=campaignRules(settings),lv=rules.startLevel;
 const maxHp=CLASSES[cls].die+modifier(abilities.CON)+(lv-1)*Math.max(1,CLASSES[cls].die/2+1+modifier(abilities.CON));
 const p={className:cls,classes:{[cls]:lv},subclasses:{},abilities,level:lv,xp:XP_THRESHOLDS[lv-1],hp:maxHp,maxHp,proficiency:proficiency(lv),gold:rules.startingGold,hunger:100,maxHunger:100,inventory:{...(rules.startingRations?{ration:rules.startingRations}:{}),potion:1,[CLASSES[cls].gear]:1},visited:['emberhaven'],studied:[],quests:[],travelDistance:0,rules};startingEquipment(p);return p;
}
export function canMulticlass(p,cls){
 if(!Object.hasOwn(CLASSES,cls)||p.level<5||p.rules?.multiclass===false)return false;
 if(p.classes[cls])return true;
 // Fighter needs Strength OR Dexterity. Others require all listed primary abilities.
 const qualifies=n=>n==='Fighter'?['STR','DEX'].some(a=>p.abilities[a]>=13):CLASSES[n].primary.every(a=>p.abilities[a]>=13);
 return qualifies(cls)&&Object.keys(p.classes).every(qualifies);
}
export function xpProgress(p){
 const level=Math.max(1,Math.min(20,Number.isInteger(p?.level)?p.level:1)),xp=Number.isFinite(p?.xp)?Math.max(0,p.xp):0,cap=campaignRules(p?.rules).maxLevel,milestone=p?.rules?.progression==='milestone';
 const floor=XP_THRESHOLDS[level-1],next=level<cap?XP_THRESHOLDS[level]:floor,ready=!milestone&&level<cap&&xp>=next;
 return {level,xp,cap,milestone,ready,next,remaining:level>=cap?0:Math.max(0,next-xp),fraction:level>=cap?1:Math.min(1,Math.max(0,(xp-floor)/(next-floor||1)))}
}
export function awardXP(p,amount){
 if(!Number.isInteger(amount)||amount<0)return false;
 p.xp=Math.min(355000,p.xp+amount);return true;
}
export function levelUp(p,cls=p.className,dmGrant=false){
 const rules=campaignRules(p.rules);
 if(!Object.hasOwn(CLASSES,cls)||p.level>=rules.maxLevel)return {error:'Campaign level cap reached'};
 if(!dmGrant&&rules.progression==='milestone')return {error:'The Dungeon Master grants milestone levels'};
 if(!dmGrant&&p.level>=levelForXP(p.xp))return {error:'Not enough XP'};
 if(cls!==p.className&&!canMulticlass(p,cls))return {error:'Multiclassing is locked until level 5 and requires the class ability scores.'};
 const gain=Math.max(1,CLASSES[cls].die/2+1+modifier(p.abilities.CON));
 p.level++;p.classes[cls]=(p.classes[cls]||0)+1;p.maxHp+=gain;p.hp=Math.min(effectiveMaxHp(p),p.hp+gain);p.proficiency=proficiency(p.level);if(dmGrant)p.xp=Math.max(p.xp,XP_THRESHOLDS[p.level-1]);
 return {message:'Level '+p.level+' reached'};
}
// Settle earned XP automatically. The next class preference is one-shot;
// later earned levels default to the original class. Leveling preserves the
// damage deficit and never revives a downed character or removes Maim effects.
export function settleXPLevels(p){
 const before=p.level,classes=[];
 if(!xpProgress(p).ready)return null;
 while(xpProgress(p).ready){
  const candidate=p.nextLevelClass,cls=candidate&&canMulticlass(p,candidate)?candidate:p.className;
  const missing=Math.max(0,effectiveMaxHp(p)-p.hp),down=p.hp<=0;
  const result=levelUp(p,cls);if(result.error)break;
  delete p.nextLevelClass;p.hp=down?0:Math.max(1,effectiveMaxHp(p)-missing);
  classes.push(cls);
 }
 return p.level>before?{from:before,level:p.level,classes}:null;
}
// DM-only caller: remove one chosen class level. The original class must keep
// its first level; extra class levels may be removed entirely.
export function levelDown(p,cls=p.className){
 if(p.level<=1)return {error:'A character cannot go below level 1.'};
 if(!Object.hasOwn(CLASSES,cls)||!(p.classes[cls]>0)||cls===p.className&&p.classes[cls]===1)return {error:'Choose a removable class level.'};
 const gain=Math.max(1,CLASSES[cls].die/2+1+modifier(p.abilities.CON));
 p.level--;p.classes[cls]--;if(p.classes[cls]===0)delete p.classes[cls];
 if((p.classes[cls]||0)<3)delete p.subclasses[cls];
 p.maxHp=Math.max(1,p.maxHp-gain);p.hp=Math.min(p.hp,effectiveMaxHp(p));p.proficiency=proficiency(p.level);
 // Prevent immediately re-buying the removed level with previously accrued XP.
 p.xp=Math.min(p.xp,XP_THRESHOLDS[p.level]-1);
 return {message:'Level '+p.level+' reached'}
}
// A DM amount stepper applies one bounded, all-or-nothing grant or removal.
export function adjustLevels(p,cls,delta){
 if(!Number.isInteger(delta)||delta===0||Math.abs(delta)>19)return {error:'Enter 1–19 levels.'};
 const draft={...p,classes:{...p.classes},subclasses:{...p.subclasses}};
 for(let i=0;i<Math.abs(delta);i++){
  const r=delta>0?levelUp(draft,cls,true):levelDown(draft,cls);if(r.error)return r;
 }
 Object.assign(p,draft);return {message:'Level '+p.level+' reached'};
}
export function selectSubclass(p,cls){
 if(p.rules?.subclasses===false)return {error:'Subclasses are disabled for this campaign'};
 if(!Object.hasOwn(CLASSES,cls)||!(p.classes[cls]>=3)||p.subclasses[cls])return {error:'Subclass unlocks at class level 3'};
 p.subclasses[cls]=CLASSES[cls].subclass;return {message:'Specialization: '+p.subclasses[cls]};
}
export const ITEMS={ration:{name:'Travel ration',rarity:'common',description:'Restore 8 hunger',price:2,food:8},potion:{name:'Healing potion',rarity:'common',description:'Restore 2d4 + 2 HP',price:5,dice:2,healBonus:2},
 'trail-bread':{name:'Trail bread',rarity:'common',description:'Restore 5 hunger',price:1,food:5},'hearty-meal':{name:'Packed feast',rarity:'rare',description:'Restore 17 hunger',price:4,food:17},'greater-potion':{name:'Greater healing potion',rarity:'rare',description:'Restore 4d4 + 4 HP',price:12,dice:4,healBonus:4},...REGIONAL_ITEMS,...FISH_ITEMS,...CAMP_FOOD,...GATHER_ITEMS,'marsh-herbs':MARSH_HERBS};

// One source for every actual inventory item's rarity, not currency or services.
export function itemRarity(key){
 const gear=gearInfo(key);if(gear)return gear.rarity;
 return Object.hasOwn(ITEMS,key)?ITEMS[key].rarity:null;
}
export function highestItemRarity(keys){
 let highest='common';for(const key of keys){const tier=itemRarity(key);if(tier&&RARITIES[tier].bonus>RARITIES[highest].bonus)highest=tier}return highest;
}
// Human-readable reason for a disabled inventory action. Same restrictions
// as server use/equip functions; no inference that rarity overrides training.
export function itemRestriction(p,key){
 if(!p)return '';
 const gear=gearInfo(key),item=Object.hasOwn(ITEMS,key)?ITEMS[key]:null,eq=equipmentFor(p);
 if(!gear&&!item)return '';
 if(!(p.inventory?.[key]>0))return 'You do not own this item.';
 if(item){if(item.material)return item.description;if(key==='mining-pick')return 'Use this pick beside a crystal seam.';if(item.tool)return 'Use this tool at a waterfront. Walk to water and cast with the fishing control.';const canEat=!!item.food&&p.hunger<p.maxHunger,canHeal=!!item.dice&&p.hp<effectiveMaxHp(p);if(!canEat&&!canHeal)return item.food&&item.dice?'Health and hunger are already full.':item.food?'You are already full.':'You are already at full health.';return ''}
 if(!armorEligible(p,gear))return gear.slot==='shield'?'Your class has no shield training.':'Your class is not trained in '+gear.category+' armor.';
 if(gear.slot==='shield'&&gearInfo(eq.weapon)?.twoHanded)return 'Unequip your two-handed weapon first.';
 if(gear.slot==='weapon'&&gear.twoHanded&&eq.shield)return 'Unequip your shield first.';
 return ''
}
export function addItem(p,key,count=1){p.inventory[key]=(p.inventory[key]||0)+count}
export function useItem(p,key,random=Math.random){
 if(!Object.hasOwn(ITEMS,key)||!(p.inventory[key]>0))return {error:'Item not available'};
 const item=ITEMS[key];if(item.material||item.tool)return {error:itemRestriction(p,key)};const canEat=!!item.food&&p.hunger<p.maxHunger,canHeal=!!item.dice&&p.hp<effectiveMaxHp(p);
 if(!canEat&&!canHeal)return {error:item.food&&item.dice?'Health and hunger are already full':item.food?'Already full':'Already at full health'};
 if(canEat)p.hunger=Math.min(p.maxHunger,p.hunger+item.food);
 if(canHeal){const recovery=Array.from({length:item.dice},()=>Math.floor(random()*4)+1).reduce((a,b)=>a+b,item.healBonus);p.hp=Math.min(effectiveMaxHp(p),p.hp+recovery)}
 p.inventory[key]--;if(!p.inventory[key])delete p.inventory[key];return {message:'Used '+ITEMS[key].name};
}
// Real-time game adaptation: 80 px/s walking speed × 3600s ÷ 50 hunger = 5760 px per point.
// Stationary and offline time do not drain hunger.
export const HUNGER_DISTANCE_PER_POINT=5760;
export function travel(p,distance){
 if(p.rules?.hunger===false||!Number.isFinite(distance)||distance<0)return;
 p.travelDistance=(Number.isFinite(p.travelDistance)?Math.max(0,p.travelDistance):0)+Math.min(distance,30);while(p.travelDistance>=HUNGER_DISTANCE_PER_POINT){p.travelDistance-=HUNGER_DISTANCE_PER_POINT;p.hunger=Math.max(0,p.hunger-1)}
}
export function recordVisit(p,zone){if(!Array.isArray(p.seenLocations))p.seenLocations=[];if(p.seenLocations.includes(zone))return false;p.seenLocations.push(zone);return true}
export function explore(p,zone){
 regionalVisit(p,zone);const seen=recordVisit(p,zone);if(zoneInfo(zone)?.story)return seen&&zoneInfo(zone).storyStyle!=='spiral'?'New room discovered':null;if(zone.startsWith('interior:')||p.visited.includes(zone))return null;
 p.visited.push(zone);awardXP(p,zone.startsWith('trail:')?50:100);
 return 'Exploration XP earned';
}
export const SERVICES={
 inn:[{id:'meal',name:'Hot meal',desc:'Restore 13 hunger',price:2,food:13},{id:'rest',name:'Bed and rest',desc:'Restore HP and 20 hunger',price:4}],
 shop:[{id:'buy-ration',name:'Buy travel ration',desc:'Add 1 ration to inventory',price:2},{id:'buy-potion',name:'Buy healing potion',desc:'Add 1 healing potion',price:5},...Object.entries(ITEMS).filter(([key])=>!['ration','potion'].includes(key)&&!Object.hasOwn(REGIONAL_ITEMS,key)&&!Object.hasOwn(FISH_ITEMS,key)&&!Object.hasOwn(CAMP_FOOD,key)&&!Object.hasOwn(GATHER_ITEMS,key)&&key!=='marsh-herbs').map(([key,v])=>({id:'supply:'+key,name:'Buy '+v.name,desc:v.description,price:v.price,item:key})),...shopGear()],
 temple:[{id:'blessing',name:'Receive healing',desc:'Restore HP',price:3}],
 study:[{id:'study',name:'Study local lore',desc:'Earn 100 XP once per building',price:1}],
 hall:[{id:'quest',name:'Town exploration commission',desc:'Earn 100 XP and 3 gold once per hall',price:0}],
 home:[{id:'rest-home',name:'Catch your breath',desc:'Restore 2 HP',price:0}]
};
// Specialty stock is tied to the actual shop identity, never client-provided inventory.
export function merchantProfile(zone){
 const z=zoneInfo(zone);if(z?.biome!=='interior'||z.building.kind!=='shop')return null;
 const title=z.building.name;
 if(/Smithy|Frostforge/i.test(title))return {role:'Blacksmith',specialty:'Forged weapons and armor',type:'forge'};
 if(/Herbalist|Apothecary|Potion House/i.test(title))return {role:'Apothecary',specialty:'Healing and herbal remedies',type:'alchemy'};
 if(/Butcher|Provisioner/i.test(title))return {role:'Butcher',specialty:'Recovery remedies and travel provisions',type:'food'};
 if(/Cellar/i.test(title))return {role:'Cellar keeper',specialty:'Stored provisions and healing supplies',type:'food'};
 if(/Fishmonger/i.test(title))return {role:'Fishmonger',specialty:'Fishing rods, fresh catches and recovery supplies',type:'food'};
 if(/Glassworks/i.test(title))return {role:'Artificer',specialty:'Fine blades and unusual gear',type:'artisan'};
 if(/Trading Post/i.test(title))return {role:'Outfitter',specialty:'Equipment for the road',type:'outfitter'};
 if(/Woven Market|Rug Merchant|Silk Merchant/i.test(title))return {role:'Clothier',specialty:'Light armor and provisions',type:'clothier'};
 return {role:'Merchant',specialty:'Local wares and travel supplies',type:'market'};
}
function specialGear(base,tier){
 const key=gearKey(base,tier),g=gearInfo(key);return {id:'gear:'+key,gear:key,name:g.name,desc:(g.slot==='weapon'?'1d'+g.die+' weapon · ':g.slot==='armor'?'Base AC '+g.ac+' · ':'Shield · ')+(tier==='rare'?'Rare +1':tier==='epic'?'Epic +2':'Legendary +3 · one per realm'),price:tier==='mythic'?Math.max(240,g.price*18):Math.ceil(g.price*(tier==='rare'?3:6)),...(tier==='mythic'?{limited:true}:{})};
}
const marketHash=value=>{let h=2166136261;for(const c of String(value))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;return h>>>0};
export const merchantSeed=campaign=>marketHash('market:'+String(campaign||'default')).toString(36);
const EDGE_CONSIGNMENTS=Object.freeze({
 'interior:moonfen:4':['Quarterstaff','Mace','Shield'],
 'interior:juniper:1':['Longbow','Shortbow','Leather Armor'],
 'interior:highspire:3':['Greatsword','Plate Armor','Warhammer'],
 'interior:lanternrest:1':['Spear','Hide Armor','Dagger'],
 'interior:gullrock:1':['Rapier','Spear','Shield'],
 'interior:lanternterrace:1':['Splint Armor','Warhammer','Longbow']
});
export function edgeConsignment(zone,seed,claimed=[]){
 const stock=EDGE_CONSIGNMENTS[zone];if(!stock||claimed.includes(zone)||marketHash('edge-stock:'+String(seed||'default')+':'+zone)%2)return null;
 const row=specialGear(stock[marketHash('edge-gear:'+String(seed||'default')+':'+zone)%stock.length],'mythic');return {...row,desc:'A traveler’s consignment · '+row.desc};
}
function regionalMerchantStock(kind,zone,p,context){
 const base=basicServicesFor(kind,zone),type=merchantProfile(zone)?.type;if(kind!=='shop'||!type)return base;
 const depth=lootTravelTier(zone),rare=base.filter(o=>gearInfo(o.gear)?.rarity==='rare'),plain=base.filter(o=>!o.gear||gearInfo(o.gear)?.rarity==='common');
 const premium=base.filter(o=>gearInfo(o.gear)?.rarity==='epic');
 // The capital and mountain traders develop broader, more valuable stock.
 if(depth>=2&&['forge','outfitter','artisan','clothier','market'].includes(type)){
  const extra=type==='forge'?'Warhammer':type==='outfitter'?'Longbow':type==='artisan'?'Rapier':type==='clothier'?'Studded Leather Armor':'Spear';
  if(!rare.some(o=>o.gear===gearKey(extra,'rare')))rare.push(specialGear(extra,'rare'));
  if(depth>=3||type==='artisan')if(!premium.some(o=>o.gear===gearKey(extra,'epic')))premium.push(specialGear(extra,'epic'));
 }
 const consignment=edgeConsignment(zone,context.marketSeed??p?.marketSeed,context.marketClaims??p?.marketClaims??[]);
 const rows=[...plain,...(depth===0?rare.slice(0,1):rare),...(depth>=2?premium:[]),...(consignment?[consignment]:[])];
 return rows.map(o=>o.gear?{...o,price:Math.ceil(o.price*(1+.12*depth))}:o);
}
function basicServicesFor(kind,zone){
 const list=SERVICES[kind]||[],profile=kind==='shop'?merchantProfile(zone):null;if(!profile)return list;
 const gear=list.filter(o=>o.gear),supplies=list.filter(o=>!o.gear),select=keys=>gear.filter(o=>keys.includes(o.gear)),sup=keys=>supplies.filter(o=>keys.includes(o.id));
 switch(profile.type){
  case 'forge':return [...gear.filter(o=>gearInfo(o.gear)?.slot!=='weapon'||!['Longbow','Shortbow','Quarterstaff'].includes(o.gear)),specialGear('Warhammer','rare'),specialGear(zone.includes('frostfall')?'Greatsword':'Longsword','epic'),specialGear('Chain Mail','rare')];
  case 'alchemy':return [...sup(['buy-potion','supply:greater-potion','buy-ration','supply:trail-bread'])];
  case 'food':return sup(['buy-ration','supply:trail-bread','supply:hearty-meal','buy-potion']);
  case 'artisan':return [...select(['Rapier','Dagger','Scimitar','Shield','Studded Leather Armor']),specialGear('Rapier','rare'),specialGear('Scimitar','epic'),specialGear('Dagger','rare')];
  case 'outfitter':return [...supplies,...select(['Longbow','Shortbow','Spear','Quarterstaff','Dagger','Leather Armor','Hide Armor','Chain Shirt','Shield']),specialGear('Longbow','rare'),specialGear('Shortbow','rare')];
  case 'clothier':return [...sup(['buy-ration','supply:trail-bread','supply:hearty-meal']),...select(['Leather Armor','Studded Leather Armor','Hide Armor','Dagger']),specialGear('Studded Leather Armor','rare')];
  default:return [...supplies,...select(['Dagger','Spear','Shortbow','Mace','Leather Armor','Hide Armor','Shield']),specialGear('Dagger','rare')];
 }
}
// One hunger-only staple per physical shop (two at renowned provisioners), preserving recipe ingredients across
// nearby merchants, and replace the other slots with distinct affordable remedies.
// These are actual item IDs, not aliases: stale food buttons cannot buy a potion.
const RETAINED_FOOD=Object.freeze({
 'interior:emberhaven:5':['ration','smoked-fish'],
 'interior:emberhaven:6':'trail-bread',
 'interior:verdant:4':'jungle-fruit',
 'interior:sunstone:7':'oasis-dates',
 'interior:highspire:4':'hearty-meal',
 'interior:highspire:9':'trail-bread',
 'interior:juniper:1':'pine-nuts',
 'interior:gullrock:1':'smoked-fish',
 'interior:lanternterrace:2':'road-jerky',
 'interior:district:crown-arcade:2':['highspire-pie','oasis-dates'],
 'story:juniper:2:cellar':'trail-bread'
});
function recoveryStock(kind,zone,rows){
 if(kind!=='shop'||!merchantProfile(zone))return rows;
 const preferred=RETAINED_FOOD[zone]||'ration';
 const theme=/emberhaven|gullrock|coast/i.test(zone)?['harbor-salve','mountain-broth']:
  /verdant|juniper|rootcellar/i.test(zone)?['rainleaf-remedy','hearth-tea','rootheart-nectar']:
  /sunstone|lanternrest|sand/i.test(zone)?['oasis-cordial','caravan-draught','sun-elixir']:
  /frost|lanternterrace|skywatch/i.test(zone)?['frost-tea','mountain-broth','caravan-draught']:
  /moonfen/i.test(zone)?['fen-tonic','rainleaf-remedy','caravan-draught']:
  /highspire|crown/i.test(zone)?['crown-balm','caravan-draught','rainleaf-remedy']:
  ['caravan-draught','rainleaf-remedy'];
 // Custom-world stock is author-controlled and remains unchanged.
 const keyOf=o=>o.item||(o.id==='buy-ration'?'ration':o.id==='buy-potion'?'potion':null);
 const food=rows.filter(o=>ITEMS[keyOf(o)]?.food&&!ITEMS[keyOf(o)]?.dice);
 if(food.length<2)return rows;
 const staples=Array.isArray(preferred)?preferred:[preferred];
 const keep=food.filter(o=>staples.includes(keyOf(o)));if(!keep.length)keep.push(food[0]);
 const taken=new Set(rows.map(keyOf)),choices=['field-tonic',...theme,'potion','greater-potion','hearth-tea','caravan-draught','rainleaf-remedy','mountain-broth','frost-tea','harbor-salve','crown-balm'];
 return rows.flatMap(o=>{
  if(keep.includes(o)||!(ITEMS[keyOf(o)]?.food&&!ITEMS[keyOf(o)]?.dice))return [o];
  const id=choices.find(k=>!taken.has(k));if(!id)return [];
  taken.add(id);const item=ITEMS[id];
  return [{id:id==='potion'?'buy-potion':'supply:'+id,name:'Buy '+item.name,desc:item.description,price:item.price,item:id}];
 });
}
export function servicesFor(kind,zone,p=null,context={}){
 const fishing=zone==='interior:emberhaven:5'?['fishing-rod']:['interior:gullrock:1','interior:district:frostglass-lake:0'].includes(zone)?['fishing-rod','fine-fishing-rod']:context.fishingShop&&kind==='shop'?['fishing-rod']:[];
 if(['forge','outfitter'].includes(merchantProfile(zone)?.type))fishing.push('mining-pick');
 const stock=fishing.map(id=>({id:'supply:'+id,name:'Buy '+ITEMS[id].name,desc:ITEMS[id].description,price:ITEMS[id].price,item:id}));
 return recoveryStock(kind,zone,[...regionalMerchantStock(kind,zone,p,context),...regionalOptions(zone,p),...stock,...forgeOptions(zone,p)])
}
export function sellPrice(key){const gear=gearInfo(key);return gear?Math.max(1,Math.floor(gear.price*(1+gear.bonus)/2)):Object.hasOwn(ITEMS,key)?Math.max(1,Math.floor(ITEMS[key].price/2)):null}
export function validPriceMultiplier(value){return typeof value==='number'&&Number.isFinite(value)&&value>=.1&&value<=10&&Math.abs(value*100-Math.round(value*100))<1e-7}
export function activeBigotTax(p,now=Date.now()){return Number.isFinite(p?.bigotTaxUntil)&&p.bigotTaxUntil>now?2:1}
export function conductDialogue(p,npcId='',now=Date.now()){if(activeBigotTax(p,now)===1)return null;const lines=["I don't associate with bigots.","Racism has no place here.","You racist! Keep your distance.","Love everyone.","This is why I voted for Kamala.","Biden would never!"];let hash=0;for(const c of String(npcId))hash=(hash*31+c.charCodeAt(0))>>>0;return lines[hash%lines.length]}
export function marketPrice(base,multiplier=1,tax=1){if(!Number.isFinite(base)||base<0)return 0;return base===0?0:Math.max(1,Math.round(base*(validPriceMultiplier(multiplier)?multiplier:1)*(tax===2?2:1)))}
// Preserve the amount shown in the purchase control. A later multiplier, tax,
// or DM-edited unit price is never silently accepted by a stale click.
export function marketQuote(base,multiplier=1,tax=1){const priceMultiplier=validPriceMultiplier(multiplier)?multiplier:1,taxFactor=tax===2?2:1;return {priceMultiplier,taxFactor,quotedUnitPrice:marketPrice(base,priceMultiplier,taxFactor)}}
export function unitQuoteMatches(quoted,actual){return quoted===undefined||Number.isSafeInteger(quoted)&&quoted>=0&&quoted===actual}
export const PRICE_CHANGED='Prices changed. Review the new prices.';
export const MERCHANT_MOVED='You left this merchant. Talk to the resident again.';
export function serviceSiteMatches(expected,actual){return expected===undefined||typeof expected==='string'&&expected===actual}
export function taxQuoteMatches(quoted,p,now=Date.now()){return quoted===undefined||quoted===activeBigotTax(p,now)}
export function quoteMatches(quoted,multiplier=1){return quoted===undefined||quoted===(validPriceMultiplier(multiplier)?multiplier:1)}
export function service(p,kind,id,zone,now=Date.now(),multiplier=1,random=Math.random,quantity=1,context={}){
 if(!Number.isInteger(quantity)||quantity<1||quantity>99)return {error:'Choose a quantity from 1 to 99.'};
 if(kind==='shop'&&typeof id==='string'&&id.startsWith('sell:')){
  const key=id.slice(5),base=sellPrice(key),price=base*quantity;if(base===null||!(p.inventory[key]>=quantity))return {error:'Not enough items to sell'};
  if(p.inventory[key]===quantity&&Object.values(equipmentFor(p)).includes(key))return {error:'Unequip this item before selling it'};
  p.inventory[key]-=quantity;if(!p.inventory[key])delete p.inventory[key];p.gold+=price;return {message:'Sold '+quantity+' × '+(gearInfo(key)?.name||ITEMS[key].name)+' for '+price+' GP'}
 }
 const option=servicesFor(kind,zone,p,context).find(o=>o.id===id);if(!option)return {error:'Service not offered here'};
 if(option.limited&&quantity!==1)return {error:'Only one legendary consignment is available in this realm.'};
 const unitPrice=marketPrice(option.price,multiplier,activeBigotTax(p,now));
 if(!unitQuoteMatches(context.quotedUnitPrice,unitPrice))return {error:PRICE_CHANGED};
 const stockKey=option.gear||option.item||(id==='buy-ration'?'ration':id==='buy-potion'?'potion':null);
 if(quantity!==1&&!stockKey)return {error:'This service is available only once per action.'};
 if(option.forge)return forgeItem(p,option,unitPrice);if(option.regional)return regionalTrade(p,zone,id,unitPrice,awardXP,addItem,now,(target,data)=>characterCheck(target,data,random),{delegated:context.delegatedRegional===true});
 const price=unitPrice*quantity;if(p.gold<price)return {error:'Not enough gold'};
 if(stockKey){if((p.inventory[stockKey]||0)+quantity>999)return {error:'Inventory limit reached'};p.gold-=price;addItem(p,stockKey,quantity);return {message:'Bought '+quantity+' × '+(gearInfo(stockKey)?.name||ITEMS[stockKey]?.name||stockKey)+' for '+price+' GP',item:stockKey,...(option.gear?{gear:option.gear}:{}),...(option.limited?{limitedMerchant:zone}:{})}}
 if(id==='meal'&&p.hunger>=100)return {error:'Already full'};
 if((id==='blessing'||id==='rest-home')&&p.hp>=effectiveMaxHp(p))return {error:'Already at full health'};
 if(id==='rest-home'&&now-(p.lastRest||0)<30000)return {error:'Rest available again soon'};
 if(id==='study'&&p.studied.includes(zone))return {error:'You have already studied this lore'};
 if(id==='quest'&&p.quests.includes(zone))return {error:'Commission already claimed'};
 p.gold-=price;
 if(id==='meal')p.hunger=Math.min(100,p.hunger+option.food);
 if(id==='rest'){p.hp=effectiveMaxHp(p);p.tempHp=0;p.speciesTalentUsed=[];p.hunger=Math.min(100,p.hunger+20)}
 if(id==='blessing')p.hp=effectiveMaxHp(p);
 if(id==='rest-home'){p.lastRest=now;p.hp=Math.min(effectiveMaxHp(p),p.hp+2)}
 if(id==='study'){p.studied.push(zone);awardXP(p,100)}
 if(id==='quest'){p.quests.push(zone);awardXP(p,100);p.gold+=3}
 return {message:option.name+' completed',...(option.gear?{gear:option.gear}:{})};
}
export function d20(p,ability,trained=false,advantage=0,random=Math.random){
 if(!ABILITIES.includes(ability))return null;
 const roll=()=>1+Math.floor(random()*20),a=roll(),b=advantage?roll():null;
 const face=advantage>0?Math.max(a,b):advantage<0?Math.min(a,b):a,training=trained===2?2:trained?1:0,bonus=modifier(p.abilities[ability])+training*p.proficiency;
 return {rolls:b===null?[a]:[a,b],face,modifier:bonus,total:face+bonus};
}

// Character-sheet checks: primary-class saving throws from the 2024 rules.
// Skills are initially untrained rather than silently choosing the player's proficiencies.
export const SAVES=Object.freeze({Barbarian:['STR','CON'],Bard:['DEX','CHA'],Cleric:['WIS','CHA'],Druid:['INT','WIS'],Fighter:['STR','CON'],Monk:['STR','DEX'],Paladin:['WIS','CHA'],Ranger:['STR','DEX'],Rogue:['DEX','INT'],Sorcerer:['CON','CHA'],Warlock:['WIS','CHA'],Wizard:['INT','WIS']});
export const SKILLS=Object.freeze({Acrobatics:'DEX','Animal Handling':'WIS',Arcana:'INT',Athletics:'STR',Deception:'CHA',History:'INT',Insight:'WIS',Intimidation:'CHA',Investigation:'INT',Medicine:'WIS',Nature:'INT',Perception:'WIS',Performance:'CHA',Persuasion:'CHA',Religion:'INT','Sleight of Hand':'DEX',Stealth:'DEX',Survival:'WIS'});
export function skillTraining(p,skill){return Array.isArray(p.skillProficiencies)&&p.skillProficiencies.includes(skill)?(Array.isArray(p.skillExpertise)&&p.skillExpertise.includes(skill)?2:1):0}
export function skillTrained(p,skill){return skillTraining(p,skill)>0}
export function setSkillTraining(p,skill,training){if(!Object.hasOwn(SKILLS,skill)||![0,1,2].includes(training))return {error:'Choose a skill and training level.'};const known=new Set((Array.isArray(p.skillProficiencies)?p.skillProficiencies:[]).filter(k=>Object.hasOwn(SKILLS,k))),expert=new Set((Array.isArray(p.skillExpertise)?p.skillExpertise:[]).filter(k=>known.has(k)));if(training){known.add(skill);if(training===2)expert.add(skill);else expert.delete(skill)}else{known.delete(skill);expert.delete(skill)}p.skillProficiencies=[...known];p.skillExpertise=[...expert];p.skillTrainingCustomized=true;return {message:skill+' · '+['Untrained','Proficient','Expertise'][training]}}

export function checkInfo(p,d){
 if(d?.kind==='skill'){if(!Object.hasOwn(SKILLS,d.skill))return null;return {ability:SKILLS[d.skill],trained:skillTraining(p,d.skill),label:d.skill}}
 if(!ABILITIES.includes(d?.ability))return null;
 return {ability:d.ability,trained:d.kind==='save'&&!!SAVES[p.className]?.includes(d.ability),label:d.ability+(d.kind==='save'?' save':' check')}
}
// 2024 Free Rules: use the higher/lower of two d20s when Advantage/Disadvantage applies.
// https://www.dndbeyond.com/sources/dnd/br-2024/playing-the-game
// Free dice: any selected die, one kept face when advantage/disadvantage applies.
export function generalDice(sides,count=1,mode='normal',roll){
 if(!Number.isInteger(sides)||sides<2||sides>1000||!Number.isInteger(count)||count<1||count>20||!['normal','advantage','disadvantage'].includes(mode)||mode!=='normal'&&count!==1||typeof roll!=='function')return null;
 const rolls=Array.from({length:mode==='normal'?count:2},()=>roll(sides));
 if(!rolls.every(n=>Number.isInteger(n)&&n>=1&&n<=sides))return null;
 const dice=mode==='normal'?rolls:[mode==='advantage'?Math.max(...rolls):Math.min(...rolls)];
 return {dice,rolls,mode,result:dice.reduce((a,b)=>a+b,0)};
}
export function characterCheck(p,d,random=Math.random){const q=checkInfo(p,d),mode=d?.mode??'normal';if(!q||!['normal','advantage','disadvantage'].includes(mode))return null;const result=d20(p,q.ability,q.trained,mode==='advantage'?1:mode==='disadvantage'?-1:0,random);if(d.kind==='skill'){result.modifier=skillModifier(p,d.skill);result.total=result.face+result.modifier}return {...result,label:q.label,mode}}
export function setAbilities(p,scores){
 if(!scores||typeof scores!=='object'||!ABILITIES.every(k=>Number.isInteger(scores[k])&&scores[k]>=1&&scores[k]<=20))return {error:'Every ability must be a whole number from 1 to 20.'};
 const oldCon=modifier(p.abilities.CON),newCon=modifier(scores.CON),oldMax=p.maxHp;
 let delta=0;if(newCon!==oldCon){for(const [cls,lv] of Object.entries(p.classes||{})){if(!CLASSES[cls])continue;const first=cls===p.className?1:0,die=CLASSES[cls].die;delta+=first*(Math.max(1,die+newCon)-Math.max(1,die+oldCon))+(lv-first)*(Math.max(1,die/2+1+newCon)-Math.max(1,die/2+1+oldCon))}}
 p.abilities=Object.fromEntries(ABILITIES.map(k=>[k,scores[k]]));p.maxHp=Math.max(1,p.maxHp+delta);p.hp=p.hp===0?0:Math.max(1,Math.min(effectiveMaxHp(p),p.hp+p.maxHp-oldMax));return {message:'Ability scores updated.'}
}
// Exploration homebrew. Each lesson is earned once per character, not per map or NPC.
// The lesson is explicitly separate from standard D&D ability-score progression.
export const NPC_LESSONS=Object.freeze({Priest:{ability:'WIS',label:'Quiet reflection'},Archivist:{ability:'INT',label:'Ancient lore'},Scout:{ability:'DEX',label:'Footwork'},Craftsperson:{ability:'STR',label:'Craftsmanship'},Herbalist:{ability:'CON',label:'Herbal remedy'},Merchant:{ability:'CHA',label:'Art of negotiation'}});
export function learnNpc(p,role){const lesson=Object.hasOwn(NPC_LESSONS,role)?NPC_LESSONS[role]:null;if(!lesson||!p.abilities||p.earnedLessons?.includes(role)||p.abilities[lesson.ability]>=20)return null;const scores={...p.abilities,[lesson.ability]:p.abilities[lesson.ability]+1};const r=setAbilities(p,scores);if(r.error)return null;p.earnedLessons??=[];p.earnedLessons.push(role);return {ability:lesson.ability,score:scores[lesson.ability],label:lesson.label}}

// Character skill lists and background proficiencies: 2024 Free Rules / SRD 5.2.1.
// Character creation in this game retains the player's rolled ability scores;
// these background presets implement the skill component, not every origin feat.
export const CLASS_SKILLS=Object.freeze({
 Barbarian:{count:2,skills:['Animal Handling','Athletics','Intimidation','Nature','Perception','Survival'],preferred:['Athletics','Survival']},
 Bard:{count:3,skills:Object.keys(SKILLS),preferred:['Performance','Persuasion','Insight']},
 Cleric:{count:2,skills:['History','Insight','Medicine','Persuasion','Religion'],preferred:['Medicine','Insight']},
 Druid:{count:2,skills:['Animal Handling','Arcana','Insight','Medicine','Nature','Perception','Religion','Survival'],preferred:['Nature','Survival']},
 Fighter:{count:2,skills:['Acrobatics','Animal Handling','Athletics','History','Insight','Intimidation','Persuasion','Perception','Survival'],preferred:['Athletics','Perception']},
 Monk:{count:2,skills:['Acrobatics','Athletics','History','Insight','Religion','Stealth'],preferred:['Acrobatics','Insight']},
 Paladin:{count:2,skills:['Athletics','Insight','Intimidation','Medicine','Persuasion','Religion'],preferred:['Persuasion','Insight']},
 Ranger:{count:3,skills:['Animal Handling','Athletics','Insight','Investigation','Nature','Perception','Stealth','Survival'],preferred:['Perception','Survival','Stealth']},
 Rogue:{count:4,skills:['Acrobatics','Athletics','Deception','Insight','Intimidation','Investigation','Perception','Persuasion','Sleight of Hand','Stealth'],preferred:['Stealth','Sleight of Hand','Perception','Acrobatics']},
 Sorcerer:{count:2,skills:['Arcana','Deception','Insight','Intimidation','Persuasion','Religion'],preferred:['Persuasion','Arcana']},
 Warlock:{count:2,skills:['Arcana','Deception','History','Intimidation','Investigation','Nature','Religion'],preferred:['Arcana','Deception']},
 Wizard:{count:2,skills:['Arcana','History','Insight','Investigation','Medicine','Nature','Religion'],preferred:['Arcana','Investigation']}
});
export const CHARACTER_BACKGROUNDS=Object.freeze({Acolyte:['Insight','Religion'],Criminal:['Sleight of Hand','Stealth'],Sage:['Arcana','History'],Soldier:['Athletics','Intimidation']});
export function suggestedBackground(cls){return ['Cleric','Paladin','Monk','Druid'].includes(cls)?'Acolyte':['Bard','Rogue','Warlock'].includes(cls)?'Criminal':['Wizard','Sorcerer'].includes(cls)?'Sage':'Soldier'}
export function classExpertiseCount(cls,level=1){return cls==='Rogue'?(level>=6?4:2):cls==='Bard'?(level>=9?4:level>=2?2:0):cls==='Ranger'?(level>=9?3:level>=2?1:0):0}
export function suggestCharacterTraining(cls,background=suggestedBackground(cls),level=1){const spec=CLASS_SKILLS[cls]||CLASS_SKILLS.Fighter,base=CHARACTER_BACKGROUNDS[background]||CHARACTER_BACKGROUNDS.Soldier,skills=[...new Set([...spec.preferred,...spec.skills])].filter(k=>!base.includes(k)).slice(0,spec.count);const expert=[...new Set([...spec.preferred,...skills,...base])].filter(k=>skills.includes(k)||base.includes(k)).slice(0,classExpertiseCount(cls,level));return {background,skills,expertise:expert}}
export function validateCharacterTraining(cls,selection,level=1){
 if(!Object.hasOwn(CLASS_SKILLS,cls)||!selection||!Object.hasOwn(CHARACTER_BACKGROUNDS,selection.background))return {error:'Choose a valid class and background.'};
 const spec=CLASS_SKILLS[cls],base=CHARACTER_BACKGROUNDS[selection.background],skills=selection.skills,expert=selection.expertise;
 if(!Array.isArray(skills)||skills.length!==spec.count||new Set(skills).size!==skills.length||skills.some(k=>!spec.skills.includes(k)||base.includes(k)))return {error:'Choose '+spec.count+' different class skills, excluding your background proficiencies.'};
 const all=[...base,...skills],count=classExpertiseCount(cls,level);
 if(!Array.isArray(expert)||expert.length!==count||new Set(expert).size!==expert.length||expert.some(k=>!all.includes(k)))return {error:'Choose '+count+' trained skills for Expertise.'};
 return {background:selection.background,skillProficiencies:all,skillExpertise:expert.slice()}
}
export function skillModifier(p,skill){const training=skillTraining(p,skill);return modifier(p.abilities[SKILLS[skill]])+training*p.proficiency+(!training&&(p.classes?.Bard||0)>=2?Math.floor(p.proficiency/2):0)}

export function canChooseStartingTraining(p){return !!p&&!p.background&&!p.skillTrainingCustomized&&!(p.skillProficiencies?.length)&&!(p.skillExpertise?.length)}
export function chooseStartingTraining(p,selection){if(!canChooseStartingTraining(p))return {error:'Starting training has already been set. Ask your Dungeon Master to adjust it.'};const r=validateCharacterTraining(p.className,selection,p.classes?.[p.className]||1);if(r.error)return r;Object.assign(p,r);return {message:'Character training saved.'}}
