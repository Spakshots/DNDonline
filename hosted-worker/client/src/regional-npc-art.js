// Hand-drawn local clothing, never equipment. Players and DM-authored NPCs
// continue using their original race art. Every direction shares the walk bob.
import {zoneInfo} from '/shared/map.js';
import {drawCharacter,FRAME_W,FRAME_H} from './art.js';
const profile=(kind,colors,trim,shade)=>({kind,colors,trim,shade});
const towns={
 emberhaven:profile('sailor',['#486c76','#a26348','#618274','#82644f'],'#e7d5ad','#314b52'),
 gullrock:profile('oilskin',['#c49a47','#a47b45','#5f8b89','#7b8265'],'#f0d89a','#625038'),
 verdant:profile('leaf',['#567243','#7e6741','#749251','#96724c'],'#bed384','#394e36'),
 sunstone:profile('wrap',['#d5ad6b','#a77d55','#b27d75','#b69e82'],'#f6e1a4','#704a37'),
 frostfall:profile('fur',['#577581','#6d566b','#876b52','#62746c'],'#d9e3db','#394c5b'),
 moonfen:profile('reed',['#596b6a','#72754b','#4a6c62','#756484'],'#c6c87b','#384b42'),
 highspire:profile('court',['#7d4650','#506a79','#597867','#8d7355'],'#e0c27c','#423b45'),
 juniper:profile('forester',['#537048','#785e41','#586d56','#72764b'],'#bec19a','#33473b'),
 lanternrest:profile('road',['#8a6644','#776452','#6f7667','#a17659'],'#dfc58b','#514a36'),
 lanternterrace:profile('wool',['#856455','#596d76','#737e5f','#78697e'],'#d2bea2','#493d44'),
 skywatch:profile('star',['#4b587f','#627391','#635b7f','#587981'],'#d7e5cb','#333d59'),
};
const biomes={coast:towns.emberhaven,jungle:towns.verdant,desert:towns.sunstone,snow:towns.frostfall,pine:towns.juniper,swamp:towns.moonfen,mediterranean:towns.lanternrest,cave:profile('miner',['#7f7764','#625d69','#5d726e','#74785b'],'#e0c17d','#403d3c')};
const hash=s=>{let n=2166136261;for(const c of s)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0};
export function regionalOutfit(zone,npc){
 const z=zoneInfo(zone);if(!z||!npc?.id)return null;
 const parent=z.parent&&zoneInfo(z.parent)||z,p=towns[parent.id]||biomes[parent.biome];if(!p)return null;
 const h=hash(npc.id),role=String(npc.role||'').toLowerCase();
 let style=p.kind;
 if(/blacksmith|smith|butcher/.test(role))style='apron';
 else if(/priest|cleric/.test(role))style='vestment';
 else if(/deckhand|fisher/.test(role))style='sailor';
 else if(/miner/.test(role))style='miner';
 else if(/porter/.test(role))style='road';
 return {style,color:p.colors[h%p.colors.length],trim:p.trim,shade:p.shade,variant:(h>>>8)%3};
}
export function paintRegionalOutfit(c,outfit,race,dir,step,ox=0,idle=false){
 if(!outfit)return;
 const b=idle?(step===1||step===2?1:0):step%2,up=dir==='up',side=dir==='side',shell=race.has.includes('x'),beard=race.has.includes('b');
 const {style,color,trim,shade,variant}=outfit;
 const p=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(ox+x,y-b,w,h)};
 // All gear stays on cloth and avoids masking iconic horns, ears, halos, or faces.
 if(style==='fur'||style==='wool'||style==='star'){
  if(!shell||!up){p(shade,7,18,18,6);p(color,8,18,16,5);p(trim,8,18,16,2);p(shade,9,23,14,2);
   if(style==='star'){p(trim,15,20,1,3);p(trim,14,21,3,1);p(trim,10,21,1,1);p(trim,20,22,1,1)}
   else{for(const x of [9,12,16,19,22])p(trim,x,19,1,1)}
  }
  if(!beard&&!up){p(shade,10,16,12,2);p(trim,10,16,12,1);p(color,side?9:18,19,3,5);p(trim,side?9:18,23,3,1)}
 }else if(style==='wrap'){
  // Rolled cloth headband, never over ears or facial features.
  if(variant!==2){p(shade,9,5,14,3);p(trim,9,5,14,2);p(color,side?10:12,7,side?3:8,1)}
  if(!shell||!up){p(shade,10,18,12,8);p(color,11,18,10,7);for(let j=0;j<5;j++)p(trim,10+j*2,18+j,2,1);p(shade,10,25,12,1)}
 }else if(style==='sailor'||style==='oilskin'){
  if(variant!==2){p(shade,9,4,14,4);p(style==='oilskin'?color:trim,10,3,12,3);p(trim,9,6,14,1);if(style==='oilskin')p(shade,7,7,18,1)}
  if(!shell||!up){p(trim,10,19,12,1);p(trim,10,22,12,1);p(shade,10,25,12,2);p(trim,side?19:15,25,3,1)}
 }else if(style==='leaf'||style==='reed'||style==='forester'){
  if(!shell||!up){p(shade,8,18,16,7);p(color,9,18,14,6);
   for(let j=0;j<5;j++){const x=up?8+j*3:10+j*2;p(trim,x,18+j%2*2,2,2);p(shade,x,20+j%2*2,1,2)}
   p(trim,up?14:side?11:19,23,3,1);p(color,7,19,3,5);p(color,22,19,3,5)}
  if(style==='forester'&&variant===1){p(shade,9,5,14,2);p(trim,13,5,2,1)}
 }else if(style==='court'||style==='vestment'){
  if(!shell||!up){p(shade,9,17,14,10);p(color,10,18,12,7);p(trim,10,18,12,1);p(trim,12,19,1,6);p(trim,19,19,1,6);p(trim,15,21,2,2);p(trim,15,25,2,1)}
 }else if(style==='apron'){
  if(!up){p(shade,11,17,10,10);p('#966e4d',12,19,8,7);p('#ccaa72',12,19,8,1);p(shade,13,23,4,2);p(trim,17,25,2,1)}
  else if(!shell){p(shade,11,19,10,1);p(shade,12,22,8,1);p(trim,15,22,2,2)}
 }else if(style==='miner'||style==='road'){
  if(style==='miner'&&!beard&&variant!==2){p(shade,9,5,14,3);p(trim,10,4,12,3);p('#f9e0a0',side?19:14,5,3,2)}
  if(!shell||!up){for(let j=0;j<7;j++)p(shade,10+(up?6-j:j),18+j,3,1);p(trim,up?15:17,23,2,1);p(shade,up?11:side?8:20,23,5,4);p(trim,up?12:side?9:21,23,3,1)}
 }
}
export function createRegionalNpcTexture(textures,key,race,outfit){
 if(!outfit||!textures?.createCanvas)return null;
 if(textures.exists(key))return key;
 const t=textures.createCanvas(key,FRAME_W*24,FRAME_H),c=t.getContext(),local={...race,shirt:outfit.color};
 ['down','up','side'].forEach((dir,j)=>{for(let i=0;i<4;i++){
  let k=j*4+i;drawCharacter(c,local,dir,i,k*FRAME_W);paintRegionalOutfit(c,outfit,race,dir,i,k*FRAME_W);t.add(dir+i,0,k*FRAME_W,0,FRAME_W,FRAME_H);
  k=12+j*4+i;drawCharacter(c,local,dir,i,k*FRAME_W,true);paintRegionalOutfit(c,outfit,race,dir,i,k*FRAME_W,true);t.add(dir+'Idle'+i,0,k*FRAME_W,0,FRAME_W,FRAME_H);
 }});
 t.refresh();return key;
}
