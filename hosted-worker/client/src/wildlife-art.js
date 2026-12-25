// Original pixel silhouette for the woodland Easter egg.
export function paintBigfoot(g,p,reduced=false){
    const side=p.facing==='left'||p.facing==='right',flip=p.facing==='left',back=p.facing==='up',step=reduced?0:[-2,0,2,0][p.frame],box=(x,y,w,h,c,a=1)=>{g.fillStyle(c,a);g.fillRect(flip?-x-w:x,y,w,h)};
    box(-11,-2,24,4,0x14241d,.45);
    // Heavy shoulders, long swinging arms and a shaggy, broad-headed silhouette.
    box(-9,-15+step,7,15-step,0x332a22);box(2,-15-step,7,15+step,0x433126);
    box(-11,-3+step,10,4,0x2a2520);box(1,-3-step,10,4,0x302720);
    box(-13,-31,26,18,0x35291f);box(-10,-30,20,16,0x58412d);
    box(-16,-28+step,6,17,0x493428);box(10,-28-step,6,17,0x493428);
    box(-16,-13+step,6,5,0x332a21);box(10,-13-step,6,5,0x332a21);
    box(-8,-40,16,13,0x352b23);box(-10,-38,20,10,0x403126);box(-5,-41,10,3,0x49372c);
    for(const [x,y] of [[-10,-27],[-6,-20],[3,-26],[6,-17],[-3,-34],[2,-24]])box(x,y,2,6,0x6a5037,.8);
    if(!back){box(side?0:-6,-36,side?9:12,7,0x765a41);box(side?6:-4,-35,2,2,0xd0b077);if(!side)box(2,-35,2,2,0xd0b077);box(side?6:-1,-31,3,2,0x3b2c24)}
}

