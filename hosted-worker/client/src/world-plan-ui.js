const sections=['quest','boss','item'],titles={quest:'Quests',boss:'Bosses',item:'Items'};
const el=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node};
export function mountWorldPlan(container,initial={},onChange=()=>{}){
 const controls={};container.replaceChildren();container.style.cssText='display:grid;gap:12px';
 const help=el('p','Choose where quests, bosses, and items belong. Extra notes are private to the DM. Placements are saved to your World & map importer draft.');help.style.fontSize='12px';
 container.append(el('h3','World placements'),help);
 const read=()=>Object.fromEntries(sections.map(k=>[k,{entries:[...controls[k].rows.children].map(r=>({name:r.children[0].value.trim(),location:r.children[1].value.trim()})),notes:controls[k].notes.value}]));
 for(const k of sections){
  const panel=el('section'),rows=el('div'),notes=el('textarea'),add=el('button','+ Add '+k);
  panel.style.cssText='display:grid;gap:8px;padding:10px;border:1px solid #76917477;border-radius:9px;background:#122c22';rows.style.cssText='display:grid;gap:6px';
  notes.name='plan-'+k+'-notes';notes.rows=3;notes.maxLength=600;notes.placeholder='Extra notes';notes.setAttribute('aria-label',titles[k]+' extra notes');notes.oninput=()=>onChange(read());add.type='button';
  function row(v={}){
   if(rows.children.length>=24)return;
   const r=el('div'),name=el('input'),loc=el('input'),remove=el('button','×');r.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;gap:5px;align-items:center';
   const validate=()=>{name.required=!!loc.value.trim();loc.required=!!name.value.trim()};
   for(const [e,part,label] of [[name,'name',k[0].toUpperCase()+k.slice(1)+' name'],[loc,'location','Location']]){e.name='plan-'+k+'-'+part;e.maxLength=70;e.value=v[part]||'';e.placeholder=label;e.style.cssText='width:100%;min-width:0;padding:8px';e.setAttribute('aria-label',titles[k]+' '+label);e.oninput=()=>{validate();onChange(read())}}
   validate();remove.type='button';remove.setAttribute('aria-label','Remove '+k);remove.onclick=()=>{r.remove();add.disabled=false;onChange(read())};r.append(name,loc,remove);rows.append(r);add.disabled=rows.children.length>=24;
  }
  controls[k]={rows,notes,add,row};add.onclick=()=>row();panel.append(el('h3',titles[k]),rows,add,notes);container.append(panel);
 }
 function set(plan){for(const k of sections){const c=controls[k];c.rows.replaceChildren();c.notes.value=plan?.[k]?.notes||'';for(const v of plan?.[k]?.entries||[])c.row(v);if(!c.rows.children.length)c.row();c.add.disabled=c.rows.children.length>=24}}
 set(initial);return {read,set,valid:()=>!Object.values(read()).some(s=>s.entries.some(e=>!!e.name!==!!e.location))}
}
const setup=document.getElementById('campaign-world-plan');if(setup)mountWorldPlan(setup);
