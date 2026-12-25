// Named regional gear is a separate catalog, never added to random chest or
// ordinary merchant stock. Each recipe consumes actual local materials and
// an existing unequipped base item. Stats use the realm's equipment rules.
const crafts=[
 ['tideglass','interior:emberhaven:3','Tideglass Buckler','Shield','common','rare',{'sea-glass':1},18,'Brass-rimmed shield with polished sea glass from the island tidepools.','#327d79','#234e53','#b6e8d0'],
 ['rainleaf','interior:verdant:4','Rainleaf Jerkin','Leather Armor','common','rare',{'jungle-fruit':2},15,'Leaf-green leatherwork cured with rainleaf fruit dye by the canopy clothiers.','#758b4b','#374f36','#c6d58d'],
 ['dawnfire','interior:sunstone:3','Dawnfire Rapier','Rapier','rare','epic',{emberglass:2},30,'Fine desert glasswork channels amber light along a narrow blade.','#c47748','#6d4334','#ffda8b'],
 ['frostforge','interior:frostfall:1','Frostforged Hammer','Warhammer','rare','epic',{'moon-crystal':2},36,'A pale moon-crystal inlay set into Frostforge’s heavy hammerhead.','#739bb7','#3c526d','#daeef9'],
 ['cinderward','interior:district:cinderfall-forge:0','Cinderward Aegis','Shield','rare','epic',{emberglass:2},26,'Black volcanic metal with a fiery emberglass core, forged beside the molten gorge.','#b05c42','#4b3839','#ffd18a'],
 ['crownplate','interior:highspire:3','Royal Filigree Plate','Plate Armor','rare','epic',{'moon-crystal':1,'pearl-shell':1},58,'Capital steel traced with pale pearl and a crown of blue moon crystal.','#8794af','#34465b','#efd49a'],
 ['ridgebow','interior:lanternterrace:1','Ridgewalker Longbow','Longbow','rare','epic',{'moon-crystal':2},31,'Mountain-trained bowyers set moon crystal into the grip and tips.','#8e9b86','#526a60','#d6ddba'],
 ['pearlspear','interior:gullrock:1','Pearlshell Spear','Spear','common','rare',{'pearl-shell':1},14,'Island fishing spear polished with tide-worn pearl, made for journeys on the water.','#9a7eae','#54495e','#f2dce9']
];
export const REGIONAL_CRAFTS=Object.freeze(Object.fromEntries(crafts.map(([id,zone,name,base,inputRarity,rarity,materials,price,description,accent,dark,light])=>[zone,Object.freeze({id,zone,name,base,inputRarity,rarity,materials:Object.freeze(materials),price,description,accent,dark,light})])));
export const REGIONAL_CRAFT_GEAR=Object.freeze(Object.fromEntries(Object.values(REGIONAL_CRAFTS).map(r=>[r.name,r])));
export const CRAFT_MATERIAL_NAMES=Object.freeze({'sea-glass':'Sea glass','jungle-fruit':'Rainleaf fruit','emberglass':'Emberglass','moon-crystal':'Moon crystal','pearl-shell':'Pearlescent shell'});
