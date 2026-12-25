import {canWalkZone,customNpcPosition} from '/shared/campaign-world.js';
import {customResidentPosition} from '/shared/campaign-world-session.js';
import {RACES} from '/shared/races.js';
import {drawCharacter,drawEquipment,drawTree,paintCampaignStructure,FRAME_W,FRAME_H} from './art.js';
export const WORLD_W=640,WORLD_H=440;
const W=WORLD_W,H=WORLD_H;
const colors={
 coast:['#487e61','#3e7259','#76a778','#cfb682','#11656e','#5dada5'],
 mediterranean:['#668b4d','#547940','#91a85e','#cfb47c','#3c8079','#74b6a1'],
 jungle:['#275f4a','#214f3e','#477d4e','#aa915f','#20636b','#63a79c'],
 pine:['#476b51','#36583f','#678568','#b49e77','#355b6f','#6f9da0'],
 snow:['#b0c5c5','#93afba','#d6e4dd','#a9aab0','#497384','#98c2c4'],
 swamp:['#476449','#3a5340','#768349','#a38e63','#365952','#789183'],
 desert:['#c3a06b','#ac8a5b','#ddc48b','#e0b984','#438082','#8dc2b5'],
 dungeon:['#42494a','#303a3c','#58625f','#77736a','#2a4f5a','#5d9593'],
 city:['#7f8676','#686f64','#a0a58f','#bba98a','#306f79','#6ba8a4']};
