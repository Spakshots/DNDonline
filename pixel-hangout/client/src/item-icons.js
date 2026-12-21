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
 pouch:[[5,2,6,3,brown],[6,4,4,2,gold],[4,6,8,8,ink],[5,7,6,6,wood],[6,8,4,1,'#d8aa69']]
};
export const ICON_KEYS=Object.freeze(Object.keys(sprites));
export const serviceIcon=id=>id?.startsWith('gear:')?id.slice(5):id?.startsWith('supply:')?id.slice(7):({meal:'meal',rest:'bed','rest-home':'bed','buy-ration':'ration','buy-potion':'potion',blessing:'blessing',study:'lore',quest:'commission'})[id]||'pouch';
export function iconKey(key){const gear=gearInfo(key);return gear?(gear.slot==='shield'?'shield':gear.slot==='armor'?(gear.category==='light'?'leather-armor':gear.category==='medium'?'medium-armor':'heavy-armor'):gear.base):key}
export function itemIcon(key){key=iconKey(key);const canvas=document.createElement('canvas');canvas.width=canvas.height=16;canvas.className='item-icon';canvas.setAttribute('aria-hidden','true');const ctx=canvas.getContext('2d');for(const [x,y,w,h,color] of sprites[key]||sprites.pouch){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}return canvas}
export function itemLabel(key,label){const span=document.createElement('span');span.className='item-label';const rarity=gearInfo(key)?.rarity;if(rarity){span.classList.add('rarity-'+rarity);span.setAttribute('title',RARITIES[rarity].label)}span.append(itemIcon(key),document.createTextNode(label));return span}

// Explain actual implemented game effects, not unsupported equipment mechanics.
export const ITEM_DETAILS=Object.freeze({
 'trail-bread':['+15 hunger (up to 100). A simple trail loaf.','Eat on the road when you need a small top-up.'],
 'hearty-meal':['+50 hunger (up to 100). A filling packed feast.','Use before a long journey or when very hungry.'],
 'greater-potion':['+8–20 character HP (4d4 + 4), capped at your maximum.','Save for serious injuries, rather than wasting it on a tiny scratch.'],
 ration:['+25 hunger points (up to 100). A portable travel meal.','Eat when your hunger bar is below full, especially before a long walk.'],
 potion:['+4–10 character HP (2d4 + 2), capped at maximum health.','Use when your character is injured. Battle-token HP is tracked separately.'],
 gold:['Gold pieces are your spending currency.','Pay merchants and town services for supplies, healing, lodging, and lore.'],
 xp:['Experience points advance your character toward the next level.','Check your Character sheet and level up when eligible; milestone campaigns are DM-led.'],
 Greataxe:['A heavy melee weapon. The current tabletop starter attack uses 1d12 damage and a 5 ft range.','On your turn, attack a nearby target with your class’s equipped starter weapon.'],
 Rapier:['A finesse melee weapon. The current tabletop starter attack uses 1d8 damage and a 5 ft range.','For close-range attacks; the game uses the better Strength or Dexterity modifier.'],
 Mace:['A blunt melee weapon. The current tabletop starter attack uses 1d6 damage and a 5 ft range.','On your turn, attack a nearby target with your class’s starter weapon.'],
 Quarterstaff:['A sturdy melee staff. The current tabletop starter attack uses 1d6 damage and a 5 ft range.','Use during a nearby tabletop attack; the current implementation uses Strength.'],
 Longsword:['A versatile melee sword. The current tabletop starter attack uses 1d8 damage and a 5 ft range.','Use against a target within melee reach when your turn begins.'],
 Longbow:['A ranged weapon. The current tabletop starter attack uses 1d8 damage and a 150 ft range.','Use on distant targets within range using Dexterity.'],
 Dagger:['A light finesse blade. Current tabletop attacks use 1d4 damage and a 5 ft range.','Use in close combat; the game uses the better Strength or Dexterity modifier.'],
 meal:['A fresh meal restores up to 40 hunger points.','Buy and eat at an inn when you are hungry.'],
 bed:['An inn rest restores HP and up to 20 hunger.','Rest between adventures to recover health and hunger.'],
 blessing:['A temple healing service restores character HP.','Use when injured and near a temple.'],
 lore:['Local research grants 100 XP once per building.','Visit a study to learn lore and advance your character.'],
 commission:['Earn 100 XP and 3 GP once per hall.','Speak with a town official when you visit a new hall.']
});
export function itemDetails(key){const gear=gearInfo(key);
 if(gear){const rarity=RARITIES[gear.rarity].label,extra=gear.bonus?' +'+gear.bonus+' rarity bonus.':'';
  if(gear.slot==='armor')return [rarity+' '+gear.category+' armor. Base AC '+gear.ac+(gear.category==='light'?' + Dexterity modifier':gear.category==='medium'?' + Dexterity modifier (maximum +2)':'')+'.'+extra+(gear.requiredStrength?' Strength '+gear.requiredStrength+' avoids a 10 ft speed penalty.':''),'Equip in the Armor slot outside combat if your character has armor training.'];
  if(gear.slot==='shield')return [rarity+' shield. Adds +'+(gear.ac+gear.bonus)+' AC with shield training.','Equip outside combat with a one-handed weapon.'];
  return [(ITEM_DETAILS[gear.base]?.[0]||'A permanent weapon. 1d'+gear.die+' damage and '+gear.range+' ft range.')+' '+rarity+'.'+extra+(['Longbow','Shortbow'].includes(gear.base)?' Unlimited arrows.':''),'Equip outside combat; use your equipped weapon on your tabletop turn. No durability loss.'];
 }
 return ITEM_DETAILS[key]||['A campaign item stored in your inventory.','Check with the Dungeon Master about its role in your campaign.']}
const openDetails=new Set();let detailSerial=0;
export function itemDisclosure(key,label,scope='inventory',details=itemDetails(key),restriction=''){
 const wrap=document.createElement('div');wrap.className='item-disclosure';
 const title=document.createElement('button');title.type='button';title.className='item-title';title.append(itemLabel(key,label));
 const body=document.createElement('div');body.className='item-detail';body.id='item-detail-'+(++detailSerial);title.setAttribute('aria-controls',body.id);
 for(const [i,heading] of ['Description','When to use'].entries()){const p=document.createElement('p'),strong=document.createElement('strong');strong.textContent=heading+': ';p.append(strong,document.createTextNode(details[i]));body.append(p)}
 if(restriction){const p=document.createElement('p');p.className='item-restriction';p.textContent=restriction;body.append(p);title.setAttribute('aria-label',label+'. '+restriction)}
 const id=scope+':'+key;
 function sync(){const expanded=openDetails.has(id);title.setAttribute('aria-expanded',String(expanded));body.hidden=!expanded}
 title.onclick=()=>{if(openDetails.has(id))openDetails.delete(id);else openDetails.add(id);sync()};sync();wrap.append(title,body);return wrap
}
export function serviceDetails(option){
 if(option.gear)return itemDetails(option.gear);
 if(option.item)return itemDetails(option.item);
 if(option.id==='buy-ration')return ['Adds one travel ration to your bag. '+ITEM_DETAILS.ration[0],ITEM_DETAILS.ration[1]];
 if(option.id==='buy-potion')return ['Adds one healing potion to your bag. '+ITEM_DETAILS.potion[0],ITEM_DETAILS.potion[1]];
 if(option.id==='rest-home')return ['Recover 2 HP by catching your breath. Available at a home, with a cooldown.','Use when slightly injured, between longer rests.'];
 return [option.desc+'.',itemDetails(serviceIcon(option.id))[1]];
}
