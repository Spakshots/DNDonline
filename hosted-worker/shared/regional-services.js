// Exploration homebrew: locally distinct supplies, recipes and finite commissions.
// Exact building IDs are the authority; DM-renamed places do not change mechanics.
import {zoneInfo} from './map.js';
import {FISH_ITEMS} from './fishing.js';
import {GATHER_ITEMS} from './gathering.js';
export const REGIONAL_ITEMS=Object.freeze({
 'smoked-fish':{name:'Smoked harbor fish',rarity:'common',description:'Restore 12 hunger',price:3,food:12},
 'jungle-fruit':{name:'Rainleaf fruit',rarity:'common',description:'Restore 10 hunger',price:3,food:10},
 'oasis-dates':{name:'Oasis date cakes',rarity:'common',description:'Restore 13 hunger',price:4,food:13},
 'frost-tea':{name:'Frostroot tea',rarity:'common',description:'Restore 1d4 + 3 HP',price:4,dice:1,healBonus:3},
 'wisp-dew':{name:'Lantern dew',rarity:'rare',description:'A gift from the wandering Lantern Wisp. Restore 4d4 + 3 HP.',price:13,dice:4,healBonus:3},
 'fen-tonic':{name:'Moonfen tonic',rarity:'rare',description:'Restore 3d4 + 3 HP',price:8,dice:3,healBonus:3},
 'highspire-pie':{name:'Crown meat pie',rarity:'rare',description:'Restore 20 hunger',price:6,food:20},
 'pine-nuts':{name:'Juniper nut mix',rarity:'common',description:'Restore 7 hunger',price:2,food:7},
 'road-jerky':{name:'Caravan jerky',rarity:'common',description:'Restore 15 hunger',price:4,food:15},
 'island-stew':{name:'Island seafood stew',rarity:'rare',description:'Restore 18 hunger',price:5,food:18},
 'mountain-broth':{name:'Cliffside broth',rarity:'rare',description:'Restore 1d4 + 4 HP',price:5,dice:1,healBonus:4},
 'rootheart-nectar':{name:'Rootheart nectar',rarity:'rare',description:'Restore 3d4 + 4 HP',price:11,dice:3,healBonus:4},
 'emberward-salve':{name:'Emberward salve',rarity:'epic',description:'Restore 4d4 + 5 HP',price:16,dice:4,healBonus:5},
 'sun-elixir':{name:'Golden Sun elixir',rarity:'rare',description:'Restore 4d4 + 4 HP',price:14,dice:4,healBonus:4},
 'harbor-salve':{name:'Saltshore salve',rarity:'common',description:'Restore 1d4 + 3 HP',price:4,dice:1,healBonus:3},
 'rainleaf-remedy':{name:'Rainleaf remedy',rarity:'common',description:'Restore 2d4 + 1 HP',price:5,dice:2,healBonus:1},
 'oasis-cordial':{name:'Oasis cordial',rarity:'common',description:'Restore 2d4 + 2 HP',price:5,dice:2,healBonus:2},
 'crown-balm':{name:'Crown surgeon’s balm',rarity:'rare',description:'Restore 3d4 + 2 HP',price:8,dice:3,healBonus:2},
 'caravan-draught':{name:'Caravan recovery draught',rarity:'common',description:'Restore 1d4 + 3 HP',price:4,dice:1,healBonus:3},
 'summit-elixir':{name:'Cloudspring elixir',rarity:'epic',description:'Restore 5d4 + 5 HP',price:18,dice:5,healBonus:5}
});
const stock={
 // Keep signature cooking and commission ingredients on identifiable local shelves.
 // Other former food slots carry affordable, region-specific recovery supplies.
 'emberhaven:5':['smoked-fish'],'verdant:1':['rainleaf-remedy'],'verdant:4':['jungle-fruit'],
 'sunstone:0':['oasis-cordial'],'sunstone:7':['oasis-dates'],'frostfall:5':['frost-tea'],'district:frostglass-lake:0':['frost-tea','mountain-broth'],
 'moonfen:1':['fen-tonic'],'highspire:8':['crown-balm'],'district:crown-arcade:2':['highspire-pie','oasis-dates','rainleaf-remedy','caravan-draught'],'juniper:1':['pine-nuts'],
 'lanternrest:1':['caravan-draught'],'gullrock:1':['harbor-salve','smoked-fish'],
 'lanternterrace:1':['mountain-broth','frost-tea'],'lanternterrace:2':['road-jerky']
};
export const REGIONAL_RECIPES={
 'emberhaven:5':{name:'Smoke a fresh catch',desc:'Trade a travel ration and 1 GP for smoked harbor fish.',input:{ration:1},output:'smoked-fish',price:1},
 'verdant:1':{name:'Brew forest medicine',desc:'Combine rainleaf fruit and a healing potion into a Moonfen-strength tonic.',input:{'jungle-fruit':1,potion:1},output:'fen-tonic',price:1},
 'sunstone:1':{name:'Pack a caravan meal',desc:'Combine date cakes and travel ration into caravan jerky.',input:{'oasis-dates':1,ration:1},output:'road-jerky',price:0},
 'frostfall:4':{name:'Brew a warming broth',desc:'Combine frostroot tea and a travel ration into cliffside broth.',input:{'frost-tea':1,ration:1},output:'mountain-broth',price:0},
 'moonfen:1':{name:'Distill a stronger potion',desc:'Combine two Moonfen tonics into a greater healing potion.',input:{'fen-tonic':2},output:'greater-potion',price:0},
 'highspire:8':{name:'Bake a Crown pie',desc:'Combine packed feast and trail bread into a Crown meat pie.',input:{'hearty-meal':1,'trail-bread':1},output:'highspire-pie',price:0},
 'juniper:0':{name:'Roast trail nuts',desc:'Combine two trail breads into Juniper nut mix.',input:{'trail-bread':2},output:'pine-nuts',price:0},
 'lanternrest:1':{name:'Dry provisions for the road',desc:'Combine two travel rations into caravan jerky.',input:{ration:2},output:'road-jerky',price:0},
 'gullrock:1':{name:'Cook seafood stew',desc:'Combine smoked fish and a travel ration into island seafood stew.',input:{'smoked-fish':1,ration:1},output:'island-stew',price:0},
 'lanternterrace:0':{name:'Prepare expedition broth',desc:'Combine frostroot tea and caravan jerky into cliffside broth.',input:{'frost-tea':1,'road-jerky':1},output:'mountain-broth',price:0},
 'district:cinderfall-forge:0':{name:'Brew Emberward salve',desc:'Combine emberglass with a healing potion into an epic Emberward salve.',input:{emberglass:1,potion:1},output:'emberward-salve',price:0},
 'skywatch:0':{name:'Distill a Cloudspring elixir',desc:'Combine a greater healing potion and two cliffside broths into a Cloudspring elixir.',input:{'greater-potion':1,'mountain-broth':2},output:'summit-elixir',price:0}
};
// Each has a distinct goal; items are consumed only when turning in, not accepting.
const commission=(title,desc,visits,items,gold,xp,reward)=>({title,desc,visits,items,gold,xp,reward});
const missions={
 'emberhaven:4':commission('Harbor supply run','Deliver smoked fish to the harbor household after visiting the island ferry route.',['ferry:gullrock'],{'smoked-fish':1},5,80,'smoked-fish'),
 'verdant:6':commission('Above the Emerald Canopy','Climb the ladder in Verdant Reach, cross the suspended bridges, and descend into Rainleaf Glade. Return to the Explorer Guild with your survey.',['canopy:verdant-bridges','trail:5:2'],{},11,155,'fen-tonic'),
 'verdant:3':commission('Survey the fern ruins','Survey Fern Basin and Rainleaf Glade, then report to the Ranger Outpost.',['trail:0:2','trail:5:2'],{},5,135,'jungle-fruit'),
 'sunstone:6':commission('The buried sun','Enter the labyrinth at Sunstone’s southern sandstone arch, navigate the corridors, reach the Chamber of the Sun, then return to the shrine.',['ruin:sun-labyrinth','ruin:sun-chamber'],{},13,210,'sun-elixir'),
 'sunstone:5':commission('Caravan ledger','Visit Copper Oasis and Dustwind Flats; bring date cakes as caravan supplies.',['trail:8:1','trail:8:2'],{'oasis-dates':1},8,140,'road-jerky'),
 'frostfall:3':commission('Glacier watch','Patrol Glacier Foot and Snowcap Pass before reporting to the Watchtower.',['trail:3:2','trail:4:3'],{},8,150,'frost-tea'),
 'moonfen:6':commission('Wetland remedies','Scout Reedwater Brook and Lantern Fen; bring a healing potion to help the marsh guild.',['trail:2:1','trail:2:2'],{potion:1},9,135,'fen-tonic'),
 'highspire:5':commission('Surveyor’s atlas','Chart Crown River, the capital approach and Crown Terrace for the archive.',['trail:7:1','trail:7:2','trail:9:1'],{},12,200,'highspire-pie'),
 'juniper:2':commission('Forester provisions','Visit the Juniper Footpath and deliver one portion of pine nuts to the forester.',['trail:6'],{'pine-nuts':1},4,65,'ration'),
 'lanternrest:0':commission('Roadside relay','Visit Travellers Creek and Lantern Bend, and bring jerky for passing travellers.',['trail:8:4','trail:8:5'],{'road-jerky':1},7,110,'hearty-meal'),
 'gullrock:0':commission('The lantern beneath the tide','Follow the shore to the Tidal Lantern Grotto at the northeast rock arch, then return to tell the innkeeper what lies beneath the island.',['cave:tidal-grotto'],{},12,140,'island-stew'),
 'gullrock:2':commission('Lighthouse resupply','Visit Emberhaven and return on the ferry, then deliver smoked fish to the keeper.',['emberhaven','ferry:gullrock'],{'smoked-fish':1},7,100,'island-stew'),
 'lanternterrace:0':commission('Crystal expedition','Reach Crystal Vein Cavern and Crystal Ledge, then report back with a travel ration.',['cave:crystal-vein','trail:10:1'],{ration:1},11,175,'mountain-broth'),
 'district:cinderfall-forge:0':commission('The fire beneath the sand','After talking to the smith, cross the basalt bridges and mine an emberglass seam. Bring one emberglass to the smith.',['district:cinderfall-forge'],{emberglass:1},14,195,'emberward-salve'),
 'district:frostglass-lake:0':commission('Catch beneath the ice','Cast through a hole on Frostglass Lake and bring an ice perch to the fishmonger.',['district:frostglass-lake'],{'ice-perch':1},10,145,'mountain-broth'),
 'district:crown-arcade:4':commission('The artisan’s circuit','Walk the Crown Artisan Arcade and inspect its silk shop, glassworks, provisioner, and tavern. Report to the Artisans Guildhall.',['interior:district:crown-arcade:0','interior:district:crown-arcade:1','interior:district:crown-arcade:2','interior:district:crown-arcade:3'],{},12,180,'highspire-pie'),
 'skywatch:0':commission('Above the clouds','Survey Cloudbreak Ridge and Summit Stairway. Return with frostroot tea for the observatory.',['trail:11:2','trail:11:3'],{'frost-tea':1},15,225,'summit-elixir')
};
const activities={
 'emberhaven:5':{name:'Cast a fishing net',desc:'DC 12 Survival check; catch a smoked fish on success. Available every 5 minutes.',skill:'Survival',ability:'WIS',dc:12,output:'smoked-fish',cooldown:300000},
 'gullrock:1':{name:'Fish the island shallows',desc:'DC 11 Survival check; bring in fish for an island stew. Available every 5 minutes.',skill:'Survival',ability:'WIS',dc:11,output:'island-stew',cooldown:300000},
 'verdant:1':{name:'Forage the canopy garden',desc:'DC 10 Nature check; find Rainleaf fruit. Available every 8 minutes.',skill:'Nature',ability:'INT',dc:10,output:'jungle-fruit',cooldown:480000},
 'juniper:2':{name:'Gather woodland nuts',desc:'DC 10 Nature check; gather Juniper nut mix. Available every 8 minutes.',skill:'Nature',ability:'INT',dc:10,output:'pine-nuts',cooldown:480000,success:'You discover a pocket of ripe nuts beneath the old pine.',failure:'The woodland is still quiet; the squirrels found the harvest first.'},
 'sunstone:0':{name:'Haggle at the shade market',desc:'DC 12 Persuasion; bargain with a caravan vendor for oasis date cakes. Available every 8 minutes.',skill:'Persuasion',ability:'CHA',dc:12,output:'oasis-dates',cooldown:480000,success:'The stallholder laughs, impressed, and hands over a packet of date cakes.',failure:'The seller folds their arms; the deal is off.'},
 'frostfall:3':{name:'Read the snow tracks',desc:'DC 13 Survival; identify fresh tracks on the watch route, earning frostroot tea. Available every 10 minutes.',skill:'Survival',ability:'WIS',dc:13,output:'frost-tea',cooldown:600000,success:'The watchkeeper confirms the tracks and pours you warming tea.',failure:'The wind has buried the trail under fresh powder.'},
 'moonfen:1':{name:'Identify medicinal reeds',desc:'DC 13 Medicine; help the apothecary distinguish healing reeds and receive Moonfen tonic. Available every 12 minutes.',skill:'Medicine',ability:'WIS',dc:13,output:'fen-tonic',cooldown:720000,success:'The apothecary bundles the correctly identified reeds and offers a tonic.',failure:'The reeds are too similar to distinguish safely today.'},
 'district:crown-arcade:1':{name:'Appraise the Silverleaf glass',desc:'DC 15 Investigation; identify the genuine enchanted glass. Earn a rare Moonfen tonic; available every 12 minutes.',skill:'Investigation',ability:'INT',dc:15,output:'fen-tonic',cooldown:720000,success:'The artificer thanks you for spotting the genuine glass and offers a rare Moonfen tonic.',failure:'The cloudy glass fragments remain difficult to distinguish.'},
 'highspire:5':{name:'Decode the old capital chronicles',desc:'DC 14 History; reconstruct a lost entry for the archivist and earn a Crown meat pie. Available every 10 minutes.',skill:'History',ability:'INT',dc:14,output:'highspire-pie',cooldown:600000,success:'The archivist finds the missing passage and invites you to share a Crown pie.',failure:'The ledger fragment remains stubbornly undeciphered.'},
 'lanternrest:0':{name:'Soothe the tired pack animals',desc:'DC 12 Animal Handling; help the inn’s caravan crew and receive jerky. Available every 8 minutes.',skill:'Animal Handling',ability:'WIS',dc:12,output:'road-jerky',cooldown:480000,success:'The nervous pack animals settle, and a grateful driver shares jerky.',failure:'The weary animals need some space before you try again.'},
 'lanternterrace:0':{name:'Haul supplies up the ridge',desc:'DC 14 Athletics; assist porters hauling crates, then receive Cliffside broth. Available every 12 minutes.',skill:'Athletics',ability:'STR',dc:14,output:'mountain-broth',cooldown:720000,success:'The porters cheer as you haul the last crate onto the terrace.',failure:'The steep incline and heavy crate prove too much for now.'},
 'skywatch:0':{name:'Align the star observatory',desc:'DC 17 Arcana; align the celestial lenses to distill a rare Cloudspring elixir. Available every 20 minutes.',skill:'Arcana',ability:'INT',dc:17,output:'summit-elixir',cooldown:1200000,success:'The lenses focus a pale starbeam and a vial of Cloudspring condenses.',failure:'Clouds obscure the celestial markings and the alignment slips.'}
};
const keyFor=zone=>typeof zone==='string'&&zone.startsWith('interior:')?zone.slice(9):'';
export function regionalOptions(zone,p=null){
 const key=keyFor(zone),items=(stock[key]||[]).map(id=>({id:'supply:'+id,name:'Buy '+REGIONAL_ITEMS[id].name,desc:REGIONAL_ITEMS[id].description,price:REGIONAL_ITEMS[id].price,item:id}));
 const r=REGIONAL_RECIPES[key],q=missions[key],record=p?.regionalCommissions?.[key];
 if(key==='emberhaven:5'||key==='gullrock:1')items.push({id:'regional:fish-stew',name:'Cook fisher’s stew',desc:'Combine a mackerel and a sea bass into a nourishing stew (+'+FISH_ITEMS['fish-stew'].food+' hunger and 2d4 + 2 HP).',price:0,regional:true,icon:'fish-stew'});
 const act=activities[key];if(act)items.push({id:'regional:activity',name:act.name,desc:act.desc,price:0,regional:true,icon:act.output});
 if(r)items.push({id:'regional:recipe',name:r.name,desc:r.desc,price:r.price,regional:true,icon:r.output});
 if(q){if(!p||!record)items.push({id:'regional:accept',name:'Accept · '+q.title,desc:q.desc+' Reward: '+q.gold+' GP, '+q.xp+' XP.',price:0,regional:true,icon:'commission'});if(!p||record?.status==='accepted')items.push({id:'regional:complete',name:'Turn in · '+q.title,desc:q.desc,price:0,regional:true,icon:'commission'});}
 return items;
}
export const REGIONAL_REQUEST_TTL=120000;
export function regionalActivityEligibility(p,zone,now=Date.now(),delegated=false){
 const key=keyFor(zone),activity=activities[key];
 if(p.ghost)return {error:'Ghost mode cannot use regional services.'};
 if(!delegated&&(p.diceLocked||p.checkLocked))return {error:'The Dungeon Master has locked your checks.'};
 if(!activity)return {error:'This activity is not available.'};
 if(p.hp<1)return {error:'Recover before attempting this activity.'};
 if((p.regionalActivityAt?.[key]??-Infinity)+activity.cooldown>now)return {error:'Resources need time to recover.'};
 if((p.inventory[activity.output]||0)>=999)return {error:'Inventory limit reached.'};
 return {activity};
}
export function regionalRequestView(p,now=Date.now()){
 const q=p?._regionalRequest;
 return q&&q.expiresAt>now?{...q}:null;
}
export function regionalTrade(p,zone,id,price,awardXP,addItem,now=Date.now(),check,{delegated=false}={}){

 const key=keyFor(zone),q=missions[key],r=REGIONAL_RECIPES[key];
 const fail=error=>({error}),owns=items=>Object.entries(items).every(([k,n])=>(p.inventory?.[k]||0)>=n);
 const take=items=>{for(const [k,n] of Object.entries(items)){p.inventory[k]-=n;if(!p.inventory[k])delete p.inventory[k]}};
 if(p.ghost)return fail('Ghost mode cannot use regional services.');
 if(id==='regional:fish-stew'&&(key==='emberhaven:5'||key==='gullrock:1')){const need={mackerel:1,'sea-bass':1};if(!owns(need))return fail('Bring one mackerel and one sea bass.');if((p.inventory['fish-stew']||0)>=999)return fail('Inventory limit reached.');take(need);addItem(p,'fish-stew');return {message:'Cooked fisher’s stew.'}}
 if(id==='regional:activity'){
  const eligible=regionalActivityEligibility(p,zone,now,delegated);
  if(eligible.error)return eligible;
  const {activity}=eligible;if(typeof check!=='function')return fail('This activity is not available.');
  const result=check(p,{kind:'skill',skill:activity.skill});if(!result)return fail('Could not make the skill check.');
  p.regionalActivityAt??={};p.regionalActivityAt[key]=now;
  const success=result.total>=activity.dc;if(success)addItem(p,activity.output);
  return {message:activity.name+' · '+result.total+' · '+(success?(activity.success||'Found '+REGIONAL_ITEMS[activity.output].name)+(activity.success?' · Received '+REGIONAL_ITEMS[activity.output].name:''):(activity.failure||'No catch this time')),regionalRoll:{...result,label:activity.name}};
 }
 if(id==='regional:recipe'&&r){if(!owns(r.input))return fail('You are missing recipe ingredients.');if((p.inventory[r.output]||0)>=999)return fail('Inventory limit reached.');if(p.gold<price)return fail('Not enough gold.');take(r.input);p.gold-=price;addItem(p,r.output);return {message:r.name+' completed.'}}
 if(!q)return fail('No regional commission at this building.');
 if(id==='regional:accept'){if(p.regionalCommissions?.[key])return fail('You have already accepted this commission.');p.regionalCommissions??={};p.regionalCommissions[key]={status:'accepted',visits:[]};return {message:'Accepted '+q.title+'. Check your quest journal.'}}
 if(id==='regional:complete'){const a=p.regionalCommissions?.[key];if(a?.status!=='accepted')return fail('Accept the commission first.');if(!q.visits.every(v=>a.visits.includes(v)))return fail('Visit every specified location after accepting.');if(!owns(q.items))return fail('Bring the required supplies.');if((p.inventory[q.reward]||0)>=999)return fail('Inventory limit reached.');take(q.items);p.gold+=q.gold;awardXP(p,q.xp);addItem(p,q.reward);a.status='complete';return {message:q.title+' complete · +'+q.gold+' GP · +'+q.xp+' XP'} }
 return fail('Unknown regional service.');
}
export function regionalVisit(p,zone){if(p.ghost)return;for(const [key,a] of Object.entries(p.regionalCommissions||{})){if(a.status==='accepted'&&missions[key]?.visits.includes(zone)&&!a.visits.includes(zone))a.visits.push(zone)}}
export function regionalJournal(p,names={}){
 return Object.entries(p.regionalCommissions||{}).flatMap(([key,a])=>{const q=missions[key];if(!q)return [];const z=zoneInfo('interior:'+key),done=a.status==='complete',steps=[...q.visits.map(v=>({label:'Visit '+(names[v]||zoneInfo(v)?.name||v),locationId:v,done:done||a.visits.includes(v)})),...Object.entries(q.items).map(([k,n])=>({label:'Bring '+n+' × '+(REGIONAL_ITEMS[k]?.name||FISH_ITEMS[k]?.name||GATHER_ITEMS[k]?.name||({'ration':'travel ration','potion':'healing potion'})[k]||k),done:done||(p.inventory?.[k]||0)>=n}))];const progress=steps.filter(x=>x.done).length;return [{title:q.title,description:q.desc,npcName:names[z.id]||z.name,location:zoneInfo(z.parent)?.name,locationId:z.id,status:a.status,available:true,ready:progress===steps.length,steps,progress,total:steps.length,gold:q.gold,xp:q.xp,rewardName:REGIONAL_ITEMS[q.reward]?.name||q.reward}]})
}
export const REGIONAL_MISSIONS=Object.freeze(missions);
