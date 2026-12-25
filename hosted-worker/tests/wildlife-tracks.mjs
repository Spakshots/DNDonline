import assert from 'node:assert/strict';
import {updateWildlifeTracks,wildlifeTrackFrame,paintWildlifeTracks,MAX_WILDLIFE_TRACKS} from '../client/src/wildlife-tracks.js';
import {wildlifeRoutes,ambientWildlife,encounterWildlife} from '../shared/wildlife.js';
import {canStand,surfaceAt,zoneInfo} from '../shared/map.js';
const step={id:'test',kind:'deer',x:100,y:100,alpha:1,moving:true};
const ops=(kind,surface)=>{const env={surfaceAt:()=>surface,canStand:()=>true};let state=updateWildlifeTracks(null,{...step,kind},1000,env);state=updateWildlifeTracks(state,{...step,kind,x:112},1200,env);assert.equal(state.history.length,1);return state};
const shapes=['deer','wolf','rabbit','bird','bear'].map(kind=>wildlifeTrackFrame(ops(kind,'snow').history,1250).ops);
assert.equal(new Set(shapes.map(JSON.stringify)).size,5);assert(shapes.every(a=>a.every(q=>q.alpha>0&&q.alpha<.5&&q.w>0&&q.h>0)));
for(const surface of ['snow','sand','mud','dirt']){const state=ops('wolf',surface);assert(wildlifeTrackFrame(state.history,1300).alive.length===1);assert(!wildlifeTrackFrame(state.history,9000).alive.length)}
const env={surfaceAt:()=> 'snow',canStand:()=>true},state=ops('wolf','snow');
assert.equal(updateWildlifeTracks(state,{...step,kind:'wolf',x:161},1300,env).history.length,1,'jump resets anchor, never draws trail across a gap');
assert.equal(updateWildlifeTracks(state,{...step,kind:'wolf',x:130,moving:false},1300,env).history.length,1);
assert.equal(updateWildlifeTracks(state,{...step,kind:'wolf',id:'different',x:130},1300,env).history.length,1);
assert.equal(updateWildlifeTracks(state,{...step,kind:'wolf',alpha:.1,x:130},1300,env).anchor,null);
assert.deepEqual(updateWildlifeTracks(state,step,1300,{...env,reduced:true}),{anchor:null,history:[]});
assert.equal(wildlifeTrackFrame(state.history,3500,undefined,{weather:'blizzard',intensity:100}).alive.length,0);
assert.equal(wildlifeTrackFrame(state.history,3500).alive.length,1);
for(const surface of ['wood','grass','stone','bridge','ice']){let s=updateWildlifeTracks(null,step,1000,{...env,surfaceAt:()=>surface});s=updateWildlifeTracks(s,{...step,x:112},1200,{...env,surfaceAt:()=>surface});assert(!s.history.length)}
let actual=0;for(const zone of ['trail:3:2','trail:11:1','trail:8','trail:2:1']){
 const z=zoneInfo(zone);if(!z?.trail)continue;let state=null;
 for(let time=0;time<180000;time+=200){let sight=encounterWildlife(zone,time)||ambientWildlife(zone,time);state=updateWildlifeTracks(state,sight,time,{canStand:(x,y)=>canStand(x,y,zone),surfaceAt:(x,y)=>surfaceAt(zone,x,y)});assert(state.history.length<=MAX_WILDLIFE_TRACKS);for(const q of state.history){assert(canStand(q.x,q.y,zone));actual++}}
}
assert(actual>20,'actual server-derived wildlife creates terrain-valid tracks');
let draws=0;const painted=paintWildlifeTracks({fillStyle(c,a){assert(Number.isFinite(c)&&a>0&&a<.5)},fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));draws++}},state,1300,(x,y)=>({x:2*x,y:y*.5}),{},false);assert(draws>0&&painted.history.length===1);
console.log('PASS wildlife-specific hoof, paw, hopping and bird prints, actual traversable route tracks, weather fade, max size, no phantom/rare or idle tracks and reduced motion.');
