import {ENEMY_PRESETS,reinforcementPreview} from '../../shared/encounter.js';
const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e};
export function setupReinforcementUI(container,request){
 const details=make('details'),summary=make('summary','Reinforcements'),body=make('div');details.className='board-sidebar-details reinforcement-controls';details.hidden=true;body.className='board-sidebar-group';
 const note=make('small','Add enemies from a clear edge. They join at the end of initiative; the current turn stays intact.');note.className='dm-help';
 const preset=make('select'),side=make('select'),count=make('select'),difficulty=make('select'),name=make('input');
 for(const [key,value] of Object.entries(ENEMY_PRESETS))preset.add(new Option(value.name,key));
 for(const [key,value] of [['auto','Automatic'],['north','North'],['east','East'],['west','West'],['south','South']])side.add(new Option(value,key));
 for(let i=1;i<=4;i++)count.add(new Option(String(i),String(i)));for(let i=1;i<=10;i++)difficulty.add(new Option(String(i),String(i)));difficulty.value='5';
 for(const [node,label] of [[preset,'Reinforcement creature'],[side,'Reinforcement entry edge'],[count,'Reinforcement count'],[difficulty,'Reinforcement difficulty'],[name,'Reinforcement name']])node.setAttribute('aria-label',label);
 name.maxLength=60;name.placeholder='Default creature name';
 const field=(label,node)=>{const e=make('label',label);e.append(node);return e};
 const grid=make('div');grid.className='reinforcement-grid';grid.append(field('Number',count),field('Difficulty',difficulty));
 const preview=make('div');preview.className='hazard-preview';preview.setAttribute('aria-live','polite');const add=make('button','Preview & confirm');add.type='button';add.className='primary';const status=make('small');status.setAttribute('role','status');status.className='dm-help';
 body.append(note,field('Creature',preset),grid,field('Entry edge',side),field('Name (optional)',name),preview,add,status);details.append(summary,body);container.append(details);
 let board=null,host=false,id=null,armed=null,armedRating=null,busy=false,busyType='',lastPreview='',current=null,draftEnabled=false;
 const input=()=>({encounterId:id,preset:preset.value,count:Number(count.value),difficulty:Number(difficulty.value),side:side.value,name:name.value});
 function disarm(){armed=null;armedRating=null;status.textContent=''}
 function update(){
  if(details.hidden||!details.open)return;
  current=reinforcementPreview(board,input());
  if(armed&&armed!==current.stamp)disarm();
  const key=JSON.stringify(current);if(key!==lastPreview){lastPreview=key;preview.replaceChildren();if(current.error)preview.append(make('small',current.error));else{
   const first=current.additions[0];preview.append(make('strong',current.additions.length+' × '+(name.value.trim()||ENEMY_PRESETS[preset.value].name)),make('small',first.hp+' HP · AC '+first.ac+' · '+(first.attack>=0?'+':'')+first.attack+' to hit · d'+first.die+(first.damage>=0?'+':'')+first.damage),make('small','Arrive from '+current.side+' · no dice or turn reset'))
  }}
  for(const el of [preset,side,count,difficulty,name])el.disabled=busy;
  add.disabled=busy||!!current.error;add.textContent=busy?(busyType==='preview'?'Estimating…':'Adding…'):armed?'Confirm arrival':'Preview & confirm';
 }
 details.ontoggle=()=>{draftEnabled=details.open;update()};
 for(const el of [preset,side,count,difficulty,name])el.addEventListener('input',()=>{draftEnabled=true;disarm();update()});
 add.onclick=()=>{
  if(add.disabled)return;update();if(current.error)return;
  const ticket=id;
  if(armed!==current.stamp){
   draftEnabled=true;busy=true;busyType='preview';const expected=current.stamp,payload=input();update();
   request('board-reinforcements-preview',payload,r=>{if(ticket!==id)return;busy=false;busyType='';update();
    if(!r||r.stamp!==expected||current.stamp!==expected){disarm();status.textContent='The battle changed. Review the updated arrival plan.';update();return}
    armed=expected;armedRating=r.rating;status.textContent='Estimated difficulty '+r.rating+'/10 · '+r.rewards.xp+' XP and '+r.rewards.gold+' GP each'+(r.rewards.loot?' · 50% item chance per enemy each'+(r.rewards.legendaryChance?' · Boss drop: 75% Epic / 25% Legendary':''):' · No gear')+'. Confirm arrival.';update()
   });return
  }
  busy=true;busyType='apply';const payload={...input(),confirm:true,stamp:current.stamp,expectedRating:armedRating};update();request('board-reinforcements',payload,r=>{if(ticket!==id)return;busy=false;busyType='';disarm();if(r)draftEnabled=false;status.textContent=r?r.count+' joined · encounter rating '+r.rating+'/10.':'Arrival not applied. Review the current preview.';update()})
 };
 return {receive(next,isHost){board=next;host=!!isHost;const nextId=next?.encounter?.phase==='active'?next.encounter.id:null;details.hidden=!host||!nextId;if(id!==nextId){id=nextId;armed=null;armedRating=null;busy=false;busyType='';draftEnabled=false;lastPreview='';name.value='';difficulty.value=String(next?.encounter?.difficulty||5);details.open=false;status.textContent=''}update()},draft(){if(!draftEnabled||!host||details.hidden||!details.open||!details.getClientRects().length||!current||current.error)return null;return current}}
}
