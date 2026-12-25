// Party muster progress is aggregate only, as exposed in the encounter view.
// No player names or preview statistics are derived here.
export function rallyProgress(count,total,ready,host){
 total=Math.max(0,Math.min(300,Math.floor(Number(total)||0)));count=Math.max(0,Math.min(total,Math.floor(Number(count)||0)));
 const limit=Math.min(total,12),seals=Array.from({length:limit},(_,i)=>i<Math.round(count/Math.max(total,1)*limit));
 return {count,total,ready:!!ready,host:!!host,seals,percent:total?100*count/total:0};
}
export function renderRallyProgress(root,model){
 if(!root)return;const key=JSON.stringify(model);if(root.dataset.key===key)return;root.dataset.key=key;
 root.hidden=!model.total;root.replaceChildren();if(root.hidden)return;
 const el=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;if(text)e.textContent=text;return e};
 const header=el('div','rally-progress-header'),label=el('strong','',model.ready?'Party assembled':'Adventurers gathering'),count=el('span','',model.count+' / '+model.total);
 header.append(label,count);
 const track=el('div','rally-progress-track');track.setAttribute('role','progressbar');track.setAttribute('aria-label','Party arrival progress');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax',String(model.total));track.setAttribute('aria-valuenow',String(model.count));const fill=el('div','rally-progress-fill');fill.style.width=model.percent+'%';track.append(fill);
 const seals=el('div','rally-progress-seals');seals.setAttribute('aria-hidden','true');for(const arrived of model.seals)seals.append(el('span',arrived?'arrived':'awaiting',arrived?'◆':'◇'));
 const stage=el('small','rally-progress-stage',model.ready?(model.host?'Tune the fight, then begin.':'The Dungeon Master is preparing the arena.'):'The fight will begin once everyone arrives.');
 root.classList.toggle('ready',model.ready);root.classList.toggle('host',model.host);root.append(header,track);if(!model.host)root.append(seals,stage)
}
