// Civilian routines are visual only: the same synchronized NPC movement,
// collision, dialogue and bigot-tax authority remain untouched.
import {zoneInfo} from '/shared/map.js';
const hash=s=>{let n=2166136261;for(const c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0};
const travel={coast:'rope',jungle:'herbs',desert:'parcel',snow:'lantern',pine:'satchel',swamp:'lantern',mediterranean:'satchel',cave:'lantern'};
export function residentVignette(zone,npc){
 if(!npc?.id)return null;
 const z=zoneInfo(zone),parent=z?.parent?zoneInfo(z.parent)||z:z;if(!parent)return null;
 const role=String(npc.role||'').toLowerCase(),h=hash(npc.id);
 let style=null,carry=false;
 if(/smith|armorer|metalworker/.test(role))style='hammer';
 else if(/butcher/.test(role))style='parcel';
 else if(/miner/.test(role)){style='lantern';carry=true}
 else if(/fisher|fishmonger|deckhand/.test(role)){style='rope';carry=true}
 else if(/innkeeper|tavern/.test(role))style='tankard';
 else if(/herbalist|apothecary|healer/.test(role)){style='herbs';carry=!npc.resident}
 else if(/priest|cleric/.test(role))style='candle';
 else if(/archivist|scholar|scribe/.test(role))style='folio';
 else if(/merchant|craftsperson/.test(role)){style=role==='craftsperson'?'hammer':'parcel';carry=style==='parcel'&&!npc.resident}
 else if(/porter/.test(role)){style='crate';carry=true}
 else if(/scout|warden|surveyor/.test(role)){style='folio';carry=true}
 else if(/traveler|wanderer/.test(role)){style=travel[parent.biome]||'satchel';carry=true}
 else if(h%4===0&&!npc.resident){style=travel[parent.biome]||'satchel';carry=true}
 return style?{style,carry,seed:h,period:6500+h%4200}:null;
}
// A short, synchronized activity only while stationary. Walking residents
// retain small carrying props; frightened residents never show a routine.
export function vignetteFrame(v,now,{moving=false,afraid=false,reduced=false}={}){
 if(!v||afraid)return null;
 if(moving)return v.carry?{style:v.style,frame:0,moving:true,active:false}:null;
 if(reduced)return {style:v.style,frame:0,moving:false,active:false};
 const t=((now+v.seed%v.period)%v.period+v.period)%v.period;
 if(v.carry)return {style:v.style,frame:Math.floor(t/180)%4,moving:false,active:t<1600};
 if(t>=1800)return null;
 return {style:v.style,frame:Math.floor(t/180)%4,moving:false,active:true};
}
export function paintResidentVignette(g,cue,{dir='down',flip=false,bob=0}={}){
 if(!cue)return;
 const side=dir==='side',sign=side&&flip?-1:1,frame=cue.frame;
 // Coordinates relative to sprite feet. The item rests beside the natural
 // hand, changing with the same pixel bob as the original 32x36 race sheet.
 const anchor=side?8:9;
 const p=(color,x,y,w,h,a=1)=>{const px=sign>0?anchor+x:-anchor-x-w;g.fillStyle(color,a);g.fillRect(px,y-bob,w,h)};
 const shade=0x29362d,wood=0x8c6843,cream=0xe7cf94;
 switch(cue.style){
  case 'hammer':{
   // A smith taps the hammer and tosses a few tiny sparks; no noise spam.
   const rise=cue.active&&(frame===1||frame===2)?7:0;p(shade,2,-17-rise,2,10);p(wood,2,-16-rise,1,9);
   p(0x43545b,0,-18-rise,7,4);p(0xa5b5b3,1,-18-rise,6,2);
   if(cue.active&&frame===3){p(0xffd17d,7,-10,2,1);p(0xffb662,9,-14,1,2);p(0xf1e0b8,5,-16,1,1)}
   break
  }
  case 'tankard':{
   const lift=cue.active&&frame===2?4:0;p(shade,1,-15-lift,6,7);p(wood,2,-14-lift,4,5);p(cream,2,-15-lift,4,1);
   p(0xbd9b67,6,-13-lift,2,3);p(shade,6,-12-lift,1,1);if(cue.active&&frame===1)p(0xe9dfb9,3,-16,3,2);
   break
  }
  case 'herbs':{
   p(0x3d6344,2,-15,2,8);p(0x8cab64,0,-17,4,3);p(0x5f965e,3,-19,3,5);p(0xa0bc6d,5,-16,2,3);p(cream,2,-10,3,1);
   if(cue.active&&frame===2)p(0xb6cd84,5,-19,1,2);break
  }
  case 'folio':{
   const open=cue.active&&frame>=1; p(shade,0,-15,open?8:6,6);p(0x9a6b4d,1,-14,open?6:4,4);
   p(cream,1,-15,open?6:4,2);if(open){p(0xf1dfb2,1,-12,6,2);p(0xaa976d,4,-13,1,4)}break
  }
  case 'lantern':case 'candle':{
   const lift=cue.active&&frame===2?3:0;p(shade,3,-17-lift,1,4);p(cue.style==='lantern'?0x725c43:0xe4c995,1,-14-lift,6,7);
   p(0xe8b65b,2,-13-lift,4,5);p(0xffe6a1,3,-12-lift,2,3);p(shade,1,-8-lift,6,1);
   if(cue.active){p(0xffd584,2,-16-lift-(frame%2),3,2,.7);p(0xffcf75,-1,-15-lift,9,8,.12)}
   break
  }
  case 'rope':{
   p(shade,0,-14,7,7);p(0xb79564,1,-14,5,6);p(0x694d37,2,-12,3,2);p(cream,1,-13,5,1);p(0xa07a50,5,-9,3,2);
   if(cue.active&&frame===2)p(cream,7,-10,2,2);break
  }
  case 'crate':{
   p(shade,-1,-17,10,10);p(0xa67d4d,0,-16,8,8);p(cream,0,-16,8,1);p(0x72553c,0,-13,8,1);p(wood,2,-15,1,7);p(cream,6,-15,1,7);break
  }
  case 'parcel':{
   p(shade,0,-15,8,8);p(0xb59b75,1,-14,6,6);p(0xe3c695,1,-14,6,2);p(wood,3,-14,2,6);p(wood,1,-11,6,1);break
  }
  case 'satchel':{
   p(shade,0,-16,6,9);p(wood,1,-15,5,7);p(0xb99760,1,-15,5,3);p(cream,3,-11,2,1);break
  }
 }
}
