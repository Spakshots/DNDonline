// High-contrast environmental silhouettes frame the far edge of each arena.
// Decorative only: the tactical board, collision and token positions remain unchanged.
const W=320,H=224;
const rect=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
function poly(c,pts,col){c.fillStyle=col;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fill()}
function line(c,pts,col,w=1){c.strokeStyle=col;c.lineWidth=w;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.stroke()}
function stone(c,x,y,w,h,colors){const [dark,mid,light]=colors;rect(c,x+2,y+3,w,h,dark);rect(c,x,y,w,h,mid);rect(c,x,y,w-1,2,light);rect(c,x,y,2,h,light);rect(c,x+w-2,y+2,2,h-2,dark)}
export function paintBattleLandmark(c,theme,seed=0){
 c.save();
 try{
  const n=(seed>>>0)%7;
  if(theme==='cave'){
   // Deep cavern: serrated ceiling and luminous veins, not a second ground grid.
   poly(c,[[0,0],[W,0],[W,10],[298,15],[279,9],[264,17],[242,10],[226,15],[210,7],[191,12],[170,8],[148,20],[130,12],[116,16],[93,7],[79,16],[58,10],[42,17],[18,8],[0,14]],'#181625');
   for(const [x,y,h] of [[27,6,19],[74,7,27],[118,8,14],[205,4,21],[253,8,23],[293,5,18]]){
    poly(c,[[x-9,y],[x+8,y],[x+3,y+h],[x-1,y+h-5]],'#302843');
    poly(c,[[x-6,y],[x-2,y],[x+1,y+h-4]],'#65517f');
   }
   for(const [side,y] of [[0,63],[1,104]]){const x=side?W-12:12,s=side?-1:1;line(c,[[x,y-22],[x+s*4,y-13],[x-s*2,y-6],[x+s*6,y+5]],'#7e65ac',2);line(c,[[x,y-15],[x+s*4,y-8]],'#cfb8ee')}
  }else if(theme==='snow'){
   // Three frozen ridges behind the usable ground and a broken glacier lip.
   poly(c,[[0,0],[W,0],[W,22],[286,13],[271,22],[244,2],[209,23],[185,10],[164,24],[140,6],[119,20],[95,7],[72,25],[42,9],[18,23],[0,14]],'#344952');
   for(const [x,y,h] of [[42,10,20],[140,6,25],[244,2,25]]){poly(c,[[x,y],[x-22,y+h],[x-4,y+h-5],[x+5,y+h],[x+18,y+h]],'#829fa8');poly(c,[[x,y],[x-10,y+12],[x-3,y+10],[x+3,y+15],[x+9,y+11]],'#d5e6e4')}
   line(c,[[0,29],[33,32],[60,27],[89,30],[113,26]],'#b7d2d0',2);
   line(c,[[222,28],[251,31],[281,27],[320,32]],'#b7d2d0',2);
  }else if(theme==='jungle'){
   // Half-swallowed stepped shrine with vines, off-center behind the combat.
   const x=44+n,y=35;
   poly(c,[[x-32,y+3],[x+32,y+3],[x+23,y-12],[x+12,y-12],[x+12,y-27],[x-10,y-27],[x-10,y-12],[x-23,y-12]],'#253a2d');
   for(const [a,b,w] of [[-29,0,58],[-22,-7,44],[-15,-14,30],[-10,-23,20]]){rect(c,x+a,y+b,w,5,'#58644c');rect(c,x+a,y+b,w,1,'#81906b')}
   rect(c,x-5,y-22,10,10,'#1a2c26');
   line(c,[[x-12,y-24],[x-10,y-15],[x-17,y-10],[x-15,y+1]],'#7b9455',2);
   line(c,[[x+20,y-13],[x+12,y-9],[x+17,y-1]],'#66844e',2);
  }else if(theme==='forest'){
   // Fallen ancient trunk, cut roots and fungus along the distant tree line.
   poly(c,[[17,32],[47,24],[78,22],[106,27],[111,33],[78,37],[47,36]],'#263022');
   poly(c,[[17,29],[47,22],[78,20],[106,25],[107,29],[78,32],[47,32]],'#535640');
   line(c,[[25,29],[55,25],[86,25],[103,28]],'#817350',2);
   rect(c,101,26,9,7,'#a08c5d');rect(c,103,28,5,3,'#615a40');
   for(let i=0;i<5;i++){const x=35+i*14;rect(c,x,32,4,2,'#c39b65');rect(c,x+1,34,1,2,'#6c6045')}
  }else if(theme==='desert'){
   // Wind-eroded sandstone gate behind the dunes; no invisible collision.
   const x=257-n,y=34,colors=['#3c2c28','#72553f','#b1895e'];
   for(const dx of [-23,16]){stone(c,x+dx,y-22,9,22,colors);stone(c,x+dx-3,y-24,15,4,colors);stone(c,x+dx-2,y,13,4,colors)}
   poly(c,[[x-23,y-25],[x-11,y-33],[x+12,y-33],[x+25,y-25],[x+18,y-21],[x+8,y-26],[x-9,y-26],[x-17,y-21]],'#8d6d4e');
   line(c,[[x-20,y-25],[x-10,y-31],[x+10,y-31],[x+22,y-25]],'#d0a574');
   line(c,[[x+5,y-33],[x+1,y-29],[x+6,y-26]],'#4c382c');
  }else if(theme==='coast'){
   // Broken hull of an old smuggler's cutter partially submerged by the bank.
   const x=W-32,y=24;
   poly(c,[[x-17,y-3],[x+20,y-10],[x+16,y+13],[x+1,y+28],[x-10,y+13]],'#192b30');
   poly(c,[[x-15,y-1],[x+18,y-8],[x+13,y+12],[x+1,y+23],[x-7,y+11]],'#695947');
   for(let i=0;i<4;i++)line(c,[[x-11+i*3,y+2+i*4],[x+12-i,y-3+i*5]],'#a38a65');
   line(c,[[x-1,y+9],[x-11,y-15]],'#a08c6d',2);line(c,[[x-10,y-12],[x+7,y-16]],'#76664f',2);
  }else if(theme==='swamp'){
   // Sunken wooden boardwalk ends at the edge of the green water.
   const x=259,y=37;
   line(c,[[x-10,y-7],[x+34,y+7]],'#1d302c',12);
   for(let i=0;i<7;i++){const a=x-12+i*7,b=y-7+i*2;poly(c,[[a,b],[a+7,b+2],[a+5,b+9],[a-2,b+7]],i%2?'#66634b':'#7c7452')}
   for(const i of [0,3,6]){rect(c,x-13+i*7,y-12+i*2,2,10,'#464c39');rect(c,x-15+i*7,y+i*2,2,8,'#464c39')}
  }else if(theme==='city'){
   // Abandoned civic ward: barricaded door in a crumbling masonry wall.
   const x=141+n,y=34,col=['#241f28','#59474a','#89756b'];
   for(let i=0;i<3;i++)for(let j=0;j<6;j++)if(!((j===2||j===3)&&i>0))stone(c,x+j*9+(i%2)*3,y-27+i*7,8,6,col);
   poly(c,[[x+18,y-6],[x+19,y-18],[x+26,y-22],[x+34,y-18],[x+36,y-6]],'#181b21');
   line(c,[[x+18,y-8],[x+35,y-17]],'#8c705b',3);line(c,[[x+19,y-16],[x+34,y-8]],'#735b4d',2);
  }else if(theme==='ruins'){
   // Broken obelisk and scattered engraved stone on the sanctum's rim.
   const x=65+n,y=33,cl=['#251e2c','#6d5358','#aa877d'];
   stone(c,x-10,y,20,4,cl);poly(c,[[x-7,y],[x-5,y-25],[x+5,y-32],[x+8,y-19],[x+5,y]],'#765e66');poly(c,[[x-5,y-25],[x+5,y-32],[x+1,y-20],[x-3,y]],'#b19081');
   line(c,[[x+2,y-18],[x-3,y-12],[x+3,y-8]],'#d6ad8a');stone(c,x+23,y-5,17,6,cl);
  }else if(theme==='storm'){
   // Backdrop ruptured volcano rim with glowing lava seams.
   poly(c,[[0,0],[W,0],[W,16],[294,7],[269,15],[248,9],[228,19],[209,10],[188,21],[162,13],[146,22],[128,9],[112,17],[84,7],[54,23],[31,12],[0,17]],'#241d28');
   line(c,[[113,0],[121,7],[118,13],[128,17],[130,22]],'#9f4736',4);line(c,[[113,0],[121,7],[118,13],[128,17],[130,22]],'#efa35c');
   line(c,[[251,0],[243,8],[246,12],[235,16],[232,23]],'#b34e36',3);line(c,[[251,0],[243,8],[246,12],[235,16],[232,23]],'#ffb974');
  }
 }finally{c.restore()}
}
