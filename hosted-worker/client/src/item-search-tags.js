// Search by what the item does, not just what it is called. A restorative
// fish appears for HP/healing searches but not combat potion searches.
export function itemHealingTraits(item){
 const heals=!!item&&Number(item.dice)>0&&!item.tool&&!item.material;
 return {heals,combatHealing:heals&&!item.food};
}
export function itemSearchTags(item){
 if(!item)return '';
 const {heals,combatHealing}=itemHealingTraits(item);
 return [heals?'healing health hp recovery restore hit points':'',combatHealing?'combat battle potion':'',item.food?'food hunger meal rations':''].filter(Boolean).join(' ');
}
