import {paintAmbientWildlife} from './wildlife-art.js';
// A pet's own seeded timing avoids every animal in town blinking/wagging
// or moving its feet in unison. Reduced motion is completely static.
export function companionAnimationFrame(id,time,walking,reduced=false){
 if(reduced)return 0;
 const seed=Array.from(String(id)).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,0);
 return Math.floor(Math.max(0,time)/(walking?115:440))+(seed%24);
}
// Rest starts only after the companion AND its owner have actually paused.
// The caller resets the timer on follow motion, praise or reduced motion.
export function companionRestState(since,time,eligible){
 if(!eligible||!Number.isFinite(time))return {since:null,ready:false};
 const start=Number.isFinite(since)&&since<=time?since:time;
 return {since:start,ready:time-start>=1750};
}
// The art's full standing silhouette, measured from the feet. One label per
// owned animal/team, never over each individual sled dog.
export function companionNameGeometry(species){return species==='husky'?{top:20,halfWidth:31}:species==='camel'?{top:37,halfWidth:22}:species==='horse'||species==='mule'?{top:35,halfWidth:23}:species==='wolf'?{top:25,halfWidth:23}:{top:20,halfWidth:21}}
// Tiny original pixel-art livestock; feet positioned at 0,0.
export function paintCompanion(g,species,walking=false,frame=0,tamed=false,facing='right',reduced=false,praised=false,resting=false,restProgress=1){
 const rect=(color,x,y,w,h)=>{g.fillStyle(color,1);g.fillRect(facing==='left'?-x-w:x,y,w,h)};
 if(reduced)frame=0;
 if(species==='fox'||species==='wolf'){paintAmbientWildlife(g,{kind:species,facing,frame,hideShadow:tamed,moving:walking,idleFrame:frame%4},reduced);if(tamed)rect(0xd1ad64,2,species==='wolf'?-10:-7,2,4);return}
 if(species!=='husky'){g.fillStyle(0x142620,.32);g.fillEllipse(0,0,36,7)}
 if(species==='husky'){
  const bounce=reduced?0:walking?[0,1,0,-1][frame%4]:frame%6===2?1:0;
  rect(0x765438,-17,-2,20,3);rect(0x9e7951,-15,-5,17,3);rect(0x5a4130,-14,-11+bounce,14,6);rect(0xb99359,-12,-15+bounce,12,6);
  for(const [index,x] of [5,18].entries()){
   // The two dogs have staggered trotting cycles and independent idle
   // behaviors. A sniff, blink and ear twitch occasionally interrupt a wag.
   const cycle=(frame+index*2)%4,step=walking?[0,2,0,-2][cycle]:0,idle=(frame+index*7)%24;
   if(resting&&tamed&&!walking&&!reduced&&!praised){
    // A team does not settle into two identical poses. One dog lies
    // with tucked paws while its partner sits alert with a curled tail.
    const breathe=(frame+index*2)%5===2?1:0;
    if(index===0){
     rect(0x657681,x-8,-5,5,3);rect(0xa1adb4,x-9,-6,2,2);
     rect(0x647381,x-4,-7-breathe,12,6+breathe);rect(0xcdd7d8,x-2,-2,3,2);
     rect(0xcdd7d8,x+5,-2,5,2);rect(0xd9e5e6,x+3,-10,6,7);
     rect(0x4a535b,x+4,-14,3,5);rect(0x4a535b,x+9,-13,2,4);
     rect(0xd9e5e6,x+8,-7,3,3);rect(0x222b36,x+10,-7,1,2);
     rect(0x222b36,x+7,-8,2,frame%6===4?1:2);rect(0x9a7648,x-8,-5,3,2);
    }else{
     rect(0x657681,x-8,-4,6,3);rect(0xa1adb4,x-9,-7,3,5);
     rect(0x647381,x-4,-10-breathe,9,9+breathe);rect(0x71838d,x-4,-5,6,4);
     rect(0xd9e5e6,x+2,-12,6,9);rect(0xcdd7d8,x+1,-3,2,3);rect(0xcdd7d8,x+5,-4,2,4);
     rect(0xd9e5e6,x+2,-15,6,6);rect(0x4a535b,x+3,-19,3,5);rect(0x4a535b,x+8,-18,2,4);
     rect(0xd9e5e6,x+7,-11,3,3);rect(0x222b36,x+9,-11,1,2);rect(0x222b36,x+6,-13,2,frame%7===2?1:2);
     rect(0x9a7648,x-7,-5,4,2);
    }
    continue
   }
   const bob=walking&&!reduced?[0,1,0,-1][cycle]:bounce;
   const sniff=!walking&&!reduced&&idle>=9&&idle<=11?3:0,tail=reduced?0:(frame+index*2)%4,ear=!walking&&!reduced&&(praised?frame%4===1:idle===17)?1:0;
   rect(0x657681,x-8,-11-(tail%2),5,3);rect(0xa1adb4,x-9,-12-(tail%3),2,3);
   rect(0x647381,x-4,-12+bob,12,8);rect(0xd9e5e6,x+3,-12+bob+sniff,6,7);
   rect(0xd9e5e6,x+8,-9+bob+sniff,3,3);rect(0x222b36,x+10,-9+bob+sniff,1,2);
   rect(0x4a535b,x+4,-17+bob+sniff+ear,3,5);rect(0x4a535b,x+9,-16+bob+sniff-ear,2,4);
   rect(0x222b36,x+8,-10+bob+sniff,2,!walking&&!reduced&&idle===20?1:2);
   rect(0x899ca4,x-4+step,-5,2,5);rect(0xcdd7d8,x-1-step,-5,2,5);rect(0x899ca4,x+4-step,-5,2,5);rect(0xcdd7d8,x+7+step,-5,2,5);
   rect(0x9a7648,x-8,-8,4,2);
  }
  return
 }
 const camel=species==='camel',mule=species==='mule',fur=camel?0xc19455:mule?0x88776c:0x985c3c,light=camel?0xe3b97a:mule?0xb6a79a:0xb77c51,dark=camel?0x805d3d:0x4e382e;
 // Large animals settle in their own way. Camel knees fold slowly;
 // horses and mules ease their long neck down for a quiet graze/sniff.
 const settle=tamed&&!walking&&!reduced&&!praised&&resting?Math.max(0,Math.min(1,Number(restProgress)||0)):0;
 if(camel&&settle>0){
  const drop=Math.round(9*settle),breathe=frame%5===2?1:0,knee=Math.round(6*settle);
  for(const [x,direction] of [[-12,1],[10,-1]]){
   const h=Math.max(3,11-drop);
   rect(dark,x,-h,3,h);rect(dark,x-2*direction,-3,knee+3,3);rect(fur,x+direction*2,-Math.max(3,h+1),3,Math.max(3,h+1));
  }
  rect(dark,-19,-23+drop,4,Math.max(3,8-drop/2));rect(dark,-20,-12+drop,4,4);
  rect(fur,-15,-22+drop,31,13);rect(light,-13,-21+drop+breathe,25,3);
  rect(fur,-9,-30+drop,12,10);rect(light,-6,-29+drop,8,4);
  // Relaxed long neck, angled head and occasional ear twitch.
  rect(fur,10,-31+drop,6,17);rect(light,12,-33+drop,10,7);rect(dark,14,-35+drop+(frame%7===0?1:0),3,3);
  rect(dark,19,-29+drop,2,2);rect(light,20,-28+drop,4,3);
  rect(0x68513e,-7,-25+drop,15,4);rect(0x8c4e37,-6,-22+drop,13,8);
  rect(0xd0aa6c,-7,-18+drop,2,8);rect(0xd0aa6c,5,-18+drop,2,8);
  for(const [x,direction] of [[-10,-1],[6,1]]){
   const h=Math.max(2,10-drop);
   rect(fur,x,-h-1,3,h+1);rect(light,x-2,-3,knee+4,2);rect(dark,x+knee*direction,-2,3,2)
  }
  return
 }
 const gait=walking&&!reduced?[0,2,0,-2][frame%4]:0,idle=frame%24,head=walking&&!reduced?[0,1,0,-1][frame%4]:!reduced&&(praised?frame%4===1||frame%4===2:idle>=8&&idle<=10)?2:0;
 const ear=!walking&&!reduced&&idle===16?1:0,tail=reduced?0:walking?frame%3-1:praised?frame%3-1:idle===3||idle===4?2:0;
 // Slightly articulated far and near hooves preserve the standing ground
 // line and never speed up merely because the player changes facing.
 for(const [x,sign] of [[-12,1],[10,-1]]){const lift=Math.max(0,gait*sign);rect(dark,x+gait*sign,-10,3,9-lift);rect(dark,x+gait*sign,-2-lift,3,2)}
 rect(fur,-15,-22,31,13);rect(light,-13,-21,25,4);
 rect(dark,-19,-23,4,8);rect(dark,-19-tail,-17,4,6);
 if(camel){rect(fur,-9,-30,12,10);rect(light,-6,-29,8,4);rect(fur,10,-33+head,6,18-head);rect(light,11,-35+head,9,6);rect(dark,14,-36+head+ear,3,3);rect(dark,17,-32+head,2,2)}
 else if(settle>.15){
  // Neck lowers as a single articulated silhouette. The body, saddle
  // and all four feet remain planted; only neck/head/ear/chew move.
  const bend=Math.round(18*settle),reach=Math.round(7*settle),jaw=frame%4===2?1:0;
  const hx=11+reach,hy=-31+bend;
  rect(fur,7,-25,8,12);rect(dark,8,-26,3,11);
  for(let i=0;i<5;i++){const t=i/4,x=10+Math.round(t*reach),y=-26+Math.round(t*(bend-5));rect(fur,x,y,7,8);rect(dark,x,y,2,7)}
  rect(light,hx,hy,10,7);rect(dark,hx+3,hy-(mule?6:3)+ear,2,mule?7:4);rect(dark,hx+7,hy-(mule?6:3)-ear,2,mule?7:4);
  rect(dark,hx+7,hy+3,2,2);rect(light,hx+8,hy+5+jaw,4,3);rect(dark,hx+10,hy+7+jaw,2,1);
 }
 else{rect(fur,7,-31+head,8,15-head);rect(light,11,-31+head,11,8);rect(dark,11,-34+head+ear,3,mule?7:4);rect(dark,16,-34+head-ear,3,mule?7:4);rect(dark,7,-31+head,4,13-head);rect(dark,18,-28+head,2,2)}
 rect(0x68513e,-7,-25,15,4);rect(0x8c4e37,-6,-22,13,8);rect(0xd0aa6c,-7,-18,2,9);rect(0xd0aa6c,5,-18,2,9);
 for(const [x,sign] of [[-10,-1],[6,1]]){const lift=Math.max(0,gait*sign);rect(fur,x+gait*sign,-11,3,11-lift);rect(dark,x+gait*sign,-2-lift,3,2)}
}
export function paintHandler(g){
 const r=(c,x,y,w,h)=>{g.fillStyle(c,1);g.fillRect(x,y,w,h)};
 r(0x27392e,-4,-7,8,7);r(0x7b5936,-5,-18,10,12);r(0xb99862,-4,-27,8,9);r(0x47413a,-6,-30,12,5);r(0x47413a,-8,-26,16,2);r(0x2c332c,-4,-24,2,2);r(0x2c332c,2,-24,2,2);r(0xe0b273,-7,-17,2,8);r(0xe0b273,5,-17,2,8)
}