const fill=(c,col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))};
function rng(seed){let a=seed|0;return()=>{a=(Math.imul(a,1664525)+1013904223)|0;return(a>>>0)/4294967296}}
function badge(c,text,x,y,color='#f8e4b4',size=10){if(!text)return;c.font=size+'px Pixelify,monospace';c.textAlign='center';c.textBaseline='middle';const width=Math.min(W-12,c.measureText(text).width+12),px=Math.max(width/2+2,Math.min(W-width/2-2,x)),py=Math.max(10,y);c.fillStyle='#172a25e8';c.fillRect(Math.round(px-width/2),Math.round(py-7),Math.ceil(width),14);c.fillStyle=color;c.fillText(text,px,py,width-6)}
const point=(x,y)=>({x,y});
const toPixel=p=>({x:p.x*W,y:p.y*H});
function linePath(c,pts,color,width){if(pts.length<2)return;c.beginPath();c.moveTo(pts[0].x*W,pts[0].y*H);for(const p of pts.slice(1))c.lineTo(p.x*W,p.y*H);c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke()}
// A coarse visual path graph; road decorations stay on actual walkable ground.
function road(z,goal){
 const cols=40,rows=28,n=cols*rows,pt=i=>point((i%cols+.5)/cols,(Math.floor(i/cols)+.5)/rows);
 const free=new Set(Array.from({length:n},(_,i)=>i).filter(i=>canWalkZone(z,pt(i).x,pt(i).y,.023)));
 const closest=p=>[...free].reduce((a,i)=>a===null||Math.hypot(pt(i).x-p.x,pt(i).y-p.y)<Math.hypot(pt(a).x-p.x,pt(a).y-p.y)?i:a,null);
 const start=closest(z.spawn),end=closest(goal);if(start===null||end===null)return [];
 const q=[start],prev=new Map([[start,null]]);for(let k=0;k<q.length;k++){const i=q[k];if(i===end)break;for(const j of [i%cols?i-1:-1,i%cols<cols-1?i+1:-1,i-cols,i+cols])if(free.has(j)&&!prev.has(j)){prev.set(j,i);q.push(j)}}
 if(!prev.has(end))return [];const result=[];for(let i=end;i!==null;i=prev.get(i))result.unshift(pt(i));return result
}
const structureSprites=new Map();
function building(c,b,z){
 const x=Math.round(b.x*W),y=Math.round(b.y*H),w=Math.round((b.x2-b.x)*W),h=Math.round((b.y2-b.y)*H),key=b.kind+':'+z.biome;
 if(!structureSprites.has(key)){const canvas=document.createElement('canvas');canvas.width=100;canvas.height=70;paintCampaignStructure(canvas.getContext('2d'),b.kind,z.biome);structureSprites.set(key,canvas)}
 c.imageSmoothingEnabled=false;c.drawImage(structureSprites.get(key),0,0,96,65,x,y,w,h);
 fill(c,'#182a2360',x+3,y+h,w,3);
}
function waterFeature(c,f,palette,r){
 const x=f.x*W,y=f.y*H,w=(f.x2-f.x)*W,h=(f.y2-f.y)*H,[grass,shade,light,path,water,foam]=palette;
 if(f.kind==='shore'){fill(c,'#d5bb88',x,y-12,w,14);for(let j=0;j<5;j++)fill(c,['#86aaa0','#599995','#3c8587','#287576','#236467'][j],x,y+h*j/5,w,h/5+1);for(let i=0;i<100;i++){const xx=x+r()*w,yy=y+r()*h;fill(c,r()<.4?'#92c9b4':'#4f9f9c',xx,yy,3+r()*8,1)}for(let i=0;i<w;i+=3)fill(c,'#f0dfae',i,y+Math.sin(i*.05)*1.5,3,2);return}
 fill(c,shade,x-5,y-4,w+10,h+8);fill(c,path,x-3,y-2,w+6,h+4);fill(c,water,x,y,w,h);fill(c,foam,x+2,y+2,w-4,2);
 for(let i=0;i<Math.min(120,w*h/40);i++){const xx=x+r()*w,yy=y+r()*h;fill(c,f.kind==='ice'?'#d6e8e2':foam,xx,yy,2+r()*8,1)}
 if(f.kind==='ice'){for(let i=0;i<7;i++){const xx=x+r()*w,yy=y+r()*h;fill(c,'#e4f1ea',xx,yy,5,1);fill(c,'#a0c4c6',xx+4,yy-2,1,4)}}
}
function landscapeFeature(c,f,z,r){
 const x=(f.x+f.x2)/2*W,y=f.y2*H,w=(f.x2-f.x)*W,h=(f.y2-f.y)*H;
 if(f.kind==='tree'){const species=z.biome==='coast'?'palm':z.biome==='snow'||z.biome==='pine'?'pine':z.biome==='jungle'?'jungle':z.biome==='swamp'?'willow':'oak';drawTree(c,x,y,species,Math.floor(r()*999999))}
 else if(f.kind==='rock'){fill(c,'#293b3066',x-w*.55,y-2,w*1.1,4);fill(c,'#777a68',x-w*.45,y-h*.65,w*.9,h*.65);fill(c,'#a2a38a',x-w*.3,y-h*.83,w*.6,h*.4);fill(c,'#4d6054',x+w*.15,y-h*.55,w*.3,h*.5);fill(c,'#c3bc9b',x-w*.26,y-h*.73,w*.36,2)}
 else if(f.kind==='planter'){fill(c,'#78694e',x-w/2,y-h,w,h);fill(c,'#304e3c',x-w/2+2,y-h+2,w-4,h-4);for(let j=0;j<5;j++){const xx=x-w/2+4+r()*(w-8),yy=y-4-r()*(h-8);fill(c,'#739e5a',xx,yy,2,4);fill(c,['#d8b969','#bd7f85','#e1c5a5'][j%3],xx-1,yy-1,3,2)}}
}

