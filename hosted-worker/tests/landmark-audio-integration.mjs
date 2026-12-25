import assert from 'node:assert/strict';
const gains=[],panners=[],nodes=[];
const param=()=>({value:0,target:0,setTargetAtTime(v){this.target=v}});
const base=()=>({connect(){}});
class AudioContext{
 constructor(){this.sampleRate=22050;this.currentTime=0;this.destination={}}
 createBuffer(_,n){const v=new Float32Array(n);return {getChannelData:()=>v}}
 createBufferSource(){const v={...base(),start(){},loop:false};nodes.push(v);return v}
 createGain(){const v={...base(),gain:param()};gains.push(v);return v}
 createBiquadFilter(){return {...base(),frequency:param()}}
 createStereoPanner(){const v={...base(),pan:param()};panners.push(v);return v}
}
globalThis.localStorage={getItem:()=>null,setItem(){}};
globalThis.window={AudioContext};
const {landmarkSound,toggleMuted,setMasterVolume,getMasterVolume}=await import('../client/src/audio.js');
landmarkSound(null);assert.equal(nodes.length,0);
landmarkSound({river:{gain:.012,pan:.5},fire:{gain:.009,pan:-.3}});assert.equal(nodes.length,2);
assert(nodes.every(n=>n.loop));assert.equal(gains[0].gain.target,.012);assert.equal(panners[1].pan.target,-.3);
const [river,master,ambientBus,fire]=gains;assert.equal(ambientBus.gain.value,1);assert.equal(master.gain.value,3);assert.equal(getMasterVolume(),300);setMasterVolume(200);assert.equal(master.gain.target,2);toggleMuted();assert([river,fire,master].every(g=>g.gain.target===0));
landmarkSound({river:{gain:.02,pan:-.1}});assert.equal(gains[0].gain.target,0);assert.equal(panners[0].pan.target,-.1);
toggleMuted();assert.equal(gains[0].gain.target,.02);assert.equal(fire.gain.target,0);assert.equal(master.gain.target,2);
landmarkSound(null);assert.equal(river.gain.target,0);assert.equal(fire.gain.target,0);assert.equal(master.gain.target,2);
landmarkSound({fire:{gain:.01,pan:.1}});assert.equal(nodes.length,2);assert.equal(fire.gain.target,.01);setMasterVolume(999);assert.equal(master.gain.target,4);setMasterVolume(-10);assert.equal(master.gain.target,0);setMasterVolume(125);assert.equal(master.gain.target,1.25);
console.log('PASS: reusable independent audio loops, auto pan, fade to silence, mute while moving and unmute at updated position.');
