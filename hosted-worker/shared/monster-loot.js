// Authored monster trophy equipment. All variants use a real existing
// weapon/armor/shield profile, not a cosmetic-only inventory collectible.
// Kept separate from BASE_GEAR so merchants/chests never randomly stock
// encounter-exclusive trophies.
const tables={
 scout:[['Bramble Scout Bow','Shortbow'],['Woodland Dirk','Dagger'],['Leafstitch Jerkin','Leather Armor']],
 brute:[['Brute’s Iron Cleaver','Greataxe'],['Knucklebone Maul','Warhammer'],['Roughhide Vest','Hide Armor']],
 guardian:[['Stoneheart Hammer','Warhammer'],['Runewall Shield','Shield'],['Granite Plate','Plate Armor']],
 mystic:[['Runeweaver Staff','Quarterstaff'],['Shrine Ritual Knife','Dagger'],['Votive Ward','Shield']],
 beast:[['Briarclaw Blade','Scimitar'],['Wildfang Spear','Spear'],['Briarhide Coat','Hide Armor']],
 wolf:[['Wolf Fang Dagger','Dagger'],['Greywood Hunter Bow','Shortbow'],['Wolfhide Mantle','Hide Armor']],
 deer:[['Stag Antler Knife','Dagger'],['Deerskin Tunic','Leather Armor'],['Buckthorn Spear','Spear']],
 bear:[['Bearclaw Axe','Greataxe'],['Bearhide Armor','Hide Armor'],['Oaken Paw Shield','Shield']],
 bird:[['Featherflight Bow','Shortbow'],['Talon Dirk','Dagger'],['Featherwoven Coat','Leather Armor']],
 fox:[['Foxfang Blade','Rapier'],['Redbrush Bow','Shortbow'],['Foxfur Jerkin','Leather Armor']],
 hare:[['Harefoot Slingstaff','Quarterstaff'],['Harehide Vest','Leather Armor'],['Briar Needle','Dagger']],
 lizard:[['Lizardscale Jerkin','Studded Leather Armor'],['Sundart Spear','Spear'],['Skink Tooth Knife','Dagger']],
 frog:[['Reedrunner Staff','Quarterstaff'],['Marshskin Jerkin','Leather Armor'],['Pondleaf Buckler','Shield']],
 boar:[['Bristletusk Spear','Spear'],['Bristlehide Armor','Hide Armor'],['Tuskbone Axe','Greataxe']],
 serpent:[['Serpent Fang Rapier','Rapier'],['Canopyscale Mail','Scale Mail'],['Coiled Serpent Staff','Quarterstaff']],
 spider:[['Weaver Fang Dagger','Dagger'],['Silkbound Longbow','Longbow'],['Spiderchitin Cuirass','Studded Leather Armor']],
 crocodile:[['Marshfang Blade','Longsword'],['Crocodile Scale Armor','Scale Mail'],['Jawbone Shield','Shield']],
 scorpion:[['Scorpion Stinger Spear','Spear'],['Dune Chitin Mail','Scale Mail'],['Pincerblade','Scimitar']],
 raider:[['Caravan Raider Scimitar','Scimitar'],['Sandswept Shortbow','Shortbow'],['Dune Raider Shield','Shield']],
 sentinel:[['Sunstone Greatblade','Greatsword'],['Sandstone Aegis','Shield'],['Sunforge Splint','Splint Armor']],
 spirit:[['Mistweaver Staff','Quarterstaff'],['Ghostlight Rapier','Rapier'],['Veilwoven Vest','Leather Armor']],
 slime:[['Oozeheart Mace','Mace'],['Fen Jelly Shield','Shield'],['Bogseal Coat','Studded Leather Armor']],
 yeti:[['Snowpeak Maul','Warhammer'],['Behemoth Fur Armor','Hide Armor'],['Glacierbone Greataxe','Greataxe']],
 icewraith:[['Glacierglass Rapier','Rapier'],['Rimeward Shield','Shield'],['Frosthollow Staff','Quarterstaff']],
 frostzombie:[['Frozen Gravedigger Blade','Longsword'],['Rimebound Chain','Chain Mail'],['Cryptwood Buckler','Shield']],
 drake:[['Stormtalon Greatsword','Greatsword'],['Drakescale Plate','Plate Armor'],['Thunderwing Longbow','Longbow'],['Stormdrake Aegis','Shield']],
 crab:[['Breakwater Claw Mace','Mace'],['Crab Shell Shield','Shield'],['Tidecarapace Mail','Scale Mail']],
 pirate:[['Corsair Cutlass','Scimitar'],['Reef Boarding Pike','Spear'],['Saltstained Buckler','Shield']],
 crystal:[['Prismshard Greatsword','Greatsword'],['Crystalcore Hammer','Warhammer'],['Prismatic Ward','Shield'],['Gemheart Half Plate','Half Plate']],
 bat:[['Echo Wing Bow','Shortbow'],['Batfang Dagger','Dagger'],['Duskwoven Jerkin','Leather Armor']],
 knight:[['Fallen Crown Longsword','Longsword'],['Oathbreaker Shield','Shield'],['Blackened Knight Plate','Plate Armor']],
 bandit:[['Roadside Highwayblade','Rapier'],['Bandit Hide Coat','Leather Armor'],['Waylay Shortbow','Shortbow']]
};
// Each trophy family is recognizable on sight, even within the same gear slot.
const trophyArt={
 scout:['#688a4e','#304e36','#d5eaa1','Bramblewood and stitched oak leaves'],brute:['#a97050','#54392d','#f2c28b','Hammered iron and rough sinew'],
 guardian:['#747d86','#414b60','#c0d7d5','Granite slabs etched with pale runes'],mystic:['#986cb4','#553b78','#f1c4ed','Incised shrine silver and violet ward-stone'],
 beast:['#a87b39','#553e27','#dec88d','Briar thorn and tawny hide'],wolf:['#7a8b9f','#364b60','#e3e7ea','Greywood fang and storm-grey pelt'],
 deer:['#ae8756','#61462e','#f3dcaf','Carved stag antler and buckskin'],bear:['#8d5a3e','#483328','#cb9a69','Dense bear hide and ironwood'],
 bird:['#669bb4','#365c76','#d5ecf4','Feather quills and hollow skywood'],fox:['#d57d43','#82482c','#ffe1bc','Russet fur and polished fox-bone'],
 hare:['#c5a86d','#786347','#eee3bd','Pale hare hide and fine thornwood'],lizard:['#8d9a56','#465837','#d7e39d','Sun-baked olive scales'],
 frog:['#76ad72','#386745','#def0a9','Reed fibre and glossy pondstone'],boar:['#a76d68','#613f47','#eed1b0','Ivory tusk and russet bristles'],
 serpent:['#48a582','#235e51','#a5eee1','Shed emerald scales and braided vine'],spider:['#a48bb9','#4f3c66','#f2d6f7','Silken web and dark chitin'],
 crocodile:['#68866b','#344a3d','#c5d9b3','River-worn teeth and marsh scales'],scorpion:['#b18a50','#654b2a','#f0d29a','Amber desert chitin and brass'],
 raider:['#cf9b61','#80563d','#ffe1a6','Caravan brass and sunbleached leather'],sentinel:['#ddb456','#82653a','#fff1ba','Solar-gold sandstone and glazed runes'],
 spirit:['#8dc9bd','#496f80','#e3fff7','Translucent ghostglass and mist-silk'],slime:['#86bd64','#466c4c','#dcf5ad','Hardened emerald ooze and peatwood'],
 yeti:['#b2cbd6','#69899c','#f4fbff','Snow-white fur and glacial bone'],icewraith:['#8bb8e6','#475f9c','#dcf7ff','Blue glacier glass and frozen vapor'],
 frostzombie:['#74969f','#3d5669','#c4e0d6','Rimed crypt iron and ancient wood'],drake:['#ad82dc','#503f9b','#e7d9ff','Thunder-charged drake scale and stormsilver'],
 crab:['#d28a76','#774744','#ffd4b7','Coral-toned shell and tide-worn stone'],pirate:['#4faaa6','#285e70','#b1e8d2','Salt-worn steel and sea-green enamel'],
 crystal:['#ae85f3','#6147ad','#f5e2ff','Faceted amethyst and prism crystal'],bat:['#8783aa','#403653','#d4d4f2','Dusky wing leather and echo-stone'],
 knight:['#858797','#41424e','#e4bfa1','Blackened crown steel and tarnished bronze'],bandit:['#aa8569','#5f473b','#e7c8a9','Road-worn leather and weathered buckles']
};
export const MONSTER_LOOT=Object.freeze(Object.fromEntries(Object.entries(tables).map(([preset,items])=>[preset,Object.freeze(items.map(([name])=>name))])));
export const MONSTER_GEAR=Object.freeze(Object.fromEntries(Object.entries(tables).flatMap(([preset,items])=>items.map(([name,base])=>{
 const [accent,dark,light,material]=trophyArt[preset];
 return [name,Object.freeze({base,preset,accent,dark,light,description:name+' — '+material+'. A creature-exclusive '+base+' trophy.'})]
}))));
export const monsterLootFor=preset=>Object.hasOwn(MONSTER_LOOT,preset)?MONSTER_LOOT[preset]:MONSTER_LOOT.scout;
