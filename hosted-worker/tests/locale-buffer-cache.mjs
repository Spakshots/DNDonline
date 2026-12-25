import assert from 'node:assert/strict';
const buffers=[],nodes=[],timers=[],param=()=>({value:0,target:0,setTargetAtTime(v){this.target=v}}),node=()=>({connect(){}});
class AudioContext{
 constructor(){this.currentTime=100;this.sampleRate=8000;this.destination={};this.state='running'}
 createBuffer(_,n){const a=new Float32Array(n),b={getChannelData:()=>a,length:n};buffers.push(b);return b}
 createBufferSource(){const n={...node(),loop:false,start(t,offset){this.at=t;this.offset=offset},stop(){this.stopped=true},playbackRate:param()};nodes.push(n);return n}
 createGain(){return {...node(),gain:param()}}
 createBiquadFilter(){return {...node(),frequency:param()}}
}
globalThis.localStorage={getItem:()=>null,setItem(){}};globalThis.window={AudioContext};globalThis.setTimeout=fn=>{timers.push(fn);return timers.length};
const {ambientLocaleSound}=await import('../client/src/audio.js');
const enter=k=>ambientLocaleSound([k],35),leave=()=>{ambientLocaleSound([],35);timers.splice(0).forEach(fn=>fn())};
enter('room-hearth');const first=nodes.at(-1),buffer=first.buffer;assert(first.loop);assert.equal(buffers.length,1);
leave();assert(first.stopped);enter('room-hearth');const next=nodes.at(-1);assert(next!==first&&next.buffer===buffer);assert.equal(buffers.length,1);assert(next.at===100&&next.offset>=0&&next.offset<41);leave();assert(next.stopped);
for(const k of ['room-forge','room-sanctuary','room-archive','room-crypt']){enter(k);leave()}assert.equal(buffers.length,5);
enter('room-hearth');assert.equal(buffers.length,5);assert.equal(nodes.at(-1).buffer,buffer);leave();
enter('room-tavern');leave();assert.equal(buffers.length,6);
enter('room-forge');assert.equal(buffers.length,7,'oldest inactive buffer must be released from the bounded cache');leave();
enter('room-hearth');assert.equal(buffers.length,7,'recently reused buffer remains in LRU');assert.equal(nodes.at(-1).buffer,buffer);leave();
assert(nodes.every(n=>n.stopped));console.log('PASS repeated room transitions reuse waveform buffers with randomized loop phase, five-entry LRU evicts older textures, each actual source fades/stops.');
