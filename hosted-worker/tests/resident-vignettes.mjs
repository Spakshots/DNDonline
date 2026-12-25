import assert from 'node:assert/strict';import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {residentVignette,vignetteFrame,paintResidentVignette}=await import('../client/src/resident-vignettes.js');
const roles={'Blacksmith':'hammer','Innkeeper':'tankard','Apothecary':'herbs','Priest':'candle','Archivist':'folio','Deckhand':'rope','Porter':'crate','Merchant':'parcel','Scout':'folio'};
for(const [role,style] of Object.entries(roles)){
 const npc={id:'npc:qa:'+role,role,resident:true},v=residentVignette('emberhaven',npc);assert.equal(v.style,style);
 assert.deepEqual(v,residentVignette('emberhaven',npc));const now=v.period-v.seed%v.period+400;
 const idle=vignetteFrame(v,now);assert(idle);assert.equal(idle.style,style);assert(!vignetteFrame(v,now,{afraid:true}));
 assert.equal(!!vignetteFrame(v,now,{moving:true}),v.carry);
 const reduced=vignetteFrame(v,now,{reduced:true});assert.equal(reduced.frame,0);if(!v.carry)assert(!reduced.active);
 for(const dir of ['down','up','side'])for(const flip of [true,false])for(let frame=0;frame<4;frame++){
  const calls=[];paintResidentVignette({fillStyle(c,a){assert(Number.isFinite(c)&&a>=0&&a<=1)},fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite)&&x>=-26&&x+w<=26&&y>=-30&&y+h<=0);calls.push([x,y,w,h])}},{...idle,frame},{dir,flip,bob:1});assert(calls.length)
 }
}
const camper={id:'npc:test:traveler',role:'Traveler'};assert.equal(residentVignette('frostfall',camper).style,'lantern');assert.equal(residentVignette('emberhaven',camper).style,'rope');assert.equal(residentVignette('verdant',camper).style,'herbs');
const smith=residentVignette('emberhaven',{id:'npc:smith',role:'Blacksmith'}),end=smith.period-smith.seed%smith.period+2000;assert(!vignetteFrame(smith,end));assert.deepEqual(vignetteFrame(smith,end,{reduced:true}),vignetteFrame(smith,end+4000,{reduced:true}));
console.log('PASS: deterministic trade-specific civilian props and intermittent idle routines, no forced-motion effects, bounded art and reduced motion.');
