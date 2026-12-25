import {itemRarity,ITEMS,SERVICES} from '../../shared/rules.js';
import {GATHER_ITEMS,MARSH_HERBS} from '../../shared/gathering.js';
import {CAMP_FOOD} from '../../shared/camp-cooking.js';
import {FISH_ITEMS} from '../../shared/fishing.js';
import {REGIONAL_ITEMS} from '../../shared/regional-services.js';
import {gearInfo,RARITIES} from '../../shared/equipment.js';
// Original 16×16 pixel glyphs, drawn with a common outline and shaded palette.
// All inventory items have their own silhouette; unknown future items use a supply pouch.
const ink='#17251e',steel='#c0d4c6',silver='#e4eee0',shade='#647f76',wood='#93623b',gold='#f8cd71',brown='#4f4631';
const sprites={
 ration:[[3,5,10,9,ink],[4,5,8,7,'#be7840'],[5,4,6,2,'#e2ad62'],[5,6,6,1,'#f3ce8d'],[4,8,8,3,'#cf9657'],[6,7,1,2,'#875132'],[9,7,1,2,'#875132'],[5,11,6,1,'#8d5b38']],
 potion:[[6,2,4,2,wood],[5,4,6,2,ink],[6,5,4,3,steel],[4,7,8,6,ink],[3,9,10,4,ink],[4,8,8,5,'#b64c54'],[5,8,2,4,'#f6a0a0'],[5,13,6,1,'#7d343f'],[8,9,3,3,'#e16770']],
 gold:[[5,3,6,1,ink],[3,4,10,8,ink],[5,12,6,1,ink],[4,5,8,6,'#b47a35'],[5,4,6,7,gold],[6,5,2,5,'#fff0a1'],[9,6,2,4,'#d89b43']],
 xp:[[7,1,2,4,'#8aaee8'],[5,5,6,7,ink],[3,7,10,3,ink],[6,3,4,10,'#a7d5eb'],[4,7,8,2,'#ddeffd'],[7,4,1,8,'#fff9d4']],
 Greataxe:[[7,3,3,12,ink],[8,3,1,11,wood],[2,3,12,5,ink],[3,2,4,7,shade],[9,2,4,7,shade],[3,3,3,4,steel],[10,3,3,4,silver],[6,4,4,3,gold]],
 Rapier:[[7,1,2,11,ink],[8,2,1,9,silver],[4,10,8,2,gold],[6,12,4,1,ink],[7,12,2,3,wood]],
 Mace:[[7,4,3,11,ink],[8,7,1,7,wood],[5,2,7,6,ink],[6,2,5,5,steel],[5,4,7,2,shade],[7,3,2,2,silver]],
 Quarterstaff:[[6,1,4,14,ink],[7,1,2,14,wood],[7,2,2,3,gold],[7,8,2,2,brown],[8,5,1,3,'#d69f62']],
 Longsword:[[6,2,4,9,ink],[7,3,2,7,steel],[8,2,1,8,silver],[4,10,8,2,gold],[7,12,2,3,wood],[6,15,4,1,ink]],
 Longbow:[[7,1,3,2,ink],[9,2,2,3,wood],[10,4,2,8,wood],[8,11,3,2,wood],[6,13,3,2,ink],[6,2,1,12,steel],[9,7,2,2,gold],[5,7,7,1,shade],[4,6,2,3,silver]],
 Warhammer:[[7,4,3,11,ink],[8,6,1,8,wood],[3,2,11,5,ink],[4,3,9,3,steel],[4,2,2,4,shade],[11,2,2,4,silver]],
 Greatsword:[[6,1,4,12,ink],[7,2,2,9,steel],[8,1,1,9,silver],[3,10,10,2,gold],[7,12,2,4,wood]],
 Spear:[[7,1,3,5,steel],[6,4,5,2,shade],[7,6,2,9,wood],[6,6,4,1,gold]],
 Scimitar:[[10,1,3,2,silver],[9,3,3,3,steel],[8,6,3,3,steel],[6,8,3,2,silver],[4,10,6,2,gold],[6,12,2,3,wood]],
 Shortbow:[[8,3,2,2,wood],[10,5,2,6,wood],[8,11,2,2,wood],[7,4,1,8,steel],[10,7,2,2,gold],[5,8,8,1,shade]],
 Dagger:[[7,3,3,7,ink],[8,3,1,6,silver],[6,9,5,2,gold],[7,11,2,3,wood],[6,14,4,1,ink]],
 meal:[[2,7,12,6,ink],[3,8,10,4,shade],[4,7,8,3,'#d49350'],[5,6,6,2,'#f2c678'],[6,2,1,3,'#b8d8bf'],[9,1,1,4,'#b8d8bf']],
 bed:[[2,4,2,10,ink],[3,4,10,9,wood],[4,5,4,3,'#f4e3b3'],[4,8,9,4,'#ac6b5e'],[4,12,9,1,gold],[12,7,2,7,ink]],
 blessing:[[7,1,2,14,ink],[2,6,12,4,ink],[7,2,2,12,gold],[3,7,10,2,gold],[7,4,1,8,'#fff6cb']],
 lore:[[2,3,12,11,ink],[3,4,5,9,'#ded3ac'],[8,4,5,9,'#f0dfb5'],[7,5,2,8,wood],[4,6,2,1,brown],[10,6,2,1,brown],[4,8,2,1,brown],[10,8,2,1,brown]],
 commission:[[4,2,8,12,ink],[5,3,6,10,'#e5cc8e'],[6,5,4,1,brown],[6,7,4,1,brown],[6,9,3,1,brown],[9,11,3,3,'#b74c44']],
 'leather-armor':[[2,3,12,5,ink],[4,5,8,9,ink],[3,4,3,5,'#9e6844'],[10,4,3,5,'#9e6844'],[5,4,6,8,'#b67b4d'],[7,4,2,8,'#e2b479'],[5,12,6,2,wood]],
 'medium-armor':[[2,3,12,5,ink],[4,5,8,9,ink],[3,4,3,5,shade],[10,4,3,5,shade],[5,4,6,8,steel],[5,5,6,1,silver],[7,7,2,5,shade],[5,12,6,2,wood]],
 'heavy-armor':[[1,3,14,6,ink],[4,5,8,10,ink],[2,3,4,5,shade],[10,3,4,5,shade],[5,4,6,9,steel],[5,4,6,2,silver],[5,7,6,1,shade],[5,9,6,1,shade],[5,11,6,1,shade],[5,13,6,1,gold]],
 shield:[[3,2,10,9,ink],[5,11,6,3,ink],[4,3,8,8,shade],[6,11,4,2,shade],[5,4,6,6,steel],[7,6,2,4,gold],[6,7,4,2,gold]],
 'trail-bread':[[2,6,12,7,ink],[3,5,10,6,'#b97839'],[4,5,8,3,'#edbb73'],[5,6,2,1,'#935c30'],[9,6,2,1,'#935c30'],[4,11,8,1,'#925b2e']],
 'hearty-meal':[[2,4,12,10,ink],[3,5,10,8,'#957452'],[4,6,8,6,'#e8bd74'],[5,7,3,3,'#b05240'],[9,7,2,3,'#5c9e66']],
 'greater-potion':[[5,2,6,2,wood],[5,4,6,3,ink],[6,5,4,3,silver],[3,8,10,6,ink],[4,7,8,6,'#b64680'],[5,8,2,4,'#ffadd4'],[8,10,4,2,'#ef75af'],[5,13,6,1,'#7c3368']],
 'smoked-fish':[[2,6,11,6,ink],[3,7,8,4,'#b28a63'],[9,8,3,2,'#e5bb7c'],[11,5,3,8,'#ad774c'],[4,8,1,1,'#302d22']],
 'jungle-fruit':[[5,5,7,9,ink],[4,6,9,6,'#d8884c'],[6,5,4,8,'#ffc172'],[8,3,5,2,'#628c4b']],
 'oasis-dates':[[2,7,12,6,ink],[3,6,10,6,'#b1823e'],[4,6,3,5,'#e5b36b'],[8,6,3,5,'#e5b36b'],[6,3,4,3,'#c9a366']],
 'frost-tea':[[3,6,10,7,ink],[4,7,8,5,'#bfe3d5'],[5,8,6,3,'#968c59'],[12,7,3,4,'#bfe3d5'],[6,2,1,4,'#d8efde']],
 'bellcourt-medallion':[[4,1,3,5,'#b35f5e'],[9,1,3,5,'#8e5261'],[5,5,6,2,'#a98953'],[3,7,10,6,ink],[4,7,8,7,'#b58a4a'],[5,8,6,5,'#f0ce78'],[7,8,2,4,'#a36c38'],[6,10,4,2,'#8e6339'],[7,12,2,1,'#fff0b1']],
 'wisp-dew':[[6,2,4,2,wood],[5,4,6,3,ink],[4,7,8,7,ink],[5,7,6,6,'#4cad9a'],[6,7,3,3,'#c4ffe6'],[8,10,2,2,'#f7f5b3'],[4,4,1,1,'#b2fce4'],[11,6,1,1,'#a7eec8']],
 'fen-tonic':[[6,2,4,3,wood],[5,5,6,3,ink],[3,8,10,6,ink],[4,8,8,5,'#659d76'],[5,8,2,4,'#b8e59e'],[9,10,2,2,'#dece6f']],
 'highspire-pie':[[2,7,12,6,ink],[3,6,10,6,'#ba793f'],[4,5,8,4,'#e3b365'],[6,6,1,3,'#815c35'],[9,6,1,3,'#815c35']],
 'pine-nuts':[[3,7,10,6,ink],[4,8,8,4,'#bba773'],[4,5,3,5,'#e1c592'],[8,6,3,5,'#d3b781'],[6,3,2,3,'#668351']],
 'road-jerky':[[3,4,10,10,ink],[4,5,8,8,'#ac5c47'],[5,6,6,2,'#d38f65'],[5,9,6,1,'#7b4438']],
 'island-stew':[[2,7,12,7,ink],[3,8,10,5,'#63958b'],[4,7,8,3,'#d8a866'],[5,6,3,3,'#debd8b'],[9,6,2,3,'#78b46d']],
 'mountain-broth':[[3,6,10,8,ink],[4,7,8,6,'#b6bfc6'],[5,7,6,3,'#c48949'],[6,2,1,4,'#dceae3'],[9,1,1,4,'#dceae3']],
 'sun-elixir':[[6,1,4,4,gold],[5,5,6,2,ink],[3,7,10,7,ink],[4,8,8,5,'#b8792f'],[5,7,6,5,'#edc46b'],[7,6,2,7,'#fff0ad'],[5,9,6,1,'#ffe09a'],[5,13,6,1,'#84512d']],
 'summit-elixir':[[6,1,4,4,gold],[5,5,6,3,ink],[3,8,10,6,ink],[4,8,8,5,'#75b6c4'],[5,8,2,5,'#dcece4'],[9,9,2,3,'#e5d58c']],
 'fishing-rod':[[2,12,3,3,wood],[4,9,2,4,wood],[6,6,2,4,wood],[8,3,2,4,wood],[10,1,2,3,wood],[12,2,1,9,silver],[11,10,3,2,'#d9624d'],[12,9,1,2,silver]],
 'fine-fishing-rod':[[2,12,3,3,'#c29f6c'],[4,9,2,4,'#b7b7a1'],[6,6,2,4,'#b7b7a1'],[8,3,2,4,'#c8d9ce'],[10,1,2,3,gold],[12,2,1,9,silver],[11,10,3,2,'#e4b35e'],[12,9,1,2,silver]],
 pouch:[[5,2,6,3,brown],[6,4,4,2,gold],[4,6,8,8,ink],[5,7,6,6,wood],[6,8,4,1,'#d8aa69']]
};
const fishColors={'silverfin-tuna':['#5189a6','#c2edf1'],pearlfin:['#b19abf','#f4e3d6'],'opal-trout':['#5a9b9e','#dbbfdc'],'glacierfin':['#72b9d3','#e3f8ec'],'lantern-eel':['#4d7862','#e3d888'],sardine:['#779b9f','#c5d9cd'],mackerel:['#477f8c','#9fb9a7'],'sea-bass':['#817e64','#d7c6a0'],'river-carp':['#a8794c','#e5bc73'],'rainbow-trout':['#699680','#dfb6ae'],'fen-eel':['#4f6c69','#b4cc9f'],'golden-fish':['#c7983b','#ffe7a2'],'ice-perch':['#739eae','#e5f5eb'],'frost-char':['#6390aa','#f4b591']};
for(const [key,[body,light]] of Object.entries(fishColors))sprites[key]=['fen-eel','lantern-eel'].includes(key)?[[2,8,10,4,ink],[3,9,9,2,body],[10,5,4,6,body],[11,5,2,2,light],[12,6,1,1,ink],[1,9,3,2,light]]:[[2,5,10,7,ink],[3,6,8,5,body],[4,6,6,2,light],[10,8,3,2,body],[12,5,3,7,body],[5,8,1,1,ink],[6,10,3,1,light],[8,4,3,2,body]];
sprites['fish-stew']=[[2,7,12,7,ink],[3,8,10,5,'#6a9f99'],[4,7,8,3,'#d8a76b'],[5,6,4,3,'#a8c8b5'],[10,6,2,3,'#77a15f']];
sprites['grilled-fish']=[[2,6,12,7,ink],[3,7,10,5,'#a27448'],[5,7,6,2,'#edc082'],[5,10,6,1,'#754b32'],[13,6,2,6,'#b98750']];
sprites['camp-chowder']=[[2,7,12,7,ink],[3,8,10,5,'#777d72'],[4,7,8,3,'#e2bf88'],[5,7,2,2,'#b76e48'],[8,7,3,2,'#719c64'],[7,2,1,3,'#dce2d0']];
sprites['silverfin-tuna'].push([7,3,4,3,'#7ac2dc'],[8,5,2,2,'#c2edf1'],[7,11,4,2,'#549bb5']);
sprites['pearlfin'].push([7,7,2,2,'#f8e9e7'],[9,8,1,1,'#e4c5d7']);
sprites['opal-trout'].push([6,7,2,1,'#eac5dc'],[8,8,2,1,'#89dcbd'],[6,9,1,1,'#e4b1bb']);
sprites['glacierfin'].push([7,3,2,3,'#ddf9f1'],[9,4,2,3,'#b7e6e9'],[7,11,3,2,'#ccf3ed']);
sprites['lantern-eel'].push([3,9,3,1,'#ffe5a3'],[7,8,2,2,'#f9d86a']);
sprites['tidekeeper-compass']=[[6,0,4,3,'#d2b879'],[3,3,10,10,ink],[2,5,12,6,ink],[4,4,8,8,'#b79559'],[5,5,6,6,'#dce4c6'],[7,5,2,4,'#c76f61'],[7,9,2,2,'#4d8a8b'],[5,11,6,1,'#815e3f']];
sprites['sunstone-prism']=[[5,1,6,2,'#e7b86b'],[3,3,10,10,ink],[4,4,8,8,'#c19553'],[5,5,3,3,'#72c4bd'],[8,5,3,3,'#dd8c61'],[5,8,3,3,'#8b96d4'],[8,8,3,3,'#efc86b'],[6,13,4,2,'#a77847']];
sprites['skywatch-astrolabe']=[[6,1,4,2,'#c1a66e'],[3,3,10,10,ink],[4,4,8,8,'#bca266'],[5,5,6,6,'#304d5d'],[7,4,2,8,'#e1c587'],[4,7,8,2,'#d1b477'],[7,7,2,2,'#f7e6bb'],[6,13,4,2,'#947849']];
sprites['four-waters-medallion']=[[5,1,6,2,'#79583f'],[4,3,8,2,'#ddb96c'],[2,5,12,8,'#9f7950'],[3,6,10,6,'#e0c382'],[4,7,8,4,'#527a84'],[5,7,2,2,'#a4d3cf'],[9,9,2,2,'#a4d3cf'],[6,12,4,3,'#e1b96c']];
sprites['caravan-pilaf']=[[2,7,12,7,ink],[3,8,10,5,'#b57c4b'],[4,6,8,4,'#d5b46b'],[5,6,2,2,'#a05b43'],[9,7,2,2,'#6a8857'],[7,2,1,3,'#dce2d0']];
sprites['juniper-honeycake']=[[3,5,10,9,ink],[4,6,8,6,'#b78342'],[4,5,8,3,'#dcb26b'],[5,6,6,1,'#f2d094'],[6,8,2,2,'#75563b'],[9,9,2,2,'#9d7446'],[5,12,6,1,'#9d6b39']];
sprites['trail-skewer']=[[2,12,13,2,wood],[3,9,4,4,'#b16848'],[7,6,4,4,'#cd995f'],[11,3,4,4,'#78a15c'],[10,5,1,7,wood]];
sprites['hearth-tea']=[[3,6,10,7,ink],[4,7,8,5,'#d6b58e'],[5,7,6,3,'#9b7746'],[12,7,3,4,'#e4caa6'],[7,1,1,4,'#d1e3ca']];
sprites['mining-pick']=[[7,5,2,9,wood],[2,3,11,2,steel],[3,5,2,3,shade],[11,5,2,3,shade]];
sprites['sea-glass']=[[5,3,6,2,'#b5e3db'],[3,5,10,6,'#5faca7'],[5,11,6,2,'#3e756f'],[5,6,3,3,'#d8f0df']];
sprites['pearl-shell']=[[6,2,4,2,'#faf0d4'],[4,4,8,2,'#dfc4df'],[2,6,12,5,'#e8d2bd'],[4,11,8,2,'#b99bb5'],[6,4,2,7,'#f8edd5'],[9,6,2,5,'#c799bd']];
sprites['emberglass']=[[6,2,4,3,'#d6a36a'],[4,5,8,6,'#b9513a'],[6,11,4,3,'#5b3438'],[6,5,2,6,'#ffd68b']];
sprites['rootheart-nectar']=[[5,1,6,3,wood],[5,4,6,3,ink],[3,7,10,7,'#51694a'],[4,7,8,6,'#d7bb69'],[5,8,2,3,'#f2e5a8'],[8,9,3,3,'#99c087']];
sprites['emberward-salve']=[[4,4,8,3,ink],[3,7,10,6,'#876052'],[4,7,8,4,'#d88d59'],[6,6,4,2,'#fae39d'],[5,8,3,4,'#ffbb73']];
sprites['moon-crystal']=[[6,2,4,3,'#c1d9ed'],[4,5,8,6,'#8ba7d7'],[6,11,4,3,'#6862a4'],[6,5,2,6,'#d8e8ff']];
sprites['rainleaf-berries']=[[7,2,2,5,'#52895d'],[3,3,5,3,'#78a974'],[3,7,5,5,'#c7627a'],[8,6,5,5,'#dc8195'],[6,10,5,4,'#b95370'],[4,8,1,1,'#f6c5b5'],[9,7,1,1,'#f6c5b5']];
sprites['sunheart-fig']=[[6,2,4,2,'#768e55'],[4,4,8,8,'#ce8241'],[5,5,6,6,'#e5a25b'],[5,6,2,4,'#ffca7b'],[6,12,4,2,'#a86f44']];
sprites['frostroot-berries']=[[7,2,2,5,'#6e9892'],[3,3,5,3,'#c6d9c6'],[3,7,5,5,'#7bb1d0'],[8,6,5,5,'#679ebd'],[6,10,5,4,'#568aad'],[4,8,1,1,'#dcedf0'],[9,7,1,1,'#dcedf0']];
sprites['silverwood-berries']=[[7,2,2,5,'#4d725d'],[3,3,5,3,'#a0b593'],[3,7,5,5,'#8e6eaa'],[8,6,5,5,'#a68bc1'],[6,10,5,4,'#72588b'],[4,8,1,1,'#d6bee7'],[9,7,1,1,'#d6bee7']];
sprites['marsh-herbs']=[[7,8,2,6,wood],[3,4,5,6,'#7eb470'],[8,2,4,7,'#4d875e']];
sprites['field-tonic']=[[6,2,4,2,wood],[5,5,6,3,steel],[4,8,8,6,'#88b675'],[6,8,2,4,'#d2e9a9']];
for(const [key,body,light] of [
 ['rainleaf-tincture','#537e52','#d5e9a7'],['sunheart-cordial','#d88f43','#ffdba5'],['frostroot-draught','#5f91b8','#d4f3e8'],['silverwood-syrup','#8264aa','#e2cbf5'],
 ['harbor-salve','#4b9495','#a3dddc'],['rainleaf-remedy','#6a9c55','#d6e7a0'],
 ['oasis-cordial','#c58f4b','#f4d39c'],['crown-balm','#a57b9e','#edc2d6'],
 ['caravan-draught','#ae8254','#f3d8a1']
])sprites[key]=[[6,2,4,2,wood],[5,4,6,3,ink],[3,7,10,7,ink],[4,7,8,6,body],[5,8,2,3,light],[6,13,4,1,shade]];
export const ICON_KEYS=Object.freeze(Object.keys(sprites));
export const serviceIcon=id=>id?.startsWith('gear:')?id.slice(5):id?.startsWith('supply:')?id.slice(7):({meal:'meal',rest:'bed','rest-home':'bed','buy-ration':'ration','buy-potion':'potion',blessing:'blessing',study:'lore',quest:'commission'})[id]||'pouch';
export function iconKey(key){const gear=gearInfo(key);return gear?(gear.slot==='shield'?'shield':gear.slot==='armor'?(gear.category==='light'?'leather-armor':gear.category==='medium'?'medium-armor':'heavy-armor'):gear.base):key}
export function itemIcon(key){const gear=gearInfo(key);key=iconKey(key);const canvas=document.createElement('canvas');canvas.width=canvas.height=16;canvas.className='item-icon';canvas.setAttribute('aria-hidden','true');const ctx=canvas.getContext('2d');const art=gear?.monsterPreset?[gear.monsterAccent,gear.monsterDark,gear.monsterLight]:gear?.regionalCraft?[gear.regionalAccent,gear.regionalDark,gear.regionalLight]:null;for(const [x,y,w,h,color] of sprites[key]||sprites.pouch){ctx.fillStyle=art?(color===steel||color===wood||color==='#b67b4d'?art[0]:color===shade||color===brown||color==='#9e6844'?art[1]:color===silver||color===gold||color==='#e2b479'?art[2]:color):color;ctx.fillRect(x,y,w,h)}return canvas}
export function stackLabel(name,count){return (/\s[+-]\d+$/.test(name)?'('+name+')':name)+' × '+count}
export function itemLabel(key,label){const span=document.createElement('span');span.className='item-label';const rarity=itemRarity(key);if(rarity){span.classList.add('rarity-'+rarity);span.setAttribute('title',RARITIES[rarity].label)}span.append(itemIcon(key),document.createTextNode(label));return span}

