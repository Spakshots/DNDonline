import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
const {scenicRegister}=await import('../client/src/atlas-vistas.js');
const lake='district:frostglass-lake',dune='trail:8',summit='skywatch',window='story:skywatch:0:upper';
const a=scenicRegister({vistaJournal:[lake]},dune,[dune,window],{[dune]:'Copper Coast'});
assert.equal(a.total,23);assert.equal(a.recorded,1);assert.equal(a.undiscovered,20);assert.deepEqual(a.rows.map(v=>v.id),[dune,window,lake]);
assert(a.rows[0].here&&!a.rows[0].recorded&&a.rows[0].location==='Copper Coast');assert(a.rows[2].recorded&&a.rows[2].outdoor);assert(!JSON.stringify(a).includes('At the Edge of the Sky'));
const other=scenicRegister({vistaJournal:[]},summit,[]);assert.equal(other.recorded,0);assert.equal(other.rows.length,1);assert.equal(other.rows[0].id,summit);assert(!JSON.stringify(other).includes('Mirror of Winter'));
const unknown=scenicRegister({},'emberhaven',[]);assert.equal(unknown.undiscovered,23);assert.deepEqual(unknown.rows,[]);
console.log('PASS scenic book lists recorded and discovered viewpoints only, current ones first; unknown locations stay hidden and renamed markers are supported.');

const watch='story:frostfall:3:upper',known=scenicRegister({vistaJournal:[watch]},'frostfall',[watch]);assert(known.rows.some(r=>r.id===watch&&r.recorded&&r.name==='Lanterns Across the White Valley'));assert(!JSON.stringify(unknown).includes('Lanterns Across the White Valley'));
