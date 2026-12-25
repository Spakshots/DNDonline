import {VISTAS,OUTDOOR_VISTAS,vistaEntries} from '/shared/vista-journal.js';
import {zoneInfo} from '/shared/map.js';
// The register may show a total, but a player never learns an undiscovered
// location or its panorama. Recorded views remain available wherever they are.
export function scenicRegister(profile,current,visible,renamed={}){
 const known=new Set(visible||[]),recorded=new Set(vistaEntries(profile).map(v=>v.id));
 const rows=Object.entries(VISTAS).filter(([id])=>known.has(id)||recorded.has(id)||id===current).map(([id,v])=>({
  id,name:v.name,kind:v.kind,location:renamed[id]||zoneInfo(id)?.name||id,recorded:recorded.has(id),here:id===current,outdoor:!!OUTDOOR_VISTAS[id],
  description:recorded.has(id)?v.note:(v.guide||'Visit the panoramic window to record the view.'),
 }));
 rows.sort((a,b)=>Number(b.here)-Number(a.here)||Number(a.recorded)-Number(b.recorded)||a.location.localeCompare(b.location));
 return {rows,total:Object.keys(VISTAS).length,recorded:recorded.size,undiscovered:Object.keys(VISTAS).length-rows.length};
}
