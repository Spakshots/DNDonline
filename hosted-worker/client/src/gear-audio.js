// Original short equipment Foley. No external assets or copyrighted samples.
export function equipmentCue(gear){
 if(!gear)return null;
 if(gear.slot==='armor')return /Leather|Hide/.test(gear.base)?'equip-leather':'equip-armor';
 if(gear.slot==='shield')return 'equip-shield';
 if(/bow/i.test(gear.base))return 'equip-bow';
 if(/sword|rapier|dagger|scimitar/i.test(gear.base))return 'equip-blade';
 if(/quarterstaff|spear/i.test(gear.base))return 'equip-wood';
 return 'equip-heavy';
}
const specs={
 'equip-blade':{length:.32,hits:[[0,.10,.70,3800],[.12,.13,.45,2700],[.25,.06,.26,4100]],tones:[[.08,970,.18,.20],[.13,1680,.13,.15],[.25,2460,.06,.12]]},
 'equip-bow':{length:.29,hits:[[0,.18,.30,800],[.14,.06,.12,1400]],tones:[[.13,166,.16,.75],[.13,336,.10,.30],[.13,508,.07,.13]]},
 'equip-armor':{length:.42,hits:[[0,.07,.39,1800],[.073,.08,.35,2400],[.16,.08,.32,2000],[.27,.14,.28,1700]],tones:[[.018,510,.105,.22],[.08,780,.085,.20],[.17,410,.12,.18],[.28,655,.12,.18]]},
 'equip-leather':{length:.30,hits:[[0,.12,.52,800],[.10,.14,.32,550],[.23,.065,.22,1000]],tones:[[.22,183,.07,.12]]},
 'equip-shield':{length:.27,hits:[[0,.05,.33,1700],[.09,.085,.32,1000]],tones:[[.04,115,.16,.57],[.10,290,.14,.21]]},
 'equip-wood':{length:.25,hits:[[0,.06,.22,900],[.13,.10,.28,1100]],tones:[[.025,164,.19,.54],[.04,350,.09,.18]]},
 'equip-heavy':{length:.34,hits:[[0,.085,.36,2200],[.13,.11,.26,1400]],tones:[[.05,93,.23,.61],[.10,283,.17,.26],[.14,710,.12,.12]]}
};
export function gearSoundSamples(kind,sampleRate=44100){
 const s=specs[kind];if(!s||!Number.isFinite(sampleRate)||sampleRate<8000||sampleRate>192000)return new Float32Array();
 const out=new Float32Array(Math.floor(sampleRate*s.length));let seed=0x4827a1;
 for(const [at,dur,amp,cutoff] of s.hits){let low=0;const alpha=1-Math.exp(-2*Math.PI*cutoff/sampleRate);
  for(let i=0;i<Math.floor(dur*sampleRate);i++){const index=Math.floor(at*sampleRate)+i;if(index>=out.length)break;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/2147483648-1;low+=alpha*(noise-low);const q=i/(dur*sampleRate),env=Math.min(1,q*30)*Math.pow(1-q,2.3);out[index]+=amp*low*env}
 }
 for(const [at,f,dur,amp] of s.tones)for(let i=0;i<Math.floor(dur*sampleRate);i++){const index=Math.floor(at*sampleRate)+i;if(index>=out.length)break;const t=i/sampleRate,q=t/dur;out[index]+=Math.sin(2*Math.PI*f*(t-.12*t*t/dur))*amp*Math.min(1,i/(sampleRate*.004))*Math.exp(-q*5)*Math.min(1,(1-q)*8)}
 let peak=0;for(const x of out)peak=Math.max(peak,Math.abs(x));if(peak>.85)for(let i=0;i<out.length;i++)out[i]*=.85/peak;
 // Gentle fade prevents start/end clicks even when the current animation changes.
 for(let i=0;i<Math.min(128,out.length/2);i++){const q=i/128;out[i]*=q;out[out.length-1-i]*=q}
 return out;
}
