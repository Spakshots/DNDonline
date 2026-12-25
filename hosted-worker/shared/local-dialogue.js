import {REGIONAL_CRAFTS,CRAFT_MATERIAL_NAMES} from './regional-craft-data.js';
import {gearInfo,gearKey} from './equipment.js';
// Regional chatter is deliberately separate from deterministic NPC generation.
// It changes no IDs, paths, reward tables, saved positions or learned skills.
const LINES=Object.freeze({
 emberhaven:[
  'The harbor wakes before the sun. Listen for the ferry and the gulls.',
  'The fishmonger sells rods. Try casting beside the water, not into the cobbles.',
  'You can board the boat toward Gullrock at the docks. The lighthouse keeps watch over that passage.',
  'When the sails catch the evening light, every roof turns gold. I never tire of it.'
 ],
 verdant:[
  'These timber walks keep our feet above the roots. The forest likes room to breathe.',
  'The canopy passage has a rather different view of the rainforest. Look for the ladders.',
  'Our guilds measure journeys in rivers crossed, not miles walked.',
  'The herbalist trades in Rainleaf fruit. You may find some beyond these boardwalks.'
 ],
 sunstone:[
  'The market always has date cakes for a traveler with a long desert crossing ahead.',
  'The old sandstone labyrinth lies beyond our golden lanterns. Not every turn leads where you expect.',
  'A caravan leaves from Sunstone. It beats dragging your boots through every dune.',
  'Visit Glassworks by the sun compass. The artisan is restoring six stained-glass panes for the Palace of Dawn.'
 ],
 frostfall:[
  'The dogs know the snow trails better than we do. Look for the sled station.',
  'If the wind cuts through your coat, Steamveil Baths is a welcome place to warm your bones.',
  'The ice fishers cast through openings in Frostglass Lake. A rod is useful even up here.',
  'Fresh snow makes even a familiar street feel like a new road.'
 ],
 moonfen:[
  'Follow the lanterns between the reeds. The wooden paths bend where the wet ground gives way.',
  'On Lantern Fen, an old light sometimes wanders where no lantern ought to move.',
  'The potion house makes good use of whatever grows out in the wetland.',
  'At night the water holds more stars than the sky. It is worth standing still for a moment.'
 ],
 highspire:[
  'The Crown Artisan Arcade is worth a visit. There are craftsmen and a tavern beneath the stone arches.',
  'Our Bell Court musicians challenge visitors to repeat their melodies. It is harder after a long road.',
  'You can climb high inside the Citadel. The stair winds through old stone.',
  'Highspire is a city of little trades: smiths, provisioners, pie sellers, and scholars at the archive.'
 ],
 juniper:[
  'The hearth fire is just southeast of the inn. Bake honeycake there with nut mix and trail bread.',
  'The forester says Moonroot Grove is older than every roof in this hamlet.',
  'Take the small footways if you want to see all three cottages. No need to hurry here.',
  'The trading post keeps Juniper nuts. Few things smell better than warm nuts by a wood fire.'
 ],
 lanternrest:[
  'The wagon circle is southwest of the inn. We cook caravan pilaf with jerky and date cakes there.',
  'Try the archery field east of the inn. Three good shots are worth a ribbon.',
  'The road from Sunstone is long. Some travelers stop here to refill their packs and warm their hands.',
  'You can tell where the wagons have been by the twin ruts in the dust.'
 ],
 gullrock:[
  'When the tide goes out, walk down to the tidepools and look for smooth sea glass.',
  'The lighthouse keeper keeps a fine view from upstairs. Watch for sails in the distance.',
  'There is a secret hollow in the coastal rocks, but mind the water on the way.',
  'The fishmonger usually has something from the morning catch. The ferry can take you back when you are ready.'
 ],
 lanternterrace:[
  'The butcher keeps the lower ascent stocked. It is sensible to rest before the next climb.',
  'The old tracks near Crystal Ledge carry a minecart through the mountain.',
  'The trading post has broth for cold hands and sore feet.',
  'From the lodge, the clouds seem to climb the rock face faster than we do.'
 ],
 skywatch:[
  'The Observatory has a brass stellar lens upstairs. Try matching its three rings to the star chart.',
  'The shrine stands so high that the clouds sometimes pass beneath it.',
  'The summit shelter is not grand, but no other bed has a view quite like ours.',
  'When the snow comes sideways, look to the nearest lantern. Even the mountain seems to disappear.'
 ]
});
const NEW_ROAD_TALK=Object.freeze({
 emberhaven:['The smith inlays sea glass into a signature buckler. Bring some home from the island tidepools.','The Silver Tern has fishing holders along the south rail. Tuna prefer deeper water than the quay.'],
 verdant:['A quiet traveler can record little animals in a naturalist field guide. Watch the shoulder of the trail.','The woven market makes a Rainleaf Jerkin from leather and ripe fruit dye.'],
 sunstone:['The Glassworks artisan can forge a Dawnfire Rapier with emberglass from the volcanic gorge.','The caravan and sailcart each award a different travel seal the first time you complete the passage.'],
 frostfall:['The Frostforge hammerhead can be inlaid with moon crystal. Ask the smith about the local craft.','Take the dog sled through the Blueglass Icefall and collect a seal when you disembark.'],
 moonfen:['The lantern punt carries travelers to Reedwater Brook. Look for its marked landing.','Some of the old standing stones still carry stories. Walk close enough to study the carvings.'],
 highspire:['The capital’s smith fashions Royal Filigree Plate from moon crystal and pearl shell. It is a costly craft.','Your atlas records the travel seals and antiquities you actually discover on the road.'],
 juniper:['The squirrels are quick little things. Watch the path shoulder when the woods grow quiet.','The old pine woods hide rabbits and other small fauna. Observation is kinder than chasing them.'],
 lanternrest:['Keep a travel passport as you join the routes. Each distinct vehicle earns one seal.','Follow a carved arrow to find the next road; the signposts change with the land.'],
 gullrock:['The island fishmonger polishes a Pearlshell Spear from a regular spear and a pearlescent shell.','The ferry rail is where you may hook Silverfin tuna. The tidepools yield shells when the water recedes.'],
 lanternterrace:['The trading post fits moon crystal to a Ridgewalker Longbow. Bring a good bow and enough crystal.','Take the minecart toward Crystal Ledge for a view of the stone from inside the mountain.'],
 skywatch:['The Cloudbreak ropeway travels between Silver Snowsteps and the ridge. The atlas marks the boarding stations.','If you are collecting wildlife field notes, watch for mountain ibex along exposed trails.']
});
const SPECIAL=Object.freeze({
 'ferry:gullrock':['Cast from the brass holders at the southern rail. The Silverfin tuna only comes from deep water.','The boat is ready to dock, but you may fish from the marked rail as long as you like.'],
 'cave:tidal-grotto':['The four signal lanterns guided ships through the storm. Light them from the dry path, never the water.','The last flame is said to conceal the Tidekeeper’s compass. Read the old verses as you go.'],
 'district:moonroot-grove':['The runestones are old. Read the inscription before you disturb anything.','The roots have grown around these carvings for generations.'],
 'district:crown-arcade':['The Bell Court is always looking for someone who can keep a melody.','Glassworkers, silk merchants, and guilds share this arcade. Every doorway has its own craft.'],
 'district:cinderfall-forge':['Bring a mining pick for the emberglass seams. The forge knows what to do with the result.','The stone bridges are the safe way across the molten channels.'],
 'district:frostglass-lake':['Cast beside an opening in the ice. Even on this lake there are fish below your feet.','The fishery has tackle for a cold day. Take care on the frozen shore.'],
 'canopy:verdant-bridges':['The trees carry these walkways high above the forest. The ladders bring you back down.','Look at the canopy from up here. The river looks like a silver ribbon.']
});
const INDOOR=Object.freeze({
 inn:['There is a warm meal or a bed waiting if the road has worn you down.','Rest a moment. What can I get for you?'],
 shop:['Take a look at my wares. I keep the useful things close at hand.','Good to see a traveler. Do you need provisions or equipment?'],
 temple:['Welcome to the shrine. If you are wounded, we can help.','May the road be kinder to you when you leave here.'],
 hall:['There is work for adventurers who are willing to lend a hand.','Welcome. Tell me what brings you to this hall.'],
 study:['There is always something new to learn among these shelves.','Welcome. Share a little of your journey, and I can share what we know.'],
 home:['Ah, a visitor. Make yourself comfortable.','Not many travelers come through my door. Welcome.']
});
const ordinal=s=>{let h=0;for(const ch of String(s||''))h=(Math.imul(h,31)+ch.charCodeAt(0))>>>0;return h};
// A two-minute shared epoch makes a person's greeting stable during a
// conversation, but lets residents mention different things on later visits.
export function localNpcGreeting(info,npc,now=Date.now(),profile=null){
 if(!info||!npc)return 'Welcome.';
 if(!Number.isFinite(now))now=0;
 const choose=list=>list[(ordinal(npc.id)+Math.floor(Math.max(0,now)/120000))%list.length];
 if(npc.resident){
  const craft=REGIONAL_CRAFTS[info.id];
  if(craft&&profile&&(ordinal(npc.id)+Math.floor(Math.max(0,now)/120000))%2===0){
   const inv=profile.inventory||{},source=gearKey(craft.base,craft.inputRarity),hasResult=Object.keys(inv).some(k=>inv[k]>0&&gearInfo(k)?.regionalCraft===craft.id);
   if(hasResult)return 'Your '+craft.name+' carries the mark of this workshop. Keep it well, traveler.';
   if(inv[source]>0&&Object.entries(craft.materials).every(([k,n])=>(inv[k]||0)>=n))return 'You have the materials for my '+craft.name+'. Look under Local signature craft.';
   return 'Ask about my '+craft.name+'. Bring '+gearInfo(source).name+' and '+Object.entries(craft.materials).map(([k,n])=>n+' × '+CRAFT_MATERIAL_NAMES[k]).join(', ')+'.';
  }
  const list=INDOOR[info.building?.kind]||INDOOR.home;
  return choose(list);
 }
 if(Object.hasOwn(LINES,info.id))return choose([...LINES[info.id],...(NEW_ROAD_TALK[info.id]||[])]);
 if(Object.hasOwn(SPECIAL,info.id))return choose(SPECIAL[info.id]);
 if(info.trail){
  if(info.mountain)return choose(['The trail climbs steeply ahead. Lanterns mark the way through the heights.','I stop at the overlooks rather than rushing the ascent. It is a different world up here.']);
  const camp=info.landmarks?.some(l=>l.kind==='camp');
  if(camp)return choose(['There is a fire along this stretch. If you have ingredients, you can cook something for the road.','I usually rest where the fire burns before moving on.']);
 }
 return npc.greeting||'May the road be kind.';
}
