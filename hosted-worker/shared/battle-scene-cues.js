// A cinematic cue is narration, not an attack, condition, or dice roll.
export const BATTLE_SCENE_CUES=Object.freeze({
 fog:{title:'Veil of mist',message:'A cold mist rolls across the battlefield.',color:'#c5dcd5',sound:'arena-cue-fog'},
 quake:{title:'The earth trembles',message:'The ground rumbles beneath your feet.',color:'#e6b386',sound:'arena-cue-quake'},
 arcane:{title:'Arcane awakening',message:'Ancient sigils flicker to life around the arena.',color:'#ceb5fc',sound:'arena-cue-arcane'},
 embers:{title:'Scorching air',message:'The wind carries a shower of burning embers.',color:'#ffbb78',sound:'arena-cue-embers'},
 frost:{title:'Frozen wind',message:'A bitter gust sweeps through the arena.',color:'#a5e1ff',sound:'arena-cue-frost'},
 rally:{title:'A spark of hope',message:'Golden light glimmers through the darkness.',color:'#f8d88b',sound:'arena-cue-rally'}
});
export const BATTLE_CUE_DURATIONS=Object.freeze([4,6,10]);
const tidy=(v,max)=>typeof v==='string'&&v.length<=max?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim():null;
export function battleCuePreview(input){
 const preset=Object.hasOwn(BATTLE_SCENE_CUES,input?.preset)?BATTLE_SCENE_CUES[input.preset]:null;
 if(!preset||!BATTLE_CUE_DURATIONS.includes(input.duration))return {error:'Choose an arena cue and duration.'};
 const title=tidy(input.title??'',42),message=tidy(input.message??'',120);
 if(title===null||message===null)return {error:'Use a title of 42 characters or fewer and narration of 120 or fewer.'};
 return {preset:input.preset,title:title||preset.title,message:message||preset.message,duration:input.duration}
}
export function battleCuePlan(board,input,players,host,now,makeId){
 if(!board?.active||board.encounter?.phase!=='active'||!board.round||board.encounter.id!==input?.encounterId)return {error:'The active encounter changed. Open the cue for this battle.'};
 const cue=battleCuePreview(input);if(cue.error)return cue;
 if(board.arenaCue?.encounterId===board.encounter.id&&Number(board.arenaCue.until)>now)return {error:'Wait for the current arena cue to fade.'};
 const recipients=[...new Set([host,...(board.encounter.members||[]).filter(id=>players[id]&&!players[id].ghost)])];
 return {cue:{...cue,encounterId:board.encounter.id,cueId:makeId(),startedAt:now},recipients,until:now+cue.duration*1000}
}
