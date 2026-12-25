// Campaign-level objective tracker. The Dungeon Master authors objectives;
// only assigned adventurers receive them. Location steps count actual visits
// after assignment, not arbitrary client claims or DM teleport.
import {worldLocations,zoneInfo} from './map.js';
const bad=error=>({error}),text=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):'';
const validId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{12,80}$/.test(id);
export function objectiveLocations(world){return [...worldLocations().map(z=>({id:z.id,name:z.name})),...(world?.zones||[]).flatMap(z=>[{id:'custom:'+z.id,name:z.name},...(z.buildings||[]).map(b=>({id:'custom:'+z.id+':'+b.id,name:z.name+' / '+b.name}))])]}
const assigned=(q,id)=>q.scope==='party'||q.recipients.includes(id);
const completed=(q,p,step)=>!!step.done||!!q.visits?.[p.id]?.includes(step.id);
const progress=(q,p)=>q.steps.filter(step=>completed(q,p,step)).length;
export function visibleObjectives(list,p,renamed={},world=null){
 if(!p)return [];return (list||[]).filter(q=>assigned(q,p.id)).map(q=>{
  const count=progress(q,p),done=count===q.steps.length,locationNames=new Map(objectiveLocations(world).map(z=>[z.id,z.name]));
  return {id:'campaign:'+q.id,title:q.title,description:q.description,npcName:'Dungeon Master · Campaign objective',status:done?'complete':q.closed?'failed':'accepted',available:true,ready:false,acceptedAt:q.createdAt,completedAt:done?q.closedAt||0:0,objective:true,steps:q.steps.map(s=>({label:s.label,done:completed(q,p,s),...(s.location?{location:renamed[s.location]||locationNames.get(s.location)||'Location unavailable',...(locationNames.has(s.location)?{locationId:s.location}:{})}:{})})),progress:count,total:q.steps.length}
 }).sort((a,b)=>Number(a.status!=='accepted')-Number(b.status!=='accepted')||b.acceptedAt-a.acceptedAt)
}
export function dmObjectiveList(list,players){
 return (list||[]).map(q=>{const targets=Object.values(players).filter(p=>assigned(q,p.id));return {...q,visits:undefined,targets:targets.map(p=>({id:p.id,name:p.name,progress:progress(q,p),total:q.steps.length})),stepCounts:q.steps.map(s=>targets.filter(p=>completed(q,p,s)).length)}})
}
export function objectiveTransition(list,players,req,world,now=Date.now()){
 if(!Array.isArray(list))return bad('Objective tracker unavailable.');
 if(req?.action==='create'){
  if(!validId(req.id)||!['party','selected'].includes(req.scope))return bad('Choose a valid objective and audience.');
  const title=text(req.title,80),description=text(req.description,400),steps=req.steps;
  if(!title||!Array.isArray(steps)||!steps.length||steps.length>6||steps.some(s=>!text(s?.label,80)))return bad('Enter a title and one to six named steps.');
  const recipients=req.scope==='party'?[]:req.recipients;
  if(!Array.isArray(recipients)||req.scope==='selected'&&(!recipients.length||recipients.length>30||new Set(recipients).size!==recipients.length||recipients.some(id=>typeof id!=='string'||!Object.hasOwn(players,id))))return bad('Choose existing campaign characters.');
  const places=new Set(objectiveLocations(world).map(z=>z.id));
  if(steps.some(s=>s.location&&(!places.has(s.location)||typeof s.location!=='string')))return bad('A selected location no longer exists.');
  const normalized=steps.map((s,i)=>({id:'s'+i,label:text(s.label,80),location:s.location||null,done:false})),fingerprint=JSON.stringify([title,description,req.scope,[...recipients].sort(),normalized]),prior=list.find(q=>q.id===req.id);
  if(prior)return prior.fingerprint===fingerprint?{replay:true,message:'Objective already created.',targets:[]}:bad('Objective identifier already used.');
  if(list.length>=60)return bad('Campaign objective limit reached (60).');
  const q={id:req.id,title,description,scope:req.scope,recipients:[...recipients],steps:normalized,visits:{},createdAt:now,closed:false,fingerprint};list.unshift(q);
  return {message:'Created '+title+'.',targets:Object.values(players).filter(p=>assigned(q,p.id)).map(p=>({id:p.id,message:'New campaign objective: '+title}))}
 }
 const q=list.find(x=>x.id===req?.id);if(!q)return bad('Objective not found.');
 if(req.action==='close'){if(q.closed)return {replay:true,message:'Objective already archived.',targets:[]};q.closed=true;q.closedAt=now;return {message:'Archived '+q.title+'.',targets:Object.values(players).filter(p=>assigned(q,p.id)).map(p=>({id:p.id,message:'Campaign objective archived: '+q.title}))}}
 if(q.closed)return bad('Archived objectives cannot be changed.');
 if(req.action==='revise-placement'){
  const title=text(req.title,80),description=text(req.description,400),label=text(req.label,80);
  if(!title||!label||q.steps.length!==1||!objectiveLocations(world).some(z=>z.id===req.siteId))return bad('Choose a valid name and location for this travel objective.');
  const step=q.steps[0];
  if(q.title===title&&q.description===description&&step.location===req.siteId&&step.label===label)return {replay:true,message:'Quest is already up to date.',targets:[]};
  q.title=title;q.description=description;step.location=req.siteId;step.label=label;
  return {message:'Quest updated. Existing completions were kept.',targets:Object.values(players).filter(p=>assigned(q,p.id)).map(p=>({id:p.id,message:'Campaign objective revised: '+title}))}
 }
 if(req.action==='step'){
  const step=q.steps.find(s=>s.id===req.stepId);if(!step||typeof req.done!=='boolean')return bad('Choose a valid objective step.');
  if(step.done===req.done)return {replay:true,message:'Step already updated.',targets:[]};
  const targets=Object.values(players).filter(p=>assigned(q,p.id)),before=new Map(targets.map(p=>[p.id,progress(q,p)]));step.done=req.done;
  return {message:'Updated '+step.label+'.',targets:targets.filter(p=>progress(q,p)!==before.get(p.id)).map(p=>({id:p.id,message:progress(q,p)===q.steps.length?'Objective completed: '+q.title:(req.done?'Objective progress: ':'Objective revised: ')+q.title+' · '+step.label}))}
 }
 return bad('Unknown objective action.');
}
export function noteObjectiveVisit(list,p,location){
 if(!p||p.ghost)return [];const notices=[];
 for(const q of list||[]){if(q.closed||!assigned(q,p.id))continue;const next=q.steps.filter(s=>s.location===location&&!completed(q,p,s));if(!next.length)continue;
  q.visits??={};const previous=Object.hasOwn(q.visits,p.id)?q.visits[p.id]:[];q.visits[p.id]=[...new Set([...previous,...next.map(s=>s.id)])];
  notices.push(progress(q,p)===q.steps.length?'Objective completed: '+q.title:'Objective progress: '+q.title+' · '+next.map(s=>s.label).join(', '));
 }return notices
}
