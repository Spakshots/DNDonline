import {createPreviewMoveReview,previewMoveReviewModel} from './preview-move-review.js';
import {moveGuideDetail} from './combat-move-guide.js';
import {playerArenaMode} from './player-arena-mode.js';
import {victoryState} from './encounter-victory-state.js';
import {setupCombatRoster} from './combat-roster.js';
import {realmNow} from './realm-clock.js';
import {initiativeDescription,initiativeEligible,initiativeStatus} from '/shared/initiative.js';
import {conditionSummary} from '/shared/conditions.js';
import {playerPreviewModel} from './player-preview-model.js';
import {createPreviewIsolation} from './preview-isolation.js';
import {pendingTurnReason,revealActiveChip} from './initiative-bar-ui.js';
import {combatIntent} from '../../shared/combat-intent.js';
import {drawCharacter} from './art.js';
import {RACES} from '/shared/races.js';
// Host player perspective. The board itself is supplied by the server's
// player projection; never construct it by filtering the full DM board locally.
const $=id=>document.getElementById(id);
const element=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==null)node.textContent=text;if(cls)node.className=cls;return node};
export function setupPlayerPerspective(socket,{isOpen,isExploring,onChange=()=>{},onReviewMove=()=>{},projectBoard=s=>s,rollPending=()=>false}){
 const panel=$('board-player-preview'),openButton=$('board-preview-open'),picker=$('player-preview-select'),caption=$('player-preview-caption'),actions=$('player-preview-actions');
 const moveReview=createPreviewMoveReview($('player-preview-turn'),onReviewMove);let reviewBusy=null,reviewResolved=null,reviewError=null;
 const combatRoster=setupCombatRoster($('player-preview-turn'),{id:'preview-combat-roster-popover'});
 const isolation=createPreviewIsolation([$('board-header'),$('board-layout')]);
 let host={},active=false,projection=null,requesting=false,epoch=0,lastKey='',requestedKey='',pendingRefresh=false,options=[],localSelection={},lastModel=null,drawTimer=null,initiativeKey='',activeChipKey='',actionPending=false,actionError='',guideTurn='',guideOpen=false;
 function available(s){
  if(!s.dm||!s.active)return [];if(Array.isArray(s.previewPlayers))return s.previewPlayers;
  const roster=new Map((s.partyRoster||s.roster||[]).map(p=>[p.id,p.name]));
  const members=s.encounter?.phase==='active'?new Set(s.encounter.participants||[]):null;
  const ids=new Set();return (s.objects||[]).filter(o=>o.type==='token'&&o.ownerId&&!o.hidden&&(!members||members.has(o.id))&&roster.has(o.ownerId)&&!ids.has(o.ownerId)&&ids.add(o.ownerId)).map(o=>({id:o.ownerId,name:roster.get(o.ownerId)||o.label||'Character'}));
 }
 function clear(){
  actionError='';guideTurn='';guideOpen=false;
  combatRoster.render(null,null);projection=null;lastKey='';requestedKey='';localSelection={};lastModel=null;initiativeKey=activeChipKey='';$('player-preview-initiative').replaceChildren();clearTimeout(drawTimer);drawTimer=null;actions.hidden=true;$('player-preview-turn').hidden=true;$('player-preview-character').replaceChildren();
  const c=$('player-preview-canvas'),ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);
 }
 function syncMoveReview(s=host){const m=previewMoveReviewModel(s,active,reviewBusy,reviewResolved);moveReview.sync(m,m&&reviewError?.id===m.id?reviewError.text:'')}
 function close(){
  if(!active)return;active=false;const rulings=$('preview-roll-rulings');if(rulings)rulings.open=false;syncMoveReview();epoch++;requesting=false;pendingRefresh=false;panel.hidden=true;document.body.dataset.playerPerspective='false';isolation.restore();clear();onChange(false);openButton.focus({preventScroll:true});
 }
 function rebuildOptions(){
  const previous=picker.value;picker.replaceChildren(...options.map(p=>new Option(p.name,p.id)));
  if(options.some(o=>o.id===previous))picker.value=previous;else if(options.length)picker.value=options[0].id;
  return previous!==picker.value;
 }
 function versionKey(){return JSON.stringify([picker.value,host.revision,host.turnSequence,host.activeTurn,host.round,host.pendingDamage?.id,host.pendingShove?.id,host.quickMoveRequest?.id,host.dmOnlyRolls,host.encounter?.phase,rollPending()]);}
 function display(res){
  const s=projectBoard(res.board);panel.dataset.playerArena=String(playerArenaMode(s,false));const victory=victoryState(s.encounter),own=s.objects.find(o=>o.type==='token'&&!o.hidden&&o.ownerId===res.playerId),acting=s.objects.find(o=>o.id===s.activeTurn),isTurn=own?.id===s.activeTurn&&!!s.round&&initiativeEligible(own),turns=s.turns||[];
  combatRoster.render(s,res.playerId);
  caption.textContent=(s.encounter?.name||'Campaign battle map')+(victory?' · '+victory.caption:'');
  $('player-preview-turn').hidden=!turns.length&&!s.round;$('player-preview-turn').classList.toggle('encounter-won',!!victory);$('player-preview-round').textContent=victory?victory.roundLabel:s.round?'Round '+s.round:'Initiative';
  const turnLabel=$('player-preview-now');turnLabel.textContent=victory?(isTurn?'Your recovery turn':acting&&initiativeEligible(acting)?(acting.label||'Adventurer')+' · Recovery turn':victory.detail):s.round?(isTurn?'Your turn':acting?(initiativeEligible(acting)?(acting.label||'Token')+' is acting':(acting.label||'Token')+' · '+initiativeStatus(acting)+' · Advance turn'):'Waiting for the DM'):'Combat has not started';turnLabel.classList.toggle('your-turn',isTurn);
  const blocker=$('player-preview-block-reason'),reason=rollPending()?'Waiting for the roll result.':pendingTurnReason(s);blocker.hidden=!reason;if(blocker.textContent!==reason)blocker.textContent=reason;
  const initiative=$('player-preview-initiative'),nextActive=JSON.stringify([res.playerId,s.encounter?.id,s.activeTurn]),nextKey=JSON.stringify([nextActive,turns.map(t=>{const o=s.objects.find(o=>o.id===t.id);return[t.id,t.initiative,t.initiativeDetail,o?.label,initiativeStatus(o)]})]);
  if(nextKey!==initiativeKey){initiativeKey=nextKey;initiative.replaceChildren(...turns.map(t=>{const o=s.objects.find(o=>o.id===t.id),defeated=initiativeStatus(o),row=element('div',(o?.label||'Token')+' · '+t.initiative+(defeated?' · '+defeated:''),'initiative-chip');row.title=initiativeDescription(t)+(defeated?' · Skipped until revived':'');row.setAttribute('aria-description',row.title);row.classList.toggle('current',t.id===s.activeTurn&&!defeated);row.classList.toggle('initiative-defeated',!!defeated);if(t.id===s.activeTurn&&!defeated)row.setAttribute('aria-current','step');return row}));}if(nextActive!==activeChipKey){activeChipKey=nextActive;requestAnimationFrame(()=>revealActiveChip(initiative));}
  const card=$('player-preview-character');card.replaceChildren();card.classList.toggle('own-turn',isTurn);card.hidden=!own;
  if(own){const hp=own.maxHp?own:res.playerHealth,portrait=element('canvas',null);portrait.width=32;portrait.height=36;portrait.setAttribute('aria-hidden','true');const ctx=portrait.getContext('2d');if(ctx)drawCharacter(ctx,RACES[own.race]||RACES[0],'down',0,0,true);
   const summary=element('div',null,'preview-character-summary');summary.append(element('strong',own.label||res.playerName),element('span',(hp?.hp??'—')+' / '+(hp?.maxHp??'—')+' HP'+(hp?.tempHp?' · +'+hp.tempHp+' THP':'')+' · AC '+(own.ac??10)+(own.maxHp?'':' · character health')));if(conditionSummary(own))summary.append(element('small',conditionSummary(own)));if(own.grapple)summary.append(element('small','Escape grapple · DC '+own.grapple.dc));if(own.concentration)summary.append(element('small',own.concentration.label+' · '+(own.concentration.pending?'CON save DC '+own.concentration.pending.dc:'Concentrating')));card.append(portrait,summary);if(isTurn){const badge=element('small','Your turn','preview-turn-label');badge.setAttribute('aria-hidden','true');card.append(badge)}}
  $('player-preview-viewport').dataset.terrain=s.encounter?.phase==='active'?s.encounter.terrain||'map':'';
  renderActions(res);
 }
 function renderActions(res){
  clearTimeout(drawTimer);drawTimer=null;
  const previousFocus=actions.contains(document.activeElement)?document.activeElement.id:'',m=playerPreviewModel(projectBoard(res.board),res.playerId,localSelection,realmNow(socket),{dmControl:true,presentationPending:rollPending()});localSelection=m.selection;lastModel=m;if(guideTurn!==m.turn){guideTurn=m.turn;guideOpen=false}
  actions.replaceChildren();actions.hidden=!m.visible;if(actions.hidden)return;
  const row=cls=>element('div',null,cls);
  function inertButton(label,ready=false,title=''){
   const b=element('button',label,'preview-command'+(ready?' preview-command-ready':''));b.type='button';b.disabled=true;b.title=(ready?'Available to player. ':'Not currently available. ')+(title||'Use DM view for this control.');return b;
  }
  function rollButton(label,ready,event,data,title=''){
   const b=element('button',label,'preview-command'+(ready?' preview-command-ready':''));b.type='button';
   b.id='preview-roll-'+event+(data.ability||data.action?'-'+(data.ability||data.action):'');b.disabled=!ready||actionPending||rollPending()||versionKey()!==lastKey;b.title=title;
   b.onclick=()=>{
    if(b.disabled||!active||projection!==res||actionPending||rollPending()||versionKey()!==lastKey)return;
    actionPending=true;actionError='';renderActions(res);
    socket.timeout(7000).emit(event,{...combatIntent(res.board),...data,previewPlayerId:res.playerId},(err,r)=>{
     actionPending=false;actionError=err?'Connection timeout. Check the current roll before retrying.':r?.error||'';
     if(active)refresh(true);
    });
   };return b;
  }
  function localSelect(id,label,values,value,disabled=false){
   const field=element('label',label,'preview-choice'),sel=element('select',null);sel.id=id;sel.setAttribute('aria-label',label);sel.disabled=disabled||actionPending;
   for(const q of values){const o=new Option(q.label,q.id);o.disabled=!!q.disabled;sel.add(o)}sel.value=value;field.append(sel);return {field,sel};
  }
  function change(key,value){localSelection={...localSelection,[key]:value};renderActions(res)}
  if(m.shove){const line=row('preview-action-status');line.append(element('strong',m.shove.attacker+' attempted a '+(m.shove.effect==='grapple'?'grapple':'shove')+' · '+m.shove.target+' saves STR or DEX · DC '+m.shove.dc));
   if(m.shove.targetId===m.own?.id){line.append(rollButton('Strength save',true,'board-shove-save',{id:m.shove.id,ability:'STR',mode:'normal'}),rollButton('Dexterity save',true,'board-shove-save',{id:m.shove.id,ability:'DEX',mode:'normal'}))}actions.append(line)}
  for(const save of m.pendingSaves){const line=row('preview-action-status');line.append(element('strong',save.name+' · Concentration · '+save.label+' · DC '+save.dc),inertButton('Roll CON save',save.available));actions.append(line)}
  if(m.ownFocus){const line=row('preview-action-status');line.append(element('small','Concentrating on '+m.ownFocus.label),inertButton('End concentration',true));actions.append(line)}
  if(actionError)actions.append(element('p',actionError,'preview-error'));
  if(!m.isTurn)return;
  const toolbar=row('preview-action-status');toolbar.append(element('strong',m.status));
  actions.append(toolbar);
  const utilities=row('preview-choice-buttons'),tactics={Dash:['dash','Double movement','Gain extra movement this turn.'],Dodge:['dodge','Harder to hit','Incoming attack rolls have disadvantage.'],Help:['help','Ally advantage','Give the next allied attack against this target advantage.']};
  for(const u of m.utility){const tactical=tactics[u.label]||(u.label.startsWith('Stand up')?['stand','Stand from prone','Spend movement to stand.']:null);if(!tactical)continue;
   const button=rollButton(u.label,u.ready&&!res.board.pendingDamage,'board-action',{id:m.own.id,action:tactical[0],...(tactical[0]==='help'?{targetId:m.selection.target}:{})},tactical[2]);button.setAttribute('aria-label',u.label);button.replaceChildren(element('strong',u.label),element('small',tactical[1]));utilities.append(button);
  }
  const other=m.utility.filter(u=>!tactics[u.label]&&!u.label.startsWith('Stand up'));
  const more=element('details',null,'preview-other-controls');if(other.length){const list=row('preview-utilities');for(const u of other)list.append(inertButton(u.label,u.ready));more.append(element('summary','Other player controls · view only'),list)}
  function appendSecondary(){if(more.children.length)actions.append(more)}
  function makeGuide(){
   const details=element('details',null,'preview-move-guide'),summary=element('summary','All moves & effects');summary.id='preview-move-guide-summary';details.open=guideOpen;details.addEventListener('toggle',()=>{if(details.isConnected)guideOpen=details.open});
   const list=row('preview-move-guide-list');for(const mv of m.moveGuide||[]){const b=element('button',null,'combat-guide-move');b.type='button';b.id='preview-guide-'+(mv.id||'weapon');b.setAttribute('aria-pressed',String(m.selection.action===mv.id));b.disabled=!m.canSelectAction||actionPending||!!mv.disabled;b.append(element('strong',mv.name),element('small',moveGuideDetail(mv)));b.onclick=()=>{if(b.disabled)return;guideOpen=false;change('action',mv.id);$('preview-action-select')?.focus({preventScroll:true})};list.append(b)}details.append(summary,list);return details
  }
  if(m.carryCount){const carry=element('label','Carry grappled creature'+(m.carryCount===1?'':'s')+' (preview)', 'preview-carry'),toggle=element('input',null);toggle.type='checkbox';toggle.id='preview-carry';toggle.checked=m.selection.carry;toggle.onchange=()=>change('carry',toggle.checked);carry.prepend(toggle);actions.append(carry)}
  if(m.completion?.compact){if(utilities.children.length)actions.append(utilities);appendSecondary();actions.append(element('small',m.completion.hint,'preview-action-feedback'));if(previousFocus)$(previousFocus)?.focus({preventScroll:true});return;}
  const attack=row('preview-attack-row'),a=localSelect('preview-action-select','Attack or ability',m.actions,m.selection.action,!m.canSelectAction),t=localSelect('preview-target-select','Target',[{id:'',label:'Choose a target'},...m.targets],m.selection.target,!m.canSelectTarget);
  a.sel.onchange=()=>change('action',a.sel.value);t.sel.onchange=()=>change('target',t.sel.value);
  const choiceHead=row('preview-choice-heading');choiceHead.append(element('strong',m.resolving?(m.resolving.kind==='damage'?'Resolve damage':'Resolve contest'):'Choose an action'));if(!m.resolving)choiceHead.append(makeGuide());actions.append(choiceHead);
  const choiceRow=row('preview-choice-row');choiceRow.append(m.resolving?element('strong',m.resolving.action,'combat-resolving-action'):a.field);if(!m.resolving&&utilities.children.length)choiceRow.append(utilities);actions.append(choiceRow);
  if(!m.resolving&&m.isShove&&!m.isGrapple){const e=localSelect('preview-shove-effect','Shove effect',[{id:'push',label:'Push 5 ft'},{id:'prone',label:'Knock prone'}],m.selection.effect,!m.canSelectAction);e.sel.onchange=()=>change('effect',e.sel.value);attack.append(e.field)}
  const roll=m.pending?rollButton('Roll damage · '+(m.damageLabel||m.pending.count+'d'+m.pending.sides),m.canDamage,'board-damage',{id:m.pending.id}):rollButton(m.attackLabel,m.canAttack,m.isShove?'board-shove-begin':'board-attack',{attackerId:m.own.id,targetId:m.selection.target,...(m.isShove?{effect:m.isGrapple?'grapple':m.selection.effect}:{abilityId:m.selection.action||null})},m.attackReason);
  attack.append(t.field,roll);actions.append(attack);
  const feedback=row('preview-action-feedback');if(!m.resolving&&m.moveNote)feedback.append(element('small',m.moveNote));if(!m.resolving&&m.rangeNote)feedback.append(element('small',m.rangeNote,m.out?'preview-error':''));if(!m.resolving&&m.coverNote)feedback.append(element('small',m.coverNote));if(!m.resolving&&m.modeNote)feedback.append(element('small',m.modeNote));if(m.dmOnly)feedback.append(element('strong','DM-only rolls · You can roll for this player'));if(m.pendingNote)feedback.append(element('strong',m.pendingNote));if(m.attackReason)feedback.append(element('small',m.attackReason,'preview-error'));actions.append(feedback);appendSecondary();
  if(previousFocus)$(previousFocus)?.focus({preventScroll:true});
  if(m.pending&&m.pending.availableAt>realmNow(socket))drawTimer=setTimeout(()=>{if(active&&projection===res)renderActions(res)},Math.min(3000,m.pending.availableAt-realmNow(socket)+30));

 }
 function refresh(force=false){
  if(!active)return;const key=versionKey();if(!force&&key===lastKey)return;
  if(requesting){pendingRefresh=true;return}
  const target=picker.value,stamp=epoch;requesting=true;requestedKey=key;pendingRefresh=false;
  socket.timeout(5000).emit('board-player-preview',{playerId:target},(err,res)=>{
   if(stamp!==epoch||!active)return;requesting=false;
   if(target!==picker.value){refresh(true);return}
   if(err||res?.error||!res?.board){clear();lastKey=key;caption.textContent=res?.error||'Unable to refresh the player view.';return}
   projection=res;lastKey=requestedKey;display(res);onChange(true,{...res,board:projectBoard(res.board)});
   if(pendingRefresh&&versionKey()!==lastKey)refresh();
  });
 }
 openButton.onclick=()=>{
  if(active||!isOpen()||isExploring()||!options.length)return;
  active=true;epoch++;clear();rebuildOptions();panel.hidden=false;document.body.dataset.playerPerspective='true';picker.focus({preventScroll:true});isolation.activate();caption.textContent='Loading player perspective…';onChange(true,null);syncMoveReview();refresh(true);
 };
 $('player-preview-close').onclick=close;
 picker.onchange=()=>{epoch++;requesting=false;clear();caption.textContent='Loading '+picker.selectedOptions[0]?.textContent+'…';refresh(true)};
 document.addEventListener('keydown',e=>{
  if(!active)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(combatRoster.isOpen())combatRoster.hide(true);else close();return}
  // The underlying interactive DM table must not receive movement or hotkeys.
  if(e.key==='Tab'){e.preventDefault();e.stopImmediatePropagation();const controls=Array.from(panel.querySelectorAll('button:not([disabled]),select:not([disabled]),input:not([disabled]),summary')).filter(el=>el.getClientRects().length);const i=controls.indexOf(document.activeElement);if(controls.length)controls[i<0?(e.shiftKey?controls.length-1:0):(i+(e.shiftKey?-1:1)+controls.length)%controls.length].focus();return}if(e.target instanceof Element&&panel.contains(e.target)){e.stopImmediatePropagation();return}
  e.preventDefault();e.stopImmediatePropagation();
 },true);
 function receive(s){host=s;syncMoveReview(s);const next=available(s),changed=JSON.stringify(options)!==JSON.stringify(next);options=next;openButton.hidden=!isOpen()||isExploring()||!options.length;if(!active)return;if(!options.length||!s.dm||!isOpen()||isExploring()){close();return}if(changed&&rebuildOptions()){epoch++;requesting=false;clear();refresh(true)}else refresh()}
 return {receive,close,setMoveReviewState(s,busyId,resolvedId,error){reviewBusy=busyId;reviewResolved=resolvedId;reviewError=error;syncMoveReview(s)},isActive:()=>active,getProjection:()=>projection,refreshPresentation:()=>{if(active&&projection)display(projection)},getTarget:()=>lastModel?.isTurn&&(lastModel.canSelectTarget||lastModel.resolving)?localSelection.target||null:null,getTargetWarning:()=>!lastModel?.resolving&&(!!lastModel?.out||lastModel?.coverNote?.includes('blocked')),refresh,updateButton:()=>{openButton.hidden=!isOpen()||isExploring()||!options.length}};
}