// Original tiny pixel silhouettes at map scale. The shadow stays on the
// terrain while hopping/wing frames animate above it.
export function paintAmbientWildlife(g,p,reduced=false){
 const flip=p.facing==='left',back=p.facing==='up',front=p.facing==='down',frame=reduced?0:p.frame%4;
 const rect=(x,y,w,h,c,a=1)=>{g.fillStyle(c,a);g.fillRect(flip?-x-w:x,y,w,h)};
 const idle=p.moving===false;
 const pose=idle&&!reduced?(p.idleFrame??0)%4:0,dip=[0,1,3,1][pose],twitch=pose===2?2:0;
 const hop=reduced||idle?0:[0,2,4,1][frame],step=reduced||idle?0:[0,1,2,1][frame];
 const head=(x,y,w,h,c,a=1)=>rect(x,y+dip,w,h,c,a);
 if(!p.hideShadow)rect(-6,-1,12,2,0x14241d,.35);
 const box=(x,y,w,h,c,a=1)=>rect(x,y-hop,w,h,c,a);
 switch(p.kind){
 case 'deer':
  rect(-12,-12,19,8,0x986341);rect(-9,-12,13,3,0xc49468);rect(3,-17+dip,5,9-dip,0x9e6f49);head(5,-19,8,5,0xb58052);head(10,-16,4,2,0xd9b98d);head(10,-18,1,1,0x302c25);
  rect(-12,-11,3,3,0xede2bd);rect(-9,-5,2,6-step,0x6c4630);rect(-3,-5,2,4+step,0x67462e);rect(4,-6,2,6-step,0x6c4630);rect(7,-5,2,4+step,0x67462e);
  head(5,-23,2,5,0x5b4332);head(3,-24,2,3,0x5b4332);head(7,-26,2,8,0x5b4332);head(10,-24,2,4,0x5b4332);break;
 case 'bear':
  rect(-13,-16,21,13,0x69432d);rect(-10,-18,15,14,0x855638);head(2,-17,12,10,0x73503a);head(4,-19,4,4,0x45352c);head(10,-19+twitch,4,4,0x45352c);
  head(8,-12,6,5,0xb88355);head(12,-11,3,2,0x302723);head(10,-15,2,pose===2?1:2,0x241f1d);
  rect(-11,-6,5,6-step,0x493629);rect(-5,-6,5,4+step,0x493629);rect(4,-6,5,6-step,0x493629);break;
 case 'wolf':
  rect(-11,-5-step-twitch,8,3,0x7a8078);rect(-7,-10,15,7,0x797f77);rect(-5,-11,10,3,0xa8b0a4);head(3,-14,7,7,0x929990);head(3,-17+twitch,3,4,0x606c64);head(8,-17,2,4,0x606c64);
  head(7,-9,6,3,0xbec4b6);head(11,-9,3,2,0x29342c);head(7,-12,2,1,0xf2c774);rect(-6,-4,2,4-step,0x48534a);rect(4,-4,2,2+step,0x48534a);break;
 case 'boar':
  rect(-12,-9,19,7,0x70523e);rect(-9,-12,14,5,0x70523e);rect(-8,-13,11,3,0x513b2f);head(6,-10,6,7,0xa47252);head(10,-7,4,3,0xa98070);rect(11,-3+Math.min(dip,1),2,3-Math.min(dip,1),0xf3dfb1);head(7,-9,1,1,0x30281f);rect(-8,-3,3,3-step,0x4a382b);rect(4,-3,3,1+step,0x4a382b);break;
 case 'fox':
  rect(-8,-5-step-twitch,6,3,0x9b502a);rect(-11,-7-step-twitch,5,4,0xc37037);rect(-11,-7-step-twitch,2,3,0xf4d5a0);
  rect(-5,-8,10,6,0xb86230);head(2,-9,5,5,0xda8b43);head(3,-11+twitch,2,3,0x723d26);head(6,-10,2,2,0x9b512c);head(6,-6,3,2,0xf5d5a9);head(7,-6,2,1,0x2b211a);head(5,-8,1,1,0x252425);
  rect(-4,-3,2,3-step,0x4e3727);rect(2,-3,2,1+step,0x4e3727);break;
 case 'ibex':
  rect(-10,-11,17,8,0x967f6c);rect(-8,-13,13,4,0xb7a18b);rect(4,-17+dip,5,10-dip,0xb4a28b);head(6,-18,6,5,0xb59e85);head(10,-15,3,3,0xe2d5be);head(10,-17,1,1,0x342e26);
  rect(-9,-4,2,4+step,0x64584c);rect(-4,-4,2,4-step,0x64584c);rect(4,-4,2,4+step,0x64584c);rect(7,-4,2,4-step,0x64584c);
  // Swept, ridged horns curve backwards rather than deer antlers.
  head(6,-22,2,5,0x514b42);head(3,-25,4,4,0x71675a);head(-1,-26,4,2,0x514b42);head(-3,-24,3,2,0x514b42);head(8,-21,1,4,0x554c43);rect(-12,-11,3,3,0xddd5c0);break;
 case 'fennec':
  rect(-9,-6-step,7,3,0xc8a275);rect(-10,-7-step,3,3,0x9b7255);rect(-4,-8,11,6,0xdbb983);rect(3,-10,6,5,0xe9cfa2);
  rect(3,-17+twitch,3,8-twitch,0xc4a27b);rect(7,-17,3,8,0xd6b48c);rect(4,-15+twitch,1,4-twitch,0xa87f6d);rect(8,-15,1,4,0xac8068);
  rect(7,-7,4,2,0xf4e0bb);rect(10,-6,1,1,0x352c26);rect(7,-9,1,1,0x352c26);rect(-3,-3,2,3-step,0x92704f);rect(4,-3,2,1+step,0x92704f);break;
 case 'squirrel':
  box(-5,-6,8,6,0xa07a50);box(1,-9,4,5,0xc49461);box(1,-12+twitch,2,3-twitch,0x845c3f);box(4,-11,2,3,0xb18b63);
  box(-8,-11-step-twitch,6,9+twitch,0x886145);box(-11,-14-step-twitch,6,6,0xb3895c);box(-12,-13-step-twitch,2,4,0xc79e70);box(4,-7,1,1,0x302822);box(-3,-1,5,1,0x816043);break;
 case 'toucan':{
  const wing=idle?1:[-1,-6,-2,1][frame],perch=idle?1:0;
  rect(-5,-9+perch,9,7,0x253a39);head(-2,-12+perch,6,5,0x32413f);head(1,-11+perch,4,4,0xffe5ab);
  head(4,-11+perch,7,3,0xe8a331);head(9,-10+perch,4,2,0xd67834);head(3,-11+perch,1,1,0x202c2a);rect(-8,-8+perch,4,2,0x252e31);rect(-5,-7+wing+perch,5,Math.max(2,3-wing),0x415e54);if(idle){rect(-2,-2,1,2,0xc5a367);rect(1,-2,1,2,0xc5a367)}break;
 }
 case 'otter':
  rect(-11,-5-twitch,7,3,0x71533e);rect(-6,-8,13,6,0x87694d);head(4,-10,7,6,0xa48a6b);head(8,-6,5,3,0xc8ad88);head(11,-6,2,1,0x382e28);head(9,-9,1,1,0x382e28);head(5,-11,2,2,0x5e4b3d);rect(-6,-3,2,3-step,0x5d493a);rect(4,-3,2,1+step,0x5d493a);break;
 case 'ermine':
  rect(-11,-5-step-twitch,7,2,0xbfc7c2);rect(-11,-5-step-twitch,2,2,0x514c47);rect(-6,-7,13,5,0xdce4db);head(4,-10,6,6,0xeceee1);head(5,-12,2,3,0xd1d8ce);head(8,-12,2,3,0xd1d8ce);head(10,-6,3,2,0xf3e8da);head(11,-6,1,1,0x35312f);head(9,-9,1,1,0x383739);
  rect(-4,-3,2,3-step,0xb3c0b6);rect(4,-3,2,1+step,0xb3c0b6);break;
 case 'rabbit':case 'snowhare':{
  const snow=p.kind==='snowhare',fur=snow?0xe7e3d4:0xa08a70,shade=snow?0xb7c2bf:0x725d4c;
  box(-6,-6,8,6,fur);box(0,-8,5,6,fur);box(1,-13+twitch,2,5-twitch,shade);box(3,-12-(pose===1?1:0),2,4+(pose===1?1:0),fur);box(-8,-5,3,3,0xe4dacc);box(-3,-2,5,2,shade);box(4,-6,1,1,0x231f20);break;
 }
 case 'lizard':
  rect(-7,-3-step,6,2,0x947c48);rect(-10,-4-step,3,1,0x756038);rect(-2,-5,7,4,0x868c4e);rect(3,-6+(pose===2?1:0),4,3,0xa8a15a);rect(5,-5+(pose===2?1:0),1,1,0x27251b);rect(-2,-1,2,1,0x635630);rect(3,-2,1,2,0x635630);break;
 case 'frog':
  box(-5,-5,9,5,0x53864e);box(-3,-6,6,4,0x75a559);box(-4,-7,2,2,0x9fb761);box(2,-7,2,2,0x9fb761);if(pose!==2){box(-3,-6,1,1,0x263722);box(3,-6,1,1,0x263722);}box(-6,-2,3,2,0x345b3d);box(3,-2,3,2,0x345b3d);break;
 case 'bird': {
  const wing=idle?0:[-3,-7,-2,0][frame],perch=idle?3:0;
  rect(-4,-8+perch,8,4,0x32767b);head(-1,-10+perch,5,4,0x6aa594);head(3,-9+perch,2,2,0xf4b95d);head(2,-9+perch,1,1,0x252b28);rect(-7,-7+perch,4,2,0x244c55);rect(-3,-7+wing+perch,5,Math.max(2,2-wing),0x40878b);if(idle){rect(-1,-2,1,2,0xd6aa66);rect(2,-2,1,2,0xd6aa66)}break;
 }
 }
 // Give directly approaching/receding small creatures a pair of eyes where
 // appropriate, without changing their path or introducing name tags.
 if(front&&p.kind==='fox')rect(-1,-7,1,1,0x252425);
 if(back&&p.kind==='bird')head(-2,-10+(idle?3:0),3,2,0x2d6665);
}
