import {animalRecording} from './animal-recordings.js';
// Three different passages from the existing public-domain Herring Gull
// field recording. Keep the original voice; only trim and gently taper edges.
const passages=[[3.46,3.93],[2.39,3.06],[.09,1.46]];
const cache=new Map();
export const GULL_VARIANTS=passages.length;
export function gullCallSamples(variant,rate=16000){
 const key=variant+':'+rate;if(cache.has(key))return cache.get(key);
 const bounds=passages[variant];if(!bounds)return new Float32Array(0);
 const raw=animalRecording('gull',rate),[start,end]=bounds.map(t=>Math.round(t*rate)),out=raw.slice(start,end),fade=Math.round(rate*.035);
 for(let i=0;i<out.length;i++)out[i]*=Math.max(0,Math.min(1,i/fade,(out.length-1-i)/fade));
 cache.set(key,out);return out;
}
// Choose distinct calls without adjacent repeats. A flock occasionally calls
// back once or twice, then leaves a randomly long stretch of surf.
export function nextGullCall(previous=null,random=Math.random){
 const variant=previous?(previous.variant+1+Math.floor(random()*2))%GULL_VARIANTS:Math.floor(random()*GULL_VARIANTS);
 const quick=previous&&previous.burst<2&&random()<.33;
 const gap=previous?(quick?.9+random()*2.6:random()<.32?22+random()*16:8+random()*13):2+random()*5;
 return {variant,gap,burst:quick?previous.burst+1:0,rate:.94+random()*.12,volume:.40+random()*.24};
}