// Explain actual implemented game effects, not unsupported equipment mechanics.
export const ITEM_DETAILS=Object.freeze({
 'trail-bread':['+'+ITEMS['trail-bread'].food+' hunger (up to 100). A simple trail loaf.','Eat on the road when you need a small top-up.'],
 'hearty-meal':['+'+ITEMS['hearty-meal'].food+' hunger (up to 100). A filling packed feast.','Use before a long journey or when very hungry.'],
 'greater-potion':['+8–20 character HP (4d4 + 4), capped at your maximum.','Save for serious injuries, rather than wasting it on a tiny scratch.'],
 ration:['+'+ITEMS.ration.food+' hunger points (up to 100). A portable travel meal.','Eat when your hunger bar is below full, especially before a long walk.'],
 potion:['+4–10 character HP (2d4 + 2), capped at maximum health.','Use when your character is injured. Campaign encounter HP stays synchronized with the character; ordinary tabletop tokens are separate.'],
 gold:['Gold pieces are your spending currency.','Pay merchants and town services for supplies, healing, lodging, and lore.'],
 xp:['Experience points advance your character toward the next level.','XP levels you up automatically when eligible; milestone campaigns are DM-led.'],
 Greataxe:['A heavy melee weapon. The current tabletop starter attack uses 1d12 damage and a 5 ft range.','On your turn, attack a nearby target with your class’s equipped starter weapon.'],
 Rapier:['A finesse melee weapon. The current tabletop starter attack uses 1d8 damage and a 5 ft range.','For close-range attacks; the game uses the better Strength or Dexterity modifier.'],
 Mace:['A blunt melee weapon. The current tabletop starter attack uses 1d6 damage and a 5 ft range.','On your turn, attack a nearby target with your class’s starter weapon.'],
 Quarterstaff:['A sturdy melee staff. The current tabletop starter attack uses 1d6 damage and a 5 ft range.','Use during a nearby tabletop attack; the current implementation uses Strength.'],
 Longsword:['A versatile melee sword. The current tabletop starter attack uses 1d8 damage and a 5 ft range.','Use against a target within melee reach when your turn begins.'],
 Longbow:['A ranged weapon. The current tabletop starter attack uses 1d8 damage and a 150 ft range.','Use on distant targets within range using Dexterity.'],
 Dagger:['A light finesse blade. Current tabletop attacks use 1d4 damage and a 5 ft range.','Use in close combat; the game uses the better Strength or Dexterity modifier.'],
 meal:['A fresh meal restores up to '+SERVICES.inn.find(s=>s.id==='meal').food+' hunger points.','Buy and eat at an inn when you are hungry.'],
 bed:['An inn rest restores HP and up to 20 hunger.','Rest between adventures to recover health and hunger.'],
 blessing:['A temple healing service restores character HP.','Use when injured and near a temple.'],
 lore:['Local research grants 100 XP once per building.','Visit a study to learn lore and advance your character.'],
 commission:['Earn 100 XP and 3 GP once per hall.','Speak with a town official when you visit a new hall.']
});
export function itemDetails(key){const gear=gearInfo(key);
 if(gear){const rarity=RARITIES[gear.rarity].label,theme=gear.description?gear.description+' ':'',extra=gear.bonus?' +'+gear.bonus+' rarity bonus.':'';
  if(gear.slot==='armor')return [theme+rarity+' '+gear.category+' armor. Base AC '+gear.ac+(gear.category==='light'?' + Dexterity modifier':gear.category==='medium'?' + Dexterity modifier (maximum +2)':'')+'.'+extra+(gear.requiredStrength?' Strength '+gear.requiredStrength+' avoids a 10 ft speed penalty.':''),'Equip in the Armor slot outside combat if your character has armor training.'];
  if(gear.slot==='shield')return [theme+rarity+' shield. Adds +'+(gear.ac+gear.bonus)+' AC with shield training.','Equip outside combat with a one-handed weapon.'];
  return [theme+(ITEM_DETAILS[gear.base]?.[0]||'A permanent weapon. 1d'+gear.die+' damage and '+gear.range+' ft range.')+' '+rarity+'.'+extra+(['Longbow','Shortbow'].includes(gear.base)?' Unlimited arrows.':''),'Equip outside combat; use your equipped weapon on your tabletop turn. Listed range is enforced only if the DM enables strict attack range. No durability loss.'];
 }
 const gathered=GATHER_ITEMS[key]||(key==='marsh-herbs'?MARSH_HERBS:null);if(gathered)return [gathered.description,gathered.tool?'Approach a mineral seam and use the interact control.':key==='marsh-herbs'?'Combine with oasis dates at a campfire.':gathered.dice?'Eat while injured on the trail; health and hunger cap at their maxima.':'Sell at a shop for gold.'];
 const camp=CAMP_FOOD[key];if(camp)return [camp.description,camp.dice&&!camp.food?'Drink while injured, or use as a healing action during your encounter turn.':'Eat while traveling to recover health or hunger.'];
 const fish=FISH_ITEMS[key];if(fish)return [fish.description,fish.tool?'Walk beside real water, cast your line, then reel when the bobber dips.':'Eat when hungry or injured; healing and hunger restoration cap at their maxima.'];
 const regional=REGIONAL_ITEMS[key];if(regional)return [regional.description+(regional.food?' (up to maximum hunger).':' (capped at maximum HP).'),regional.food?'Eat when hungry, especially before travel.':'Drink when injured.'];
 return ITEM_DETAILS[key]||['A campaign item stored in your inventory.','Check with the Dungeon Master about its role in your campaign.']}
