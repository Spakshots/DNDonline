import assert from 'node:assert/strict';
import {BASE_GEAR} from '../shared/equipment.js';
import {CLASSES,ITEMS,SERVICES} from '../shared/rules.js';
import {ICON_KEYS,serviceIcon,iconKey} from '../client/src/item-icons.js';
for(const key of [...Object.keys(ITEMS),...Object.keys(BASE_GEAR),...Object.values(CLASSES).map(c=>c.gear),'gold','xp'])assert(ICON_KEYS.includes(iconKey(key)),key);
for(const s of Object.values(SERVICES).flat()){assert.notEqual(serviceIcon(s.id),'pouch',s.id);assert(ICON_KEYS.includes(iconKey(serviceIcon(s.id))))}
console.log('PASS: pixel icon coverage across all current inventory, currency, rewards and town service types');
