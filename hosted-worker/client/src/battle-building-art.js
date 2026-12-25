// Each battlefield offers a stable set of distinctive local structures.
// Picking a label such as "Watchtower" has a sensible silhouette but never
// changes server collision geometry. Generic placements vary by object ID.
import {paintCampaignStructure} from './art.js';
const styles={
 forest:[['Pine lodge','home','house'],['Woodland watchtower','hall','tower'],['Wayside shrine','temple','house']],
 jungle:[['Canopy shelter','home','shack'],['Moss temple','temple','pyramid'],['Bamboo lookout','hall','tower']],
 desert:[['Sandstone dwelling','home','house'],['Sun pyramid','temple','pyramid'],['Caravan market','shop','house']],
 snow:[['Frost lodge','home','house'],['Ice watchtower','hall','tower'],['Glacier entrance','home','cliff']],
 cave:[['Crystal grotto','home','cliff'],['Prism altar','temple','crystal-arch'],['Deepstone forge','shop','cave-forge']],
 coast:[['Shore shack','home','shack'],['Harbor market','shop','house'],['Sea watchtower','hall','tower']],
 swamp:[['Reed shack','home','shack'],['Fen lodge','inn','house'],['Lantern shrine','temple','house']],
 city:[['Stone keep','hall','castle'],['Trade hall','shop','house'],['City watchtower','hall','tower']],
 ruins:[['Broken gateway','temple','ruin-arch'],['Fallen keep','hall','ruin-keep'],['Desecrated chapel','temple','castle']],
 storm:[['Cliff shelter','home','cliff'],['Storm watchtower','hall','tower'],['Mountain lodge','inn','house']]
};
const biomes={forest:'pine',jungle:'jungle',desert:'desert',snow:'snow',cave:'dungeon',coast:'coast',swamp:'swamp',city:'city',ruins:'city',storm:'snow'};
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
export const BATTLE_BUILDING_STYLES=Object.freeze(Object.fromEntries(Object.entries(styles).map(([k,v])=>[k,Object.freeze(v.map(x=>Object.freeze([...x])))])));
export function battleBuildingModel(terrain,o={}){
 const region=Object.hasOwn(styles,terrain)?terrain:'forest',variants=styles[region],label=String(o.label||'').toLowerCase(),specific=label.trim()!=='building';
 let choice=specific?variants.find(x=>label.includes(x[0].toLowerCase())):null;
 const findShape=(regex,kinds)=>regex.test(label)&&variants.find(x=>kinds.includes(x[2])||kinds.includes(x[1]));
 if(!choice&&specific)choice=findShape(/tower|lookout|observatory|lighthouse/,['tower'])||findShape(/pyramid|temple|shrine|altar|chapel/,['pyramid','crystal-arch','temple'])||findShape(/forge|smith|market|shop|bazaar|merchant/,['cave-forge','shop'])||findShape(/cave|grotto|cliff|mine|entrance/,['cliff'])||findShape(/castle|keep|citadel|fort/,['castle','ruin-keep'])||findShape(/shack|hut|shelter/,['shack','home']);
 const [name,kind,variant]=choice||variants[hash(o.id||label||'building')%variants.length];
 return {region,biome:biomes[region],name,kind,variant};
}
function poly(c,color,points){c.fillStyle=color;c.beginPath();c.moveTo(...points[0]);for(const pt of points.slice(1))c.lineTo(...pt);c.closePath();c.fill()}
function rect(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
function gem(c,x,y,w,h,palette=['#5d498a','#b99be5','#f2dbff']){
 const [a,b,d]=palette;poly(c,a,[[x,y+h],[x-1,y+h*.28],[x+w*.5,y],[x+w,y+h*.23],[x+w,y+h]]);poly(c,b,[[x+1,y+h-1],[x+w*.5,y+1],[x+w*.77,y+h*.26],[x+w*.59,y+h]]);rect(c,d,x+w*.48,y+h*.23,1,h*.32);
}
function cavernArch(c,forge=false){
 const p=(v,x,y,w,h)=>rect(c,v,x,y,w,h),P=(v,pts)=>poly(c,v,pts);
 P('#292b38',[[3,61],[3,36],[16,14],[34,6],[59,3],[81,15],[92,37],[92,61]]);
 P('#606176',[[6,58],[7,37],[18,17],[35,9],[59,7],[78,18],[89,38],[89,58]]);
 for(let x=9;x<89;x+=14){const y=18+((x*11)%9);P('#828095',[[x,y],[x+8,y-4],[x+12,y+8],[x+4,y+13]]);}
 P('#272439',[[23,60],[23,40],[35,25],[48,20],[62,25],[73,40],[73,60]]);
 P('#151725',[[29,60],[29,42],[39,30],[48,26],[58,30],[67,42],[67,60]]);
 if(forge){p('#704a37',32,43,32,16);p('#d08348',35,48,25,10);p('#ffd18a',39,46,15,9);p('#8f6550',42,33,12,11);p('#372f39',45,35,6,8);p('#463b42',29,57,38,4);for(const [x,y] of [[15,43],[77,43]]){p('#624c46',x,y,6,12);p('#ecad63',x+2,y+2,3,6)}}
 else{p('#6a527e',30,57,36,5);p('#b591d3',35,54,26,3);gem(c,40,29,15,26);gem(c,20,32,9,25);gem(c,68,31,10,25);gem(c,12,44,7,16);gem(c,80,46,7,14)}
}
function ruined(c,keep=false){
 const p=(v,x,y,w,h)=>rect(c,v,x,y,w,h),P=(v,pts)=>poly(c,v,pts);
 P('#303b35',[[1,62],[1,34],[8,24],[8,7],[23,7],[23,22],[33,22],[33,12],[42,12],[45,5],[61,5],[61,21],[71,21],[71,12],[88,12],[90,31],[95,31],[95,62]]);
 P('#68746c',[[4,59],[4,35],[12,25],[12,11],[20,11],[20,27],[36,27],[36,16],[43,16],[48,9],[57,9],[57,25],[74,25],[74,16],[85,16],[88,36],[92,36],[92,59]]);
 for(let y=26;y<59;y+=8)for(let x=8+(y%16?0:7);x<88;x+=14){p('#39483e',x,y,11,1);p('#99a38a',x+1,y+1,10,1)}
 if(keep){p('#27352f',15,29,8,22);p('#27352f',74,34,7,15);p('#536358',33,22,30,37);p('#26312e',40,36,16,24)}
 else{P('#2b3735',[[27,62],[27,42],[35,25],[47,20],[60,25],[69,42],[69,62]]);P('#111e20',[[33,62],[33,43],[40,31],[47,27],[56,31],[63,43],[63,62]])}
 for(const [x,y] of [[5,53],[15,46],[26,56],[72,52],[83,46],[87,58]]){p('#496544',x,y,8,4);p('#739755',x+2,y,4,2);p('#a6b58a',x+1,y+4,2,2)}
}
export function paintBattleBuildingArt(c,model){
 const {region,biome,kind,name,variant}=model;
 if(variant==='crystal-arch'||variant==='cave-forge')cavernArch(c,variant==='cave-forge');
 else if(variant==='ruin-arch'||variant==='ruin-keep')ruined(c,variant==='ruin-keep');
 else paintCampaignStructure(c,kind,biome,{name,variant});
 if(region==='cave'&&variant==='cliff'){gem(c,8,39,8,22);gem(c,78,34,12,26);gem(c,66,6,7,15)}
 if(region==='jungle'&&variant==='pyramid')for(const [x,y] of [[20,35],[32,20],[62,42],[73,49]]){rect(c,'#496843',x,y,8,4);rect(c,'#7fa064',x+2,y,5,2)}
 if(region==='forest'&&variant==='tower'){for(const x of [20,74]){rect(c,'#483f31',x,27,6,27);rect(c,'#8e7451',x+1,27,2,26);rect(c,'#526f48',x-3,53,11,4)}poly(c,'#769a5d',[[43,4],[47,1],[53,7],[48,12]])}
 if(region==='jungle'&&variant==='tower'){for(const x of [20,73]){rect(c,'#617854',x,15,5,45);rect(c,'#a5aa65',x+1,17,2,40);for(let y=21;y<56;y+=8)rect(c,'#334d39',x,y,5,1)}for(const [x,y] of [[18,12],[30,8],[61,7],[72,13]]){rect(c,'#345f46',x,y,11,5);rect(c,'#86ad62',x+2,y,8,2)}}
 if(region==='city'&&variant==='tower'){rect(c,'#78474b',37,15,22,16);rect(c,'#cb945e',44,17,8,9);poly(c,'#f1d18c',[[48,19],[44,24],[52,24]])}
 if(region==='snow'&&variant==='tower'){for(let x=21;x<76;x+=7){rect(c,'#d7e5ea',x,12,7,3);rect(c,'#b3d0dc',x+2,15,2,5)}rect(c,'#dfe8e5',21,59,55,3)}
 if(region==='ruins'&&variant==='castle'){for(const [x,y] of [[12,15],[24,46],[72,21],[84,51]]){poly(c,'#3d493d',[[x,y],[x+8,y+2],[x+4,y+9],[x+10,y+17],[x+7,y+18],[x,y+9],[x+3,y+3]]);rect(c,'#628055',x,y+11,7,3)}rect(c,'#949f7e',37,4,17,3)}
 if(region==='swamp'&&variant==='shack'){for(const x of [11,29,63,82]){rect(c,'#4a4034',x,53,4,10);rect(c,'#8a8868',x+1,54,1,8)}for(const x of [5,83]){rect(c,'#383c2e',x,36,7,12);rect(c,'#e8bd68',x+2,39,3,6)}}
 if(region==='jungle'&&variant==='shack'){for(let x=10;x<90;x+=12){rect(c,'#4a7147',x,22-(x%17),8,4);rect(c,'#779d55',x+1,22-(x%17),6,2)}}

 if(region==='storm'&&variant==='cliff'){rect(c,'#37525c',23,34,4,29);rect(c,'#37525c',69,34,4,29);rect(c,'#b89e72',24,35,2,26);rect(c,'#b89e72',70,35,2,26);poly(c,'#ae7a49',[[37,18],[59,18],[65,25],[31,25]]);rect(c,'#edc47c',39,20,18,2)}
 if(region==='storm'&&variant==='tower'){poly(c,'#bf9552',[[68,17],[76,17],[76,29],[71,25],[68,29]]);rect(c,'#f7ddb0',70,18,3,3)}
 if(region==='coast'&&variant==='tower'){rect(c,'#384951',38,7,20,7);rect(c,'#eecb80',42,8,12,4);rect(c,'#fff0b4',45,9,6,2)}
}
const sprites=new Map();
export function paintBattleBuilding(c,terrain,object){
 const model=battleBuildingModel(terrain,object),key=model.region+':'+model.name;
 if(typeof document==='undefined'||!c.drawImage)return paintBattleBuildingArt(c,model);
 if(!sprites.has(key)){const a=document.createElement('canvas');a.width=96;a.height=64;const ac=a.getContext('2d');if(!ac)return paintBattleBuildingArt(c,model);paintBattleBuildingArt(ac,model);sprites.set(key,a)}
 c.imageSmoothingEnabled=false;c.drawImage(sprites.get(key),0,0);
}
