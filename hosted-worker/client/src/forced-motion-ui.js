import {forcePlan,forceCell,FORCED_DIRECTIONS,FORCED_DISTANCE} from '/shared/forced-motion.js';
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const names={N:'North',NE:'Northeast',E:'East',SE:'Southeast',S:'South',SW:'Southwest',W:'West',NW:'Northwest'},arrows={N:'↑',NE:'↗',E:'→',SE:'↘',S:'↓',SW:'↙',W:'←',NW:'↖'};
export function createForcedMotionUI({request,getState,isDM,canInteract}){
 const wrap=el('details','condition-editor forced-motion-editor'),title=el('summary','','Forced movement'),tip=el('small','dm-help','Apply a resolved push, pull or other DM ruling. No movement points or action spent by the target.');
 const pick=el('select'),field=el('label','','Requested distance');pick.setAttribute('aria-label','Forced movement distance');for(const n of FORCED_DISTANCE)pick.add(new Option(n+' ft',String(n)));field.append(pick);pick.value='5';
 const compass=el('div','forced-compass'),status=el('small','dm-help'),go=el('button','','Apply displacement');go.type='button';status.setAttribute('role','status');
 let selected=null,direction='N',busy=false,currentPlan=null,enabled=false;
 const directions=['NW','N','NE','W','center','E','SW','S','SE'];const buttons=new Map();
 for(const d of directions){
  if(d==='center'){compass.append(el('span','forced-compass-center','✦'));continue}
  const b=el('button','',arrows[d]);b.type='button';b.setAttribute('aria-label','Force '+names[d].toLowerCase());b.onclick=()=>{direction=d;sync()};compass.append(b);buttons.set(d,b)
 }
 function sync(){
  const state=getState(),o=state.objects.find(q=>q.id===selected&&q.type==='token');
  wrap.hidden=!isDM()||!o;enabled=!wrap.hidden&&canInteract()&&!!state.active&&!!state.round&&!busy&&!state.pendingDamage&&!state.pendingShove&&!state.objects.some(q=>q.concentration?.pending);
  if(wrap.hidden){currentPlan=null;return}
  const plans=new Map(Object.keys(FORCED_DIRECTIONS).map(d=>[d,forcePlan(state,o,d,Number(pick.value))]));
  for(const [d,b] of buttons){const p=plans.get(d);b.disabled=!enabled||!p.moved;b.setAttribute('aria-pressed',String(d===direction));b.title=names[d]+(p.moved?' · '+p.moved+' ft':p.reason?' · '+p.reason:' · Blocked')}
  currentPlan=plans.get(direction);const p=currentPlan;pick.disabled=!enabled;go.disabled=!enabled||!p.moved;
  status.textContent=!enabled?'Available in active combat after pending rolls finish.':p.error||(!p.moved?(p.reason||'No legal space.'):names[direction]+' · '+p.moved+' ft'+(p.moved<p.requested?' · Stops before obstacle':''));
  go.textContent=p.moved?'Move '+(p.moved)+' ft '+names[direction].toLowerCase():'Apply displacement';
 }
 pick.onchange=sync;
 go.onclick=()=>{if(go.disabled||busy||!currentPlan)return;const b=getState(),o=b.objects.find(q=>q.id===selected);if(!o)return;const [fromX,fromY]=forceCell(o,b.grid||24);busy=true;sync();request('board-update',{action:'token-force-motion',id:o.id,direction,distance:Number(pick.value),fromX,fromY,expectedX:o.x,expectedY:o.y,grid:b.grid||24,sequence:b.turnSequence||0},()=>{busy=false;sync()})};
 wrap.append(title,tip,field,compass,status,go);
 return {wrap,select(id){if(id!==selected){selected=id;direction='N';pick.value='5';wrap.open=false}sync()},sync};
}