const openDetails=new Set();let detailSerial=0;
export function resetInventoryDisclosures(){for(const key of openDetails)if(/^(inventory:|currency:|equipped:)/.test(key))openDetails.delete(key)}
export function itemDisclosure(key,label,scope='inventory',details=itemDetails(key),restriction=''){
 const wrap=document.createElement('div');wrap.className='item-disclosure';
 const title=document.createElement('button');title.type='button';title.className='item-title';const pictured=itemLabel(key,label),labelNode=pictured.lastChild;title.append(pictured);
 const body=document.createElement('div');body.className='item-detail';body.id='item-detail-'+(++detailSerial);title.setAttribute('aria-controls',body.id);
 for(const [i,heading] of ['Description','When to use'].entries()){const p=document.createElement('p'),strong=document.createElement('strong');strong.textContent=heading+': ';p.append(strong,document.createTextNode(details[i]));body.append(p)}
 const compare=document.createElement('section');compare.className='item-stat-compare';compare.hidden=true;body.insertBefore(compare,body.children[0]||null);
 const reason=document.createElement('p');reason.className='item-restriction';body.append(reason);
 let compareKey='';
 wrap.updateComparison=model=>{
  const next=JSON.stringify(model||null);if(next===compareKey)return;compareKey=next;compare.replaceChildren();compare.hidden=!model;if(!model)return;
  const heading=document.createElement('strong');heading.textContent='If equipped';const title=document.createElement('small');title.textContent=model.title;compare.append(heading,title);
  if(model.reason){const p=document.createElement('p');p.textContent=model.reason;p.className='comparison-blocked';compare.append(p);return}
  for(const fact of model.rows){const row=document.createElement('div');row.className='comparison-row';const label=document.createElement('span');label.textContent=fact.label;
   const values=document.createElement('span');values.textContent=fact.before+' → '+fact.after;row.append(label,values);
   if(fact.delta!==null){const change=document.createElement('small');change.className='comparison-delta '+(fact.delta>0?'positive':fact.delta<0?'negative':'neutral');change.textContent=fact.delta>0?'+'+fact.delta:String(fact.delta);row.append(change)}compare.append(row)}
 };
 let shownLabel=label,shownRestriction=null;
 wrap.updateDisclosure=(nextLabel=shownLabel,nextRestriction='')=>{
  if(nextLabel!==shownLabel){labelNode.nodeValue=nextLabel;shownLabel=nextLabel}
  if(shownRestriction!==nextRestriction){shownRestriction=nextRestriction;reason.textContent=nextRestriction;reason.hidden=!nextRestriction}
  if(nextRestriction)title.setAttribute('aria-label',nextLabel+'. '+nextRestriction);else title.removeAttribute('aria-label')
 };
 wrap.updateDisclosure(label,restriction);
 const id=scope+':'+key;
 function sync(){const expanded=openDetails.has(id);title.setAttribute('aria-expanded',String(expanded));body.hidden=!expanded}
 title.onclick=()=>{if(openDetails.has(id))openDetails.delete(id);else openDetails.add(id);sync()};wrap.closeDisclosure=()=>{openDetails.delete(id);sync()};sync();wrap.append(title,body);return wrap
}
export function serviceDetails(option){
 if(option.forge)return [option.desc,'Visit the specialist with an unequipped copy of the equipment and enough gold.'];
 if(option.regional)return [option.desc,'Use at this particular settlement.'];
 if(option.gear)return itemDetails(option.gear);
 if(option.item)return itemDetails(option.item);
 if(option.id==='buy-ration')return ['Adds one travel ration to your bag. '+ITEM_DETAILS.ration[0],ITEM_DETAILS.ration[1]];
 if(option.id==='buy-potion')return ['Adds one healing potion to your bag. '+ITEM_DETAILS.potion[0],ITEM_DETAILS.potion[1]];
 if(option.id==='rest-home')return ['Recover 2 HP by catching your breath. Available at a home, with a cooldown.','Use when slightly injured, between longer rests.'];
 return [option.desc+'.',itemDetails(serviceIcon(option.id))[1]];
}
