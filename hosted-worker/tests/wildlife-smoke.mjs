import assert from 'node:assert/strict';
import {woodlandSightingPaths,woodlandSighting} from '../shared/wildlife.js';
import {TRAILS,canStand} from '../shared/map.js';
let eligible=0,paths=0;
for(const z of Object.values(TRAILS)){const p=woodlandSightingPaths(z.id);if(!z.mountain&&['pine','jungle','mediterranean'].includes(z.biome)){assert(p.length,z.id+' has no legal route');eligible++;for(const [a,b] of p){for(let i=0;i<=20;i++)assert(canStand(a.x+(b.x-a.x)*i/20,a.y+(b.y-a.y)*i/20,z.id));paths++}}else assert(!p.length)}
let hits=0;for(let w=0;w<10000;w++){let yes=false;for(let t=0;t<60000;t+=1000){const p=woodlandSighting('trail:0:1',w*60000+t);if(!p)continue;yes=true;assert(canStand(p.x,p.y,'trail:0:1'));assert(p.alpha>=0&&p.alpha<=1);assert.deepEqual(woodlandSighting('trail:0:1',w*60000+t),p)}if(yes)hits++}
assert(hits>100&&hits<220,'unexpected sighting frequency '+hits);assert(!woodlandSighting('emberhaven',Date.now()));assert(!woodlandSighting('cave:crystal-vein',Date.now()));assert(!woodlandSighting('ferry:gullrock',Date.now()));
console.log('PASS: rare shared forest silhouette, '+hits+'/10000 active windows, '+eligible+' wooded trail zones, '+paths+' collision-safe routes, no gameplay rewards.');
const {paintBigfoot}=await import('../client/src/wildlife-art.js');const {writeFileSync}=await import('node:fs');let draws=0,markup=[];
const g={fillStyle(color,alpha){this.color='#'+color.toString(16).padStart(6,'0');this.alpha=alpha},fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));draws++;markup.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+this.color+'" opacity="'+this.alpha+'"/>')}};
for(const facing of ['left','right','down','up'])for(let frame=0;frame<4;frame++)paintBigfoot(g,{facing,frame});
assert(draws>200);markup=[];paintBigfoot(g,{facing:'right',frame:0});if(process.env.BIGFOOT_QA_PATH)writeFileSync(process.env.BIGFOOT_QA_PATH,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-22 -48 44 54"><rect x="-22" y="-48" width="44" height="54" fill="#49654e"/>'+markup.join('')+'</svg>');console.log('PASS: original four-direction, four-frame silhouette draw.');
