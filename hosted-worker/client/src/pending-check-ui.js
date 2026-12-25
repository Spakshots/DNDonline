// Host-only request cards shared between party list and inspected character sheet.
export function renderPendingCheck(box,player,send){
 const entries=[player?.pendingCheck&&{q:player.pendingCheck,regional:false},player?.pendingRegional&&{q:player.pendingRegional,regional:true}].filter(Boolean);
 const key=entries.map(({q})=>player.id+':'+q.id).join('|');
 if(box.dataset.pendingKey===key)return;
 box.dataset.pendingKey=key;
 box.replaceChildren();box.hidden=!entries.length;
 for(const {q,regional} of entries){
  const detail=document.createElement('p');
  detail.textContent=regional?'Activity request · '+q.label+' · '+q.skill+' DC '+q.dc:'Awaiting '+q.label+' · '+q.mode+(Number.isInteger(q.dc)?' · DC '+q.dc+(q.showDC?'':' (private)'):' · No DC');
  const choices=document.createElement('div');choices.className='dm-pending-actions';
  const status=document.createElement('small');status.setAttribute('role','status');
  const names=regional?['dm-fulfill-regional','dm-cancel-regional']:['dm-fulfill-check','dm-cancel-check'];
  for(const [label,event] of [['Roll for '+player.name,names[0]],['Cancel',names[1]]]){
   const button=document.createElement('button');button.type='button';button.textContent=label;
   button.onclick=()=>{for(const x of choices.children)x.disabled=true;status.textContent='Working…';
    send(event,player.id,q.id,(error,message)=>{if(box.dataset.pendingKey!==key)return;status.textContent=error||message||'Done';if(error)for(const x of choices.children)x.disabled=false;});
   };choices.append(button);
  }
  box.append(detail,choices,status);
 }
}
