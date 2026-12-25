// Original, tiny pixel silhouettes for encounter tokens. All dimensions 32×36.
const palette={
 scout:['#6d8d53','#b8a775','#2f4a3b','humanoid'],brute:['#976a56','#d5a47e','#513f37','humanoid'],guardian:['#818f87','#d1cec0','#4b5e59','golem'],mystic:['#655483','#d8a1d5','#382b53','spirit'],beast:['#856b4c','#d7bb84','#514333','wolf'],
 deer:['#9a6845','#d6b08c','#5e4430','deer'],bear:['#795137','#bd8b5c','#46342a','bear'],bird:['#3f8a87','#95cfbd','#284e52','bird'],fox:['#c36b38','#f3d3ad','#723c28','fox'],hare:['#a7957c','#e0d1b5','#68584b','hare'],lizard:['#74894a','#b3c477','#4c653d','lizard'],frog:['#5c9552','#a4c770','#365b3a','frog'],wolf:['#87938e','#d1d7c6','#43534d','wolf'],boar:['#875740','#d8a98a','#4c3830','boar'],serpent:['#568255','#99bc6f','#354b38','serpent'],spider:['#655271','#c6b0be','#322b40','spider'],crocodile:['#627846','#c4b873','#344739','croc'],scorpion:['#bc8c48','#f4cd8b','#775134','scorpion'],
 raider:['#9e784a','#dbc08f','#5f4432','humanoid'],sentinel:['#bd9664','#f2d3a1','#835c42','golem'],spirit:['#86a69b','#d9e6cb','#46615d','spirit'],slime:['#577a5b','#a3d094','#2e523e','slime'],yeti:['#b6c6c2','#f0ede1','#648082','golem'],
 frostzombie:['#69889b','#e1edf0','#394f65','zombie'],
 icewraith:['#7798a8','#c9e3e1','#405e6e','spirit'],drake:['#537b82','#c1b977','#29474f','drake'],crab:['#ac624e','#ecae7c','#603c33','crab'],pirate:['#674b4c','#d8b18b','#362b32','humanoid'],crystal:['#528c89','#bcf1df','#325451','golem'],
 bat:['#5e536d','#9d91a5','#353043','bat'],knight:['#78828b','#d4d1ba','#424d53','humanoid'],bandit:['#777458','#c3b58e','#403e34','humanoid']
};
export function paintEnemy(c,key,t=0){
 const cfg=palette[key];if(!cfg)return false;const [body,light,dark,type]=cfg,ink='#202b29',pulse=Math.floor(t/550)%2,eye='#ffda85';
 const r=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const shift=pulse?1:0;
 r('#201f2355',4,30,24,3);
 if(type==='humanoid'){
  r(ink,8,4+shift,16,12);r(body,9,5+shift,14,10);r(light,12,9+shift,8,7);r(ink,10,16,12,12);r(body,11,16,10,11);r(dark,8,17,4,9);r(dark,20,17,4,9);r(ink,9,26,5,5);r(ink,18,26,5,5);r(light,11,17,2,8);r(eye,13,11+shift,2,2);r(eye,17,11+shift,2,2);r('#d8dbd0',25,13,2,13);r('#a89058',22,25,8,2);
 }else if(type==='zombie'){
  r(ink,9,5+shift,15,12);r(dark,9,5+shift,15,5);r(body,10,9+shift,13,8);r(light,12,10+shift,7,5);r('#d8faff',13,11+shift,2,2);r('#d8faff',18,12+shift,2,2);r(ink,16,15+shift,4,1);
  r(ink,10,16,13,12);r(dark,11,17,11,10);r(body,12,17,9,7);r(light,12,19,4,2);r(light,16,22,5,2);r(ink,11,25,4,7);r(ink,18,26,5,5);r(body,11,29,5,2);r(dark,18,28,6,2);
  const arm=shift?0:2;r(ink,3,16+arm,8,5);r(dark,4,17+arm,6,3);r(body,3,16+arm,4,3);r(light,2,16+arm,2,2);r(ink,22,16-arm,8,5);r(body,23,17-arm,6,3);r(light,27,16-arm,4,2);
  r('#a0cad7',7,18+arm,2,5);r(light,8,23+arm,1,3);r('#a0cad7',21,4+shift,2,7);r(light,22,2+shift,1,5);r(light,20,5+shift,1,4);r('#a0cad7',17,23,2,4);r(light,18,25,1,4);
 }else if(type==='golem'){
  r(ink,6,7+shift,20,18);r(body,7,8+shift,18,16);r(light,9,8+shift,14,3);r(dark,10,19,12,4);r(ink,3,15,6,13);r(body,4,16,4,10);r(ink,23,15,6,13);r(body,24,16,4,10);r(ink,8,25,6,6);r(ink,18,25,6,6);r(light,9,25,4,4);r(light,19,25,4,4);r(eye,11,13+shift,3,2);r(eye,18,13+shift,3,2);r(light,15,18,2,4)
 }else if(type==='spirit'){
  r(dark,10,7+shift,12,7);r(body,8,10+shift,16,14);r(light,11,8+shift,10,8);r(ink,12,11+shift,2,2);r(ink,18,11+shift,2,2);r(body,6,16+shift,4,7);r(body,22,16+shift,4,7);r(body,9,24+shift,5,5);r(light,14,23+shift,4,7);r(body,18,24+shift,5,4)
 }else if(type==='deer'){
  r(ink,3,17,19,9);r(body,4,18,19,7);r(light,6,18,11,3);r(dark,4,25,3,6);r(dark,11,24,3,5+shift);r(dark,18,24,3,7);r(body,19,11+shift,5,12);r(body,21,10+shift,8,6);r(light,26,14+shift,5,3);r(eye,26,11+shift,2,1);r(dark,22,4+shift,2,7);r(dark,25,2+shift,2,9);r(dark,20,4+shift,3,2);r(dark,27,5+shift,3,2)
 }else if(type==='bear'){
  r(ink,3,15,20,11);r(ink,5,12,15,16);r(body,4,15,17,11);r(body,6,13,14,14);r(body,2,18,4,7);r(light,7,14,10,2);r(light,5,16,8,2);r('#916044',9,16,7,4);r('#61432f',6,22,12,4);r(dark,5,25,4,5);r(dark,10,26,3,4);r(dark,16,25,5,6);r(dark,3,29,7,2);r(ink,19,13+shift,10,11);r(ink,21,11+shift,7,13);r(dark,20,9+shift,4,5);r(dark,26,9+shift,4,5);r(body,21,10+shift,2,2);r(body,27,10+shift,2,2);r(body,20,14+shift,8,9);r('#956345',23,14+shift,4,4);r(light,25,19+shift,5,4);r('#a67553',24,20+shift,3,2);r(eye,25,16+shift,1,1);r(ink,29,20+shift,2,2);r(dark,25,23+shift,4,1);for(const [x,y] of [[5,19],[7,21],[11,18],[14,15],[16,21],[19,17]])r('#724832',x,y,1,2)
 }else if(type==='fox'){
  r(dark,1,20-shift,9,5);r(body,2,18-shift,8,6);r(light,1,18-shift,3,4);r(body,9,18,14,8);r(body,21,13+shift,8,8);r(dark,20,10+shift,3,5);r(dark,26,9+shift,3,6);r(light,24,19+shift,8,3);r(eye,26,15+shift,2,1);r(dark,10,25,3,6);r(dark,20,24,3,7)
 }else if(type==='hare'){
  r(dark,9,20-shift,16,10);r(body,10,19-shift,14,10);r(light,7,22-shift,5,4);r(body,20,13-shift,8,9);r(dark,20,5-shift,3,9);r(body,24,4-shift,3,10);r(light,25,20-shift,5,3);r(eye,25,16-shift,1,1);r(dark,13,28-shift,7,2)
 }else if(type==='bird'){
  r(dark,6,18-shift*2,8,5);r(dark,1,15-shift*3,13,4);r(body,10,15-shift*3,12,7);r(light,20,12-shift*3,7,6);r('#eeb86b',26,15-shift*3,5,2);r(ink,24,13-shift*3,1,1);r(dark,11,18-shift*3,11,4);r(light,12,16-shift*3,7,2)
 }else if(type==='lizard'){
  r(dark,1,24,10,3);r(body,7,19+shift,16,8);r(light,12,19+shift,7,2);r(body,21,17+shift,9,6);r(dark,10,26,3,4);r(dark,22,25,4,4);r(dark,8,22+shift,3,2);r(light,13,22+shift,2,1);r(dark,16,21+shift,2,2);r(light,20,23+shift,2,1);r(eye,27,18+shift,2,1);r(ink,28,18+shift,1,1);r(dark,25,21+shift,5,1);r(light,24,22+shift,4,1)
 }else if(type==='frog'){
  r(dark,4,24-shift,9,6);r(dark,20,24-shift,9,6);r(body,8,19-shift,17,10);r(light,11,17-shift,11,6);r(light,9,15-shift,5,5);r(light,20,15-shift,5,5);r(eye,11,16-shift,2,2);r(eye,21,16-shift,2,2);r(dark,12,23-shift,10,2)
 }else if(type==='wolf'||type==='boar'||type==='croc'){
  const croc=type==='croc',boar=type==='boar';r(ink,4,19,23,9);r(body,5,18,19,8);r(light,6,18,14,2);r(ink,21,14+shift,8,9);r(body,22,15+shift,7,7);r(light,26,20+shift,5,3);r(eye,25,17+shift,2,2);r(dark,7,25,4,5);r(dark,19,25,4,5);r(body,2,16,4,5);if(!croc){r(dark,22,11+shift,3,5);r(dark,26,11+shift,3,5)}if(boar)r('#e8dfc2',28,20,3,3);if(croc)for(let i=5;i<23;i+=4)r(dark,i,16,3,3)
 }else if(type==='serpent'){
  r(ink,6,24,20,7);r(body,7,25,18,5);r(light,9,25,11,2);r(body,19,17,6,10);r(ink,18,8+shift,11,12);r(body,19,9+shift,9,10);r(light,21,12+shift,6,5);r(eye,24,11+shift,2,2);r('#c98372',28,16,3,1)
 }else if(type==='spider'||type==='crab'||type==='scorpion'){
  for(let i=0;i<4;i++){const y=15+i*4,x=3+(i%2)*2;r(dark,x,y,8,2);r(dark,21,y,8,2);r(ink,x,y+2,2,3);r(ink,27-(i%2)*2,y+2,2,3)}
  r(ink,9,13+shift,14,14);r(body,10,14+shift,12,12);r(light,12,15+shift,8,3);r(eye,12,24,2,2);r(eye,18,24,2,2);if(type==='scorpion'){r(body,15,6,3,9);r(body,17,4,6,3);r(ink,22,5,3,4)}if(type==='crab'){r(body,3,9,7,7);r(body,22,9,7,7);r(light,3,9,3,4);r(light,26,9,3,4)}
 }else if(type==='slime'){
  r(ink,5,20+shift,22,11-shift);r(body,6,21+shift,20,9-shift);r(body,9,16+shift,14,8);r(light,10,17+shift,10,3);r(ink,11,23,3,2);r(ink,19,23,3,2);r(light,8,24+shift,2,3);r(dark,15,28,7,2);r(light,22,22+shift,3,4);r(body,4,26,3,3)
 }else if(type==='bat'||type==='drake'){
  const dragon=type==='drake';r(dark,2,8+shift*3,8,15-shift*2);r(dark,22,8+shift*3,8,15-shift*2);r(body,4,10+shift*3,8,8);r(body,20,10+shift*3,8,8);r(ink,11,11,10,15);r(body,12,12,8,13);r(light,14,18,4,6);r(ink,12,8,2,5);r(ink,18,8,2,5);r(eye,13,15,2,2);r(eye,17,15,2,2);if(dragon){r(body,19,24,8,4);r(dark,25,21,3,6);r(light,12,26,3,4);r(light,17,26,3,4)}
 }
 // Distinct costume and creature features, beyond a palette swap.
 switch(key){
 case 'scout':r(dark,7,5+shift,18,3);r(light,4,16,2,11);r(light,3,17,2,8);r(dark,5,15,2,2);r(dark,5,26,2,2);break;
 case 'brute':r(dark,21,12,8,5);r(light,24,12,5,3);r(body,10,18,3,3);r(light,8,11,3,3);break;
 case 'raider':r(light,8,4+shift,16,3);r(body,10,7+shift,12,2);r(dark,19,8+shift,4,8);r(light,8,6+shift,2,11);break;
 case 'pirate':r(ink,6,5+shift,20,3);r(dark,10,2+shift,12,6);r('#f0c569',14,3+shift,4,2);r(ink,17,11+shift,3,2);r('#b66f4b',9,22,14,2);break;
 case 'knight':r(light,9,4+shift,14,6);r(dark,10,10+shift,12,3);r(eye,12,11+shift,8,1);r(light,11,17,10,3);r(light,12,22,8,2);r(ink,6,16,5,11);r(body,6,17,4,9);break;
 case 'bandit':r(dark,8,3+shift,16,4);r(ink,9,12+shift,14,3);r(light,11,17,2,8);r(body,7,16,3,9);break;
 case 'guardian':r(dark,10,13,2,6);r(dark,12,17,4,2);r(light,24,18,3,4);break;
 case 'sentinel':r(light,8,4+shift,16,4);r('#b68a54',11,21,10,3);r(dark,15,9,2,4);r(eye,14,19,4,2);break;
 case 'yeti':for(let i=0;i<6;i++){r(light,7+i*3,5+shift+(i%2)*2,3,5);r(light,4+i*4,20+(i%2)*2,3,4)}r(dark,10,11+shift,3,3);r(dark,19,11+shift,3,3);r('#e9ddcc',12,21,8,3);break;
 case 'crystal':for(const [x,y,w,h] of [[8,2,5,11],[14,0,4,14],[20,4,4,10],[3,15,4,6],[25,14,5,8]]){r(dark,x-1,y+1,w+2,h);r(body,x,y,w,h);r(light,x,y,2,h-2)}break;
 case 'mystic':r(dark,8,7+shift,16,4);r(light,15,5+shift,2,6);r(dark,26,11,2,17);r(eye,24,8,6,5);break;
 case 'icewraith':for(let i=0;i<4;i++)r(light,8+i*4,24+shift,2,7-i%3);break;
 case 'spirit':r(light,3,18+shift,3,2);r(light,26,15+shift,3,2);r(body,7,26+shift,3,2);break;
 case 'wolf':r(light,23,14+shift,4,2);r(dark,4,19,6,2);r(dark,10,22,3,4);r(light,26,21+shift,4,1);break;
 case 'boar':r(ink,22,11+shift,3,4);r(body,8,15,13,4);r(light,28,19,3,4);r(dark,8,16,2,2);break;
 case 'crocodile':r(body,1,21,7,3);r(dark,7,17,4,2);r(dark,13,17,4,2);r(light,24,21,7,2);r(ink,24,22,7,1);break;
 case 'serpent':for(let i=0;i<4;i++)r(dark,9+i*3,26,2,3);r(light,20,18,3,5);break;
 case 'spider':r(light,10,16,2,2);r(light,20,16,2,2);r(eye,12,23,1,1);r(eye,19,23,1,1);break;
 case 'scorpion':r(light,17,5,5,2);r(body,22,6,3,5);r(light,10,14,12,2);break;
 case 'crab':r(light,3,10,5,3);r(light,24,10,5,3);r(dark,14,17,4,4);break;
 case 'drake':r(dark,1,7+shift,6,5);r(dark,25,7+shift,6,5);r(light,14,7,2,5);r(light,18,7,2,5);r(body,23,25,7,2);r(light,15,20,2,3);break;
 case 'bat':r(light,6,13,3,1);r(light,23,13,3,1);r(light,13,18,6,2);break;
 }
 return true;
}
