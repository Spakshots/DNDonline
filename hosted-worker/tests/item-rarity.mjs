import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ITEMS,itemRarity,highestItemRarity} from '../shared/rules.js';
import {BASE_GEAR,RARITIES,gearKey} from '../shared/equipment.js';
import {FISH_SPECIES} from '../shared/fishing.js';
import {rewardCatalog} from '../shared/party-rewards.js';
import {itemLabel} from '../client/src/item-icons.js';
const catalog=new Map(rewardCatalog().map(i=>[i.key,i]));
const classCounts={};
globalThis.document={createElement(tag){return {classList:{values:[],add(x){this.values.push(x)}},setAttribute(k,v){this[k]=v},append(){},getContext(){return {fillRect(){}}}}},createTextNode:s=>s};
for(const [key,def] of Object.entries(ITEMS)){assert(Object.hasOwn(RARITIES,def.rarity),key);assert.equal(itemRarity(key),def.rarity);assert.notEqual(def.rarity,'mythic','ordinary supplies are never mythic');assert.equal(catalog.get(key).rarity,def.rarity);const l=itemLabel(key,def.name);assert(l.classList.values.includes('rarity-'+def.rarity),key);assert.equal(l.title,RARITIES[def.rarity].label);classCounts[def.rarity]=(classCounts[def.rarity]||0)+1;}
for(const base of Object.keys(BASE_GEAR))for(const tier of Object.keys(RARITIES)){const key=gearKey(base,tier);assert.equal(itemRarity(key),tier);assert.equal(catalog.get(key).rarity,tier);assert(itemLabel(key,base).classList.values.includes('rarity-'+tier));}
for(const [key,f] of Object.entries(FISH_SPECIES))assert.equal(f.rarity,RARITIES[itemRarity(key)].label);
assert.equal(highestItemRarity(['xp','gold','ration','moon-crystal','golden-fish']),'epic');assert.equal(highestItemRarity(['gold','xp','nonsense']),'common');assert.equal(itemRarity('gold'),null);assert.equal(itemRarity('xp'),null);assert.equal(itemRarity('not-an-item'),null);
for(const [tier,r] of Object.entries(RARITIES)){const css=readFileSync(new URL('../client/style.css',import.meta.url),'utf8');assert(css.includes('.item-label.rarity-'+tier+'{color:'+(tier==='common'?'#fff':r.color)+'}'));}
console.log('PASS: all '+Object.keys(ITEMS).length+' supplies '+JSON.stringify(classCounts)+' and '+Object.keys(BASE_GEAR).length*4+' gear variants share consistent inventory, reward catalog, fish journal and UI colors.');
