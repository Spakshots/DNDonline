import {OUTDOOR_VISTAS} from '/shared/vista-journal.js';
import {REGIONAL_CRAFTS,CRAFT_MATERIAL_NAMES} from '/shared/regional-craft-data.js';
import {gearInfo,gearKey} from '/shared/equipment.js';
import {zoneInfo,itineraryInteractions} from '/shared/map.js';
import {firstLeg} from '/shared/quest-directions.js';
import {naturalistEntries} from '/shared/wildlife.js';
import {monumentEntries} from '/shared/monument-lore.js';
import {TOWN_HERITAGE} from '/shared/town-heritage.js';
import {journeyStamps} from '/shared/land-transport.js';
import {grottoProgress} from '/shared/grotto-signals.js';
import {FIELD_FORAGE,GATHER_ITEMS} from '/shared/gathering.js';
import {CAMP_FOOD,CAMP_RECIPES} from '/shared/camp-cooking.js';
// Player-visible trail experiences, with no unvisited location names, secret
// route destinations or DM notes. Status is derived from existing own profile.
const ACTIVITIES=Object.freeze([
 {id:'interior:sunstone:3',name:'Sunstone mosaic restoration',description:'Enter Glassworks and approach the western mosaic bench. Swap six stained-glass panes to restore the Palace of Dawn design.',status:p=>p?.glassMosaicSolved?'Completed':'Unrestored'},
 {id:'story:skywatch:0:upper',name:'Stellar lens alignment',description:'Climb the stairs in Skywatch Observatory to the Star Chamber. Rotate the three brass rings to match your reference constellations.',status:p=>p?.skyLensSolved?'Completed':'Unsolved'},
 {id:'district:steamveil-baths',name:'Mineral spring soak',description:'Walk onto a stone ledge in the warm pools and stay still for eight seconds to restore up to a quarter of your maximum HP.',status:()=> 'Rest every 10 min'},
 {id:'interior:district:crown-arcade:3',name:'Bell Court performance',description:'Enter the Bell Court Tavern in the Crown Artisan Arcade and approach its four brass chimes. Repeat three melodies.',status:p=>p?.bellCourt?.claimed?'Completed':p?.bellCourt?.best?'Verse '+p.bellCourt.best+' / 3':'Not played'},
 {id:'lanternrest',name:'Roadside archery',description:'Enter the three-shot contest at the archery field east of the inn. Earn ribbons and prizes.',status:p=>{const n=p?.archeryContest?.best||0;return n?'Best '+n+' / 9':'Not played'}},
 {id:'lanternrest',name:'Wagon-circle cooking',description:'Gather at the fire in the wagon circle southwest of Wayfarer Lantern Inn. Cook Lantern caravan pilaf with caravan jerky and date cakes.',status:()=> 'Local recipe'},
 {id:'juniper',name:'Hearth clearing',description:'Just southeast of Juniper Hearth, join the woodland campfire and bake honeycake with nut mix and trail bread.',status:()=> 'Local recipe'},
 {id:'cave:tidal-grotto',name:'Lanterns of safe passage',description:'Follow the dry horseshoe cavern and light four old maritime signal lanterns to reveal the Tidekeeper’s compass.',status:p=>grottoProgress(p).length===4?'Completed':grottoProgress(p).length+' / 4 lanterns lit'},
 {id:'ferry:gullrock',name:'Deep-water fishing',description:'Walk to the marked brass rod holders on the southern rail of the Silver Tern. Cast your rod for a chance to hook a rare Silverfin tuna.',status:p=>p?.fishingJournal?.['silverfin-tuna']?.count?p.fishingJournal['silverfin-tuna'].count+' tuna caught':'Repeatable'},
 {id:'gullrock',name:'Tidepool beachcombing',description:'Follow the sandy shore below the lighthouse cottage. Gather sea glass or shells when the tide retreats.',status:()=> 'Repeatable at low tide'},
 {id:'trail:2:2',name:'Lantern Wisp chase',description:'Find the old lantern on the west bank and follow three drifting lights across the bridge.',status:p=>p?.lanternWisp?.claimed?'Completed':'Ready to discover'},
 {id:'district:moonroot-grove',name:'Moonroot ritual',description:'Read the ancient inscription, then investigate the four carved runestones around the clearing.',status:p=>p?.woodlandRunes?.solved?'Completed':'Unsolved'},
 {id:'district:rootheart-sanctum',name:'Living amber blessing',description:'Approach the living amber inside the ancient tree.',status:p=>p?.woodlandRunes?.nectarClaimed?'Claimed':'Unclaimed'},
 {id:'district:frostglass-lake',name:'Ice fishing',description:'Buy a rod in the fishery and cast beside a cut opening in the glacial ice.',status:p=>{const n=(p?.fishingJournal?.['ice-perch']?.count||0)+(p?.fishingJournal?.['frost-char']?.count||0)+(p?.fishingJournal?.glacierfin?.count||0);return n?n+' ice fish caught':'Repeatable'}},
 {id:'district:cinderfall-forge',name:'Emberglass mining and forge',description:'Cross the stone bridges, mine emberglass with a pick, then visit the smithy for rare equipment and recipes.',status:()=> 'Repeatable'},
 {id:'ruin:sun-labyrinth',name:'Sandstone labyrinth',description:'Find your way through the open-air necropolis by following the golden lanterns.',status:()=> 'Exploration'},
 {id:'canopy:verdant-bridges',name:'Rainforest canopy passage',description:'Follow the suspended timber walkways above the rainforest.',status:()=> 'Scenic exploration'}
]);
const signatureActivities=Object.values(REGIONAL_CRAFTS).map(r=>{
 const input=gearKey(r.base,r.inputRarity);
 return {id:r.zone,name:'Signature craft · '+r.name,description:'Visit this specialist with '+gearInfo(input).name+' and '+Object.entries(r.materials).map(([k,n])=>n+' × '+CRAFT_MATERIAL_NAMES[k]).join(', ')+'. The smith creates '+(r.rarity==='epic'?'an ':'a ')+r.rarity+' piece for the listed crafting price.',status:p=>{
  const inv=p?.inventory||{};if(Object.keys(inv).some(k=>inv[k]>0&&gearInfo(k)?.regionalCraft===r.id))return 'Owned';
  return inv[input]>0&&Object.entries(r.materials).every(([k,n])=>(inv[k]||0)>=n)?'Materials ready':'Gather ingredients';
 }};
});
const signatureKey=p=>signatureActivities.map(a=>a.status(p));
const trailBrews=Object.values(CAMP_RECIPES).filter(v=>v.forage).map(v=>({id:v.zone,name:'Local brew · '+CAMP_FOOD[v.result].name,description:'At the local campfire, brew '+Object.entries(v.ingredients).map(([k,n])=>n+' × '+GATHER_ITEMS[k].name).join(', ')+' into a portable encounter healing item.',status:()=> 'Local recipe'}));
const fieldForage=Object.entries(FIELD_FORAGE).map(([id,v])=>({id,name:'Forage · '+GATHER_ITEMS[v.item].name,description:v.guide+' Gather a small restorative snack.',status:()=> 'Repeatable · regrows in 3 min'}));
const vistas=Object.entries(OUTDOOR_VISTAS).map(([id,v])=>({id,name:'Scenic lookout · '+v.name,description:v.guide,status:p=>p?.vistaJournal?.includes(id)?'Recorded':'Ready to observe'}));
const townHeritage=Object.entries(TOWN_HERITAGE).map(([id,v])=>({id,name:'Town heritage · '+v.name,description:v.guide,status:p=>p?.monumentJournal?.includes(id)?'Recorded':'Ready to study'}));
export function knownActivityEntries(profile,current,visible,renamed={}){
 const known=new Set([...(visible||[])].filter(id=>zoneInfo(id)));const title=id=>renamed[id]||zoneInfo(id)?.name||id;
 return [...ACTIVITIES,...fieldForage,...trailBrews,...vistas,...townHeritage,...signatureActivities].filter(a=>known.has(a.id)).sort((a,b)=>Number(b.id===current)-Number(a.id===current)||title(a.id).localeCompare(title(b.id))).map(a=>{
  const onSite=a.id===current,leg=onSite?null:firstLeg(current,a.id,id=>itineraryInteractions(id).filter(q=>known.has(q.destination)));
  const direction=onSite?'You are at this location.':leg?'Next: '+title(leg.destination)+(leg.direction?' · '+leg.direction+' side':'')+'.':'Explore the connecting trails to find a route.';
  return {id:a.id,name:a.name,location:title(a.id),description:a.description,status:a.status(profile),direction,here:onSite};
 });
}
export function activityMapKey(profile){return [signatureKey(profile),naturalistEntries(profile).map(e=>[e.kind,e.zone]),monumentEntries(profile).map(e=>e.id),journeyStamps(profile),grottoProgress(profile),!!profile?.glassMosaicSolved,!!profile?.skyLensSolved,profile?.bellCourt?.best||0,!!profile?.bellCourt?.claimed,profile?.archeryContest?.best||0,!!profile?.lanternWisp?.claimed,!!profile?.woodlandRunes?.solved,!!profile?.woodlandRunes?.nectarClaimed,profile?.fishingJournal?.['silverfin-tuna']?.count||0,profile?.fishingJournal?.['ice-perch']?.count||0,profile?.fishingJournal?.['frost-char']?.count||0,profile?.fishingJournal?.glacierfin?.count||0,profile?.vistaJournal||[]]}