// A short, quiet gesture above the animal's shoulder stays separate from
// the static name tag. No sound, flashing, camera motion, or gameplay change.
export function companionPraiseAge(data,now,zone,id,ownerId){
 if(!data||data.zone!==zone||data.id!==id||data.ownerId!==ownerId||!Number.isFinite(data.at)||!Number.isFinite(data.until)||data.until-data.at!==2400||!Number.isFinite(now)||now<data.at||now>=data.until)return null;
 return now-data.at;
}
export function paintCompanionPraise(g,species,age,facing='right',reduced=false){
 if(!Number.isFinite(age)||age<0||age>=2400)return;
 const top=companionNameGeometry(species).top,flip=facing==='left'?-1:1;
 for(let i=0;i<(reduced?1:3);i++){
  const q=reduced?.3:(age-i*290)/1350;if(q<0||q>=1)continue;
  const x=Math.round(flip*(13+i*6+Math.sin(q*Math.PI)*4)),y=Math.round(-top+3-(reduced?0:q*17)-i*2),a=reduced?.88:Math.min(1,q*8,(1-q)*5);
  g.fillStyle(0x6d394b,a);g.fillRect(x-3,y-2,2,2);g.fillRect(x+1,y-2,2,2);g.fillRect(x-4,y,8,2);g.fillRect(x-3,y+2,6,1);g.fillRect(x-2,y+3,4,1);g.fillRect(x-1,y+4,2,1);
  g.fillStyle(0xe9a2b1,a);g.fillRect(x-3,y,6,1);g.fillRect(x-2,y+1,4,1);g.fillRect(x-1,y+2,2,1);
 }
}
