import assert from 'node:assert/strict';
const gains=[],nodes=[],timers=[];
const param=()=>({value:0,target:0,setTargetAtTime(v){this.target=v}});
const base=()=>({connect(){}});
class AudioContext{constructor(){this.sampleRate=16000;this.currentTime=0;this.destination={}}
 createBuffer(_,n){const v=new Float32Array(n);return {getChannelData:()=>v}}
 createBufferSource(){const v={...base(),start(){},stop(){this.stopped=true},loop:false};nodes.push(v);return v}
 createGain(){const v={...base(),gain:param()};gains.push(v);return v}
 createBiquadFilter(){return {...base(),frequency:param(),Q:param()}}
}
globalThis.localStorage={getItem:()=>null,setItem(){}};globalThis.window={AudioContext};
globalThis.setTimeout=(fn,ms)=>{timers.push(fn);return timers.length};
const {ambientSound,ambientLocaleSound,toggleMuted,setMasterVolume}=await import('../client/src/audio.js');
ambientSound('desert',35);assert.equal(nodes.length,1);
ambientLocaleSound(['city'],35);assert.equal(nodes.length,2);
const [baseGain,master,ambientBus,city]=gains;assert.equal(ambientBus.gain.value,1);assert(baseGain.gain.target>0&&city.gain.target>0);assert(nodes.every(n=>n.loop));
ambientLocaleSound(['city'],60);assert.equal(nodes.length,2);assert(Math.abs(city.gain.target-.042)<.001);assert(baseGain.gain.target>0);
toggleMuted();assert.equal(master.gain.target,0);ambientLocaleSound(['ship'],35);assert.equal(city.gain.target,0);assert.equal(nodes.length,4);timers.splice(0).forEach(fn=>fn());assert(nodes[1].stopped);
toggleMuted();setMasterVolume(125);assert.equal(master.gain.target,1.25);assert(gains.at(-2).gain.target>0);
ambientLocaleSound([],35);assert.equal(gains.at(-2).gain.target,0);assert(baseGain.gain.target>0);assert(nodes[3].stopped);timers.splice(0).forEach(fn=>fn());assert(nodes[2].stopped);
console.log('PASS: independent environment layer, no duplicate loops, mute/master and region fade/stop while biome base remains.');
