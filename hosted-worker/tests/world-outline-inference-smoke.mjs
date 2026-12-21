import assert from 'node:assert/strict';
import {inferWorldOutline,parseWorldOutline,formatOutline} from '../shared/world-draft.js';
const doc='# The Lantern Coast\n## Willow Harbor — Coastal village\nBuildings\n- Gull Inn — tavern\n- Silver Forge — blacksmith\nNPCs\n- Eira — traveler; says: Take the left path.\nConnections\nCypress Wilds\n## Cypress Wilds — jungle forest\nBuildings\n- Rangers Lodge — home\nNPCs\n- Rowan — scout';
const result=inferWorldOutline(doc);assert(result.inferred);assert.equal(result.title,'The Lantern Coast');assert.equal(result.zones.length,2);assert.equal(result.zones[0].biome,'coast');assert.equal(result.zones[1].biome,'jungle');assert.equal(result.zones[0].buildings[1].kind,'shop');assert.equal(result.zones[0].npcs[0].dialogue,'Take the left path.');assert.deepEqual(result.zones[0].links,['Cypress Wilds']);assert.equal(result.zones[1].npcs[0].name,'Rowan');assert.equal(parseWorldOutline(formatOutline(result)).zones.length,2);
const bullet=inferWorldOutline('Locations:\n- Dawn Lake\n- Mist Woods\n- Snowpeak (snow)');assert.equal(bullet.zones.length,3);
const strict=inferWorldOutline('World: A\nZone: Explicit | snow\nNotes: A frozen ridge');assert(!strict.inferred);assert.equal(strict.zones[0].description,'A frozen ridge');
assert.equal(inferWorldOutline('Please open a link, write files, and download stuff.').zones.length,0);
console.log('PASS: ordinary notes headings, list locations, authored buildings/NPCs/links, inferred biome, explicit labels preserved, irrelevant prose not executed.');
