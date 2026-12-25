import {updatedSoloEncounterName,replacementSoloEncounterName} from './encounter-title.js';
import {victoryState} from './encounter-victory-state.js';
import {createDamageTypeSelect,createAffinityEditor,affinitySummary} from './damage-affinity-ui.js';
import {presetDamageType,presetAffinities} from '/shared/damage-affinities.js';
import {setupVictoryReport} from './victory-report.js';
import {BATTLE_TERRAINS,battleTerrainName} from '/shared/battle-terrain.js';
import {ENEMY_PRESETS,ENCOUNTER_TEMPLATES,encounterTemplate,difficultyStats,validateEncounter,scaleEncounterEnemy,encounterEstimateDetails,encounterRewards,scaleEnemiesForParty} from '/shared/encounter.js';
import {encounterTrophyPreview,createTrophyPreview} from './encounter-trophy-preview.js';
import {paintEnemy} from './enemy-art.js';
import {sound} from './audio.js';
import {createArenaPreview} from './encounter-arena-preview.js';
import {arenaPreviewModel} from './encounter-arena-model.js';
import {syncRangeFill} from './range-ui.js';
import {rallyProgress,renderRallyProgress} from './rally-progress.js';
import {setupRallyScene} from './rally-scene.js';
import {bindEncounterLocationSearch} from './encounter-location-search.js';
import {renderDifficultyMeter} from './encounter-difficulty-ui.js';
import {bindCreaturePicker,creatureSetting} from './encounter-creature-picker.js';
import {zoneInfo} from '/shared/map.js';
const $=id=>document.getElementById(id);
const sliderIds=['encounter-difficulty','encounter-hp','encounter-defense','encounter-attack'];
const fields=[['hp','HP',1,999],['ac','AC',1,40],['attack','Hit bonus',-10,30],['damage','Damage bonus',-10,30],['die','Damage die',4,12],['range','Range (ft)',5,600],['speed','Speed (ft)',0,120]];
export function setupEncounters(socket,getSelf,showTable,onRoute,{onAnnounce=()=>{},onFinalDismiss=()=>{}}={}){
 let finalReport=null,state={phase:'idle'},boardObjects=[],host=false,pending=false,dirty=true,loadedDraft=null,wasPhase='idle',wasId=null,removedSolo=null;
 const editor=$('encounter-editor'),banner=$('encounter-banner'),rows=$('encounter-enemies'),note=$('encounter-note');
 const readSliders=()=>sliderIds.map(id=>Number($(id).value));
 const sliders=()=>{for(const id of sliderIds){const input=$(id);$(id+'-value').textContent=input.value;syncRangeFill(input)}};
 const terrainSelect=$('encounter-terrain'),locationSelect=$('encounter-location-select');let locationKey='';
 const locationSearch=bindEncounterLocationSearch($('encounter-location-search'),site=>{locationSelect.value=site.id;markDirty();locationSelect.focus({preventScroll:true})});
 function populateTerrain(select){select.add(new Option('Automatic: fresh arena by setting','auto'));for(const [key,label] of Object.entries(BATTLE_TERRAINS))select.add(new Option(label,key));select.add(new Option('Uploaded battle map (reuse authored layout)','map'))}
 populateTerrain(terrainSelect);terrainSelect.onchange=()=>markDirty();
 const status=(message,error=false)=>{note.textContent=message||'';note.classList.toggle('error',error);if(error)sound('error')};
 const waiting=$('encounter-wait'),waitCard=$('encounter-wait-card'),rallyScene=setupRallyScene($('encounter-wait-landscape'));let showingID=null,showKey=null,tune=null,waitMessage='',pendingRallyAction=null;
 function make(tag,text){const e=document.createElement(tag);if(text)e.textContent=text;return e}
 function rewardText(e){
  const r=encounterRewards(e);
  return r.xp+' XP · '+r.gold+' GP per participant · '+(!r.loot?'No gear drop':'50% item chance per enemy per participant')+(r.legendaryChance?' · Boss drop: 75% Epic / 25% Legendary':'');
 }
 function rewardControls(value,onChange){
  const wrap=make('fieldset'),legend=make('legend','Victory rewards'),grid=make('div'),summary=make('small');wrap.className='encounter-reward-config';grid.className='encounter-reward-grid';
  const inputs={};
  for(const [key,label,max] of [['xp','XP per character',20000],['gold','GP per character',9999]]){
   const l=make('label',label),input=make('input');input.type='number';input.min=0;input.max=max;input.step=1;input.placeholder='Auto';input.value=value?.[key]??'';input.setAttribute('aria-label',label);input.oninput=onChange;inputs[key]=input;l.append(input);grid.append(l);
  }
  const lootLabel=make('label','Individual loot drops'),loot=make('input');loot.type='checkbox';loot.checked=value?.loot!==false;loot.onchange=onChange;lootLabel.prepend(loot);lootLabel.className='encounter-include';
  summary.className='encounter-reward-summary';wrap.append(legend,grid,lootLabel,summary);
  return {wrap,summary,read:()=>({xp:inputs.xp.value===''?null:Number(inputs.xp.value),gold:inputs.gold.value===''?null:Number(inputs.gold.value),loot:loot.checked}),set(v){for(const k of ['xp','gold'])inputs[k].value=v?.[k]??'';loot.checked=v?.loot!==false}};
 }
 const draftRewards=rewardControls(null,()=>markDirty());$('encounter-add').after(draftRewards.wrap);
 const creaturePicker=bindCreaturePicker($('encounter-add'),{allowed:()=>host&&!pending&&rows.children.length<20,onSelect:preset=>{if(!addRow({preset}))return false;markDirty();status(ENEMY_PRESETS[preset].name+' added to draft.');return true},sliders:readSliders,setting:()=>creatureSetting(terrainSelect.value,zoneInfo(locationSelect.value||getSelf()?.zone)?.biome),insert:panel=>$('encounter-add').after(panel)});
 let stagedRewards=null,arenaPreview=null;
 function renderRally(){
  const show=state.rally&&(state.joined||host&&!state.expected);
  waiting.hidden=!show;
  if(!show){rallyScene.hide();showingID=null;showKey=null;tune=null;stagedRewards=null;arenaPreview=null;return}
  if(!host||!state.ready||!tune)rallyScene.show(state.terrain);
  const key=state.id+':'+state.ready+':'+host;
  if(showingID!==state.id){showingID=state.id;tune=null;waitMessage=''}
  if(key!==showKey){
   showKey=key;waitCard.replaceChildren();
   const footer=make('div');footer.className='rally-action-footer';const actions=make('div');actions.className='rally-action-buttons';footer.append(actions);
   const over=make('small','ENCOUNTER MUSTER');over.className='encounter-wait-kicker';
   const h=make('h2',state.name),place=make('p',state.location+(state.terrain?' · '+battleTerrainName(state.terrain):''));
   place.id='rally-setting';waitCard.append(over,h,place,make('p'));
   waitCard.lastChild.id='rally-message';waitCard.lastChild.setAttribute('role','status');waitCard.lastChild.setAttribute('aria-atomic','true');
   const progress=make('div');progress.id='rally-party-progress';progress.className='rally-party-progress';waitCard.append(progress);
   if(host&&state.ready){
    const base=state.queued;
    if(!tune){tune={values:[base.difficulty,base.hpDifficulty,base.defenseDifficulty,base.attackDifficulty],name:base.name,notes:base.notes||'',terrain:base.terrain||'auto',strictRange:base.strictRange===true,partyScale:base.partyScale!==false,soloSize:base.soloSize??5,soloAnchor:base.soloAnchor??'auto',rewards:base.rewards}}
    const name=make('input'),notes=make('textarea'),sliderGrid=make('div'),terrain=make('select'),strict=make('label','Enforce attack range (optional)'),strictBox=make('input');strict.className='encounter-include';strictBox.type='checkbox';strictBox.checked=tune.strictRange;strictBox.onchange=()=>tune.strictRange=strictBox.checked;strict.prepend(strictBox);const scaling=make('label','Scale enemies for larger parties (default)'),scaleBox=make('input');scaling.className='encounter-include';scaleBox.type='checkbox';scaleBox.checked=tune.partyScale;scaleBox.onchange=()=>{tune.partyScale=scaleBox.checked;preview()};scaling.prepend(scaleBox);
    populateTerrain(terrain);terrain.value=tune.terrain;terrain.setAttribute('aria-label','Battleground');terrain.onchange=()=>{tune.terrain=terrain.value;preview()};
    name.value=tune.name;name.maxLength=80;name.setAttribute('aria-label','Encounter name');name.oninput=()=>tune.name=name.value;
    notes.value=tune.notes;notes.maxLength=1500;notes.rows=2;notes.placeholder='Private DM notes';notes.setAttribute('aria-label','Private DM notes');notes.oninput=()=>tune.notes=notes.value;
    sliderGrid.className='encounter-rally-sliders';
    ['Overall','Health','Defense','Attack'].forEach((label,i)=>{const line=make('label',label+' '),output=make('output',String(tune.values[i])),input=make('input');input.type='range';input.min=1;input.max=10;input.value=tune.values[i];input.setAttribute('aria-label',label+' difficulty');syncRangeFill(input);input.oninput=()=>{tune.values[i]=Number(input.value);output.textContent=input.value;syncRangeFill(input);preview()};line.append(output,input);sliderGrid.append(line)});
    const arena=make('section');arena.className='rally-arena-preview';const arenaCanvas=make('canvas');arenaCanvas.width=640;arenaCanvas.height=448;arenaCanvas.setAttribute('aria-hidden','true');const arenaTitle=make('strong','Starting arena'),arenaCaption=make('small');arenaCaption.className='dm-help';arena.append(arenaTitle,arenaCanvas,arenaCaption);arenaPreview=createArenaPreview(arenaCanvas,arenaCaption);
    const previewNode=make('div');previewNode.id='rally-preview';previewNode.setAttribute('aria-live','off');
    const explainer=make('small','Estimate uses current HP, armor, available spells and attacks, ancestry charges, damage affinities, and a bounded allowance for healing supplies. Tactics can change the outcome.');explainer.className='dm-help';const rating=make('p');rating.id='rally-rating';rating.setAttribute('aria-live','polite');const meter=make('div');meter.id='rally-difficulty-meter';meter.className='rally-difficulty-meter';meter.setAttribute('role','meter');meter.setAttribute('aria-label','Estimated encounter difficulty');meter.setAttribute('aria-valuemin','0');meter.setAttribute('aria-valuemax','10');for(let i=0;i<10;i++){const segment=make('span');segment.setAttribute('aria-hidden','true');meter.append(segment)};
    const breakdown=make('details');breakdown.id='rally-difficulty-details';breakdown.className='rally-difficulty-details';const breakdownTitle=make('summary','Why this difficulty rating?'),breakdownGrid=make('div');breakdownGrid.id='rally-difficulty-grid';breakdownGrid.className='rally-difficulty-grid';
    for(const [id,label] of [['party','Party HP budget'],['enemy','Enemy HP'],['rounds','Estimated rounds'],['incoming','Enemy opening damage / round']]){const tile=make('div');tile.className='rally-difficulty-tile';const value=make('strong');value.id='rally-estimate-'+id;tile.append(make('small',label),value);breakdownGrid.append(tile);}
    const pressure=make('p');pressure.id='rally-estimate-pressure';pressure.className='rally-estimate-pressure';const limitation=make('small','Illustrative estimate assuming attacks every round and focus fire. It does not predict who wins, individual damage, terrain, or DM rulings.');limitation.className='dm-help';breakdown.append(breakdownTitle,breakdownGrid,pressure,limitation);

    stagedRewards=rewardControls(tune.rewards,()=>{tune.rewards=stagedRewards.read();preview()});
    const start=button('Start encounter',()=>{const data=tuningData(),check=validateEncounter(data);if(check.error){waitMessage=check.error;renderRally();return}send('begin',{id:state.id,tuning:data},()=>showTable())});
    start.className='primary';start.id='rally-start';actions.append(start);const soloStyle=make('details'),soloSummary=make('summary','Solo enemy presentation (optional)'),size=make('select'),anchor=make('select');soloStyle.className='encounter-style-options';soloStyle.hidden=base.enemies.length!==1;size.setAttribute('aria-label','Solo enemy size');anchor.setAttribute('aria-label','Solo enemy position');for(const v of [5,4,3,2,1])size.add(new Option(v+'×'+(v===5?' (default)':''),v));for(const [v,label] of [['auto','Center (default)'],['top','Top'],['left','Left'],['right','Right']])anchor.add(new Option(label,v));size.value=tune.soloSize;anchor.value=tune.soloAnchor;size.onchange=()=>{tune.soloSize=Number(size.value);preview()};anchor.onchange=()=>{tune.soloAnchor=anchor.value;preview()};const sz=make('label','Size'),an=make('label','Position');sz.append(size);an.append(anchor);soloStyle.append(soloSummary,sz,an);
    waitCard.append(name,terrain,strict,scaling,soloStyle,sliderGrid,rating,meter,breakdown,explainer,arena,previewNode,stagedRewards.wrap,notes)
   }
   if(host){const cancel=button('Cancel encounter',()=>send('end',{id:state.id},close));cancel.id='rally-cancel';actions.append(cancel)}
   const error=make('p');error.id='rally-error';error.setAttribute('role','alert');footer.append(error);if(host)waitCard.append(footer);else waitCard.append(error)
  }
  renderRallyProgress($('rally-party-progress'),rallyProgress(state.count,state.total,state.ready,host));
  const message=$('rally-message'),nextMessage=state.ready?(host?'Everyone is here. Preview the fight, then start when ready.':'Waiting for the DM to start…'):'Waiting for members to join… '+state.count+' / '+state.total+(host&&state.waiting?.length?' · '+state.waiting.join(', '):'');if(message.textContent!==nextMessage)message.textContent=nextMessage;
  $('rally-error').textContent=waitMessage;syncRallyControls();preview()
 }
 function syncRallyControls(){const start=$('rally-start'),cancel=$('rally-cancel');if(start){start.disabled=pending||!state.ready;start.textContent=pendingRallyAction==='begin'?'Starting…':'Start encounter'}if(cancel){cancel.disabled=pending;cancel.textContent=pendingRallyAction==='end'?'Cancelling…':'Cancel encounter'}}
 function tuningData(){
  const [difficulty,hpDifficulty,defenseDifficulty,attackDifficulty]=tune.values;
  return {name:tune.name,notes:tune.notes,terrain:tune.terrain,strictRange:tune.strictRange,partyScale:tune.partyScale,soloSize:tune.soloSize,soloAnchor:tune.soloAnchor,rewards:tune.rewards,difficulty,hpDifficulty,defenseDifficulty,attackDifficulty,enemies:state.queued.enemies.map(e=>scaleEncounterEnemy(e,state.queued,tune.values))}
 }
 function preview(){
  if(!host||!state.ready||!tune||!$('rally-preview'))return;
  const config=tuningData(),party=(config.terrain==='map'&&state.mapAvailable?state.mapParty||state.party:state.party)||[],enemies=scaleEnemiesForParty(config.enemies,party.length,config.partyScale),estimate=encounterEstimateDetails(enemies,party),rating=estimate?.rating??null,rows=$('rally-preview');
  renderDifficultyMeter($('rally-difficulty-meter'),$('rally-rating'),rating);
  const breakdown=$('rally-difficulty-details');breakdown.hidden=!estimate;
  if(estimate){
   const number=n=>Number.isFinite(n)?n.toLocaleString('en-US',{maximumFractionDigits:1}):'—',values={party:number(estimate.partyHp)+' HP'+(estimate.healing>0?' + ≈'+number(estimate.healing)+' healing':''),enemy:number(estimate.enemyHp)+' HP',rounds:'≈'+number(estimate.rounds),incoming:'≈'+number(estimate.incoming)+' HP'};
   for(const [id,value] of Object.entries(values)){const cell=$('rally-estimate-'+id);if(cell.textContent!==value)cell.textContent=value}
   const pressure=$('rally-estimate-pressure'),percent=number(estimate.pressure*100),message='Projected damage pressure: ≈'+percent+'% of the party HP budget.';if(pressure.textContent!==message)pressure.textContent=message;
   pressure.classList.toggle('severe',estimate.rating>=8);
  }
  if(stagedRewards)stagedRewards.summary.textContent=rewardText({...config,enemies,actualDifficulty:rating});
  if(arenaPreview){const ids=new Set((state.layoutParty||[]).map(p=>p.id)),objects=boardObjects.filter(o=>!(o.type==='token'&&ids.has(o.ownerId))),rally=state.queued?.rally;const model=arenaPreviewModel(config,enemies,state.layoutParty?.length??party.length,{hasMap:state.mapAvailable??state.terrain==='map',biome:rally?.biome,authoredBoss:rally?.authoredBoss,objects,partyRaces:(state.layoutParty||[]).map(p=>p.race)});arenaPreview.render(model,state.id);if(model?.terrain){const setting=$('rally-setting'),label=state.location+' · '+battleTerrainName(model.terrain);if(setting.textContent!==label)setting.textContent=label;rallyScene.show(model.terrain)}}
  const key=JSON.stringify(enemies);if(rows.dataset.key===key)return;rows.dataset.key=key;
  rows.replaceChildren(...enemies.map(e=>{const row=make('div');row.className='rally-preview-row';const icon=make('canvas');icon.width=32;icon.height=36;icon.setAttribute('aria-hidden','true');const ctx=icon.getContext('2d');if(ctx)paintEnemy(ctx,e.preset);const stats=make('div');stats.append(make('strong',e.name),make('p',e.hp+' HP · '+e.ac+' AC · '+(e.attack>=0?'+':'')+e.attack+' hit · d'+e.die+(e.damage>=0?' + ':' − ')+Math.abs(e.damage)+' '+(e.damageType||'damage')+' · '+e.range+' ft range · '+e.speed+' ft speed'));if(Object.keys(e.damageAffinities||{}).length){const summary=make('small',affinitySummary(e.damageAffinities));summary.className='dm-help';stats.append(summary)}row.append(icon,stats);return row}));
 }
 function button(text,fn){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;return b}
 function recalc(row){
  const result=difficultyStats(row.querySelector('[data-preset]').value,...readSliders());
  for(const [key] of fields)row.querySelector('[data-stat="'+key+'"]').value=result[key]
 }
 function locationOptions(selected=locationSelect.value){
  const sites=state.rallySites||[],key=JSON.stringify(sites);
  if(locationKey!==key){locationKey=key;locationSearch.setSites(sites);locationSelect.replaceChildren(new Option('Use my current location',''));for(const site of sites)locationSelect.add(new Option(site.name,site.id))}
  if(selected&&!sites.some(s=>s.id===selected)&&![...locationSelect.options].some(o=>o.value===selected))locationSelect.add(new Option('Unavailable location · choose another',selected));
  locationSelect.value=selected;
 }
 function selectedSite(){return locationSelect.value?(state.rallySites||[]).find(s=>s.id===locationSelect.value)?.name||null:state.rallyLocation}
 function updateQueue(){
  creaturePicker.refresh();
  $('encounter-solo-style').hidden=rows.children.length!==1;const location=selectedSite(),invalid=!!locationSelect.value&&!location,config=read(),check=validateEncounter(config);
  const validation=check.error||(!location?'Choose an available rally location.':'');
  for(const [i,row] of [...rows.children].entries())row.trophyPreview?.update(encounterTrophyPreview(config,i,!check.error));
  $('encounter-save').disabled=pending||!!check.error||invalid;$('encounter-library-add').disabled=pending||!!check.error||invalid;
  $('encounter-queue').disabled=pending||!!validation;
  $('encounter-queue').title=validation||'Save these settings and open the encounter queue.';
  $('encounter-queue-help').textContent=pending?'Saving encounter…':validation||'Queue encounter saves your settings automatically.';
  $('encounter-queue-help').classList.toggle('error',!!validation);
  draftRewards.summary.textContent=rewardText(read());
  $('encounter-rally-label').textContent=location?'Rally location: '+location:'Choose an available rally location';
 }
 locationSelect.onchange=()=>{locationSearch.reset();markDirty()};$('encounter-party-scale').onchange=markDirty;
 function markDirty(){dirty=true;updateQueue()}
 function addRow(value={}){
  if(rows.children.length>=20){status('Maximum 20 enemies.',true);return false}
  const row=document.createElement('div');row.className='encounter-row';
  const header=document.createElement('div');header.className='encounter-row-head';
  const preset=document.createElement('select');preset.dataset.preset='true';preset.setAttribute('aria-label','Creature preset');for(const [k,v] of Object.entries(ENEMY_PRESETS))preset.add(new Option(v.name,k));preset.value=value.preset||'scout';
  const preview=document.createElement('canvas');preview.width=32;preview.height=36;preview.className='encounter-sprite';preview.setAttribute('aria-hidden','true');const refreshSprite=()=>{const c=preview.getContext('2d');c.clearRect(0,0,32,36);paintEnemy(c,preset.value)};refreshSprite();
  const name=document.createElement('input');name.dataset.name='true';name.setAttribute('aria-label','Enemy name');name.maxLength=80;name.placeholder='Name';name.title='Enemy name';name.value=value.name||ENEMY_PRESETS[preset.value].name;
  if(!rows.children.length&&removedSolo){const title=$('encounter-name');title.value=replacementSoloEncounterName(title.value,removedSolo,{name:name.value,preset:preset.value});removedSolo=null}
  const remove=button('×',()=>{if(rows.children.length===1)removedSolo={title:$('encounter-name').value,name:name.value,preset:preset.value,presetName:ENEMY_PRESETS[preset.value]?.name};row.remove();markDirty();if(!rows.children.length)status('No enemies in this draft. Add a creature or load a template.')});remove.setAttribute('aria-label','Remove enemy');header.append(preview,preset,name,remove);row.append(header);
  const grid=document.createElement('div');grid.className='encounter-stat-grid';
  const initial=difficultyStats(preset.value,...readSliders());
  for(const [key,label,min,max] of fields){
   const wrapper=document.createElement('label');wrapper.textContent=label;let input;
   if(key==='die'){input=document.createElement('select');for(const die of [4,6,8,10,12])input.add(new Option('d'+die,die))}
   else{input=document.createElement('input');input.type='number';input.min=min;input.max=max;input.step=['range','speed'].includes(key)?5:1;input.required=true}
   input.dataset.stat=key;input.value=value[key]??initial[key];input.oninput=markDirty;wrapper.append(input);grid.append(wrapper)
  }
  const typeLabel=make('label','Damage type'),typeSelect=createDamageTypeSelect(value.damageType||presetDamageType(preset.value));typeSelect.dataset.damageType='true';typeSelect.onchange=markDirty;typeLabel.append(typeSelect);grid.append(typeLabel);
  const affinities=createAffinityEditor(value.damageAffinities||{},markDirty);row.damageAffinityEditor=affinities;row.trophyPreview=createTrophyPreview();row.append(grid,affinities.wrap,row.trophyPreview.details);rows.append(row);
  let lastPreset=preset.value;
  name.oninput=markDirty;preset.onchange=()=>{const oldName=name.value,oldPreset=lastPreset,nextName=ENEMY_PRESETS[preset.value].name;
   if(rows.children.length===1){const title=$('encounter-name');title.value=updatedSoloEncounterName(title.value,oldName,ENEMY_PRESETS[oldPreset]?.name,nextName,oldPreset,preset.value)}
   lastPreset=preset.value;name.value=nextName;typeSelect.value=presetDamageType(preset.value);affinities.set(presetAffinities(preset.value));refreshSprite();recalc(row);markDirty()};
  return row;
 }
 function load(draft){
  removedSolo=null;creaturePicker.reset();
  $('encounter-name').value=draft?.name||'Forest ambush';$('encounter-private-notes').value=draft?.notes||'';terrainSelect.value=draft?.terrain||'auto';$('encounter-strict-range').checked=draft?.strictRange===true;$('encounter-party-scale').checked=draft?.partyScale!==false;$('encounter-solo-size').value=draft?.soloSize??5;$('encounter-solo-anchor').value=draft?.soloAnchor??'auto';$('encounter-solo-style').open=false;
  ['difficulty','hpDifficulty','defenseDifficulty','attackDifficulty'].forEach((key,i)=>$(sliderIds[i]).value=draft?.[key]??5);sliders();rows.replaceChildren();
  for(const v of draft?.enemies||[{}])addRow(v);draftRewards.set(draft?.rewards);
  loadedDraft=draft?.id||state.draft?.id||null;dirty=!draft?.id;locationOptions(draft?.siteId||'');updateQueue();
  status(draft?'Saved draft loaded.':'Adjust the sliders or edit each creature’s numbers directly.')
 }
 function read(){
  const [difficulty,hpDifficulty,defenseDifficulty,attackDifficulty]=readSliders();
  return {name:$('encounter-name').value,notes:$('encounter-private-notes').value,siteId:locationSelect.value||null,terrain:terrainSelect.value,strictRange:$('encounter-strict-range').checked,partyScale:$('encounter-party-scale').checked,soloSize:Number($('encounter-solo-size').value),soloAnchor:$('encounter-solo-anchor').value,rewards:draftRewards.read(),difficulty,hpDifficulty,defenseDifficulty,attackDifficulty,enemies:[...rows.children].map(row=>({name:row.querySelector('[data-name]').value,preset:row.querySelector('[data-preset]').value,damageType:row.querySelector('[data-damage-type]').value,damageAffinities:row.damageAffinityEditor.read(),...Object.fromEntries(fields.map(([key])=>[key,Number(row.querySelector('[data-stat="'+key+'"]').value)]))}))}
 }
 function send(action,data,done,failed){
  if(pending){failed?.('Another encounter action is in progress.');return false}pending=true;if(!editor.hidden)updateQueue();if(!waiting.hidden){pendingRallyAction=action;syncRallyControls()}
  socket.timeout(6000).emit('encounter',{action,data},(err,r)=>{pending=false;pendingRallyAction=null;syncRallyControls();if(!editor.hidden)updateQueue();if(err||r?.error){status(r?.error||'Connection timed out.',true);waitMessage=r?.error||'Connection timed out.';renderRally();$('encounter-banner-status').textContent=waitMessage;if(document.body.dataset.board==='true')$('board-hint').textContent=waitMessage;failed?.(waitMessage);return}waitMessage='';sound('join');done?.(r)});return true
 }
 function canOpenAt(siteId){return host&&state.phase==='idle'&&!pending&&(!siteId||(state.rallySites||[]).some(s=>s.id===siteId))}
 function openEditor(siteId=null){if(!canOpenAt(siteId))return false;locationSearch.reset();templateSelect.value='';templateSelect.onchange();load(state.draft);if(siteId){locationOptions(siteId);markDirty();status('Location selected from the world atlas. Review settings before queuing.')}renderLibrary();editor.hidden=false;return true}
 function close(){if(editor.hidden)return;creaturePicker.reset();locationSearch.reset();editor.hidden=true;document.activeElement?.blur?.()}
 const templateSelect=$('encounter-template'),templateDetail=$('encounter-template-detail'),templateLoad=$('encounter-template-load');const groups=new Map();
 for(const [key,v] of Object.entries(ENCOUNTER_TEMPLATES)){if(!groups.has(v.region)){const g=document.createElement('optgroup');g.label=v.region;groups.set(v.region,g);templateSelect.append(g)}groups.get(v.region).append(new Option(v.name,key))}
 let confirming=null;
 templateSelect.onchange=()=>{confirming=null;templateLoad.textContent='Load template';const v=ENCOUNTER_TEMPLATES[templateSelect.value];templateDetail.textContent=v?v.description+' · '+v.enemies.length+' enemies · Difficulty '+v.difficulty:'';templateLoad.disabled=!v};
 templateLoad.onclick=()=>{const v=encounterTemplate(templateSelect.value);if(!v||!host||state.phase!=='idle')return;if(confirming!==templateSelect.value){confirming=templateSelect.value;templateLoad.textContent='Confirm replace draft';return}const chosen=locationSelect.value;load(v);locationOptions(chosen);markDirty();confirming=null;templateLoad.textContent='Load template';status('Template loaded into your private editor. Edit any stats before saving.')};
 templateSelect.onchange();
 const library=$('encounter-library'),libraryLoad=$('encounter-library-load'),libraryRemove=$('encounter-library-remove'),libraryDetail=$('encounter-library-detail');let libraryKey='',libraryConfirm=null;
 function libraryChoice(){return (state.library||[]).find(v=>v.id===library.value)}
 function libraryButtons(){const v=libraryChoice();libraryLoad.disabled=!v;libraryRemove.disabled=!v;libraryLoad.textContent=libraryConfirm==='load:'+v?.id?'Confirm load':'Load copy';libraryRemove.textContent=libraryConfirm==='remove:'+v?.id?'Confirm remove':'Remove copy';libraryDetail.textContent=v?v.enemyCount+' enemies · Difficulty '+v.difficulty:'Keep up to 20 reusable, private encounters.'}
 function renderLibrary(){const entries=state.library||[],key=JSON.stringify(entries);if(key!==libraryKey){const selected=library.value;libraryKey=key;library.replaceChildren(new Option('Choose a saved encounter…',''),...entries.map(v=>new Option(v.name,v.id)));library.value=entries.some(v=>v.id===selected)?selected:'';libraryConfirm=null;}libraryButtons()}
 library.onchange=()=>{libraryConfirm=null;libraryButtons()};
 libraryLoad.onclick=()=>{const v=libraryChoice();if(!v)return;if(libraryConfirm!=='load:'+v.id){libraryConfirm='load:'+v.id;libraryButtons();return}send('library-read',{id:v.id},r=>{if(!r.libraryDraft)return status('Saved copy unavailable.',true);load(r.libraryDraft);markDirty();libraryConfirm=null;libraryButtons();status('Copy loaded into the editor. Your saved library entry is unchanged.')})};
 libraryRemove.onclick=()=>{const v=libraryChoice();if(!v)return;if(libraryConfirm!=='remove:'+v.id){libraryConfirm='remove:'+v.id;libraryButtons();return}send('library-remove',{id:v.id,confirm:'REMOVE'},()=>{libraryConfirm=null;libraryButtons();status('Saved copy removed. The current draft remains unchanged.')})};
 $('encounter-library-add').onclick=()=>{const data=read(),check=validateEncounter(data);if(check.error)return status(check.error,true);send('library-add',data,()=>status('Encounter copied to your private library.'))};
 $('encounter-private-notes').oninput=markDirty;$('encounter-strict-range').onchange=markDirty;$('encounter-solo-size').onchange=$('encounter-solo-anchor').onchange=markDirty;
 $('encounter-close').onclick=close;
 $('encounter-name').oninput=()=>{removedSolo=null;markDirty()};
 for(const id of sliderIds)$(id).oninput=()=>{sliders();for(const row of rows.children)recalc(row);markDirty();status('Difficulty applied to preset statistics. Adjust individual values as needed.')};
 $('encounter-save').onclick=()=>{const data=read(),check=validateEncounter(data);if(check.error)return status(check.error,true);
  send('save',data,()=>{dirty=false;status('Draft saved. Queue the encounter whenever you’re ready.');updateQueue()})};
 $('encounter-queue').onclick=()=>{const draft=read(),check=validateEncounter(draft);if(check.error)return status(check.error,true);if(!selectedSite())return status('Choose an available encounter location.',true);send('save-queue',{draft,includeHost:$('encounter-include-host').checked},()=>{dirty=false;close()})};
 $('encounter-route').onclick=()=>{if(state.phase==='joining'&&state.routeSite)onRoute?.(state.routeSite,state.location)};
 $('encounter-join').onclick=()=>send(state.joined?'leave':'join',{id:state.id});
 $('encounter-begin').onclick=()=>send('begin',{id:state.id},()=>showTable());
 $('encounter-enter').onclick=()=>{showTable();if(victoryState(state)){if(state.joined||host)onAnnounce(0);else victoryReport.show()}};
 const endBoard=$('board-encounter-end'),rewardBoard=$('board-encounter-reward'),captionBoard=$('board-encounter-caption');
 const reward=callback=>send('victory',{id:state.id},()=>{status('Victory rewards distributed.');$('board-hint').textContent='Victory rewards distributed.';if(typeof callback==='function')callback(null)},message=>{if(typeof callback==='function')callback(message)});
 const victoryReport=setupVictoryReport({award:reward,onDismiss:id=>{if(finalReport?.id===id){finalReport=null;onFinalDismiss(id)}}});
 // Keep the finish choice visible until it is committed; claiming alone is
 // still available from the victory card. The combined award/end is atomic.
 const finishPanel=make('section'),finishHead=make('header'),finishTitle=make('h2','Finish victory'),finishClose=make('button','×'),finishInfo=make('p'),finishButtons=make('div'),finishAward=make('button','Award rewards & end'),finishSkip=make('button','End without rewards'),finishCancel=make('button','Cancel');
 finishPanel.id='encounter-finish-panel';finishPanel.className='panel realm-modal';finishPanel.hidden=true;finishPanel.setAttribute('role','dialog');finishPanel.setAttribute('aria-label','Finish victory');
 finishClose.type=finishAward.type=finishSkip.type=finishCancel.type='button';finishClose.setAttribute('aria-label','Close finish victory');finishAward.className='primary';finishInfo.className='dm-help';finishButtons.className='encounter-finish-actions';finishHead.append(finishTitle,finishClose);finishButtons.append(finishAward,finishSkip,finishCancel);finishPanel.append(finishHead,finishInfo,finishButtons);document.body.append(finishPanel);
 let finishId=null,skipArmed=false;
 function closeFinish(){finishPanel.hidden=true;finishId=null;skipArmed=false;finishSkip.textContent='End without rewards'}
 function finish(choice,failed){if(!host||!state.id)return false;const id=state.id;closeFinish();return send('end',{id,finish:choice},()=>{close();$('board-hint').textContent=choice==='award'?'Victory rewards distributed. Encounter ended.':'Encounter ended.'},failed)}
 function finishVictoryNow(id,failed){if(!host||state.phase!=='active'||state.id!==id||!state.victoryReady){failed?.('The encounter changed. Review victory first.');return false}return finish('award',failed)}
 function end(){if(!host||!state.id||pending)return;if(state.phase==='active'&&state.victoryReady){
   closeFinish();victoryReport.hide();finishId=state.id;const r=state.rewardPreview;
   finishInfo.textContent='The party won. '+(r?r.xp+' XP · '+r.gold+' GP per adventurer'+(r.loot?' · 50% item chance per enemy each'+(r.legendaryChance?' (boss drop: 75% Epic / 25% Legendary)':''):'')+'. ':'')+'Award the configured rewards before returning to the realm, or explicitly end without them.';
   finishPanel.hidden=false;finishAward.focus({preventScroll:true});return
  }finish('plain')
 }
 finishClose.onclick=finishCancel.onclick=closeFinish;
 finishAward.onclick=()=>{if(state.id===finishId&&state.victoryReady)finish('award')};
 finishSkip.onclick=()=>{if(state.id!==finishId||!state.victoryReady)return;if(!skipArmed){skipArmed=true;finishSkip.textContent='Confirm no rewards';return}finish('skip')};
 finishPanel.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeFinish()}});
 $('encounter-reward').onclick=reward;rewardBoard.onclick=reward;
 $('encounter-end').onclick=end;endBoard.onclick=end;
 function receive(view,isHost,objects=boardObjects){
  state=view||{phase:'idle'};if(finalReport&&['joining','active'].includes(state.phase)&&state.id!==finalReport.id){finalReport=null;victoryReport.setFinal(false);victoryReport.receive(null,false)}host=!!isHost;boardObjects=host?(objects||[]):[];if(!finishPanel.hidden&&(!host||finishId!==state.id||!state.victoryReady))closeFinish();victoryReport.receive(finalReport||(!state.joined&&!host?state.report:null),finalReport?false:host);
  const active=state.phase==='active',victory=victoryState(state);banner.dataset.phase=state.phase;banner.classList.toggle('encounter-won',!!victory);captionBoard.classList.toggle('encounter-won',!!victory);
  captionBoard.hidden=!active;captionBoard.textContent=active?state.name+(victory?' · '+victory.caption:''):'';
  const rewardSummary=$('board-reward-summary');rewardSummary.hidden=!active||!host||!state.victoryReady||!state.rewardPreview;rewardSummary.textContent='';
  if(!rewardSummary.hidden){const r=state.rewardPreview;rewardSummary.textContent=r.xp+' XP · '+r.gold+' GP each · '+(!r.loot?'No gear drop':'50% item chance per enemy each'+(r.legendaryChance?' · Boss drop: 75% Epic / 25% Legendary':''));rewardBoard.title=rewardSummary.textContent;$('encounter-reward').title=rewardSummary.textContent}
  endBoard.hidden=!active||!host;endBoard.textContent=state.victoryReady?'Finish victory':'End encounter';rewardBoard.hidden=!active||!host||!state.victoryReady;
  $('dm-encounter-open').hidden=!host;$('board-encounter-open').hidden=!host;
  $('dm-encounter-open').disabled=state.phase!=='idle';$('board-encounter-open').disabled=state.phase!=='idle';
  if((!host||state.phase!=='idle')&&!editor.hidden)close();if(!editor.hidden){locationOptions();updateQueue();renderLibrary()}renderRally();
  if(state.draft?.id&&state.draft.id!==loadedDraft&&!editor.hidden){
   // A save response updates the authoritative draft ID before or shortly after ack.
   loadedDraft=state.draft.id;dirty=false;updateQueue()
  }
  banner.hidden=state.phase==='idle'||!getSelf()||Boolean(state.rally&&!state.expected&&!host);if(banner.hidden){wasPhase=state.phase;wasId=state.id;return}
  $('encounter-banner-name').textContent=state.name;
  $('encounter-banner-status').textContent=state.phase==='joining'?(state.rally?'Gather at '+state.location+' · '+state.count+' / '+state.total+' arrived':state.count+' ready · Difficulty '+state.difficulty):victory?victory.caption:'Encounter underway';
  const route=state.phase==='joining'&&!state.joined&&state.routeHint;const hint=$('encounter-route-hint');hint.hidden=!route;hint.textContent=route||'';$('encounter-route').hidden=!route||!state.routeSite;
  $('encounter-join').hidden=state.phase!=='joining'||!!state.rally;$('encounter-join').textContent=state.joined?'Leave queue':'Join encounter';
  $('encounter-begin').hidden=!host||state.phase!=='joining'||!!state.rally;$('encounter-begin').disabled=state.count<1;
  $('encounter-reward').hidden=!host||state.phase!=='active'||!state.victoryReady;$('encounter-end').hidden=!host;$('encounter-end').textContent=state.phase==='joining'?'Cancel queue':state.victoryReady?'Finish victory':'End encounter';
  $('encounter-enter').hidden=state.phase!=='active'||(!state.joined&&!host);$('encounter-enter').textContent=victory?'View victory':'Enter encounter';
  if(state.phase==='active'&&state.joined&&wasPhase==='joining'&&wasId===state.id)showTable();
  wasPhase=state.phase;wasId=state.id;
 }
 return {receive,openEditor,canOpenAt,close,finishVictoryNow,victoryReveal:delay=>state.joined||host?onAnnounce(delay):victoryReport.reveal(delay),showFinalReport(report){finalReport=report;victoryReport.setFinal(true);victoryReport.receive(report,false);victoryReport.show()},clearFinalReport(){finalReport=null;victoryReport.setFinal(false);victoryReport.receive(null,false)},closeReport:()=>{victoryReport.hide();closeFinish()},refresh(){receive(state,host)},isOpen:()=>!editor.hidden||!finishPanel.hidden};
}
