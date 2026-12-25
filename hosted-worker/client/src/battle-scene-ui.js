import {BATTLE_SCENE_CUES,BATTLE_CUE_DURATIONS,battleCuePreview} from '../../shared/battle-scene-cues.js';
const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e};
export function setupBattleSceneUI(container,request){
 const details=make('details'),summary=make('summary','Arena scene cues'),body=make('div');details.className='board-sidebar-details battle-scene-controls';details.hidden=true;body.className='board-sidebar-group';
 const note=make('small','Set the mood for this battle. Cosmetic only; no damage, conditions or dice.');note.className='dm-help';
 const preset=make('select'),duration=make('select');preset.setAttribute('aria-label','Arena scene preset');duration.setAttribute('aria-label','Arena cue duration');
 for(const [id,v] of Object.entries(BATTLE_SCENE_CUES))preset.add(new Option(v.title,id));
 for(const v of BATTLE_CUE_DURATIONS)duration.add(new Option(v+' seconds',String(v)));duration.value='6';
 const title=make('input');title.maxLength=42;title.setAttribute('aria-label','Arena cue title');const message=make('textarea');message.maxLength=120;message.rows=2;message.setAttribute('aria-label','Arena cue narration');
 const field=(label,node)=>{const e=make('label',label);e.append(node);return e};
 const fire=make('button','Show scene');fire.type='button';fire.className='primary';const status=make('small');status.setAttribute('role','status');status.className='dm-help';
 body.append(note,field('Scene',preset),field('Duration',duration),field('Title (optional)',title),field('Narration (optional)',message),fire,status);details.append(summary,body);container.append(details);
 let id=null,host=false,pending=false,until=0,timer=0;
 function refresh(){
  const p=BATTLE_SCENE_CUES[preset.value];title.placeholder=p.title;message.placeholder=p.message;
  const wait=Math.max(0,until-Date.now());fire.disabled=pending||wait>0||!host||!id;fire.textContent=pending?'Sending…':wait>0?'Scene playing…':'Show scene';clearTimeout(timer);if(wait>0)timer=setTimeout(refresh,wait+50)
 }
 preset.onchange=()=>{title.value='';message.value='';status.textContent='';refresh()};
 fire.onclick=()=>{if(fire.disabled)return;const input={encounterId:id,preset:preset.value,duration:Number(duration.value),title:title.value,message:message.value},plan=battleCuePreview(input);if(plan.error){status.textContent=plan.error;return}const ticket=id;pending=true;refresh();request('board-scene-cue',input,r=>{if(ticket!==id)return;pending=false;if(r){until=Date.now()+plan.duration*1000;status.textContent='Scene sent to '+r.count+' battle viewer'+(r.count===1?'':'s')+'.'}else status.textContent='Scene not sent. Wait for any existing cue to fade.';refresh()})};
 refresh();
 return {receive(board,isHost){host=!!isHost;const next=board?.encounter?.phase==='active'?board.encounter.id:null;details.hidden=!host||!next;if(next!==id){id=next;pending=false;until=0;title.value='';message.value='';status.textContent='';details.open=false}refresh()}}
}
