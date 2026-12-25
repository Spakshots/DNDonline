import {equipmentFor} from '/shared/equipment.js';
// These explanations mirror the authoritative service checks, while the
// server still validates the current stock, price and position on purchase.
export function merchantPurchaseRestriction(p,option,price,quantity=1){
 if(!p||!option)return 'Service unavailable';
 if(option.blocked)return typeof option.blocked==='string'?option.blocked:'This service is unavailable';
 if(price>(p.gold||0))return 'Not enough gold';
 const stock=option.gear||option.item||(option.id==='buy-ration'?'ration':option.id==='buy-potion'?'potion':null);
 if(stock&&(p.inventory?.[stock]||0)+quantity>999)return 'Inventory limit reached';
 if(option.id==='meal'&&p.hunger>=100)return 'You are already full.';
 if((option.id==='blessing'||option.id==='rest-home')&&Number.isFinite(p.maxHp)&&p.hp>=p.maxHp)return 'You are already at full health.';
 return '';
}
export function merchantSaleRestriction(p,key,quantity=1){
 const count=p?.inventory?.[key]||0;
 if(count<quantity)return 'Not enough items to sell';
 if(count===quantity&&Object.values(equipmentFor(p)).includes(key))return 'Unequip this item before selling it';
 return '';
}
