// Regionally built waymarkers at the original gate positions. Use a crisp
// directional arrow instead of an unreadable horizontal beige stripe.
const styles=Object.freeze({
 harbor:['#4c4c40','#816f54','#c3b390','#e3d6ad'],
 island:['#384c47','#72928b','#b9d4bf','#f3dfad'],
 jungle:['#314f35','#657856','#abb67c','#e3d9a5'],
 forest:['#4b3e30','#835f42','#c4a875','#ffe0a1'],
 juniper:['#3d4932','#7b7a4f','#cbba7b','#e6dbaf'],
 road:['#55442e','#a28158','#d6b278','#fce6b5'],
 desert:['#855b3b','#c38c57','#f2c889','#573e29'],
 snow:['#3e596b','#829fab','#d6e9e4','#334b59'],
 alpine:['#525c64','#8b99a4','#d7e6df','#2e4d57'],
 marsh:['#3b4a43','#617d67','#b2b69a','#d1f2c7'],
 capital:['#48514f','#919a90','#d9c89b','#323f41'],
 cave:['#4a465e','#8778a3','#d1c3df','#4b4162'],
 ruins:['#776244','#b59a6d','#e4d0a2','#675037'],
 canopy:['#58462e','#a38b58','#d4bd82','#324629'],
 volcanic:['#4c3c34','#82685b','#e8ad79','#4f382c']
});
export function waymarkKind(z,q={}){
 if(q.ferry||z?.ferry)return 'harbor';
 if(z?.cave)return 'cave';
 if(z?.ruinStyle||q.ruin)return 'ruins';
 if(z?.elevated||q.canopy)return 'canopy';
 if(z?.districtStyle==='cinderfall-forge')return 'volcanic';
 if(z?.id==='highspire'||z?.districtStyle==='crown-arcade'||z?.settlement==='city')return 'capital';
 if(z?.id==='gullrock')return 'island';
 if(z?.id==='juniper'||z?.biome==='pine')return 'juniper';
 if(z?.id==='lanternrest')return 'road';
 if(z?.id==='lanternterrace'||z?.id==='skywatch'||z?.elevation>=2100)return 'alpine';
 if(z?.biome==='coast')return 'harbor';
 if(z?.biome==='jungle')return 'jungle';
 if(z?.biome==='desert')return 'desert';
 if(z?.biome==='snow')return 'snow';
 if(z?.biome==='swamp')return 'marsh';
 return 'forest';
}
export function paintWaymark(c,z,q,x,y){
 const kind=waymarkKind(z,q),[dark,base,light,ink]=styles[kind];
 const R=(color,a,b,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x+a),Math.round(y+b),w,h)};
 const post=(w=3)=>{R(dark,-Math.floor(w/2),-15,w,16);R(base,-1,-14,1,14)};
 const plank=(a=-10,b=-18,w=20,h=11)=>{R(dark,a,b,w,h);R(base,a+1,b+1,w-2,h-2);R(light,a+2,b+1,w-4,1)};
 switch(kind){
  case 'harbor':case 'island':
   post(4);plank();R(light,-9,-18,2,11);R(light,7,-18,2,11);R(dark,-6,-5,12,2);R(base,-5,-4,2,3);
   if(kind==='island'){R(light,-3,-21,7,3);R(ink,0,-21,1,2)}
   else{R(base,-2,-21,5,3);R(ink,-1,-21,3,1)}break;
  case 'jungle':
   post();plank(-9,-17,18,10);R(light,-11,-19,5,2);R('#759b58',-10,-16,2,8);R('#87b36a',-11,-12,3,2);R('#759b58',8,-16,2,6);R('#a1bf78',6,-19,4,3);break;
  case 'forest':case 'juniper':case 'road':
   post(3);plank();R(light,-9,-8,18,1);R(dark,-8,-17,1,1);R(dark,7,-17,1,1);
   if(kind==='juniper'){R('#79935a',-3,-21,6,2);R('#a6b36c',-1,-23,2,2)}
   if(kind==='road'){R(light,-7,-21,14,2);R(dark,-6,-22,12,1)}break;
  case 'desert':case 'ruins':case 'volcanic':
   R(dark,-4,-20,8,21);R(base,-3,-21,6,20);R(light,-3,-20,2,19);R(dark,-6,-19,12,11);R(base,-5,-18,10,9);R(light,-5,-18,10,1);R(base,-6,-2,12,3);R(dark,-8,1,16,1);
   if(kind==='desert'){R(light,-2,-23,4,2);R(base,-4,-21,8,2);R(light,-6,-4,2,2)}
   if(kind==='ruins'){R(dark,3,-22,4,3);R(light,5,-7,1,4);R(dark,-6,-7,2,2)}
   if(kind==='volcanic'){R('#e68a52',-4,-22,3,2);R('#f3b56e',-3,-6,1,3);R('#cf7852',3,-5,1,4)}break;
  case 'snow':case 'alpine':
   R(dark,-3,-16,6,17);R(base,-2,-15,4,16);R(light,-10,-19,20,11);R(base,-10,-9,20,2);R(dark,-10,-19,1,10);R(dark,9,-19,1,10);R('#ecf4f1',-11,-20,22,2);
   if(kind==='alpine'){R(base,-6,-3,12,2);R(light,-4,-4,8,1);R(dark,-8,0,16,2)}break;
  case 'marsh':
   R(dark,-9,-18,2,19);R(base,-8,-18,1,17);R(dark,7,-18,2,19);plank(-11,-19,22,12);R(light,-9,-20,18,1);R('#aecc91',-10,-6,3,2);R('#9cba80',9,-8,2,4);break;
  case 'capital':
   R(dark,-5,-21,10,22);R(base,-4,-20,8,21);R(light,-3,-19,6,19);R(dark,-10,-18,20,11);R(light,-9,-17,18,9);R(base,-10,-19,20,2);R('#e9c574',-4,-22,8,2);R(dark,-7,-2,14,3);break;
  case 'cave':
   R(dark,-4,-20,8,21);R(base,-3,-17,6,18);R(light,-1,-23,2,6);R(light,-7,-18,14,10);R(base,-6,-17,12,8);R(light,-8,-17,2,5);R(light,6,-20,2,7);break;
  case 'canopy':
   R(dark,-8,-18,2,19);R(dark,6,-18,2,19);R(base,-7,-17,1,18);plank(-10,-18,20,10);R(light,-8,-19,2,12);R(light,6,-19,2,12);break;
 }
 // Readable 7px arrow in four cardinal directions, anchored inside sign.
 const dir=q.direction||'east',mx=0,my=-13,dy=dir==='north'?-1:dir==='south'?1:0,dx=dir==='west'?-1:dir==='east'?1:0;
 const bar=(a,b)=>R(ink,mx+a,my+b,1,1);
 for(let i=-3;i<=3;i++)bar(i*dx,i*dy);
 for(let i=1;i<=2;i++){bar(dx*(3-i)+dy*i,dy*(3-i)-dx*i);bar(dx*(3-i)-dy*i,dy*(3-i)+dx*i)}
 return kind;
}
