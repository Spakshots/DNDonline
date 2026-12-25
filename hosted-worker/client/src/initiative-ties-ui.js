// Compact DM sidebar, no controls on player tracker. Only tied groups are rendered.
export function renderInitiativeTies(panel,list,turns,objects,editable,submit){
 const rows=editable?turns.filter((t,i)=>turns[i-1]?.initiative===t.initiative||turns[i+1]?.initiative===t.initiative):[];
 const data=rows.map(t=>({id:t.id,total:t.initiative,label:objects.find(o=>o.id===t.id)?.label||'Token',hidden:!!t.hidden}));
 const key=JSON.stringify(data);if(list.dataset.key===key)return;
 list.dataset.key=key;list.replaceChildren();panel.hidden=!rows.length;
 if(!rows.length){panel.open=false;return}
 const buttons=[];
 for(const [i,t] of data.entries()){
  const row=document.createElement('div');row.className='initiative-tie-row';
  const label=document.createElement('span');label.textContent=t.label+' · '+t.total+(t.hidden?' (hidden)':'');row.append(label);
  for(const [direction,offset,symbol] of [['earlier',-1,'↑'],['later',1,'↓']]){
   const b=document.createElement('button');b.type='button';b.textContent=symbol;b.setAttribute('aria-label','Move '+t.label+' '+direction+' among tied initiatives');
   const neighbor=data[i+offset],blocked=neighbor?.total!==t.total;b.disabled=blocked;buttons.push([b,blocked]);
   b.onclick=()=>{if(b.disabled)return;for(const [control] of buttons)control.disabled=true;
    submit({id:t.id,neighborId:neighbor.id,direction},()=>{if(list.dataset.key===key)for(const [control,was] of buttons)control.disabled=was});
   };row.append(b);
  }
  list.append(row);
 }
}
