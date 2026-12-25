// Only the current member's journal is fetched. Hidden/finished objectives never
// appear in the HUD; the existing journal remains the source of details.
export function setupObjectiveHud(socket,{hud,button,title,progress,openJournal}){
 let epoch=0;
 function render(entries){const active=(entries||[]).filter(q=>q.objective===true&&q.status==='accepted').sort((a,b)=>(b.acceptedAt||0)-(a.acceptedAt||0));const q=active[0];button.hidden=!q;hud.classList.toggle('objective-visible',!!q);if(!q){title.textContent='';progress.textContent='';return}title.textContent=q.title;progress.textContent=q.progress+'/'+q.total+(active.length>1?' · +'+(active.length-1):'');button.title=q.title+' · '+q.progress+' of '+q.total+' steps'+(active.length>1?' · '+active.length+' active objectives':'');button.setAttribute('aria-label','View campaign objective: '+button.title)}
 function refresh(){const id=++epoch;socket.timeout(5000).emit('quest-journal',{},(err,r)=>{if(id!==epoch)return;if(!err&&!r?.error)render(r?.quests)})}
 button.onclick=()=>openJournal();socket.on('campaign-objective-notice',refresh);socket.on('disconnect',()=>{epoch++;render([])});
 return {refresh,render}
}
