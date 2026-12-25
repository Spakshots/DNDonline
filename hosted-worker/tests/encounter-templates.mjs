import assert from 'node:assert/strict';import {writeFileSync} from 'node:fs';
import {ENEMY_PRESETS,ENCOUNTER_TEMPLATES,encounterTemplate,validateEncounter,encounterTransition} from '../shared/encounter.js';
import {paintEnemy} from '../client/src/enemy-art.js';import {newCharacter} from '../shared/rules.js';
assert.equal(ENCOUNTER_TEMPLATES['frostbound-mob'].region,'Snow');
const frost=encounterTemplate('frostbound-mob');
assert.equal(frost.terrain,'snow');
assert.deepEqual(frost.enemies.map(e=>e.preset),Array(3).fill('frostzombie'));
assert.equal(new Set(frost.enemies.map(e=>e.name)).size,3);
const keys=Object.keys(ENEMY_PRESETS),sprites=new Map(),out=[];
for(const [i,k] of keys.entries()){let ops=[];const c={fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));assert(x>=0&&y>=0&&x+w<=32&&y+h<=36);ops.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+this.fillStyle+'"/>')}};assert(paintEnemy(c,k));assert(ops.length>=9,k+' '+ops.length);const image=ops.join('');assert(!sprites.has(image));sprites.set(image,k);out.push('<g transform="translate('+((i%6)*100+20)+' '+(Math.floor(i/6)*100+4)+')"><g transform="scale(1.8)">'+image+'</g></g><text x="'+((i%6)*100+50)+'" y="'+(Math.floor(i/6)*100+83)+'" text-anchor="middle" fill="#f9e5b8" font-size="10">'+k+'</text>')}
if(process.env.ENEMY_QA)writeFileSync(process.env.ENEMY_QA,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 '+(Math.ceil(keys.length/6)*100)+'"><rect width="100%" height="100%" fill="#20372d"/>'+out.join('')+'</svg>');
let i=0;const id=()=>('id-'+(++i)),roll=()=>11;
for(const k of Object.keys(ENCOUNTER_TEMPLATES)){const t=encounterTemplate(k);assert(!validateEncounter(t).error,k);const b={objects:[],turns:[],round:0,active:false};const p={...newCharacter(),id:'p',name:'Party member',race:0};p.abilities.DEX=18;const players={p};
 assert(encounterTransition(b,players,'p',false,'save',t,id,roll).error);assert(encounterTransition(b,players,'dm',true,'save',t,id,roll).ok);assert(encounterTransition(b,players,'dm',true,'queue',{draftId:b.encounterDraft.id},id,roll).ok);assert(encounterTransition(b,players,'p',false,'join',{id:b.encounter.id},id,roll).ok);assert(encounterTransition(b,players,'dm',true,'begin',{id:b.encounter.id},id,roll).ok);
 assert.deepEqual(b.objects.filter(o=>!o.ownerId).map(o=>o.enemyPreset),t.enemies.map(e=>e.preset));assert(b.objects.every(o=>o.hp>0));assert.equal(b.turns.find(t=>t.id===b.objects.find(o=>o.ownerId==='p').id).initiative,15);
}
console.log('PASS: '+keys.length+' distinct original enemy sprites and '+Object.keys(ENCOUNTER_TEMPLATES).length+' editable, validated encounters with real spawned tokens.');
