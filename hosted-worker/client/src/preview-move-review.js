import {quickMoveUI} from './player-arena-mode.js';
import {abilityDamageLabel} from '../../shared/custom-abilities.js';
// The request is from the authenticated DM board, never from a fabricated
// projection or a player-side view. Show exactly one actionable current turn.
export function previewMoveReviewModel(board,active,busyId=null,resolvedId=null){
 const q=board?.quickMoveRequest;
 if(!active||board?.dm!==true||board.encounter?.phase!=='active'||!q?.id||!quickMoveUI(board,null,true).review)return null;
 return {id:q.id,title:q.playerName+' requests '+q.ability.name,detail:abilityDamageLabel(q.ability)+' · '+q.ability.ability+' · '+q.ability.damageType+' · '+(q.ability.rollMode||'normal')+' · '+(q.permanent?'Permanent':'This turn only'),disabled:q.id===busyId||q.id===resolvedId};
}
export function createPreviewMoveReview(anchor,onReview){
 const make=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n};
 const root=make('section'),info=make('div'),title=make('strong'),detail=make('small'),status=make('small'),controls=make('div'),approve=make('button','Approve'),dismiss=make('button','Dismiss');
 root.id='preview-move-review';root.className='quick-move-review';root.hidden=true;root.setAttribute('aria-label','DM-only custom move approval');
 title.setAttribute('aria-live','polite');status.setAttribute('role','status');approve.type=dismiss.type='button';approve.className='primary';info.append(title,detail,status);controls.append(dismiss,approve);root.append(info,controls);anchor.before(root);
 let current=null;
 function click(decision){const q=current;if(q&&!q.disabled)onReview(decision,q.id)}
 approve.onclick=()=>click('approve');dismiss.onclick=()=>click('dismiss');
 function sync(model,message=''){
  current=model;root.hidden=!model;
  if(!model){title.textContent=detail.textContent=status.textContent='';return}
  title.textContent='DM approval · '+model.title;detail.textContent=model.detail;
  status.textContent=message;status.hidden=!message;approve.disabled=dismiss.disabled=model.disabled;
 }
 return {sync};
}