export function paintCustomTerrain(c,z,image){
 const palette=colors[z.biome]||colors.mediterranean,r=rng(z.seed||18),[grass,shade,light,path,water,foam]=palette;
 if(image){c.imageSmoothingEnabled=false;c.drawImage(image,0,0,W,H)}
 else{
  fill(c,grass,0,0,W,H);
  for(let i=0;i<6500;i++){const x=r()*W,y=r()*H,b=r()<.54?shade:light;c.globalAlpha=.14+r()*.36;fill(c,b,x,y,2+r()*5,1+r()*3)}
  c.globalAlpha=1;
  for(const b of z.blocks)if(['pool','shore','ice'].includes(b.kind)||!b.kind)waterFeature(c,b,palette,r)
  const roads=[...z.buildings.map(b=>b.door),...z.portals].map(g=>road(z,g)),town=!z.trail&&['coast','city','mediterranean','snow'].includes(z.biome);
  for(const pts of roads)linePath(c,pts,shade,town?20:14);
  for(const pts of roads)linePath(c,pts,path,town?16:10);
  for(const pts of roads)for(const p of pts){const x=p.x*W,y=p.y*H;if(town){fill(c,'#f4dfb647',x-3,y-3,6,4);fill(c,'#514e3d44',x-3,y+1,6,1)}else if(r()<.55)fill(c,'#f0d7a740',x-2,y,4,1)}
  // Irregular outer silhouettes frame the map without a uniform row of poles.
  if(!['dungeon','city','desert'].includes(z.biome)){const species=z.biome==='coast'?'palm':z.biome==='snow'||z.biome==='pine'?'pine':z.biome==='jungle'?'jungle':'oak';
   for(let i=0;i<14;i++){const x=14+i*47+r()*13,y=8+r()*17;drawTree(c,x,y,species,z.seed+i*17)}
   for(let i=0;i<9;i++){const y=47+i*45+r()*8;drawTree(c,i%2?W-2:2,y,species,z.seed+i*23)}
  }
  for(const f of z.blocks)if(['tree','rock','planter'].includes(f.kind))landscapeFeature(c,f,z,r);
  for(let i=0;i<130;i++){const px=r(),py=r();if(!canWalkZone(z,px,py)||Math.hypot(px-z.spawn.x,py-z.spawn.y)<.1)continue;const x=px*W,y=py*H;fill(c,shade,x,y,3,2);if(r()>.5)fill(c,light,x+1,y-1,1,2);if(r()>.83)fill(c,'#e2cf8a',x+2,y-1,1,1)}
  fill(c,'#132822',0,0,640,3);fill(c,'#132822',0,437,640,3);fill(c,'#132822',0,0,3,440);fill(c,'#132822',637,0,3,440);
 }
 for(let i=0;i<z.buildings.length;i++){const b=z.buildings[i];if(!image||b.generated)building(c,b,z);
  const d=toPixel(b.door);fill(c,'#182a23c0',d.x-8,d.y-4,16,8);fill(c,'#d4bb82',d.x-5,d.y-2,10,4);
  badge(c,b.name,(b.x+b.x2)/2*W,b.y*H-12)}
}
const roomPalette={shop:['#655744','#8d7253','#b49568'],inn:['#654b42','#926950','#c99b6c'],temple:['#5f6662','#92968a','#d4cdb0'],hall:['#554e47','#856d51','#bba17b'],study:['#514c4d','#75635a','#b59a78'],home:['#58493b','#86694d','#c19a6b']};
function furnish(c,f){
 const x=f.x*W,y=f.y*H,w=(f.x2-f.x)*W,h=(f.y2-f.y)*H;fill(c,'#1b211b80',x+3,y+5,w,h);fill(c,'#332f26',x,y,w,h);
 const wood='#926b45',edge='#c19a68',dark='#4e3c2a';
 if(f.kind==='bed'){fill(c,wood,x+2,y+2,w-4,h-4);fill(c,'#d4c4a2',x+3,y+3,w-6,h*.25);fill(c,'#6b8a7e',x+3,y+h*.3,w-6,h*.65);fill(c,'#9bb19a',x+5,y+h*.3,w-10,3)}
 else if(f.kind==='shelf'){fill(c,dark,x+2,y+2,w-4,h-4);for(let j=4;j<h-4;j+=10){fill(c,edge,x+3,y+j,w-6,2);for(let k=4;k<w-6;k+=7)fill(c,['#ad7459','#728b80','#d3b173','#766989'][(j+k)%4],x+k,y+j+3,5,5)}}
 else if(f.kind==='altar'){fill(c,'#b9b39d',x+1,y+1,w-2,h-2);fill(c,'#ded6b6',x+2,y+2,w-4,5);fill(c,'#807f76',x+5,y+h-7,w-10,4);for(const q of [x+7,x+w-10]){fill(c,'#f1db9c',q,y+4,3,7);fill(c,'#f4aa55',q+1,y+1,1,3)}}
 else {fill(c,wood,x+2,y+2,w-4,h-4);fill(c,edge,x+2,y+2,w-4,3);fill(c,dark,x+3,y+h-5,w-6,3);if(f.kind==='table'){fill(c,'#d6be91',x+w*.38,y+h*.3,w*.22,h*.32);fill(c,'#75533b',x+w*.46,y+h*.36,4,4)}else if(f.kind==='crate'){fill(c,edge,x+5,y+4,3,h-8);fill(c,edge,x+w-9,y+4,3,h-8)}}
}
export function paintCustomRoom(c,room){
 const [wall,floor,trim]=roomPalette[room.kind]||roomPalette.home;
 fill(c,'#192923',0,0,W,H);fill(c,wall,35,23,W-70,H-40);fill(c,'#302f2a',44,43,W-88,H-72);fill(c,floor,57,49,W-114,H-77);
 for(let y=49;y<H-26;y+=13){fill(c,'#352e2929',57,y,W-114,1);for(let x=58+(y%2)*26;x<W-57;x+=53)fill(c,'#3a322b34',x,y,1,12)}
 fill(c,trim,35,22,W-70,5);fill(c,trim,35,29,4,H-48);fill(c,trim,W-39,29,4,H-48);
 const windowColor=room.kind==='temple'?'#88b8bc':'#799890';for(const x of [105,269,435]){fill(c,'#282c29',x,28,70,20);fill(c,windowColor,x+4,29,62,15);fill(c,'#e2c688',x+32,29,3,15);if(room.kind==='temple'){fill(c,'#bb9276',x+4,36,62,2);fill(c,'#d4bc83',x+16,29,5,15);fill(c,'#9aa7c3',x+46,29,5,15)}}
 if(room.kind==='temple'){fill(c,'#804b47',W*.465,H*.27,W*.07,H*.5);fill(c,'#ba9362',W*.465+1,H*.27,2,H*.5);fill(c,'#ba9362',W*.535-2,H*.27,2,H*.5)}
 else {fill(c,'#504c5070',W*.37,H*.78,W*.26,H*.13);fill(c,'#b9a17470',W*.37+3,H*.78+2,W*.26-6,2)}
 for(const f of room.furniture)furnish(c,f);
 fill(c,'#202e25',W/2-34,H-32,68,30);fill(c,'#ac9465',W/2-30,H-26,60,6);badge(c,'Exit',W/2,H-15);
}
function sprite(c,a,time,who,serverTime){
 const x=Math.round(a.x*W),y=Math.round(a.y*H),dir=a.facing==='left'||a.facing==='right'?'side':a.facing||'down';
 const frame=Math.floor(time/(a.moving?125:500))%4;
 if(who&&!a.ghost&&Number(a.victoryAuraUntil)>serverTime){const t=time*.0025;c.save();c.beginPath();c.ellipse(x,y-2,17,5,0,0,Math.PI*2);c.fillStyle='#ffd16e22';c.fill();c.strokeStyle='#f8ce78cc';c.stroke();for(let i=0;i<5;i++){const q=t+i*Math.PI*2/5;c.globalAlpha=.55+.25*Math.sin(q);fill(c,'#ffde92',x+Math.cos(q)*15,y-5-(i*7+t*5)%31,2,2)}c.restore()}
 c.save();c.translate(x-16,y-34);if(a.facing==='left'){c.translate(FRAME_W,0);c.scale(-1,1)}if(a.ghost)c.globalAlpha=.45;drawCharacter(c,RACES[a.race]||RACES[0],dir,frame,0,!a.moving);if(a.equipment)drawEquipment(c,a.equipment,dir,frame,0,!a.moving);c.restore();
 if(who)badge(c,a.name,x,y-43,who==='self'?'#fbe9b5':'#d5e5cf',9);
}
export function renderCustomWorld(c,base,z,room,world,me,peers,time,imagesReady,reduced=false,claimed=[],serverTime=Date.now()){
 c.imageSmoothingEnabled=false;c.drawImage(base,0,0);
 if(!room&&!reduced){for(const f of z.blocks.filter(b=>['shore','pool','ice','water'].includes(b.kind)||z.mapId&&!b.kind)){const x=f.x*W,y=f.y*H,w=(f.x2-f.x)*W,h=(f.y2-f.y)*H;for(let i=0;i<Math.min(22,w*h/200);i++){c.globalAlpha=.18+.22*(Math.sin(time*.0017+i)+1)/2;fill(c,'#d0ead5',x+(i*29+time*.012)%w,y+5+(i*17)%Math.max(4,h-10),4+i%7,1);c.globalAlpha=1}}}
 if(!room){for(const p of z.portals){const {x,y}=toPixel(p);if(z.trail||world?.atlas){fill(c,'#49392c',x-1,y-15,3,15);fill(c,'#68573b',x-14,y-18,28,10);fill(c,'#cdb381',x-12,y-16,24,2);fill(c,'#e6cf90',x-8,y-13,16,2);badge(c,p.name,x,y-26);continue}const a=reduced?.7:.55+.26*Math.sin(time*.003+p.x*20);c.globalAlpha=a;fill(c,'#192d29',x-9,y-8,18,16);fill(c,'#d9bd75',x-7,y-8,14,2);fill(c,'#8ec5b3',x-5,y-6,10,12);fill(c,'#e5f2ce',x-2,y-5,4,10);c.globalAlpha=1;badge(c,'↗ '+p.name,x,y-16)}}
 for(const cache of (room?.caches||(!room?z.caches:[])||[])){const {x,y}=toPixel(cache),open=claimed.includes(cache.id);
  fill(c,'#1a271d78',x-8,y+5,16,4);fill(c,'#3c2d20',x-8,y-6,16,12);fill(c,'#946d3e',x-7,y-5,14,9);fill(c,open?'#402e20':'#c7a164',x-7,y-5,14,4);fill(c,'#59452e',x-7,y,14,2);fill(c,open?'#6c5435':'#e6ca87',x-1,y-1,3,4);
  if(!open&&!reduced&&Math.sin(time*.003+cache.x*18)>.75)fill(c,'#f4ddb7',x+5,y-8,2,2)
 }
 const actorTime=serverTime-260,occupants=room?[{...customResidentPosition(room,world,actorTime),race:2}]:z.npcs.map(n=>({...n,...customNpcPosition(n,world,actorTime)}));
 const actors=[...occupants.map(a=>({a,who:null})),...peers.map(a=>({a,who:'peer'})),{a:me,who:'self'}].sort((a,b)=>a.a.y-b.a.y);
 for(const {a,who} of actors)sprite(c,a,reduced?0:time,who,serverTime);
 if(!reduced){const rand=rng(z.seed+23);for(let i=0;i<(room?8:26);i++){const x=(rand()*W+Math.sin(time*.0007+i)*11),y=((rand()*H-time*.006+i*12)%H+H)%H;c.globalAlpha=.16+.38*(Math.sin(time*.002+i)+1)/2;fill(c,room?'#f3d495':'#e2d893',x,y,1+(i%3===0?1:0),1);c.globalAlpha=1}}
 if(!imagesReady){c.globalAlpha=.8;fill(c,'#182e27',W/2-125,18,250,30);c.globalAlpha=1;badge(c,'Loading map…',W/2,33)}
}
