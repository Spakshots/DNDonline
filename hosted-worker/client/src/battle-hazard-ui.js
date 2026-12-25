import {BATTLE_HAZARDS,hazardEligible,hazardBlocked,previewBattleHazard,HAZARD_RADII,hazardAreaTargets} from '../../shared/battle-hazards.js';
const make=(tag,text)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el};
export function setupBattleHazardUI(container,request){
 const details=make('details'),summary=make('summary','Arena hazards'),body=make('div');details.className='board-sidebar-details battle-hazard-controls';details.hidden=true;body.className='board-sidebar-group';
 const note=make('small','Optional DM-controlled damage. No automatic dice or hazards.');note.className='dm-help';
 const preset=make('select');preset.setAttribute('aria-label','Arena hazard');for(const [id,v] of Object.entries(BATTLE_HAZARDS))preset.add(new Option(v.name,id));
 const amount=make('input');amount.type='number';amount.min=1;amount.max=50;amount.step=1;amount.value=BATTLE_HAZARDS[preset.value].damage;amount.setAttribute('aria-label','Hazard damage');
 const typeHint=make('small',BATTLE_HAZARDS[preset.value].type+' damage');typeHint.className='dm-help';
 const fields=make('div');fields.className='hazard-fields';const a=make('label','Hazard'),b=make('label','Damage');a.append(preset);b.append(amount);fields.append(a,b);
 const areaControls=make('div');areaControls.className='hazard-area-controls';const radius=make('select');radius.setAttribute('aria-label','Hazard grid radius');for(const n of HAZARD_RADII)radius.add(new Option(n+' ft',n));radius.value='10';const place=make('button','Place area');place.type='button';const areaMode=make('small','Select manually, or place a grid area.');areaMode.className='dm-help';areaMode.setAttribute('role','status');areaControls.append(radius,place,areaMode);
 const targets=make('div');targets.className='hazard-targets';targets.setAttribute('role','group');targets.setAttribute('aria-label','Hazard targets');
 const opts=make('div');opts.className='board-inline';const party=make('button','Party'),foes=make('button','Enemies'),clear=make('button','Clear');for(const el of [party,foes,clear])el.type='button';opts.append(party,foes,clear);
 const saving=make('div');saving.className='hazard-saving';const saveMode=make('select');saveMode.setAttribute('aria-label','Hazard saving throw rule');for(const [value,label] of [['off','No save · full damage'],['half','Success · half damage'],['none','Success · no damage']])saveMode.add(new Option(label,value));const sl=make('label','Saving throws');sl.append(saveMode);const saveHelp=make('small','Mark each selected combatant’s result after their roll or your ruling.');saveHelp.className='dm-help';saving.append(sl,saveHelp);saveHelp.hidden=true;
 const preview=make('div');preview.className='hazard-preview';preview.setAttribute('aria-live','polite');const apply=make('button','Preview & confirm');apply.type='button';apply.className='primary';
 const status=make('small');status.setAttribute('role','status');status.className='dm-help';
 body.append(note,fields,typeHint,areaControls,saving,make('label','Affected combatants'),opts,targets,preview,apply,status);details.append(summary,body);container.append(details);
 let board=null,host=false,encounter=null,selected=new Set(),key='',previewKey='',armed=null,busy=false,area=null,picking=false,rulings=new Map();
 const data=()=>({preset:preset.value,amount:Number(amount.value),targetIds:[...selected],...(area?{area:{...area}}:{}),...(saveMode.value==='off'?{}:{savingThrow:{onSuccess:saveMode.value,results:[...selected].map(id=>({id,passed:rulings.get(id)}))}})});
 const disarm=()=>{armed=null;status.textContent='';apply.textContent='Preview & confirm'};
 function plan(){
  if(!host||details.hidden)return;
  const input=data(),blocked=hazardBlocked(board),out=blocked?{error:blocked}:previewBattleHazard(board,input);
  if(armed&&armed!==out.stamp)disarm();
  const pk=JSON.stringify(out);
  if(pk!==previewKey){previewKey=pk;preview.replaceChildren();if(out.error){preview.append(make('small',selected.size||blocked?out.error:'Select combatants to preview damage.'))}else for(const r of out.rows){const row=make('div');row.className='hazard-forecast';const title=make('strong',r.name),loss=make('small',(r.saveResult?'Save '+r.saveResult+' · ':'')+(r.affinity==='immune'?'Immune · ':'')+(r.affinity&&r.affinity!=='immune'?r.affinity+' · ':'')+r.hp+' → '+r.remaining+' HP'+(r.absorbed?' · '+r.absorbed+' THP absorbed':''));row.append(title,loss);preview.append(row)}}
  apply.disabled=busy||picking||!!out.error;apply.textContent=busy?'Applying…':armed?'Confirm hazard':'Preview & confirm';
  return out
 }
 function update(){
  if(!host||details.hidden)return;
  const available=hazardEligible(board),ids=new Set(available.map(o=>o.id));
  if(area){const areaIds=hazardAreaTargets(board,area);if(!areaIds){area=null;picking=false;selected.clear();disarm()}else selected=new Set(areaIds)}
  radius.disabled=place.disabled=busy;place.textContent=picking?'Cancel placement':area?'Move area':'Place area';areaMode.textContent=picking?'Click a tile on the battle map.':area?area.radius+' ft grid radius · '+selected.size+' affected. Selection updates as tokens move.':'Select manually, or place a grid area.';
  for(const id of selected)if(!ids.has(id))selected.delete(id);
  for(const id of rulings.keys())if(!selected.has(id))rulings.delete(id);
  const savingEnabled=saveMode.value!=='off';saveHelp.hidden=!savingEnabled;saveMode.disabled=busy;
  const k=JSON.stringify(available.map(o=>[o.id,o.label,o.ownerId||'']));
  if(k!==key){key=k;targets.replaceChildren(...available.map(o=>{
   const row=make('div');row.className='hazard-target-row';const label=make('label'),input=make('input');input.type='checkbox';input.value=o.id;input.checked=selected.has(o.id);input.setAttribute('aria-label','Hazard target '+(o.label||'Combatant'));input.onchange=()=>{area=null;picking=false;if(input.checked)selected.add(o.id);else selected.delete(o.id);disarm();update()};label.append(input,document.createTextNode(o.label||'Combatant'));
   const control=make('select');control.dataset.tokenId=o.id;control.setAttribute('aria-label','Saving throw for '+(o.label||'Combatant'));control.add(new Option('Pending',''));control.add(new Option('Failed','failed'));control.add(new Option('Passed','passed'));control.onchange=()=>{if(control.value)rulings.set(o.id,control.value==='passed');else rulings.delete(o.id);disarm();plan()};row.append(label,control);return row
  }))}
  for(const el of targets.querySelectorAll('input')){el.checked=selected.has(el.value);el.disabled=busy}
  for(const el of targets.querySelectorAll('select')){el.hidden=!savingEnabled||!selected.has(el.dataset.tokenId);el.value=rulings.has(el.dataset.tokenId)?(rulings.get(el.dataset.tokenId)?'passed':'failed'):'';el.disabled=busy}
  preset.disabled=amount.disabled=party.disabled=foes.disabled=clear.disabled=busy;
  plan()
 }
 function selectGroup(group){area=null;picking=false;selected=new Set(hazardEligible(board).filter(o=>group==='party'?!!o.ownerId:!o.ownerId).map(o=>o.id));disarm();update()}
 party.onclick=()=>selectGroup('party');foes.onclick=()=>selectGroup('foes');clear.onclick=()=>{selected.clear();area=null;picking=false;disarm();update()};
 details.addEventListener('toggle',()=>{if(!details.open&&picking){picking=false;disarm();update()}});
 place.onclick=()=>{picking=!picking;if(picking)disarm();update()};radius.onchange=()=>{if(area){area={...area,radius:Number(radius.value)};disarm();update()}};
 saveMode.onchange=()=>{rulings.clear();disarm();update()};
 preset.onchange=()=>{rulings.clear();typeHint.textContent=BATTLE_HAZARDS[preset.value].type+' damage';amount.value=BATTLE_HAZARDS[preset.value].damage;disarm();update()};amount.oninput=()=>{disarm();plan()};
 apply.onclick=()=>{if(busy||picking||!host)return;const p=plan();if(!p||p.error)return;if(armed!==p.stamp){armed=p.stamp;status.textContent='Confirm '+p.name+' for '+p.rows.length+' combatant'+(p.rows.length===1?'':'s')+'.';plan();return}const payload={...data(),stamp:p.stamp,confirm:true};busy=true;update();request('board-hazard',payload,r=>{busy=false;disarm();if(r){selected.clear();rulings.clear();area=null;picking=false;status.textContent='Hazard applied to '+r.count+' combatant'+(r.count===1?'':'s')+'.'}else status.textContent='Hazard not applied. Review the current damage preview.';update()})};
 return {receive(next,isHost){board=next;host=!!isHost;const id=next?.encounter?.phase==='active'?next.encounter.id:null;details.hidden=!host||!id;if(encounter!==id){encounter=id;selected.clear();rulings.clear();saveMode.value='off';area=null;picking=false;key='';previewKey='';busy=false;disarm();details.open=false}if(!details.hidden)update()},placeAt(p){if(!host||details.hidden||!details.open||!details.getClientRects().length||!picking||busy)return false;const grid=board.grid||24;area={grid,cx:Math.round(p.x*grid),cy:Math.round(p.y*grid),radius:Number(radius.value)};picking=false;disarm();update();return true},draft(){return host&&!details.hidden&&details.open&&details.getClientRects().length&&(area||selected.size)?{area:area?{...area}:null,ids:[...selected],preset:preset.value}:null}}
}
