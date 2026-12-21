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
 Dagger:[[7,3,3,7,ink],[8,3,1,6,silver],[6,9,5,2,gold],[7,11,2,3,wood],[6,14,4,1,ink]],
 meal:[[2,7,12,6,ink],[3,8,10,4,shade],[4,7,8,3,'#d49350'],[5,6,6,2,'#f2c678'],[6,2,1,3,'#b8d8bf'],[9,1,1,4,'#b8d8bf']],
 bed:[[2,4,2,10,ink],[3,4,10,9,wood],[4,5,4,3,'#f4e3b3'],[4,8,9,4,'#ac6b5e'],[4,12,9,1,gold],[12,7,2,7,ink]],
 blessing:[[7,1,2,14,ink],[2,6,12,4,ink],[7,2,2,12,gold],[3,7,10,2,gold],[7,4,1,8,'#fff6cb']],
 lore:[[2,3,12,11,ink],[3,4,5,9,'#ded3ac'],[8,4,5,9,'#f0dfb5'],[7,5,2,8,wood],[4,6,2,1,brown],[10,6,2,1,brown],[4,8,2,1,brown],[10,8,2,1,brown]],
 commission:[[4,2,8,12,ink],[5,3,6,10,'#e5cc8e'],[6,5,4,1,brown],[6,7,4,1,brown],[6,9,3,1,brown],[9,11,3,3,'#b74c44']],
 pouch:[[5,2,6,3,brown],[6,4,4,2,gold],[4,6,8,8,ink],[5,7,6,6,wood],[6,8,4,1,'#d8aa69']]
};
export const ICON_KEYS=Object.freeze(Object.keys(sprites));
export const serviceIcon=id=>({meal:'meal',rest:'bed','rest-home':'bed','buy-ration':'ration','buy-potion':'potion',blessing:'blessing',study:'lore',quest:'commission'})[id]||'pouch';
export function itemIcon(key){const canvas=document.createElement('canvas');canvas.width=canvas.height=16;canvas.className='item-icon';canvas.setAttribute('aria-hidden','true');const ctx=canvas.getContext('2d');for(const [x,y,w,h,color] of sprites[key]||sprites.pouch){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}return canvas}
export function itemLabel(key,label){const span=document.createElement('span');span.className='item-label';span.append(itemIcon(key),document.createTextNode(label));return span}
