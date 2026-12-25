// Readable low pavement medallions, not obstacles. Distinct motif silhouettes
// and stone/metal palettes keep the town identities visually separate.
const P={compass:[0x446e68,0xa9b98b,0xe8d4a0],leaf:[0x3e6847,0x7aa268,0xe4c477],sun:[0x916b43,0xe0ad60,0xffe2a0],snowflake:[0x688e9b,0xb3d6db,0xe9f2df],moon:[0x52615e,0x9c9db1,0xe4d4bc],crown:[0x626e70,0xb9a06e,0xf4d58e],rings:[0x6b6848,0xa1885d,0xd8bd89],wheel:[0x79674b,0xc39665,0xecd4a0],anchor:[0x4b7771,0x83ada7,0xe6d1a3],ridge:[0x667b70,0x9cb19e,0xe9d9b5],stars:[0x627b90,0x9fb6c5,0xf1e0a3]};
export function paintTownHeritage(g,q,kind,scale=1){
 const p=P[kind];if(!p||!q)return false;const [base,trim,mark]=p,x=Math.round(q.x),y=Math.round(q.y);
 const r=(color,a,b,w,h)=>{g.fillStyle(color,1);g.fillRect(Math.round(x+a*scale),Math.round(y+b*scale),Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)))};
 r(base,-10,-8,20,16);r(trim,-8,-7,16,14);r(base,-7,-6,14,12);
 const line=(a,b,c,d,color=mark)=>{const n=Math.max(Math.abs(c-a),Math.abs(d-b),1);for(let i=0;i<=n;i++)r(color,Math.round(a+(c-a)*i/n),Math.round(b+(d-b)*i/n),1,1)};
 switch(kind){
 case 'compass':line(0,-5,0,5);line(-6,0,6,0);line(0,-5,-3,1);line(0,-5,3,1);r(mark,-1,0,3,2);break;
 case 'leaf':line(-4,4,4,-4);line(-4,4,-5,-1);line(-5,-1,-1,-5);line(-1,-5,4,-4);line(4,-4,5,1);line(5,1,-4,4);line(-3,0,0,0);break;
 case 'sun':r(mark,-3,-3,6,6);for(const [a,b] of [[0,-5],[0,5],[-5,0],[5,0],[-4,-4],[4,-4],[-4,4],[4,4]])r(mark,a,b,2,2);break;
 case 'snowflake':for(const [a,b] of [[0,-5],[0,5],[-5,0],[5,0],[-4,-4],[4,4],[-4,4],[4,-4]]){line(0,0,a,b);r(mark,a-1,b,3,1)}break;
 case 'moon':r(mark,-4,-4,7,8);r(base,-1,-4,6,6);r(mark,4,-4,2,2);r(mark,1,4,2,1);break;
 case 'crown':r(mark,-5,2,10,2);line(-5,-3,-3,1);line(-3,1,0,-4);line(0,-4,3,1);line(3,1,5,-3);line(-5,-3,-5,2);line(5,-3,5,2);break;
 case 'rings':for(const s of [2,4,6]){line(-s,-s*.7,s,-s*.7);line(-s,s*.7,s,s*.7);line(-s,-s*.7,-s,s*.7);line(s,-s*.7,s,s*.7)}r(trim,-1,-1,2,2);break;
 case 'wheel':for(const [a,b] of [[0,-5],[0,5],[-6,0],[6,0],[-4,-4],[4,4],[-4,4],[4,-4]])line(0,0,a,b);line(-4,-4,4,-4,trim);line(-4,4,4,4,trim);line(-6,-2,-6,2,trim);line(6,-2,6,2,trim);break;
 case 'anchor':line(0,-4,0,5);line(-3,-1,3,-1);line(-5,0,-5,3);line(-5,3,0,5);line(0,5,5,3);line(5,3,5,0);r(mark,-1,-5,3,2);break;
 case 'ridge':line(-6,4,-3,-3);line(-3,-3,0,3);line(0,3,3,-5);line(3,-5,6,4);r(mark,2,-4,2,2);break;
 case 'stars':for(const [a,b] of [[-5,3],[-3,-4],[2,-2],[5,3]]){r(mark,a,b,2,2)}line(-5,3,-3,-4,trim);line(-3,-4,2,-2,trim);line(2,-2,5,3,trim);r(mark,0,1,2,2);break;
 }
 return true;
}
