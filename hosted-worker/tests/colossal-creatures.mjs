import assert from 'node:assert/strict';
import {paintColossalCreature} from '../client/src/colossal-creatures.js';
const keys=['serpent','spider','scorpion','crocodile','bear','wolf','beast','boar','slime','crab','bat','bird'];
function draw(key,t=0,flare=0){let trace=[],col='';const add=(op,args)=>{assert(args.every(Number.isFinite));trace.push([op,col,...args])};
 const c={set fillStyle(v){col=v},get fillStyle(){return col},fillRect(...a){add('rect',a)},beginPath(){add('path',[])},moveTo(...a){add('move',a)},lineTo(...a){add('line',a)},closePath(){add('close',[])},fill(){add('fill',[])},save(){add('save',[])},restore(){add('restore',[])},translate(...a){add('translate',a)},scale(...a){add('scale',a)}};
 assert(paintColossalCreature(c,key,t,{flare}));return trace;
}
const signatures=new Set();
for(const k of keys){const idle=draw(k),moving=draw(k,600,.9);assert(idle.length>55,'detail '+k+' '+idle.length);assert.notDeepEqual(idle,moving,'animation '+k);signatures.add(JSON.stringify(idle));}
assert.equal(signatures.size,keys.length);assert.equal(paintColossalCreature({},'ordinary'),false);
console.log('PASS 12 original 64px boss art silhouettes and attack/idle variations, explicit fallback for other presets.');
