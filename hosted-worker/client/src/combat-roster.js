import {conditionHelpRows} from './condition-reference.js';
import {deathStatus} from '../../shared/death-saves.js';
// Only the projected board is used. Never inspect an unprojected host roster
// or resolve a hidden/absent source from another data set.
export function combatRoster(board,self){
 if(board?.encounter?.phase!=='active')return [];
 const ids=new Set(board.encounter.participants||board.encounter.tokenIds||[]);
 const turns=new Map((board.turns||[]).map((t,i)=>[t.id,i]));
 const order=o=>turns.get(o.id)??Number.MAX_SAFE_INTEGER;
 return (board.objects||[]).filter(o=>o.type==='token'&&!o.hidden&&ids.has(o.id)).sort((a,b)=>Number(!a.ownerId)-Number(!b.ownerId)||order(a)-order(b)||String(a.label).localeCompare(String(b.label))||String(a.id).localeCompare(String(b.id))).map(o=>{
  const life=deathStatus(o),hp=Number.isFinite(o.hp)&&Number.isFinite(o.maxHp)&&o.maxHp>0?{current:o.hp,max:o.maxHp,temp:Math.max(0,Number(o.tempHp)||0)}:null;
  return {id:o.id,label:o.label||'Combatant',group:o.ownerId?'Party':'Enemies',self:!!self&&o.ownerId===self,active:o.id===board.activeTurn,status:life==='dead'?'Dead':life==='dying'?'Dying':life==='stable'?'Stable':o.hp===0?'Defeated':'',hp,ac:Number.isFinite(o.ac)?o.ac:null,effects:conditionHelpRows(o,board.round||0)};
 });
}
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
export function setupCombatRoster(anchor,{id,before=null}={}){
 const wrap=node('div','combat-roster'),button=node('button','combat-roster-toggle','Roster'),panel=node('section','combat-roster-panel'),header=node('header'),title=node('strong','', 'Combatants'),close=node('button','combat-roster-close','×'),list=node('div','combat-roster-list');
 button.type=close.type='button';button.setAttribute('aria-controls',id);button.setAttribute('aria-expanded','false');close.setAttribute('aria-label','Close combatant overview');panel.id=id;panel.setAttribute('aria-label','Visible combatants');header.append(title,close);panel.append(header,list);wrap.append(button,panel);anchor.insertBefore(wrap,before);wrap.hidden=panel.hidden=true;
 let rows=new Map(),encounterId=null,expanded=new Set(),lastKey='';
 function hide(restore=false){if(panel.hidden)return;panel.hidden=true;button.setAttribute('aria-expanded','false');if(restore&&!wrap.hidden)button.focus({preventScroll:true})}
 function bounds(){if(panel.hidden)return;panel.style.setProperty('--roster-shift','0px');const r=panel.getBoundingClientRect(),w=document.documentElement.clientWidth;panel.style.setProperty('--roster-shift',(r.right>w-8?w-8-r.right:r.left<8?8-r.left:0)+'px')}
 button.onclick=()=>{if(panel.hidden){panel.hidden=false;button.setAttribute('aria-expanded','true');bounds()}else hide()};close.onclick=()=>hide(true);
 wrap.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();e.stopPropagation();hide(true)}});
 document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!wrap.contains(e.target))hide()});window.addEventListener('resize',bounds);
 function buildRow(row){
  const article=node('article','combat-roster-row'),heading=node('button','combat-roster-heading'),name=node('span','combat-roster-name'),stats=node('span','combat-roster-stats'),bar=node('span','combat-roster-health'),fill=node('i'),details=node('div','combat-roster-details');
  heading.type='button';heading.setAttribute('aria-expanded','false');heading.append(name,stats);bar.setAttribute('aria-hidden','true');bar.append(fill);article.append(heading,bar,details);
  heading.onclick=()=>{if(expanded.has(row.id))expanded.delete(row.id);else expanded.add(row.id);details.hidden=!expanded.has(row.id);heading.setAttribute('aria-expanded',String(!details.hidden));bounds()};
  return {article,heading,name,stats,bar,fill,details,key:''};
 }
 function render(b,self){
  const roster=combatRoster(b,self),next=b?.encounter?.phase==='active'?b.encounter.id:null;
  if(next!==encounterId){encounterId=next;expanded.clear();rows.clear();list.replaceChildren();lastKey='';hide()}
  wrap.hidden=!roster.length;
  if(!roster.length){hide();rows.clear();expanded.clear();lastKey='';list.replaceChildren();return}
  const key=JSON.stringify(roster);if(key===lastKey)return;lastKey=key;
  button.textContent='Roster';
  const live=new Set(roster.map(r=>r.id));for(const [id,r] of rows)if(!live.has(id)){if(r.article.contains(document.activeElement))button.focus();rows.delete(id);expanded.delete(id);r.article.remove()}
  const desired=[];
  for(const group of ['Party','Enemies']){
   const members=roster.filter(r=>r.group===group);if(!members.length)continue;
   let label=list.querySelector('[data-group="'+group+'"]');if(!label){label=node('h3','combat-roster-group',group);label.dataset.group=group}desired.push(label);
   for(const row of members){
    let r=rows.get(row.id);if(!r){r=buildRow(row);rows.set(row.id,r)}
    const rowKey=JSON.stringify(row);if(rowKey!==r.key){r.key=rowKey;r.article.classList.toggle('current',row.active);r.article.classList.toggle('enemy',row.group==='Enemies');r.article.classList.toggle('defeated',!!row.status&&['Dead','Defeated'].includes(row.status));r.name.textContent=row.label+(row.self?' (you)':'')+(row.active?' · turn':'');r.stats.textContent=[row.hp?row.hp.current+'/'+row.hp.max+' HP'+(row.hp.temp?' +'+row.hp.temp+' THP':''):null,row.ac!==null?'AC '+row.ac:null,row.status,row.effects.length?row.effects.length+' effect'+(row.effects.length===1?'':'s'):null].filter(Boolean).join(' · ');r.bar.hidden=!row.hp;r.fill.style.width=row.hp?Math.max(0,Math.min(100,100*row.hp.current/row.hp.max))+'%':'0%';r.details.replaceChildren();if(row.effects.length){for(const effect of row.effects){const e=node('div','combat-roster-effect');e.append(node('strong','',effect.name),node('small','',effect.duration),node('p','',effect.description));r.details.append(e)}}else r.details.append(node('p','', 'No active conditions.'));r.details.hidden=!expanded.has(row.id);r.heading.setAttribute('aria-expanded',String(!r.details.hidden))}
    desired.push(r.article);
   }
  }
  // Move nodes only if order actually changed. Keep the focused row and the
  // scroll position when health and time remaining update in place.
  let cursor=list.firstElementChild;for(const child of desired){if(child===cursor)cursor=cursor.nextElementSibling;else list.insertBefore(child,cursor)}
  while(cursor){const next=cursor.nextElementSibling;cursor.remove();cursor=next}
  bounds();
 }
 return {render,hide,wrap,isOpen:()=>!panel.hidden};
}
