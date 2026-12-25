// Private-to-this-player harvest markers. Never hide the shared landscape:
// another adventurer may still be able to gather this same node.
const palette={fern:0xffce69,reeds:0xa8d6a3,oasis:0xe3a166,emberglass:0xffa472,crystal:0xb8f4e4,rainleaf:0xe99aa2,sunheart:0xf1b565,frostroot:0x9ddff1,silverwood:0xc4a4d7};
export function paintGatheringMarker(g,kind,x,y,state,time=0,reduced=false){
 const color=palette[kind]||0xf0d3a0;
 if(!state.ready){
  // A tiny growing bar at the root of a harvested node, not a world-sized UI.
  g.fillStyle(0x20352f,.88);g.fillRect(x-10,y+6,20,4);
  g.fillStyle(0x59675a,.98);g.fillRect(x-9,y+7,18,2);
  g.fillStyle(color,.78);g.fillRect(x-9,y+7,Math.round(18*state.fraction),2);return;
 }
 const lift=reduced?0:Math.round(1.3*Math.sin(time/420+x*.1));
 const alpha=reduced?.72:.45+.32*(.5+.5*Math.sin(time/460+x*.1));
 g.fillStyle(color,alpha*.3);g.fillRect(x-2,y-23+lift,5,5);
 g.fillStyle(color,alpha);g.fillRect(x,y-25+lift,1,7);g.fillRect(x-3,y-22+lift,7,1);
 g.fillStyle(0xfff7d7,.78);g.fillRect(x,y-22+lift,1,1);
}

// All four field plants have different silhouettes; only the harvestable
// fruit fades when this adventurer has picked it. No altered collisions.
export function paintFieldForage(g,kind,x,y,state){
 const rect=(c,a,b,w,h)=>{g.fillStyle(c,1);g.fillRect(Math.round(x+a),Math.round(y+b),w,h)};
 const fruit=(c,light,a,b)=>{rect(c,a,b,3,3);rect(light,a,b,1,1)};
 const ripe=!!state.ready;
 if(kind==='rainleaf'){
  rect(0x345844,-1,-10,2,11);rect(0x47835a,-8,-9,8,3);rect(0x5a9f69,-7,-11,6,2);rect(0x407754,1,-10,7,3);rect(0x6bab6d,2,-12,5,2);rect(0x54875b,-5,-5,5,2);rect(0x54875b,1,-5,4,2);
  if(ripe){fruit(0xc7627a,0xf6c5b5,-5,-8);fruit(0xc7627a,0xf6c5b5,3,-9);fruit(0xc7627a,0xf6c5b5,-1,-13)}
 }else if(kind==='sunheart'){
  rect(0x606e48,-5,-11,5,11);rect(0x86955c,-4,-12,3,10);rect(0x606e48,0,-7,5,7);rect(0x9ca469,1,-8,3,6);rect(0xaeb27a,-3,-11,1,7);rect(0x717d53,6,-5,2,4);
  if(ripe){fruit(0xd98c49,0xffca7b,-4,-15);fruit(0xd98c49,0xffca7b,2,-11)}
 }else if(kind==='frostroot'){
  rect(0xa0bbc0,-5,-1,10,2);for(let i=0;i<3;i++){const a=-5+i*5;rect(0x6e9892,a,-8+Math.abs(i-1)*2,2,8-Math.abs(i-1)*2);rect(0xc6d9c6,a-2,-6,4,2)}
  if(ripe){fruit(0x7bb1d0,0xdcedf0,-6,-10);fruit(0x679ebd,0xdcedf0,-1,-13);fruit(0x7bb1d0,0xdcedf0,4,-10)}
 }else if(kind==='silverwood'){
  rect(0x5c6c50,-1,-8,2,9);rect(0x4d725d,-6,-10,13,7);rect(0x6c9a7a,-7,-8,15,5);rect(0xa0b593,-4,-11,8,3);rect(0x85a583,-5,-5,10,3);
  if(ripe){fruit(0x8e6eaa,0xd6bee7,-5,-8);fruit(0x8e6eaa,0xd6bee7,2,-8);fruit(0x8e6eaa,0xd6bee7,-1,-5)}
 }
}
