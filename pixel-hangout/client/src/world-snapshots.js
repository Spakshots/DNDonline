import {sound} from './audio.js';
const $=id=>document.getElementById(id),make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
const scopes={world:'World and battle map',board:'Battle map layout',environment:'Environment only'};
function button(text,fn,cls){const b=make('button',text,cls);b.type='button';b.onclick=fn;return b}
function label(text,el){const l=make('label',text);l.append(el);return l}
function explanation(scope){if(scope==='world')return 'Restores battle map artwork, terrain, unowned tokens, notes, location names, environment, and appearance/position of matching authored NPCs. Keeps later NPCs and their shop stock and quests.';if(scope==='board')return 'Restores map artwork, markers, walls, notes, and unowned tokens. Current player tokens and their HP are preserved.';return 'Restores weather, lighting, time of day, and ambient sound only.'}

export function setupWorldSnapshots({socket,onOpen,onClose}){
 const panel=$('world-snapshot-panel'),content=$('world-snapshot-content'),status=$('world-snapshot-status');
 let host=false,list=[],selected=null,serial=0,busy=false;
 const rpc=(action,data,cb)=>socket.timeout(7000).emit('dm-snapshot',{action,data},(err,r)=>{if(err||r?.error){status.textContent=r?.error||'Connection timed out.';sound('error');busy=false;return}list=r.snapshots||list;cb?.(r)});
 function draw(id){
  selected=list.find(s=>s.id===id)||null;serial++;content.replaceChildren();
  const name=make('input');name.placeholder='e.g. Before the ruins';name.maxLength=65;name.setAttribute('aria-label','Snapshot name');const scope=make('select');scope.setAttribute('aria-label','Snapshot scope');for(const [key,text] of Object.entries(scopes))scope.add(new Option(text,key));
  const hint=make('p',explanation(scope.value),'dm-help');scope.onchange=()=>hint.textContent=explanation(scope.value);
  const save=button('Save snapshot',()=>{if(busy)return;const value=name.value.trim();if(!value){status.textContent='Enter a snapshot name.';return}busy=true;rpc('save',{name:value,scope:scope.value},r=>{busy=false;draw(list.find(s=>!s.rollback)?.id);status.textContent=r.message;sound('join')})},'primary');
  const section=make('div',undefined,'snapshot-create');section.append(make('h3','Create snapshot'),label('Name',name),label('Scope',scope),hint,save);
  const menu=make('select');menu.setAttribute('aria-label','Saved snapshot');menu.add(new Option('Choose a saved snapshot',''));for(const s of list)menu.add(new Option((s.rollback?'↶ ':'')+s.name+' · '+scopes[s.scope],s.id));menu.value=selected?.id||'';
  const preview=make('div',undefined,'snapshot-preview'),restore=button('Preview restore',()=>{if(!selected||busy)return;preview.replaceChildren(make('p','Loading restore preview…'));const ticket=serial;rpc('preview',{id:selected.id},r=>{
    if(ticket!==serial||!r.preview)return;const v=r.preview;preview.replaceChildren(make('strong','Restore '+selected.name),make('p',explanation(v.scope)));
    if(v.scope!=='environment')preview.append(make('p',v.objects+' saved map objects; '+v.playerTokens+' current player tokens kept. Virtual-map explorers return to the main world.'));
    if(v.scope==='world')preview.append(make('p',v.npcMatches+' matching NPC records will get saved appearance and positioning. New NPCs, stock, quests, accounts, and character progress stay intact. Blocked NPC positions remain unchanged.'));
    if(v.activeCombat){preview.append(make('p','Finish the active encounter first.'),button('Cancel preview',()=>draw(selected?.id)));return}
    preview.append(make('p','A rollback snapshot is saved automatically before any change.','dm-help'));
    const confirm=make('input');confirm.placeholder='RESTORE';confirm.setAttribute('aria-label','Type RESTORE');const submit=button('Restore world settings',()=>{if(busy||confirm.value!=='RESTORE')return;busy=true;rpc('restore',{id:selected.id,confirm:confirm.value},r2=>{busy=false;draw(list.find(s=>s.rollback)?.id);status.textContent=r2.message;sound('join')})},'primary');submit.disabled=true;confirm.oninput=()=>submit.disabled=confirm.value!=='RESTORE';preview.append(label('Type RESTORE to confirm',confirm),submit,button('Cancel preview',()=>draw(selected?.id)))
   })});
  const del=button('Remove snapshot',()=>{if(!selected)return;preview.replaceChildren(make('p','Remove this saved snapshot? It will not change the current world.'));const confirm=button('Confirm remove',()=>rpc('delete',{id:selected.id,confirm:'DELETE'},r=>{draw(null);status.textContent=r.message}));preview.append(confirm,button('Cancel',()=>draw(selected?.id)))});
  restore.disabled=del.disabled=!selected;menu.onchange=()=>{status.textContent='';draw(menu.value)};
  const saved=make('div',undefined,'snapshot-saved');saved.append(make('h3','Saved snapshots · '+list.filter(s=>!s.rollback).length+'/5'),label('Snapshot',menu));
  if(selected){const date=new Date(selected.at).toLocaleString();saved.append(make('p',date+' · '+scopes[selected.scope]+(selected.rollback?' · automatic rollback':''),'dm-help'));if(selected.scope!=='environment')saved.append(make('p',selected.objects+' map objects · '+(selected.hasMap?'map image saved':'no uploaded map')+' · '+selected.npcs+' NPC appearance records','dm-help'))}
  const actions=make('div',undefined,'trigger-actions');actions.append(restore,del);saved.append(actions,preview);content.append(section,saved)
 }
 function open(){if(!host)return;onOpen();panel.hidden=false;status.textContent='Loading…';rpc('list',{},()=>{draw(null);status.textContent=''})}
 function close(){serial++;panel.hidden=true;onClose()}
 $('dm-snapshot-open').onclick=open;$('world-snapshot-close').onclick=close;
 socket.on('board-state',s=>{host=s.dm===true&&(!s.campaign||s.campaign.role==='host');if(!host)panel.hidden=true});
 return {isOpen:()=>!panel.hidden,close}
}
