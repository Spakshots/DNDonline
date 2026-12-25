import {sound} from './audio.js';
import {worldLocations} from '/shared/map.js';
import {SCENE_TONES,SCENE_DURATIONS,scenePresentation} from '/shared/event-triggers.js';
import {WEATHER} from '/shared/environment.js';
import {ENEMY_PRESETS} from '/shared/encounter.js';

const $=id=>document.getElementById(id);
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
const labels={dialogue:'Dialogue',trap:'Trap',weather:'Environment cue',ambush:'Ambush'};
function option(label,value){return new Option(label,value)}
function select(label,options){const el=make('select');el.setAttribute('aria-label',label);for(const [name,value] of options)el.add(option(name,value));return el}
function input(label,type,value,min,max){const e=make('input');e.type=type;e.value=value;e.setAttribute('aria-label',label);if(min!==undefined)e.min=min;if(max!==undefined)e.max=max;return e}
function field(label,el){const l=make('label',label);l.append(el);return l}
function button(text,f,cls){const b=make('button',text,cls);b.type='button';b.onclick=f;return b}

export function setupTriggers({socket,self,roster,names,onOpen,onClose}){
 const panel=$('trigger-panel'),editor=$('trigger-editor'),status=$('trigger-status');
 let list=[],places=worldLocations(),selected=null,dirty=false,confirmKey='',generation=0,host=false,cueTimer=0;
 function rpc(action,data,done){
  socket.timeout(6000).emit('dm-trigger',{action,data},(err,r)=>{if(err||r?.error){status.textContent=r?.error||'Connection timed out.';sound('error');return}list=r.triggers||list;places=r.locations||places;done?.(r)})
 }
 function draw(id){
  selected=list.find(t=>t.id===id)||null;dirty=false;confirmKey='';generation++;editor.replaceChildren();
  const menu=select('Saved scene',[['+ New scene',''],...list.map(t=>[t.name+' · '+labels[t.kind]+(t.once&&t.fired?' · fired':''),t.id])]);menu.value=selected?.id||'';
  menu.onchange=()=>{status.textContent='';draw(menu.value)};
  const name=input('Event name','text',selected?.name||'');name.maxLength=60;
  const tone=select('Cue tone',SCENE_TONES.map(v=>[v==='auto'?'Automatic':v[0].toUpperCase()+v.slice(1),v]));tone.value=scenePresentation(selected).tone;
  const duration=select('Cue duration',SCENE_DURATIONS.map(v=>[v+' seconds',String(v)]));duration.value=String(scenePresentation(selected).duration);
  const kind=select('Scene type',Object.entries(labels).map(([v,l])=>[l,v]));kind.value=selected?.kind||'dialogue';
  const message=make('textarea');message.setAttribute('aria-label','Narration');message.maxLength=320;message.rows=3;message.value=selected?.message||'';
  const once=input('One-time scene','checkbox','');once.checked=selected?.once||false;once.setAttribute('role','switch');
  const scope=select('Audience',[['Online party','party'],['Players in a location','location'],['One chosen player','player']]);scope.value=selected?.scope||'party';
  const zone=select('Location',places.map(z=>[(z.id.startsWith('custom:')?'Custom · ':'')+(names()[z.id]||z.name),z.id]));if(selected?.zone&&!places.some(z=>z.id===selected.zone))zone.add(option('Unavailable location · choose another',selected.zone));zone.value=selected?.zone||zone.options[0]?.value;
  const damage=input('Damage HP','number',selected?.damage||5,1,50);
  const weather=select('Weather',WEATHER.map(v=>[v[0].toUpperCase()+v.slice(1),v]));weather.value=selected?.weather||'mist';
  const intensity=input('Weather intensity','range',selected?.intensity??60,0,100),intensityOut=make('output',intensity.value+'%');intensity.oninput=()=>{intensityOut.textContent=intensity.value+'%'};
  const preset=select('Enemy preset',Object.entries(ENEMY_PRESETS).map(([k,v])=>[v.name,k]));preset.value=selected?.preset||'scout';
  const count=input('Enemy count','number',selected?.count||2,1,6),difficulty=input('Difficulty','number',selected?.difficulty||5,1,10);
  const audience=field('Audience',scope),location=field('Location',zone),trap=field('Damage (character HP)',damage),weatherGroup=make('div',undefined,'trigger-subgrid'),ambushGroup=make('div',undefined,'trigger-subgrid');
  const intensityLabel=field('Weather intensity',intensity);intensityLabel.append(intensityOut);weatherGroup.append(field('Campaign weather',weather),intensityLabel);ambushGroup.append(field('Enemy',preset),field('Number',count),field('Difficulty',difficulty),make('small','Firing an ambush opens an encounter queue. Players choose whether to join. Your existing encounter draft is preserved.'));
  const repeat=field('Fire only once',once);repeat.className='trigger-check';
  const target=select('Target player',[['Choose an online player',''],...roster().filter(p=>p.id!==self()&&p.active).map(p=>[p.name,p.id])]),targetLabel=field('Target player at activation',target);
  const save=button(selected?'Save changes':'Save scene',()=>{const ticket=generation;rpc('save',{id:selected?.id,trigger:{kind:kind.value,name:name.value,message:message.value,once:once.checked,tone:tone.value,duration:Number(duration.value),scope:scope.value,zone:zone.value,damage:Number(damage.value),weather:weather.value,intensity:Number(intensity.value),preset:preset.value,count:Number(count.value),difficulty:Number(difficulty.value)}},r=>{if(ticket!==generation)return;const current=selected?.id||list.at(-1)?.id;draw(current);status.textContent=r.message;sound('choose')})},'primary');
  const fire=button('Fire scene',()=>{
   if(!selected||dirty)return;const targetId=target.value;if(selected.scope==='player'&&!targetId){status.textContent='Choose an online player.';return}
   const key=selected.id+':'+targetId;if(confirmKey!==key){confirmKey=key;fire.textContent='Confirm activation';const who=selected.kind==='weather'?'the whole campaign':selected.kind==='ambush'?'an encounter invitation':selected.scope==='player'?target.selectedOptions[0].textContent:selected.scope==='location'?'online players in '+(names()[selected.zone]||places.find(z=>z.id===selected.zone)?.name):'the online party';status.textContent='Confirm: '+selected.name+' → '+who+(selected.kind==='trap'?', up to '+selected.damage+' HP per player.':'.');return}
   confirmKey='';fire.disabled=true;const ticket=generation;rpc('fire',{id:selected.id,playerId:targetId,confirm:true},r=>{if(ticket!==generation)return;draw(selected.id);status.textContent=r.message;sound('join')});setTimeout(()=>{if(ticket===generation){fire.disabled=false;fire.textContent='Fire scene'}},6500)
  });
  const del=button('Remove scene',()=>{if(!selected)return;const key='delete:'+selected.id;if(confirmKey!==key){confirmKey=key;del.textContent='Confirm remove';status.textContent='Remove this saved scene? This does not undo effects already applied.';return}rpc('delete',{id:selected.id},r=>{draw(null);status.textContent=r.message})});
  const actions=make('div',undefined,'trigger-actions');actions.append(save,fire,del);
  const preview=button('Preview cue',()=>{if(!name.value.trim()||!message.value.trim()){status.textContent='Enter a title and narration first.';return}displayCue({kind:kind.value,name:name.value.trim(),message:message.value.trim(),tone:tone.value,duration:Number(duration.value)},true);status.textContent='Preview only. No scene effects were applied.';});
  const presentation=make('div',undefined,'trigger-subgrid');presentation.append(field('Cue tone',tone),field('Cue duration',duration),preview);
  function refresh(){
   const scoped=['dialogue','trap'].includes(kind.value);audience.hidden=!scoped;location.hidden=!scoped||scope.value!=='location';trap.hidden=kind.value!=='trap';weatherGroup.hidden=kind.value!=='weather';ambushGroup.hidden=kind.value!=='ambush';targetLabel.hidden=!selected||dirty||!scoped||scope.value!=='player';
   fire.disabled=!selected||dirty||selected.once&&selected.fired>0;del.disabled=!selected;fire.textContent='Fire scene';del.textContent='Remove scene';
  }
  function changed(){dirty=true;confirmKey='';status.textContent='Save changes before firing.';refresh()}
  for(const el of [name,kind,message,tone,duration,once,scope,zone,damage,weather,intensity,preset,count,difficulty])el.addEventListener('input',changed);target.onchange=()=>{confirmKey='';refresh()};
  editor.append(field('Saved scenes',menu),field('Event name',name),field('Scene type',kind),field('Narration',message),presentation,audience,location,trap,weatherGroup,ambushGroup,repeat,targetLabel,actions);refresh()
 }
 $('dm-trigger-open').onclick=()=>{if(!host)return;onOpen();panel.hidden=false;status.textContent='Loading scenes…';rpc('list',{},()=>{draw(null);status.textContent=''})};
 $('trigger-close').onclick=()=>{panel.hidden=true;onClose()};
 socket.on('board-state',state=>{host=state.dm===true&&(!state.campaign||state.campaign.role==='host');if(!host)panel.hidden=true});
 function displayCue(data,preview=false){
  if(!data?.name||!data?.message)return;const cue=$('scene-cue'),{tone,duration}=scenePresentation(data);clearTimeout(cueTimer);cue.dataset.kind=data.kind;cue.dataset.tone=tone;cue.style.setProperty('--cue-duration',duration+'s');cue.hidden=false;
  $('scene-kind').textContent=(preview?'Preview · ':'')+(labels[data.kind]||'Scene');$('scene-title').textContent=data.name;
  $('scene-text').textContent=data.message+(!preview&&data.kind==='trap'?' · −'+(data.damage||0)+' HP'+(data.absorbed?' · '+data.absorbed+' THP absorbed':''):'');
  cue.classList.remove('cue-in');void cue.offsetWidth;cue.classList.add('cue-in');
  if(tone!=='silent')sound(tone==='auto'?(data.kind==='trap'?'error':'join'):'scene-'+tone);
  cueTimer=setTimeout(()=>cue.hidden=true,duration*1000);
 }
 socket.on('scene-cue',data=>displayCue(data));
}
