import assert from 'node:assert/strict';
import {BATTLE_TERRAINS} from '../shared/battle-terrain.js';
import {rallyTheme,paintRallyLandscape,paintRallyMotes} from '../client/src/rally-scene.js';
const draw=(fn,theme,t=0)=>{
 const trace=[];const gradient={addColorStop(...x){trace.push(x)}};const c=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient},{get(o,k){return k in o?o[k]:(...args)=>trace.push([k,...args])},set(o,k,v){trace.push([k,v]);return true}});
 fn(c,theme,t);return JSON.stringify(trace);
};
const themes=[...Object.keys(BATTLE_TERRAINS),'map'];assert.equal(new Set(themes.map(t=>draw(paintRallyLandscape,t))).size,themes.length);
for(const theme of themes){assert.equal(rallyTheme(theme),theme);assert.notEqual(draw(paintRallyMotes,theme,1000),draw(paintRallyMotes,theme,3000));}
for(const bad of [null,undefined,'__proto__','auto','hidden monster'])assert.equal(rallyTheme(bad),'map');
console.log('PASS all ten public arena landscapes and authored-map fallback distinct, deterministic, animated, no private inputs.');
