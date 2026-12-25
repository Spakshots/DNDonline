import {LENS_RING_LABELS,LENS_DIRECTIONS,skyLensTarget,skyLensStart,validSkyLensRings} from '/shared/sky-lens.js';
import {paintSkyChart} from './sky-lens-art.js';
export function setupSkyLens({panel,targetCanvas,currentCanvas,controls,status,submit,profile,open,send,sound,onProfile}){
 let rings=[0,0,0],target=[0,0,0],solved=false,busy=false,serial=0,labels=[];
 function redraw(){
  paintSkyChart(targetCanvas.getContext('2d'),target);
  paintSkyChart(currentCanvas.getContext('2d'),rings,solved);currentCanvas.classList.toggle('sky-lens-recorded',solved);
  targetCanvas.setAttribute('aria-label','Reference chart: '+target.map((v,i)=>LENS_RING_LABELS[i]+' '+LENS_DIRECTIONS[v]).join(', '));
  currentCanvas.setAttribute('aria-label','Current rings: '+rings.map((v,i)=>LENS_RING_LABELS[i]+' '+LENS_DIRECTIONS[v]).join(', '));
  for(let i=0;i<3;i++){labels[i].value.textContent=LENS_DIRECTIONS[rings[i]];labels[i].left.disabled=solved||busy;labels[i].right.disabled=solved||busy}
  submit.disabled=solved||busy;submit.textContent=solved?'Recorded':'Check alignment';
 }
 function rotate(i,dir){if(solved||busy)return;rings[i]=(rings[i]+dir+8)%8;status.textContent='';sound('choose');redraw()}
 for(let i=0;i<3;i++){
  const row=document.createElement('div'),title=document.createElement('strong'),value=document.createElement('span'),left=document.createElement('button'),right=document.createElement('button');
  row.className='sky-lens-ring';title.textContent=LENS_RING_LABELS[i];value.setAttribute('aria-live','polite');left.type=right.type='button';left.textContent='‹';right.textContent='›';left.setAttribute('aria-label','Rotate '+LENS_RING_LABELS[i].toLowerCase()+' counterclockwise');right.setAttribute('aria-label','Rotate '+LENS_RING_LABELS[i].toLowerCase()+' clockwise');
  left.onclick=()=>rotate(i,-1);right.onclick=()=>rotate(i,1);row.append(title,left,value,right);controls.append(row);labels.push({left,right,value});
 }
 submit.onclick=()=>{
  if(solved||busy||!validSkyLensRings(rings)||panel.hidden)return;
  busy=true;const token=serial;redraw();
  send([...rings],(err,r)=>{
   if(!err&&r?.profile)onProfile(r.profile);
   if(token!==serial||panel.hidden)return;
   busy=false;status.textContent=err?'Could not reach the realm. Try again.':r?.error||r?.message||'Try again.';
   if(!err&&(r?.solved||r?.replay)){solved=true;sound('discover')}else sound(r?.mistake?'choose':'error');
   redraw();
  });
 };
 return {
  open(){if(!panel.hidden)return;const p=profile();if(!p?.id)return;serial++;busy=false;solved=!!p.skyLensSolved;target=skyLensTarget(p.id);rings=solved?[...target]:skyLensStart(p.id);status.textContent=solved?'You have already recorded this chart.':'Rotate each ring until its stars match the reference.';open();redraw()},
  close(){if(panel.hidden)return;serial++;busy=false;panel.hidden=true}
 };
}
