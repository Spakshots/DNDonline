import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {companionNameGeometry} from '../client/src/companion-art.js';
import {worldNameLanes} from '../client/src/world-name-lanes.js';
const pet=(id,x,y,species)=>{const g=companionNameGeometry(species);return {id:'pet:'+id,x,y:y-g.top-3,width:40,height:7,art:{left:x-g.halfWidth,right:x+g.halfWidth,top:y-g.top,bottom:y+1}}};
const player={id:'hero',self:true,x:320,y:200,width:28,height:8,art:{left:310,right:330,top:202,bottom:235}};
const rows=[player,pet('sledge',337,225,'husky'),pet('Moonwind',303,224,'horse')];
const layout=worldNameLanes(rows);for(const p of layout.values())assert.deepEqual(p,{dx:0,dy:0});
for(const species of ['horse','mule','camel','husky','wolf','fox']){const g=companionNameGeometry(species);assert(g.top>0&&g.halfWidth>0)}
const source=readFileSync(new URL('../client/src/world.js',import.meta.url),'utf8');
assert.match(source,/if\(data\.ownerId&&typeof data\.name==='string'/);assert.match(source,/nameLabel\.text!==data\.name\)a\.nameLabel\.setText\(data\.name\)/);assert.match(source,/nameLabel\?\.destroy\(\)/);assert.match(source,/companionNameGeometry\(data\.species\)\.top-3/);assert.match(source,/data\.name,\{fontFamily:'Pixelify',fontSize:'6px'/);assert(!source.includes('pet.nameLabel.x+='));
console.log('PASS single owned-pet name label, species silhouette spacing, fixed player/companion anchors, rename and removal paths.');
